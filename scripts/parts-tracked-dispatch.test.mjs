import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import test from "node:test";

// Run locally: npm install --prefix /tmp/365-dispatch-test @electric-sql/pglite@0.6.4
// PGLITE_MODULE=/tmp/365-dispatch-test/node_modules/@electric-sql/pglite \
//   node --test scripts/parts-tracked-dispatch.test.mjs
// Uses embedded Postgres and synthetic rows only; no Supabase credentials or network calls.
const require = createRequire(import.meta.url);
const { PGlite } = require(process.env.PGLITE_MODULE || "@electric-sql/pglite");
const migrations = new URL("../supabase/migrations/", import.meta.url);
const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, "0")}`;
const [
  buyer,
  vendor,
  outsider,
  buyerUser,
  vendorUser,
  staffUser,
  outsideUser,
  goodBranch,
  incompleteBranch,
  foreignBranch,
  inactiveBranch,
  firstItem,
  secondItem,
  mobileBranch,
] = Array.from({ length: 14 }, (_, i) => uuid(i + 1));

const fixture = `
  CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
  CREATE SCHEMA auth; CREATE SCHEMA shop_manager;
  CREATE TABLE auth.users (id uuid PRIMARY KEY);
  CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$
    SELECT nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
  $$;
  GRANT USAGE ON SCHEMA auth, shop_manager TO anon, authenticated;
  CREATE TYPE public.business_staff_role AS ENUM ('manager', 'assistant_manager', 'staff');
  CREATE TABLE public.businesses (
    id uuid PRIMARY KEY, status text DEFAULT 'active', associate_enabled boolean DEFAULT true,
    expose_inventory_to_network boolean DEFAULT true, network_exposure_status text DEFAULT 'approved'
  );
  CREATE TABLE public.business_staff (
    business_id uuid, user_id uuid, active boolean DEFAULT true, role public.business_staff_role
  );
  CREATE FUNCTION public.is_business_member(uuid, uuid) RETURNS boolean LANGUAGE sql STABLE
  SECURITY DEFINER SET search_path = '' AS $$
    SELECT EXISTS (SELECT 1 FROM public.business_staff WHERE active AND user_id = $1 AND business_id = $2)
  $$;
  CREATE FUNCTION public.has_business_role(uuid, uuid, public.business_staff_role)
  RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
    SELECT EXISTS (SELECT 1 FROM public.business_staff
      WHERE active AND user_id = $1 AND business_id = $2 AND (role = $3 OR role IN ('manager','assistant_manager')))
  $$;
  CREATE FUNCTION public.is_active_associate(uuid) RETURNS boolean LANGUAGE sql STABLE
  SECURITY DEFINER SET search_path = '' AS $$
    SELECT EXISTS (SELECT 1 FROM public.businesses WHERE id = $1 AND status = 'active' AND associate_enabled)
  $$;
  CREATE TABLE shop_manager.shops (id uuid PRIMARY KEY, business_id uuid);
  CREATE TABLE shop_manager.profiles (id uuid PRIMARY KEY, user_id uuid, shop_id uuid);
  GRANT SELECT ON shop_manager.profiles TO authenticated;
  CREATE TABLE shop_manager.work_orders (id uuid PRIMARY KEY, shop_id uuid);
  CREATE TABLE shop_manager.vehicles (id uuid PRIMARY KEY);
  CREATE TABLE public.vehicles (id uuid PRIMARY KEY);
  CREATE TABLE public.parts_catalog (id uuid PRIMARY KEY, manufacturer_part_number text, warranty_months integer);
  CREATE TABLE public.business_inventory_locations (
    id uuid PRIMARY KEY, business_id uuid, name text, address_line text, barangay text,
    city text, province text, postal_code text, active boolean DEFAULT true, location_type text DEFAULT 'store'
  );
  CREATE TABLE public.business_inventory_items (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(), business_id uuid, location_id uuid,
    name text, sku text, category text, brand text, manufacturer text, unit text,
    qty_on_hand numeric DEFAULT 0, qty_on_hold numeric DEFAULT 0,
    cost numeric, price numeric, catalog_part_id uuid, manufacturer_part_number text, oem_part_number text,
    item_condition text, warranty_months integer, active boolean DEFAULT true, network_visible boolean DEFAULT true,
    environmental_fee numeric, core_charge numeric, hazmat_fee numeric, tax_rate numeric, tax_exempt boolean,
    date_last_used date, date_purchased date, date_last_ordered date, created_at timestamptz DEFAULT now(),
    fulfillment_methods text[] DEFAULT ARRAY['pickup','courier','delivery']::text[]
  );
  CREATE TABLE public.business_inventory_movements (item_id uuid NOT NULL, business_id uuid, delta numeric, reason text, actor_id uuid);
  CREATE TABLE public.network_part_inquiries (reserved_quantity numeric, reserved_item_id uuid, status text, reserved_until timestamptz);
  CREATE FUNCTION public.set_updated_at() RETURNS trigger LANGUAGE plpgsql AS $$
  BEGIN NEW.updated_at := now(); RETURN NEW; END; $$;
`;

test("tracked B2B dispatch: branch snapshots, permissions, atomic stock and legacy orders", async (t) => {
  const db = new PGlite();
  t.after(() => db.close());
  const one = async (query, params) => (await db.query(query, params)).rows[0];
  const login = async (user, role = "authenticated") => {
    await db.exec("RESET ROLE");
    await db.query("SELECT set_config('request.jwt.claim.sub', $1, false)", [user ?? ""]);
    await db.exec(role === "anon" ? "SET ROLE anon" : "SET ROLE authenticated");
  };
  const transition = (id, status) =>
    db.query("SELECT public.transition_parts_network_order($1, $2)", [id, status]);
  const receive = (id) => db.query("SELECT public.receive_parts_network_order($1)", [id]);
  const dispatch = (id, carrier = "Test Courier", tracking = "TEST-001") =>
    db.query("SELECT public.dispatch_parts_network_order($1, $2, $3)", [id, carrier, tracking]);
  const create = async (method, destination, items = [firstItem]) => {
    const lines = items.map((inventory_item_id) => ({ inventory_item_id, quantity: 2 }));
    const row = await one(
      "SELECT public.create_parts_network_order($1,$2,NULL,$3,NULL,NULL,'purchase',$4,NULL,$5::jsonb) AS data",
      [buyer, vendor, destination, method, JSON.stringify(lines)],
    );
    return row.data.id;
  };
  const ready = async (id) => {
    await login(vendorUser);
    for (const status of ["accepted", "picking", "ready"]) await transition(id, status);
  };
  const verifyStock = async (id, hand, held) => {
    assert.deepEqual(
      await one(
        "SELECT qty_on_hand::int AS hand, qty_on_hold::int AS held FROM public.business_inventory_items WHERE id = $1",
        [id],
      ),
      { hand, held },
    );
  };
  const dispatchRow = (id) =>
    one("SELECT * FROM public.parts_order_dispatches WHERE order_id = $1", [id]);

  await db.exec(fixture);
  await db.exec(
    await readFile(
      new URL("20260831041834_associate_parts_order_lifecycle.sql", migrations),
      "utf8",
    ),
  );
  await db.query("INSERT INTO public.businesses(id) VALUES ($1),($2),($3)", [
    buyer,
    vendor,
    outsider,
  ]);
  await db.query("INSERT INTO auth.users VALUES ($1),($2),($3),($4)", [
    buyerUser,
    vendorUser,
    staffUser,
    outsideUser,
  ]);
  await db.query(
    "INSERT INTO public.business_staff(business_id,user_id,role) VALUES ($1,$2,'manager'),($3,$4,'assistant_manager'),($3,$5,'staff'),($6,$7,'manager')",
    [buyer, buyerUser, vendor, vendorUser, staffUser, outsider, outsideUser],
  );
  await db.query(
    `INSERT INTO public.business_inventory_locations (id,business_id,name,address_line,barangay,city,province,postal_code,active,location_type) VALUES
      ($1,$2,'Receiving branch','12 Test Street','Test Barangay','Test City','Test Province','2900',true,'repair_shop'),
      ($3,$2,'Incomplete branch','   ',null,'Test City','Test Province',null,true,'store'),
      ($4,$5,'Unrelated branch','34 Test Road',null,'Test City','Test Province',null,true,'store'),
      ($6,$2,'Inactive branch','56 Test Avenue',null,'Test City','Test Province',null,false,'store'),
      ($7,$2,'Mobile stock','90 Test Road',null,'Test City','Test Province',null,true,'mobile')`,
    [goodBranch, buyer, incompleteBranch, foreignBranch, outsider, inactiveBranch, mobileBranch],
  );
  await db.query(
    "INSERT INTO public.business_inventory_items (id,business_id,name,sku,qty_on_hand,price) VALUES ($1,$2,'Filter A','FILTER-A',20,100),($3,$2,'Filter B','FILTER-B',20,125)",
    [firstItem, vendor, secondItem],
  );
  await login(buyerUser);
  const oldCourier = await create("courier", null);
  await db.exec("RESET ROLE");
  const files = (await readdir(migrations)).filter((name) =>
    name.endsWith("_parts_tracked_business_dispatch.sql"),
  );
  assert.equal(files.length, 1, "expected exactly one tracked dispatch migration");
  await db.exec(await readFile(new URL(files[0], migrations), "utf8"));

  await login(buyerUser);
  for (const branch of [null, foreignBranch, inactiveBranch, incompleteBranch, mobileBranch]) {
    await assert.rejects(create("courier", branch), /branch|destination|address/i);
  }
  await db.exec("RESET ROLE");
  await db.query(
    "UPDATE public.business_inventory_items SET fulfillment_methods = ARRAY['pickup'] WHERE id = $1",
    [secondItem],
  );
  await login(buyerUser);
  for (const method of ["courier", "delivery"]) {
    await assert.rejects(create(method, goodBranch, [firstItem, secondItem]), /does not offer/i);
  }
  await db.exec("RESET ROLE");
  assert.equal((await one("SELECT count(*)::int AS n FROM public.parts_orders")).n, 1);
  assert.equal((await one("SELECT count(*)::int AS n FROM public.parts_order_lines")).n, 1);
  assert.equal((await one("SELECT count(*)::int AS n FROM public.parts_order_dispatches")).n, 0);
  await db.query(
    "UPDATE public.business_inventory_items SET fulfillment_methods = ARRAY['pickup','courier','delivery'] WHERE id = $1",
    [secondItem],
  );
  await login(buyerUser);
  const order = await create("courier", goodBranch, [firstItem, secondItem]);
  const pickup = await create("pickup", null);
  assert.equal(await dispatchRow(pickup), undefined);
  const snapshot = await dispatchRow(order);
  assert.equal(snapshot.destination_name, "Receiving branch");
  assert.equal(snapshot.address_line, "12 Test Street");
  assert.equal(snapshot.barangay, "Test Barangay");
  assert.equal(snapshot.city, "Test City");
  assert.equal(snapshot.province, "Test Province");
  assert.equal(snapshot.postal_code, "2900");
  await db.exec("RESET ROLE");
  await db.query(
    "UPDATE public.business_inventory_locations SET address_line = '78 New Test Street' WHERE id = $1",
    [goodBranch],
  );
  await assert.rejects(
    db.query("DELETE FROM public.business_inventory_locations WHERE id = $1", [goodBranch]),
    /destination cannot change/i,
  );
  await login(outsideUser);
  assert.equal(
    await dispatchRow(order),
    undefined,
    "unrelated manager must not see the destination",
  );
  await login(staffUser);
  assert.equal(
    await dispatchRow(order),
    undefined,
    "ordinary supplier staff must not see the destination",
  );
  await login(null, "anon");
  await assert.rejects(dispatchRow(order), /permission denied/i);
  await assert.rejects(dispatch(order), /permission denied/i);
  await ready(order);
  assert.equal(
    (await dispatchRow(order)).address_line,
    "12 Test Street",
    "address remains the requested snapshot",
  );
  await assert.rejects(
    db.query(
      "UPDATE public.parts_order_dispatches SET carrier = 'Forged carrier' WHERE order_id = $1",
      [order],
    ),
    /permission denied/i,
  );
  await assert.rejects(transition(order, "shipped"), /dispatch|tracking/i);
  await assert.rejects(dispatch(order, "Test Courier", "https://example.test/unsafe"), /tracking/i);
  await login(buyerUser);
  await assert.rejects(dispatch(order), /supplier|manager|not found|access/i);
  await assert.rejects(receive(order), /dispatch|tracking|not ready/i);
  await db.exec("RESET ROLE");
  assert.equal(
    (await one("SELECT count(*)::int AS n FROM public.parts_receipts WHERE order_id = $1", [order]))
      .n,
    0,
  );
  await db.query("UPDATE public.businesses SET associate_enabled = false WHERE id = $1", [buyer]);
  await login(vendorUser);
  await assert.rejects(dispatch(order), /associate|active|not found|access/i);
  await login(buyerUser);
  assert.equal(
    await dispatchRow(order),
    undefined,
    "offboarded participant cannot read private dispatch data",
  );
  await db.exec("RESET ROLE");
  await db.query("UPDATE public.businesses SET associate_enabled = true WHERE id = $1", [buyer]);
  await db.query("UPDATE public.business_inventory_items SET qty_on_hand = 1 WHERE id = $1", [
    secondItem,
  ]);
  await login(vendorUser);
  await assert.rejects(dispatch(order), /stock/i);
  await db.exec("RESET ROLE");
  assert.equal((await dispatchRow(order)).tracking_number, null);
  assert.equal((await dispatchRow(order)).dispatched_at, null);
  assert.equal(
    (await one("SELECT status FROM public.parts_orders WHERE id = $1", [order])).status,
    "ready",
  );
  assert.equal(
    (await one("SELECT count(*)::int AS n FROM public.business_inventory_movements")).n,
    0,
  );
  await verifyStock(firstItem, 20, 2);
  await verifyStock(secondItem, 1, 2);
  await db.query("UPDATE public.business_inventory_items SET qty_on_hand = 20 WHERE id = $1", [
    secondItem,
  ]);

  await login(vendorUser);
  await dispatch(order);
  const shipment = await dispatchRow(order);
  assert.equal(shipment.carrier, "Test Courier");
  assert.equal(shipment.tracking_number, "TEST-001");
  assert.equal(shipment.dispatched_by, vendorUser);
  assert.ok(shipment.dispatched_at);
  await assert.rejects(
    dispatch(order, "Test Courier", "DUPLICATE"),
    /ready|already|dispatch|state/i,
  );
  await login(buyerUser);
  await receive(order);
  await db.exec("RESET ROLE");
  assert.equal(
    (await one("SELECT status FROM public.parts_orders WHERE id = $1", [order])).status,
    "received",
  );
  await verifyStock(firstItem, 18, 0);
  await verifyStock(secondItem, 18, 0);
  const received = await one(
    "SELECT count(*)::int AS n FROM public.business_inventory_items WHERE business_id = $1 AND location_id = $2 AND qty_on_hand = 2",
    [buyer, goodBranch],
  );
  assert.equal(received.n, 2);
  await ready(pickup);
  await login(buyerUser);
  await receive(pickup);
  await ready(oldCourier);
  await transition(oldCourier, "shipped");
  await login(buyerUser);
  assert.equal(
    await dispatchRow(oldCourier),
    undefined,
    "pre-migration courier orders are not retroactively tracked",
  );
  await receive(oldCourier);

  const expired = await create("delivery", goodBranch);
  await ready(expired);
  await db.exec("RESET ROLE");
  await db.query(
    "UPDATE public.parts_reservations SET created_at = now() - interval '2 hours', expires_at = now() - interval '1 hour' WHERE order_id = $1",
    [expired],
  );
  await login(vendorUser);
  await assert.rejects(dispatch(expired), /reservation|expired/i);
  assert.equal((await dispatchRow(expired)).tracking_number, null);
});
