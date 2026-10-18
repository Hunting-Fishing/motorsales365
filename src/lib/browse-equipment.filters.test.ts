import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { getBrowseListings, type BrowseListingsResult } from "./browse-listings.functions";

type Registration = {
  method: string;
  validator: (value: unknown) => unknown;
  handler: ((options: { data: unknown }) => Promise<unknown>) | null;
};
const state = vi.hoisted(() => ({
  registrations: [] as Registration[],
  client: null as unknown,
  forbidden: vi.fn(() => {
    throw new Error("Real SDK/Auth/provider/Storage/write I/O forbidden.");
  }),
}));
vi.mock("@tanstack/react-start", () => ({
  createServerFn: ({ method }: { method: string }) => {
    const entry: Registration = { method, validator: (value) => value, handler: null };
    state.registrations.push(entry);
    const chain = {
      inputValidator: (validator: Registration["validator"]) => {
        entry.validator = validator;
        return chain;
      },
      handler: (handler: NonNullable<Registration["handler"]>) => {
        entry.handler = handler;
        return handler;
      },
    };
    return chain;
  },
}));
vi.mock("@/integrations/supabase/client.server", () => ({
  get supabaseAdmin() {
    return state.client;
  },
}));
vi.mock("@/integrations/supabase/client", () => ({
  get supabase() {
    return state.forbidden();
  },
}));
vi.mock("@supabase/supabase-js", () => ({ createClient: state.forbidden }));

const registration = state.registrations[0];
const baseProjection =
  "id,title,price_php,monthly_php,down_payment_php,negotiable,price_hidden,registration_status,region,city,lat,lng,seller_type,boost_until,status,category_slug,view_count,attributes,user_id,vehicle_id,published_at,updated_at,listing_media(url,type)";
type Call = { method: string; args: unknown[] };
function wire() {
  const calls: Call[] = [];
  const chain: Record<string, unknown> = {};
  const record = (method: string, args: unknown[]) => {
    calls.push({ method, args });
    return chain;
  };
  for (const method of [
    "select",
    "in",
    "eq",
    "ilike",
    "gte",
    "lte",
    "contains",
    "order",
    "limit",
    "or",
  ])
    chain[method] = (...args: unknown[]) => record(method, args);
  chain.then = (resolve: (value: unknown) => unknown, reject: (reason: unknown) => unknown) =>
    Promise.resolve({ data: [], error: null }).then(resolve, reject);
  state.client = {
    from: (table: string) => (table === "listings" ? record("from", [table]) : state.forbidden()),
    auth: new Proxy({}, { get: () => state.forbidden() }),
    storage: { from: state.forbidden },
    rpc: state.forbidden,
    channel: state.forbidden,
  };
  for (const method of ["insert", "update", "upsert", "delete", "rpc"])
    chain[method] = state.forbidden;
  return calls;
}
function expected(category: string, predicates: Call[] = []): Call[] {
  return [
    { method: "from", args: ["listings"] },
    { method: "select", args: [baseProjection] },
    { method: "in", args: ["status", ["active", "pending_sale"]] },
    { method: "eq", args: ["category_slug", category] },
    ...predicates,
    { method: "order", args: ["boost_until", { ascending: false, nullsFirst: false }] },
    { method: "order", args: ["published_at", { ascending: false, nullsFirst: false }] },
    { method: "limit", args: [60] },
  ];
}
const run = (input: unknown) =>
  registration.handler!({ data: registration.validator(input) }) as Promise<BrowseListingsResult>;
beforeEach(() => {
  vi.clearAllMocks();
  state.client = null;
  vi.stubGlobal("fetch", state.forbidden);
});
afterEach(() => {
  expect(state.forbidden).not.toHaveBeenCalled();
  vi.unstubAllGlobals();
});

describe("additive canonical equipment browse filters, synthetic existing reader transport", () => {
  it("retains the single existing POST registration and no-filter SDK vector", async () => {
    expect(state.registrations).toHaveLength(1);
    expect(registration.method).toBe("POST");
    expect(registration.handler).toBe(getBrowseListings);
    const calls = wire();
    expect(await run({ category: "equipment" })).toEqual({ items: [], userIds: [] });
    expect(calls).toEqual(expected("equipment"));
  });

  it("binds two independent canonical maxima, exact brand, fuel and match-all JSON attachment names", async () => {
    const calls = wire();
    await run({
      category: "equipment",
      capacity_tonnes_max: " 0 ",
      operating_hours_max: "1200.5",
      equipment_brand: "Caterpillar",
      attachments: ["Bucket", "Fork"],
      fuel: "diesel",
    });
    expect(calls).toEqual(
      expected("equipment", [
        { method: "eq", args: ["attributes->>fuel", "diesel"] },
        { method: "gte", args: ["attributes->capacity_tonnes", 0] },
        { method: "lte", args: ["attributes->capacity_tonnes", 0] },
        { method: "gte", args: ["attributes->operating_hours", 0] },
        { method: "lte", args: ["attributes->operating_hours", 1200.5] },
        { method: "eq", args: ["attributes->>brand", "Caterpillar"] },
        { method: "contains", args: ["attributes", { attachments: ["Bucket", "Fork"] }] },
      ]),
    );
  });

  it("preserves every selected legacy equipment predicate and its original ordering", async () => {
    const calls = wire();
    await run({
      category: "equipment",
      brand: "CAT",
      hours_min: 5,
      hours_max: 20,
      weight_min: 1,
      weight_max: 30,
      attachment_type: "bucket,fork",
    });
    expect(calls).toEqual(
      expected("equipment", [
        { method: "ilike", args: ["attributes->>brand", "%CAT%"] },
        { method: "gte", args: ["attributes->>hours::numeric", 5] },
        { method: "lte", args: ["attributes->>hours::numeric", 20] },
        { method: "gte", args: ["attributes->>operating_weight_tons::numeric", 1] },
        { method: "lte", args: ["attributes->>operating_weight_tons::numeric", 30] },
        { method: "ilike", args: ["attributes->>attachment_type", "%bucket,fork%"] },
      ]),
    );
  });

  it("does not reinterpret, split or override legacy values when canonical fields coexist", async () => {
    const calls = wire();
    await run({
      category: "equipment",
      hours_min: 1,
      hours_max: 2,
      attachment_type: "bucket,fork",
      capacity_tonnes_max: 3,
      operating_hours_max: 4,
      attachments: ["Bucket", "Fork"],
    });
    const numeric = calls.filter((call) => call.method === "gte" || call.method === "lte");
    expect(numeric).toEqual([
      { method: "gte", args: ["attributes->>hours::numeric", 1] },
      { method: "lte", args: ["attributes->>hours::numeric", 2] },
      { method: "gte", args: ["attributes->capacity_tonnes", 0] },
      { method: "lte", args: ["attributes->capacity_tonnes", 3] },
      { method: "gte", args: ["attributes->operating_hours", 0] },
      { method: "lte", args: ["attributes->operating_hours", 4] },
    ]);
    expect(calls).toContainEqual({
      method: "ilike",
      args: ["attributes->>attachment_type", "%bucket,fork%"],
    });
    expect(calls.filter((call) => call.method === "contains")).toEqual([
      { method: "contains", args: ["attributes", { attachments: ["Bucket", "Fork"] }] },
    ]);
  });

  it("leaves non-equipment SDK vectors unchanged even when canonical-only fields are supplied", async () => {
    const calls = wire();
    await run({
      category: "car",
      capacity_tonnes_max: 0,
      operating_hours_max: 0,
      equipment_brand: "Caterpillar",
      attachments: ["Bucket"],
    });
    expect(calls).toEqual(expected("car"));
  });

  it("reapplies canonical predicates to the existing bounded keyword fallback", async () => {
    const calls = wire();
    await run({
      category: "equipment",
      q: "excavator",
      capacity_tonnes_max: 5,
      attachments: ["Hammer"],
    });
    expect(calls.filter((call) => call.method === "from")).toHaveLength(2);
    expect(calls.filter((call) => call.method === "lte")).toEqual([
      { method: "lte", args: ["attributes->capacity_tonnes", 5] },
      { method: "lte", args: ["attributes->capacity_tonnes", 5] },
    ]);
    expect(calls.filter((call) => call.method === "gte")).toEqual([
      { method: "gte", args: ["attributes->capacity_tonnes", 0] },
      { method: "gte", args: ["attributes->capacity_tonnes", 0] },
    ]);
    expect(calls.filter((call) => call.method === "contains")).toEqual([
      { method: "contains", args: ["attributes", { attachments: ["Hammer"] }] },
      { method: "contains", args: ["attributes", { attachments: ["Hammer"] }] },
    ]);
    expect(calls.filter((call) => call.method === "limit")).toEqual([
      { method: "limit", args: [60] },
      { method: "limit", args: [200] },
    ]);
  });

  it("omits blank new controls and empty attachment selections but preserves numeric zero", async () => {
    const calls = wire();
    await run({
      category: "equipment",
      capacity_tonnes_max: " ",
      operating_hours_max: "",
      equipment_brand: " ",
      attachments: [],
    });
    expect(calls).toEqual(expected("equipment"));
    expect(
      registration.validator({
        category: "equipment",
        capacity_tonnes_max: 0,
        operating_hours_max: "0",
      }),
    ).toMatchObject({ capacity_tonnes_max: 0, operating_hours_max: 0 });
  });

  it.each(["capacity_tonnes_max", "operating_hours_max"])(
    "rejects malformed/nonfinite/negative %s before dispatch",
    (field) => {
      const calls = wire();
      for (const value of [
        -1,
        NaN,
        Infinity,
        -Infinity,
        null,
        true,
        [],
        {},
        "-1",
        "Infinity",
        "1e9999",
        "0x10",
        "not a number",
      ])
        expect(() => registration.validator({ category: "equipment", [field]: value })).toThrow();
      expect(calls).toEqual([]);
    },
  );

  it("accepts finite nonnegative decimal maxima without converting units or mutating input", () => {
    const input = Object.freeze({
      category: "equipment",
      capacity_tonnes_max: " 2.5 ",
      operating_hours_max: "1.2e3",
    });
    expect(registration.validator(input)).toEqual({
      category: "equipment",
      capacity_tonnes_max: 2.5,
      operating_hours_max: 1200,
    });
    expect(input).toEqual({
      category: "equipment",
      capacity_tonnes_max: " 2.5 ",
      operating_hours_max: "1.2e3",
    });
  });

  it("preserves exact catalog names/order and bounds optional selected arrays at 200 distinct items", () => {
    const attachments = Object.freeze(["Bucket", "Fork & clamp"]);
    const parsed = registration.validator({
      category: "equipment",
      equipment_brand: "JCB",
      attachments,
    }) as { attachments: string[] };
    expect(parsed.attachments).toEqual(attachments);
    expect(parsed.attachments).not.toBe(attachments);
    const maximum = Array.from({ length: 200 }, (_, index) => `Attachment ${index}`);
    expect(registration.validator({ category: "equipment", attachments: maximum })).toMatchObject({
      attachments: maximum,
    });
    expect(() =>
      registration.validator({ category: "equipment", attachments: [...maximum, "Extra"] }),
    ).toThrow();
  });

  it("rejects malformed catalog names, nonarrays and case-folded duplicates without catalog/admin lookup", () => {
    const calls = wire();
    for (const equipment_brand of [null, 1, " Caterpillar", "Caterpillar ", "x".repeat(101)])
      expect(() => registration.validator({ category: "equipment", equipment_brand })).toThrow();
    for (const attachments of [
      "Bucket,Fork",
      null,
      [""],
      [" "],
      [" Bucket"],
      ["Fork "],
      [1],
      ["Bucket", "bucket"],
      ["x".repeat(101)],
    ])
      expect(() => registration.validator({ category: "equipment", attachments })).toThrow();
    expect(calls).toEqual([]);
  });

  it("uses numeric JSONB intervals and match-all attachments in an isolated in-memory fixture", async () => {
    const db = new PGlite(); // No URL/datadir, hosted schema, native Auth or PostgREST transport.
    try {
      await db.exec(
        "CREATE TABLE equipment_filter_fixture (field text, id text, attributes jsonb)",
      );
      for (const field of ["capacity_tonnes", "operating_hours"]) {
        const rows: Array<{ id: string; attributes: Record<string, unknown> }> = [
          ...[
            ["zero", 0],
            ["decimal", 2.5],
            ["ten", 10],
            ["hundred", 100],
            ["negative", -1],
            ["null", null],
            ["string-zero", "0"],
            ["string-ten", "10"],
            ["false", false],
            ["true", true],
            ["array", []],
            ["object", {}],
          ].map(([id, value]) => ({
            id: id as string,
            attributes: { [field]: value, attachments: ["Bucket", "Fork"] },
          })),
          { id: "missing", attributes: { attachments: ["Bucket", "Fork"] } },
          { id: "only-bucket", attributes: { [field]: 2.5, attachments: ["Bucket"] } },
          { id: "missing-attachments", attributes: { [field]: 2.5 } },
          {
            id: "reordered",
            attributes: { [field]: 2.5, attachments: ["Hammer", "Fork", "Bucket"] },
          },
          { id: "legacy-only", attributes: { hours: 2.5, attachment_type: "Bucket,Fork" } },
        ];
        for (const item of rows)
          await db.query("INSERT INTO equipment_filter_fixture VALUES ($1,$2,$3::jsonb)", [
            field,
            item.id,
            JSON.stringify(item.attributes),
          ]);
        const selected = async (maximum: number) =>
          (
            await db.query<{ id: string }>(
              "SELECT id FROM equipment_filter_fixture WHERE field=$1 AND attributes->$2 >= $3::jsonb AND attributes->$2 <= $4::jsonb AND attributes @> $5::jsonb ORDER BY id",
              [
                field,
                field,
                "0",
                JSON.stringify(maximum),
                JSON.stringify({ attachments: ["Bucket", "Fork"] }),
              ],
            )
          ).rows.map(({ id }) => id);
        expect(await selected(0)).toEqual(["zero"]);
        expect(await selected(10)).toEqual(["decimal", "reordered", "ten", "zero"]);
        expect(await selected(100)).toEqual(["decimal", "hundred", "reordered", "ten", "zero"]);
      }
    } finally {
      await db.close();
    }
  });
});
