import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  getComparisonListings,
  getComparisonMarket,
  type ComparisonListingsResult,
  type ComparisonMarketResult,
} from "./listing-comparison.functions";

type Handler = (options: unknown) => Promise<unknown>;
type Registration = {
  method: string;
  middleware: unknown[];
  validator: (value: unknown) => unknown;
  handler: Handler | null;
};
const state = vi.hoisted(() => ({
  registrations: [] as Registration[],
  createClient: vi.fn<(...args: unknown[]) => unknown>(),
  forbidden: vi.fn(() => {
    throw new Error("Real SDK/Auth/admin/provider/Storage/write I/O is forbidden.");
  }),
  fetch: vi.fn(() => {
    throw new Error("Fetch is forbidden.");
  }),
}));
vi.mock("@tanstack/react-start", () => ({
  createServerFn: ({ method }: { method: string }) => {
    const entry: Registration = {
      method,
      middleware: [],
      validator: (value) => value,
      handler: null,
    };
    state.registrations.push(entry);
    const chain = {
      middleware: (values: unknown[]) => {
        entry.middleware = values;
        return chain;
      },
      inputValidator: (validator: (value: unknown) => unknown) => {
        entry.validator = validator;
        return chain;
      },
      handler: (handler: Handler) => {
        entry.handler = handler;
        return handler;
      },
    };
    return chain;
  },
}));
vi.mock("@supabase/supabase-js", () => ({
  createClient: (...args: unknown[]) => state.createClient(...args),
}));
vi.mock("@/integrations/supabase/auth-middleware", () => ({
  requireSupabaseAuth: state.forbidden,
}));
vi.mock("@/integrations/supabase/client", () => ({
  get supabase() {
    return state.forbidden();
  },
}));
vi.mock("@/integrations/supabase/client.server", () => ({
  get supabaseAdmin() {
    return state.forbidden();
  },
}));
vi.mock("ai", () => ({ generateText: state.forbidden }));
vi.mock("@ai-sdk/openai-compatible", () => ({ createOpenAICompatible: state.forbidden }));

const url = "https://wjxaajgvddtrxxtocxen.supabase.co";
const key = "sb_publishable_SYNTHETIC_COMPARISON_TEST_ONLY";
const listingError = "Comparison listings could not be loaded.";
const marketError = "Comparison market information could not be loaded.";
const listings = state.registrations[0];
const market = state.registrations[1];
const id = (n = 1) => `a1000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
// Independent expected projection/category contract, not imported from the implementation.
const categoryFields = [
  ["body_type", "car"],
  ["drivetrain", "car"],
  ["mileage_km", "car"],
  ["moto_type", "motorcycle"],
  ["engine_cc", "motorcycle"],
  ["moto_condition", "motorcycle"],
  ["equipment_type", "equipment"],
  ["brand", "equipment"],
  ["capacity_tonnes", "equipment"],
  ["operating_hours", "equipment"],
  ["attachments", "equipment"],
  ["hours", "equipment"],
  ["operating_weight_tons", "equipment"],
  ["attachment_type", "equipment"],
  ["rental_or_sale", "equipment"],
  ["with_operator", "equipment"],
  ["boat_type", "boat"],
  ["hull_material", "boat"],
  ["boat_engine_type", "boat"],
  ["length_ft", "boat"],
  ["boat_usage", "boat"],
  ["trailer_included", "boat"],
  ["airworthiness", "airplane"],
  ["maintenance_logs", "airplane"],
  ["engine_hours", "airplane"],
  ["airport_code", "airplane"],
  ["aircraft_seller", "airplane"],
  ["inspection_required", "airplane"],
] as const;
const categoryDefaults = {
  body_type: null,
  drivetrain: null,
  mileage_km: null,
  moto_type: null,
  engine_cc: null,
  moto_condition: null,
  equipment_type: null,
  brand: null,
  capacity_tonnes: null,
  operating_hours: null,
  attachments: null,
  hours: null,
  operating_weight_tons: null,
  attachment_type: null,
  rental_or_sale: null,
  with_operator: null,
  boat_type: null,
  hull_material: null,
  boat_engine_type: null,
  length_ft: null,
  boat_usage: null,
  trailer_included: null,
  airworthiness: null,
  maintenance_logs: null,
  engine_hours: null,
  airport_code: null,
  aircraft_seller: null,
  inspection_required: null,
};
const categoryProjection = categoryFields
  .map(([field]) =>
    field === "attachments"
      ? "attachments:attributes->attachments"
      : `${field}:attributes->>${field}`,
  )
  .join(",");
const projection =
  "id,title,category_slug,status,price_php,monthly_php,down_payment_php,price_hidden,negotiable,region,city,lat,lng,seller_type," +
  "make:attributes->>make,model:attributes->>model,year:attributes->>year,engine:attributes->>engine," +
  "transmission:attributes->>transmission,fuel:attributes->>fuel,part_type:attributes->>part_type," +
  "part_brand:attributes->>part_brand,oem_aftermarket:attributes->>oem_aftermarket," +
  categoryProjection +
  ",listing_media(url,type,sort_order)";
const marketProjection =
  "id,category_slug,status,price_hidden,price_php,monthly_php,down_payment_php,region,city," +
  "make:attributes->>make,model:attributes->>model,year:attributes->>year";
function row(n = 1) {
  return {
    id: id(n),
    title: `Synthetic listing ${n}`,
    category_slug: "car",
    status: "active",
    price_php: 100000,
    monthly_php: 12000,
    down_payment_php: 20000,
    price_hidden: false,
    negotiable: true,
    region: "Synthetic region",
    city: "Synthetic city",
    lat: 14.5,
    lng: 121,
    seller_type: "private",
    make: "Synthetic make",
    model: "Synthetic model",
    year: "2020",
    engine: "1.5",
    transmission: "Automatic",
    fuel: "Gasoline",
    part_type: null,
    part_brand: null,
    oem_aftermarket: null,
    ...categoryDefaults,
    listing_media: [{ url: "https://comparison.invalid/photo.jpg", type: "photo", sort_order: 0 }],
  };
}
function marketRow(n = 1) {
  return {
    id: id(n),
    category_slug: "car",
    status: "active",
    price_hidden: false,
    price_php: 100000 + n,
    monthly_php: 12000 + n,
    down_payment_php: 20000 + n,
    region: "Synthetic region",
    city: "Synthetic city",
    make: "Synthetic make",
    model: "Synthetic model",
    year: "2020",
  };
}
const marketRows = (count: number) => Array.from({ length: count }, (_, n) => marketRow(n + 1));
const response = (data: unknown, count?: unknown, error: unknown = null) => ({
  data,
  error,
  count,
});
type Call = { method: string; args: unknown[] };
function fixture(outcome: unknown, throwAt?: string) {
  const calls: Call[] = [];
  const chain: Record<string, unknown> = {};
  const record = (method: string, args: unknown[]) => {
    calls.push({ method, args });
    if (method === throwAt) throw new Error("PRIVATE BUILDER");
    return chain;
  };
  for (const method of ["select", "in", "eq", "gt", "order", "limit"])
    chain[method] = (...args: unknown[]) => record(method, args);
  for (const method of ["insert", "update", "upsert", "delete", "rpc"])
    chain[method] = state.forbidden;
  chain.then = (yes: (value: unknown) => unknown, no: (reason: unknown) => unknown) =>
    Promise.resolve(outcome).then(yes, no);
  const client = {
    from: (table: string) => {
      if (table !== "listings") return state.forbidden();
      return record("from", [table]);
    },
    auth: new Proxy({}, { get: () => state.forbidden() }),
    storage: { from: state.forbidden },
    rpc: state.forbidden,
    channel: state.forbidden,
  };
  return { client, calls };
}
function wire(outcome: unknown, throwAt?: string) {
  const transport = fixture(outcome, throwAt);
  state.createClient.mockReturnValue(transport.client);
  return transport;
}
const runListings = (input: unknown = { ids: [id()] }) =>
  listings.handler!({ data: listings.validator(input) }) as Promise<ComparisonListingsResult>;
const runMarket = (input: unknown = { category: "car", priceKind: "asking" }) =>
  market.handler!({ data: market.validator(input) }) as Promise<ComparisonMarketResult>;
async function generic(promise: Promise<unknown>, message: string) {
  let failure: unknown;
  try {
    await promise;
  } catch (error) {
    failure = error;
  }
  expect(failure).toBeInstanceOf(Error);
  expect((failure as Error).message).toBe(message);
  return failure;
}
beforeEach(() => {
  vi.clearAllMocks();
  state.createClient.mockReset();
  vi.stubEnv("SUPABASE_URL", url);
  vi.stubEnv("SUPABASE_PUBLISHABLE_KEY", key);
  vi.stubGlobal("fetch", state.fetch);
});
afterEach(() => {
  expect(state.forbidden).not.toHaveBeenCalled();
  expect(state.fetch).not.toHaveBeenCalled();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("anonymous comparison listing and market server reads (synthetic SDK transport)", () => {
  it("registers only two public GET handlers and accepts exactly one through four distinct UUIDs", () => {
    expect(state.registrations).toHaveLength(2);
    expect(state.registrations.map((entry) => entry.method)).toEqual(["GET", "GET"]);
    expect(listings.middleware).toEqual([]);
    expect(market.middleware).toEqual([]);
    expect(listings.handler).toBe(getComparisonListings);
    expect(market.handler).toBe(getComparisonMarket);
    for (let count = 1; count <= 4; count++) {
      const ids = Array.from({ length: count }, (_, n) => id(n + 1));
      expect(listings.validator({ ids, ignored: true })).toEqual({ ids });
    }
    expect(state.createClient).not.toHaveBeenCalled();
  });
  it.each(
    [[], [id(1), id(2), id(3), id(4), id(5)], ["not-a-uuid"], [id(), id().toUpperCase()]].map(
      (ids) => ({ ids }),
    ),
  )("rejects invalid comparison ID set %# before client construction", ({ ids }) => {
    expect(() => listings.validator({ ids })).toThrow();
    expect(state.createClient).not.toHaveBeenCalled();
  });
  it("constructs only the fixed anonymous client and uses the exact public projection/query/DTO", async () => {
    const source = Object.freeze(row());
    const transport = wire(response(Object.freeze([source])));
    const result = await runListings();
    expect(state.createClient).toHaveBeenCalledWith(url, key, {
      auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    });
    expect(state.createClient).toHaveBeenCalledTimes(1);
    expect(transport.calls).toEqual([
      { method: "from", args: ["listings"] },
      { method: "select", args: [projection] },
      { method: "in", args: ["id", [id()]] },
      { method: "in", args: ["status", ["active", "pending_sale"]] },
      { method: "eq", args: ["listing_media.type", "photo"] },
      {
        method: "order",
        args: ["sort_order", { referencedTable: "listing_media", ascending: true }],
      },
      { method: "limit", args: [1, { referencedTable: "listing_media" }] },
      { method: "limit", args: [4] },
    ]);
    expect(projection).not.toContain("*");
    expect(projection.split(",")).not.toContain("attributes");
    expect(result).toEqual({
      listings: [
        {
          id: id(),
          title: "Synthetic listing 1",
          categorySlug: "car",
          status: "active",
          pricing: {
            hidden: false,
            askingPhp: 100000,
            monthlyPhp: 12000,
            downPaymentPhp: 20000,
            negotiable: true,
          },
          location: { region: "Synthetic region", city: "Synthetic city", lat: 14.5, lng: 121 },
          specs: {
            make: "Synthetic make",
            model: "Synthetic model",
            year: "2020",
            engine: "1.5",
            transmission: "Automatic",
            fuel: "Gasoline",
            partType: null,
            partBrand: null,
            oemAftermarket: null,
          },
          categorySpecs: { ...categoryDefaults },
          coverUrl: "https://comparison.invalid/photo.jpg",
          seller: { type: "private", verification: "unavailable", tier: "unavailable" },
        },
      ],
      unavailableIds: [],
    });
    expect(result.listings[0]).not.toBe(source);
  });
  it("preserves requested case-folded order and reports unavailable IDs without an existence reason", async () => {
    wire(response([{ ...row(2), status: "pending_sale" }, row(1)]));
    const result = await runListings({ ids: [id(1).toUpperCase(), id(3), id(2)] });
    expect(result.listings.map((value) => value.id)).toEqual([id(1), id(2)]);
    expect(result.unavailableIds).toEqual([id(3)]);
    expect(Object.keys(result)).toEqual(["listings", "unavailableIds"]);
  });
  it("redacts all three prices for a hidden-price listing without changing visible-price rows", async () => {
    wire(response([{ ...row(1), price_hidden: true }, row(2)]));
    const result = await runListings({ ids: [id(1), id(2)] });
    expect(result.listings[0].pricing).toEqual({
      hidden: true,
      askingPhp: null,
      monthlyPhp: null,
      downPaymentPhp: null,
      negotiable: true,
    });
    expect(result.listings[1].pricing.askingPhp).toBe(100000);
  });
  it("snapshots only the spec whitelist once and never reads or returns raw/private extras", async () => {
    const source = row();
    let makeReads = 0;
    Object.defineProperty(source, "make", {
      get: () => {
        makeReads++;
        return "SNAPSHOT MAKE";
      },
    });
    for (const name of ["attributes", "user_id", "private_notes", "email"])
      Object.defineProperty(source, name, {
        get: () => {
          throw new Error("PRIVATE EXTRA MUST NOT BE READ");
        },
      });
    wire(response([source]));
    const result = await runListings();
    expect(makeReads).toBe(1);
    expect(result.listings[0].specs.make).toBe("SNAPSHOT MAKE");
    expect(Object.keys(result.listings[0].specs)).toEqual([
      "make",
      "model",
      "year",
      "engine",
      "transmission",
      "fuel",
      "partType",
      "partBrand",
      "oemAftermarket",
    ]);
    for (const name of ["attributes", "user_id", "private_notes", "email"])
      expect(Object.hasOwn(result.listings[0], name)).toBe(false);
  });
  it.each([
    "unexpected ID",
    "duplicate ID",
    "missing own field",
    "ineligible status",
    "invalid cover",
  ])("rejects malformed listing rows: %s", async (mode) => {
    let data: unknown[] = [row()];
    if (mode === "unexpected ID") data = [row(999)];
    if (mode === "duplicate ID") data = [row(), row()];
    if (mode === "missing own field") data = [Object.create(row())];
    if (mode === "ineligible status") data = [{ ...row(), status: "draft" }];
    if (mode === "invalid cover")
      data = [
        { ...row(), listing_media: [{ url: "javascript:private", type: "photo", sort_order: 0 }] },
      ];
    wire(response(data));
    await generic(
      runListings({ ids: mode === "duplicate ID" ? [id(1), id(2)] : [id()] }),
      listingError,
    );
  });
  it.each(["nonarray", "provider", "transport", "builder"])(
    "sanitizes listing %s failure without partial success/retry",
    async (mode) => {
      const privateError = new Error("PRIVATE LISTING FAILURE");
      const outcome =
        mode === "transport"
          ? Promise.reject(privateError)
          : response(
              mode === "nonarray" ? null : [row()],
              undefined,
              mode === "provider" ? privateError : null,
            );
      const transport = wire(outcome, mode === "builder" ? "select" : undefined);
      expect(await generic(runListings(), listingError)).not.toBe(privateError);
      expect(state.createClient).toHaveBeenCalledTimes(1);
      expect(transport.calls.filter((call) => call.method === "from")).toHaveLength(1);
    },
  );
  it.each(["wrong project", "nonpublishable key"])(
    "rejects synthetic %s configuration before client construction",
    async (mode) => {
      if (mode === "wrong project") vi.stubEnv("SUPABASE_URL", "https://comparison.invalid");
      else vi.stubEnv("SUPABASE_PUBLISHABLE_KEY", "synthetic_legacy_key");
      await generic(runListings(), listingError);
      expect(state.createClient).not.toHaveBeenCalled();
    },
  );
  it("builds fresh anonymous requests/results rather than returning shared provider DTOs", async () => {
    const source = Object.freeze(row());
    const firstTransport = fixture(response([source]));
    const secondTransport = fixture(response([source]));
    state.createClient
      .mockReturnValueOnce(firstTransport.client)
      .mockReturnValueOnce(secondTransport.client);
    const first = await runListings();
    first.listings[0].specs.make = "LOCAL MUTATION";
    first.listings[0].categorySpecs.body_type = "LOCAL CATEGORY MUTATION";
    first.listings[0].pricing.askingPhp = 1;
    const second = await runListings();
    expect(state.createClient).toHaveBeenCalledTimes(2);
    expect(second.listings[0].specs.make).toBe("Synthetic make");
    expect(second.listings[0].categorySpecs.body_type).toBeNull();
    expect(second.listings[0].pricing.askingPhp).toBe(100000);
    expect(first.listings[0]).not.toBe(second.listings[0]);
    expect(first.listings[0].specs).not.toBe(second.listings[0].specs);
    expect(first.listings[0].categorySpecs).not.toBe(second.listings[0].categorySpecs);
  });
  it("selects exactly the additional 28 technical aliases, including one JSON array, without raw/private fields", async () => {
    const transport = wire(response([row()]));
    const result = await runListings();
    const selected = transport.calls.find((call) => call.method === "select")?.args[0];
    expect(selected).toBe(projection);
    expect(categoryFields).toHaveLength(28);
    expect(new Set(categoryFields.map(([field]) => field)).size).toBe(28);
    expect(Object.keys(result.listings[0].categorySpecs)).toEqual(
      categoryFields.map(([field]) => field),
    );
    expect(typeof selected).toBe("string");
    const aliases = (selected as string)
      .split(",")
      .filter((part) => part.includes(":attributes->"));
    expect(aliases).toHaveLength(37); // Original nine plus these 28 additive fields.
    for (const [field] of categoryFields)
      expect(
        aliases.filter(
          (part) =>
            part ===
            (field === "attachments"
              ? "attachments:attributes->attachments"
              : `${field}:attributes->>${field}`),
        ),
      ).toHaveLength(1);
    for (const forbidden of [
      "*",
      "user_id",
      "vehicle_id",
      "vin",
      "plate",
      "serial",
      "email",
      "phone",
      "contact",
      "private",
      "document",
      "profile",
      "subscription",
      "verification",
      "trust",
    ])
      expect(selected).not.toContain(forbidden);
  });
  it("keeps only each exact supported category's values while returning all 28 own nullable keys", async () => {
    for (const category of ["car", "motorcycle", "equipment", "boat", "airplane", "parts", "Car"]) {
      const source: Record<string, unknown> = { ...row(), category_slug: category };
      for (const [field] of categoryFields)
        source[field] =
          field === "attachments" ? ["Bucket", "Fork"] : `  ${field} synthetic value  `;
      Object.freeze(source);
      wire(response([source]));
      const result = await runListings();
      const values = result.listings[0].categorySpecs;
      expect(values).toEqual(
        Object.fromEntries(
          categoryFields.map(([field, allowed]) => [
            field,
            category === allowed
              ? field === "attachments"
                ? "Bucket, Fork"
                : `  ${field} synthetic value  `
              : null,
          ]),
        ),
      );
      expect(Object.keys(values)).toEqual(categoryFields.map(([field]) => field));
      for (const [field] of categoryFields) expect(Object.hasOwn(values, field)).toBe(true);
      expect(result.listings[0].specs.make).toBe("Synthetic make");
      expect(source.body_type).toBe("  body_type synthetic value  ");
    }
  });
  it("requires every selected technical alias to be own, including unsupported categories", async () => {
    let previous: unknown;
    for (const [field] of categoryFields) {
      for (const inherited of [false, true]) {
        const source: Record<string, unknown> = { ...row(), category_slug: "parts" };
        delete source[field];
        if (inherited) Object.setPrototypeOf(source, { [field]: "INHERITED MUST NOT COUNT" });
        wire(response([source]));
        const failure = await generic(runListings(), listingError);
        expect(failure).not.toBe(previous);
        previous = failure;
      }
    }
  });
  it("validates all 28 aliases, including the nullable JSON array, before unsupported-category redaction", async () => {
    for (const [field] of categoryFields) {
      wire(response([{ ...row(), category_slug: "parts", [field]: 123 }]));
      await generic(runListings(), listingError);
    }
    for (const value of [undefined, true, false, [], {}, 0]) {
      wire(response([{ ...row(), body_type: value }]));
      await generic(runListings(), listingError);
    }
  });
  it("snapshots each admitted technical alias exactly once and never reads private extras", async () => {
    const source: Record<string, unknown> = { ...row() };
    const reads = new Map<string, number>();
    for (const [field] of categoryFields)
      Object.defineProperty(source, field, {
        enumerable: true,
        get: () => {
          reads.set(field, (reads.get(field) ?? 0) + 1);
          return field === "attachments" ? ["Bucket", "Fork"] : `${field} snapshot`;
        },
      });
    for (const field of [
      "attributes",
      "user_id",
      "vehicle_id",
      "vin",
      "plate_number",
      "serial_number",
      "email",
      "phone",
      "private_notes",
      "documents",
      "profiles",
      "subscriptions",
      "seller_verified",
      "registration_status",
    ])
      Object.defineProperty(source, field, {
        get: () => {
          throw new Error("PRIVATE EXTRA MUST NOT BE READ");
        },
      });
    Object.freeze(source);
    wire(response([source]));
    const result = await runListings();
    expect([...reads.entries()]).toEqual(categoryFields.map(([field]) => [field, 1]));
    expect(result.listings[0].categorySpecs.body_type).toBe("body_type snapshot");
    expect(result.listings[0].categorySpecs.boat_type).toBeNull();
    expect(Object.keys(result.listings[0])).toEqual([
      "id",
      "title",
      "categorySlug",
      "status",
      "pricing",
      "location",
      "specs",
      "categorySpecs",
      "coverUrl",
      "seller",
    ]);
  });
  it("rejects a throwing selected alias for the whole response with a fresh generic error", async () => {
    const privateFailure = new Error("PRIVATE TECHNICAL ALIAS FAILURE");
    const bad: Record<string, unknown> = { ...row(2), category_slug: "parts" };
    Object.defineProperty(bad, "body_type", {
      get: () => {
        throw privateFailure;
      },
    });
    wire(response([row(1), bad]));
    const first = await generic(runListings({ ids: [id(1), id(2)] }), listingError);
    expect(first).not.toBe(privateFailure);
    wire(response([row(1), bad]));
    const second = await generic(runListings({ ids: [id(1), id(2)] }), listingError);
    expect(second).not.toBe(first);
    expect(second).not.toBe(privateFailure);
  });
  it("keeps canonical capacity/hours and multiple attachment names separate from unreconciled legacy values", async () => {
    const names = Object.freeze(["Bucket", "Fork", "Hammer"]);
    wire(
      response([
        {
          ...row(),
          category_slug: "equipment",
          capacity_tonnes: "2.5",
          operating_hours: "1200",
          attachments: names,
          hours: "1200 OLD UNKNOWN UNIT",
          attachment_type: "bucket, fork | hammer",
        },
      ]),
    );
    const result = await runListings();
    expect(result.listings[0].categorySpecs).toMatchObject({
      capacity_tonnes: "2.5",
      operating_hours: "1200",
      attachments: "Bucket, Fork, Hammer",
      hours: "1200 OLD UNKNOWN UNIT",
      attachment_type: "bucket, fork | hammer",
    });
    expect(names).toEqual(["Bucket", "Fork", "Hammer"]);
  });
  it("does not backfill canonical values by converting legacy capacity or splitting legacy attachment text", async () => {
    wire(
      response([
        { ...row(), category_slug: "equipment", hours: "1200", attachment_type: "Bucket,Fork" },
      ]),
    );
    expect((await runListings()).listings[0].categorySpecs).toMatchObject({
      capacity_tonnes: null,
      operating_hours: null,
      attachments: null,
      hours: "1200",
      attachment_type: "Bucket,Fork",
    });
  });
  it("accepts200 distinct selected attachment names without reordering, coercion or source mutation", async () => {
    const names = Object.freeze(Array.from({ length: 200 }, (_, n) => `Attachment ${n + 1}`));
    wire(
      response([
        {
          ...row(),
          category_slug: "equipment",
          capacity_tonnes: "0",
          operating_hours: "0",
          attachments: names,
        },
      ]),
    );
    expect((await runListings()).listings[0].categorySpecs).toMatchObject({
      capacity_tonnes: "0",
      operating_hours: "0",
      attachments: names.join(", "),
    });
    expect(names).toHaveLength(200);
    expect(names[0]).toBe("Attachment 1");
  });
  it.each([
    { name: "legacy string", value: "Bucket,Fork" },
    { name: "empty array", value: [] },
    { name: "exact duplicate", value: ["Bucket", "Bucket"] },
    { name: "case-folded duplicate", value: ["Bucket", "bucket"] },
    { name: "blank name", value: [""] },
    { name: "leading whitespace", value: [" Bucket"] },
    { name: "trailing whitespace", value: ["Fork "] },
    { name: "null name", value: [null] },
    { name: "numeric name", value: [1] },
    { name: "boolean name", value: [true] },
    { name: "object name", value: [{}] },
    { name: "oversized name", value: ["a".repeat(101)] },
    { name: "201 names", value: Array.from({ length: 201 }, (_, n) => `Name ${n}`) },
    { name: "sparse index", value: new Array(1) },
    {
      name: "inherited index",
      value: Object.setPrototypeOf(new Array(1), { 0: "Bucket", length: 1 }),
    },
  ])(
    "rejects malformed canonical attachments $name even before other-category redaction",
    async ({ value }) => {
      for (const category_slug of ["equipment", "parts"]) {
        wire(response([{ ...row(), category_slug, attachments: value }]));
        await generic(runListings(), listingError);
      }
    },
  );
  it.each([
    ["asking", "price_php", 100001],
    ["monthly", "monthly_php", 12001],
    ["down_payment", "down_payment_php", 20001],
  ] as const)("keeps %s market sampling isolated to %s", async (priceKind, field, price) => {
    const transport = wire(response([marketRow()], 37));
    const result = await runMarket({ category: "car", priceKind });
    expect(result).toEqual({ samplePricesPhp: [price], matchCount: 37, sampleLimit: 200 });
    expect(transport.calls).toEqual([
      { method: "from", args: ["listings"] },
      { method: "select", args: [marketProjection, { count: "exact" }] },
      { method: "eq", args: ["category_slug", "car"] },
      { method: "eq", args: ["status", "active"] },
      { method: "eq", args: ["price_hidden", false] },
      { method: "gt", args: [field, 0] },
      { method: "order", args: ["published_at", { ascending: false, nullsFirst: false }] },
      { method: "order", args: ["id", { ascending: true }] },
      { method: "limit", args: [200] },
    ]);
  });
  it("trims and binds each approved optional filter exactly and rejects mismatched returned filters", async () => {
    const input = {
      category: " car ",
      region: " Synthetic region ",
      city: " Synthetic city ",
      make: " Synthetic make ",
      model: " Synthetic model ",
      year: " 2020 ",
      priceKind: "asking",
    };
    const transport = wire(response([marketRow()], 1));
    await runMarket(input);
    expect(transport.calls.filter((call) => call.method === "eq")).toEqual([
      { method: "eq", args: ["category_slug", "car"] },
      { method: "eq", args: ["status", "active"] },
      { method: "eq", args: ["price_hidden", false] },
      { method: "eq", args: ["region", "Synthetic region"] },
      { method: "eq", args: ["city", "Synthetic city"] },
      { method: "eq", args: ["attributes->>make", "Synthetic make"] },
      { method: "eq", args: ["attributes->>model", "Synthetic model"] },
      { method: "eq", args: ["attributes->>year", "2020"] },
    ]);
    for (const field of ["region", "city", "make", "model", "year"]) {
      wire(response([{ ...marketRow(), [field]: "FOREIGN FILTER" }], 1));
      await generic(runMarket(input), marketError);
    }
  });
  it.each([
    { size: 0, count: 0, valid: true },
    { size: 200, count: 500, valid: true },
    { size: 1, count: 0, valid: false },
    { size: 1, count: 1.5, valid: false },
  ])("enforces exact-count/sample bounds %#", async ({ size, count, valid }) => {
    const data = Object.freeze(marketRows(size));
    wire(response(data, count));
    if (!valid) {
      await generic(runMarket(), marketError);
      return;
    }
    const result = await runMarket();
    expect(result).toEqual({
      samplePricesPhp: data.map((value) => value.price_php),
      matchCount: count,
      sampleLimit: 200,
    });
    expect(result.samplePricesPhp).not.toBe(data);
  });
  it.each(["nonarray", "over200", "duplicates", "missing count"])(
    "rejects malformed market response: %s",
    async (mode) => {
      const data =
        mode === "nonarray"
          ? null
          : mode === "over200"
            ? marketRows(201)
            : mode === "duplicates"
              ? [marketRow(), marketRow()]
              : [marketRow()];
      wire(response(data, mode === "missing count" ? null : Array.isArray(data) ? data.length : 0));
      await generic(runMarket(), marketError);
    },
  );
  it.each(["status", "hidden", "category"])(
    "rejects market rows violating %s eligibility",
    async (mode) => {
      const value = {
        ...marketRow(),
        ...(mode === "status"
          ? { status: "pending_sale" }
          : mode === "hidden"
            ? { price_hidden: true }
            : { category_slug: "parts" }),
      };
      wire(response([value], 1));
      await generic(runMarket(), marketError);
    },
  );
  it.each([0, Infinity])(
    "rejects nonpositive/nonfinite chosen market price %s",
    async (price_php) => {
      wire(response([{ ...marketRow(), price_php }], 1));
      await generic(runMarket(), marketError);
    },
  );
  it.each(["provider", "transport"])("sanitizes whole market %s failure", async (mode) => {
    const failure = new Error("PRIVATE MARKET FAILURE");
    wire(mode === "transport" ? Promise.reject(failure) : response([marketRow()], 1, failure));
    expect(await generic(runMarket(), marketError)).not.toBe(failure);
    expect(state.createClient).toHaveBeenCalledTimes(1);
  });
  it("rejects invalid market filter/kind inputs before client construction", () => {
    for (const input of [
      { category: " ", priceKind: "asking" },
      { category: "car", priceKind: "all" },
      { category: "car", year: " ", priceKind: "asking" },
      { category: "car", region: "x".repeat(101), priceKind: "asking" },
    ]) {
      expect(() => market.validator(input)).toThrow();
    }
    expect(state.createClient).not.toHaveBeenCalled();
  });
});
