import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getNetworkStockFacets, searchNetworkStock } from "./network-stock.functions";
import { getCanonicalCatalogMatches } from "./parts-network-operations.functions";

type Registration = { method: string; middleware: unknown[]; callable?: unknown };
const mocks = vi.hoisted(() => ({
  auth: { name: "synthetic-parts-auth" },
  registrations: [] as Registration[],
  createClient: vi.fn<(url: unknown, key: unknown, options: unknown) => unknown>(),
}));
vi.mock("@tanstack/react-start", () => ({
  createServerFn: ({ method }: { method: string }) => {
    let validate = (value: unknown): unknown => value;
    const registration: Registration = { method, middleware: [] };
    mocks.registrations.push(registration);
    const builder = {
      middleware: (middleware: unknown[]) => {
        registration.middleware = middleware;
        return builder;
      },
      inputValidator: (validator: (value: unknown) => unknown) => {
        validate = validator;
        return builder;
      },
      handler: (handler: (args: { data: unknown; context: unknown }) => unknown) => {
        const callable = async (args: { data?: unknown; context?: unknown } = {}) =>
          handler({ ...args, context: args.context ?? {}, data: validate(args.data) });
        registration.callable = callable;
        return callable;
      },
    };
    return builder;
  },
}));
vi.mock("@supabase/supabase-js", () => ({ createClient: mocks.createClient }));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: mocks.auth }));

type Step = [string, ...unknown[]];
type Fluent = {
  select: (...args: unknown[]) => Fluent;
  order: (...args: unknown[]) => Fluent;
  gt: (...args: unknown[]) => Fluent;
  or: (...args: unknown[]) => Fluent;
  eq: (...args: unknown[]) => Fluent;
  ilike: (...args: unknown[]) => Fluent;
  contains: (...args: unknown[]) => Fluent;
  gte: (...args: unknown[]) => Fluent;
  lte: (...args: unknown[]) => Fluent;
  range: (...args: unknown[]) => Fluent;
  limit: (...args: unknown[]) => Fluent;
  then: (
    resolve: (value: unknown) => unknown,
    reject?: (error: unknown) => unknown,
  ) => Promise<unknown>;
};
type HandlerCase = { name: string; fn: unknown; input: unknown; message: string; empty: unknown };
const cases: HandlerCase[] = [
  {
    name: "stock",
    fn: searchNetworkStock,
    input: {},
    message: "Network stock could not be loaded.",
    empty: { rows: [], nextOffset: null, total: 0 },
  },
  {
    name: "facets",
    fn: getNetworkStockFacets,
    input: undefined,
    message: "Filter options could not be loaded.",
    empty: { categories: [], brands: [], makes: [], provinces: [] },
  },
  {
    name: "catalogue",
    fn: getCanonicalCatalogMatches,
    input: {},
    message: "Canonical catalogue matches could not be loaded.",
    empty: [],
  },
];
const syntheticUrl = "https://synthetic.parts.invalid";
const syntheticKey = "synthetic-publishable-key";
const upstreamMessage = "UPSTREAM synthetic credential-free failure";
const stockMessage = cases[0].message;
const projection =
  "id,slug,title,category,manufacturer,manufacturer_part_number,product_type,warranty_months,compatible_makes,compatible_models,year_min,year_max,parts_product_numbers(number,number_type,active),parts_fitment(fitment_status,confidence,position,parts_vehicle_profiles(make,model,variant,year_min,year_max,engine_code,chassis_code,status))";

function response(data: unknown = [], count: unknown = 0) {
  return { data, count, error: null };
}
function setup(result: unknown = response()) {
  const state = {
    result,
    reject: undefined as unknown,
    throwAt: null as string | null,
    settlements: 0,
  };
  const steps: Step[] = [];
  const step = (method: string, ...args: unknown[]) => {
    steps.push([method, ...args]);
    if (state.throwAt === method) throw new Error(upstreamMessage);
    return query;
  };
  const query: Fluent = {
    select: (...args) => step("select", ...args),
    order: (...args) => step("order", ...args),
    gt: (...args) => step("gt", ...args),
    or: (...args) => step("or", ...args),
    eq: (...args) => step("eq", ...args),
    ilike: (...args) => step("ilike", ...args),
    contains: (...args) => step("contains", ...args),
    gte: (...args) => step("gte", ...args),
    lte: (...args) => step("lte", ...args),
    range: (...args) => step("range", ...args),
    limit: (...args) => step("limit", ...args),
    then: (resolve, reject) => {
      state.settlements++;
      return (
        state.reject === undefined ? Promise.resolve(state.result) : Promise.reject(state.reject)
      ).then(resolve, reject);
    },
  };
  const client = { from: vi.fn((table: string) => step("from", table)) };
  mocks.createClient.mockReturnValue(client);
  return { state, steps, client };
}
function call(fn: unknown, data: unknown) {
  return (fn as (args: { data: unknown; context: unknown }) => Promise<unknown>)({
    data,
    context: {},
  });
}
async function rejectsRead(promise: Promise<unknown>, message: string) {
  try {
    await promise;
  } catch (error) {
    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toBe(message);
    expect(String(error)).not.toContain(upstreamMessage);
    return;
  }
  throw new Error("Expected the selected synthetic Parts read to reject");
}
function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((yes) => {
    resolve = yes;
  });
  return { promise, resolve };
}
function stockRow(overrides: Record<string, unknown> = {}) {
  return {
    id: "synthetic-stock-a",
    name: "Synthetic public stock",
    lat: null,
    lng: null,
    fitment_profiles: null,
    ...overrides,
  };
}
function catalogRow(overrides: Record<string, unknown> = {}) {
  return {
    id: "synthetic-catalog-a",
    slug: "synthetic-catalog",
    title: "Synthetic catalogue",
    category: "Synthetic category",
    manufacturer: null,
    manufacturer_part_number: null,
    product_type: null,
    warranty_months: null,
    compatible_makes: null,
    compatible_models: null,
    year_min: null,
    year_max: null,
    parts_product_numbers: null,
    parts_fitment: null,
    ...overrides,
  };
}

beforeEach(() => {
  mocks.createClient.mockReset();
  vi.stubEnv("SUPABASE_URL", syntheticUrl);
  vi.stubEnv("SUPABASE_PUBLISHABLE_KEY", syntheticKey);
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

// Actual selected validators, handlers and existing post-processing execute.
// SDK/framework/Auth registration are synthetic; credentials are fixture-only.
// No real Auth/provider/RLS/API/DB, writer or row-schema guarantee is asserted.
describe("selected public Parts server read errors", () => {
  it("preserves the selected public methods without introducing Auth middleware", () => {
    for (const entry of cases) {
      const registration = mocks.registrations.find((item) => item.callable === entry.fn);
      expect(registration).toMatchObject({
        method: entry.name === "facets" ? "GET" : "POST",
        middleware: [],
      });
    }
  });

  for (const entry of cases) {
    describe(entry.name, () => {
      it("preserves a genuine empty response and exact anonymous public-client options", async () => {
        setup(response());
        await expect(call(entry.fn, entry.input)).resolves.toEqual(entry.empty);
        expect(mocks.createClient).toHaveBeenCalledExactlyOnceWith(syntheticUrl, syntheticKey, {
          auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
        });
      });

      it("sanitizes client-construction failures before any query is built", async () => {
        const flow = setup();
        mocks.createClient.mockImplementationOnce(() => {
          throw new Error(upstreamMessage);
        });
        await rejectsRead(call(entry.fn, entry.input), entry.message);
        expect(flow.client.from).not.toHaveBeenCalled();
      });

      it.each(["from", "select"])(
        "sanitizes a %s query-builder exception without transport settlement",
        async (method) => {
          const flow = setup();
          flow.state.throwAt = method;
          await rejectsRead(call(entry.fn, entry.input), entry.message);
          expect(flow.state.settlements).toBe(0);
        },
      );

      it("sanitizes rejected SDK transport failures", async () => {
        const flow = setup();
        flow.state.reject = new Error(upstreamMessage);
        await rejectsRead(call(entry.fn, entry.input), entry.message);
        expect(flow.state.settlements).toBe(1);
      });

      it("rejects provider errors even when a usable data array coexists with them", async () => {
        const rows =
          entry.name === "stock"
            ? [stockRow()]
            : entry.name === "facets"
              ? [{ category: "Synthetic option", compatible_makes: [] }]
              : [catalogRow()];
        setup({ data: rows, count: 1, error: { message: upstreamMessage } });
        await rejectsRead(call(entry.fn, entry.input), entry.message);
      });

      it.each([
        ["null", null],
        ["undefined", undefined],
        ["object", {}],
        ["string", "[]"],
      ])(
        "rejects %s top-level data instead of returning a healthy empty result",
        async (_label, data) => {
          setup({ data, count: 0, error: null });
          await rejectsRead(call(entry.fn, entry.input), entry.message);
        },
      );

      it.each([
        ["null", null],
        ["undefined", undefined],
      ])("sanitizes a %s result envelope", async (_label, envelope) => {
        const flow = setup();
        flow.state.result = envelope;
        await rejectsRead(call(entry.fn, entry.input), entry.message);
      });

      it("waits for deferred SDK settlement before returning its successful DTO", async () => {
        const pending = deferred<unknown>();
        const flow = setup(pending.promise);
        let settled = false;
        const result = call(entry.fn, entry.input).then((value) => {
          settled = true;
          return value;
        });
        await Promise.resolve();
        expect(flow.state.settlements).toBe(1);
        expect(settled).toBe(false);
        pending.resolve(response());
        await expect(result).resolves.toEqual(entry.empty);
        expect(settled).toBe(true);
      });
    });
  }

  describe("stock query and count compatibility", () => {
    it("preserves the exact default projection, availability predicate, order, page20 and DTO", async () => {
      const rows = [stockRow()];
      const flow = setup(response(rows, 21));
      await expect(call(searchNetworkStock, {})).resolves.toEqual({
        rows,
        total: 21,
        nextOffset: 20,
      });
      expect(flow.steps).toEqual([
        ["from", "network_stock"],
        ["select", "*", { count: "exact" }],
        ["order", "updated_at", { ascending: false }],
        ["gt", "available_qty", 0],
        ["range", 0, 19],
      ]);
    });

    it("preserves trimmed search/filter bindings, wildcard punctuation handling, explicit stock opt-out and offset paging", async () => {
      const rows = [stockRow()];
      const flow = setup(response(rows, 21));
      const like = "%syn  PN   %";
      await expect(
        call(searchNetworkStock, {
          query: "  syn,(PN)%_  ",
          province: "  Synthetic province  ",
          category: " Brakes ",
          brand: " Synthetic brand ",
          make: " Synthetic make ",
          model: " Synthetic model ",
          year: 2020,
          inStockOnly: false,
          limit: 7,
          offset: 14,
        }),
      ).resolves.toEqual({ rows, total: 21, nextOffset: 21 });
      expect(flow.steps).toEqual([
        ["from", "network_stock"],
        ["select", "*", { count: "exact" }],
        ["order", "updated_at", { ascending: false }],
        [
          "or",
          `name.ilike.${like},sku.ilike.${like},category.ilike.${like},brand.ilike.${like},manufacturer_part_number.ilike.${like},oem_part_number.ilike.${like},catalog_part_number.ilike.${like},catalog_manufacturer.ilike.${like}`,
        ],
        ["eq", "province", "Synthetic province"],
        ["ilike", "category", "Brakes"],
        ["ilike", "brand", "Synthetic brand"],
        ["contains", "compatible_makes", ["Synthetic make"]],
        ["contains", "compatible_models", ["Synthetic model"]],
        ["or", "year_min.is.null,year_min.lte.2020"],
        ["or", "year_max.is.null,year_max.gte.2020"],
        ["range", 14, 20],
      ]);
    });

    it.each([
      ["unknown", null],
      ["zero", 0],
      ["positive", 3],
      ["maximum safe integer", Number.MAX_SAFE_INTEGER],
    ])("preserves a valid %s count even with nonempty rows", async (_label, count) => {
      const rows = [stockRow()];
      setup({ data: rows, count, error: null });
      const nextOffset = typeof count === "number" && count > 1 ? 20 : null;
      await expect(call(searchNetworkStock, {})).resolves.toEqual({
        rows,
        total: count,
        nextOffset,
      });
    });

    it.each([
      ["undefined", undefined],
      ["NaN", Number.NaN],
      ["infinity", Number.POSITIVE_INFINITY],
      ["fractional", 1.5],
      ["negative", -1],
      ["unsafe integer", Number.MAX_SAFE_INTEGER + 1],
      ["numeric string", "3"],
    ])(
      "rejects %s stock counts rather than inventing an unknown/zero total",
      async (_label, count) => {
        setup({ data: [stockRow()], count, error: null });
        await rejectsRead(call(searchNetworkStock, {}), stockMessage);
      },
    );

    it("rejects a missing stock count even when nearby processing would compute its own filtered total", async () => {
      setup({ data: [stockRow({ lat: 0, lng: 0 })], error: null });
      await rejectsRead(call(searchNetworkStock, { originLat: 0, originLng: 0 }), stockMessage);
    });

    it("preserves the coarse nearby query, rounded Haversine radius filtering, distance sort and in-memory page", async () => {
      const nearest = stockRow({ id: "at-origin", lat: 0, lng: 0 });
      const near = stockRow({ id: "near", lat: 0.5, lng: 0 });
      const farther = stockRow({ id: "farther", lat: 1, lng: 0 });
      const outside = stockRow({ id: "outside", lat: 3, lng: 0 });
      const missing = stockRow({ id: "missing", lat: null, lng: null });
      const flow = setup(response([outside, farther, missing, near, nearest], 999));
      await expect(
        call(searchNetworkStock, {
          originLat: 0,
          originLng: 0,
          radiusKm: 200,
          offset: 1,
          limit: 1,
        }),
      ).resolves.toEqual({ rows: [{ ...near, distance_km: 55.6 }], total: 3, nextOffset: 2 });
      const delta = 200 / 111.32;
      expect(flow.steps).toEqual([
        ["from", "network_stock"],
        ["select", "*", { count: "exact" }],
        ["order", "updated_at", { ascending: false }],
        ["gt", "available_qty", 0],
        ["gte", "lat", -delta],
        ["lte", "lat", delta],
        ["gte", "lng", -delta],
        ["lte", "lng", delta],
        ["range", 0, 499],
      ]);
    });

    it("retains coordinate-less rows sorted last when a nearby radius is omitted", async () => {
      const near = stockRow({ id: "near", lat: 0.5, lng: 0 });
      const missing = stockRow({ id: "missing" });
      const flow = setup(response([missing, near], null));
      await expect(call(searchNetworkStock, { originLat: 0, originLng: 0 })).resolves.toEqual({
        rows: [
          { ...near, distance_km: 55.6 },
          { ...missing, distance_km: null },
        ],
        total: 2,
        nextOffset: null,
      });
      const delta = 2000 / 111.32;
      expect(flow.steps.slice(-5)).toEqual([
        ["gte", "lat", -delta],
        ["lte", "lat", delta],
        ["gte", "lng", -delta],
        ["lte", "lng", delta],
        ["range", 0, 499],
      ]);
    });

    it("keeps a lone origin coordinate on the existing database paging path", async () => {
      const rows = [stockRow()];
      const flow = setup(response(rows, null));
      await expect(
        call(searchNetworkStock, { originLat: 0, radiusKm: 10, limit: 3, offset: 6 }),
      ).resolves.toEqual({ rows, total: null, nextOffset: null });
      expect(flow.steps.at(-1)).toEqual(["range", 6, 8]);
      expect(flow.steps.some(([method]) => method === "gte" || method === "lte")).toBe(false);
    });

    it("preserves the polar longitude bounding-box clamp", async () => {
      const flow = setup(response());
      await expect(
        call(searchNetworkStock, { originLat: 90, originLng: 12, radiusKm: 100 }),
      ).resolves.toEqual({ rows: [], total: 0, nextOffset: null });
      const latDelta = 100 / 111.32;
      const lngDelta = 100 / (111.32 * 0.01);
      expect(flow.steps.slice(-5)).toEqual([
        ["gte", "lat", 90 - latDelta],
        ["lte", "lat", 90 + latDelta],
        ["gte", "lng", 12 - lngDelta],
        ["lte", "lng", 12 + lngDelta],
        ["range", 0, 499],
      ]);
    });

    it("sanitizes exceptions in the existing nearby row processing without adding a row-schema gate", async () => {
      const row = Object.defineProperty({ id: "synthetic-processing-row", lng: 0 }, "lat", {
        get: () => {
          throw new Error(upstreamMessage);
        },
      });
      setup(response([row], 1));
      await rejectsRead(call(searchNetworkStock, { originLat: 0, originLng: 0 }), stockMessage);
    });

    it.each([
      ["limit", { limit: 0 }],
      ["offset", { offset: -1 }],
      ["year", { year: 1899 }],
      ["latitude", { originLat: 91 }],
    ])("retains existing %s input validation before any SDK construction", async (_label, data) => {
      await expect(call(searchNetworkStock, data)).rejects.toBeInstanceOf(Error);
      expect(mocks.createClient).not.toHaveBeenCalled();
    });
  });

  describe("facet compatibility", () => {
    it("preserves the exact public projection/limit, string coercion, deduplication, sort and null nested fallback", async () => {
      const flow = setup(
        response([
          {
            category: "Zulu",
            brand: "Brand Z",
            province: "North",
            compatible_makes: ["Toyota", "Honda"],
          },
          {
            category: "Alpha",
            brand: "Brand A",
            province: "South",
            compatible_makes: ["Honda", ""],
          },
          { category: 7, brand: true, province: 42, compatible_makes: null },
          { category: null, brand: "Brand Z", province: undefined, compatible_makes: ["Toyota"] },
        ]),
      );
      await expect(call(getNetworkStockFacets, undefined)).resolves.toEqual({
        categories: ["7", "Alpha", "Zulu"],
        brands: ["Brand A", "Brand Z", "true"],
        makes: ["Honda", "Toyota"],
        provinces: ["42", "North", "South"],
      });
      expect(flow.steps).toEqual([
        ["from", "network_stock"],
        ["select", "category, brand, province, compatible_makes"],
        ["limit", 2000],
      ]);
    });

    it("sanitizes exceptions in existing facet row processing instead of returning partial options", async () => {
      setup(response([{ category: "Earlier option", compatible_makes: [] }, null]));
      await rejectsRead(call(getNetworkStockFacets, undefined), cases[1].message);
    });
  });

  describe("catalogue compatibility", () => {
    it("preserves the exact catalogue query and nested-null/default DTO mapping", async () => {
      const row = catalogRow();
      const flow = setup(response([row]));
      await expect(call(getCanonicalCatalogMatches, {})).resolves.toEqual([
        {
          id: row.id,
          slug: row.slug,
          title: row.title,
          category: row.category,
          manufacturer: null,
          manufacturer_part_number: null,
          product_type: "replacement",
          warranty_months: null,
          compatible_makes: [],
          compatible_models: [],
          year_min: null,
          year_max: null,
          alternate_numbers: [],
          match_reason: "Catalogue result",
          fitment_confidence: null,
          fitment_confirmed: false,
        },
      ]);
      expect(flow.steps).toEqual([
        ["from", "parts_catalog"],
        ["select", projection],
        ["eq", "active", true],
        ["eq", "catalog_status", "active"],
        ["limit", 300],
      ]);
    });

    it("keeps exact/related/text number ranking, inactive-number exclusion, criteria filtering and explicit limit", async () => {
      const exact = catalogRow({
        id: "exact",
        title: "Exact selection",
        parts_product_numbers: [
          { number: "alt 001", number_type: "alternate", active: true },
          { number: "INACTIVE-ALT", number_type: "alternate", active: false },
        ],
      });
      const related = catalogRow({
        id: "related",
        title: "Related selection",
        manufacturer_part_number: "ALT-001-X",
      });
      const text = catalogRow({ id: "text", title: "ALT-001 catalogue text" });
      const irrelevant = catalogRow({ id: "unmatched", title: "Unmatched item" });
      setup(response([irrelevant, text, related, exact]));
      const ranked = (await call(getCanonicalCatalogMatches, {
        query: "  alt-001  ",
        limit: 4,
      })) as Record<string, unknown>[];
      expect(ranked.map((entry) => entry.id)).toEqual(["exact", "related", "text"]);
      expect(ranked[2]).toMatchObject({ match_reason: "Catalogue text" });
      const result = (await call(getCanonicalCatalogMatches, {
        query: "  alt-001  ",
        limit: 2,
      })) as Record<string, unknown>[];
      expect(result.map((entry) => entry.id)).toEqual(["exact", "related"]);
      expect(result[0]).toMatchObject({
        alternate_numbers: [{ number: "alt 001", number_type: "alternate" }],
        match_reason: "Exact part number",
        fitment_confirmed: false,
      });
      expect(result[1]).toMatchObject({ match_reason: "Related part number" });
    });

    it("preserves confirmed object/array profile matching, approval checks, confidence maximum and broad legacy range", async () => {
      const profile = {
        make: " Synthetic MAKE ",
        model: "Synthetic MODEL",
        status: "approved",
        year_min: 2018,
        year_max: 2024,
        engine_code: "1NZ",
        chassis_code: "ABC",
      };
      const confirmed = catalogRow({
        id: "confirmed",
        title: "Confirmed item",
        parts_fitment: [
          { fitment_status: "confirmed", confidence: "0.8", parts_vehicle_profiles: profile },
          { fitment_status: "confirmed", confidence: "0.95", parts_vehicle_profiles: [profile] },
        ],
      });
      const legacy = catalogRow({
        id: "legacy",
        title: "Legacy item",
        compatible_makes: ["Synthetic make"],
        compatible_models: ["Synthetic model"],
        year_min: 2010,
        year_max: 2030,
      });
      const pending = catalogRow({
        id: "pending",
        parts_fitment: [
          { fitment_status: "pending", confidence: 1, parts_vehicle_profiles: profile },
        ],
      });
      const unapproved = catalogRow({
        id: "unapproved",
        parts_fitment: [
          {
            fitment_status: "confirmed",
            confidence: 1,
            parts_vehicle_profiles: { ...profile, status: "pending" },
          },
        ],
      });
      setup(response([pending, legacy, unapproved, confirmed]));
      const result = (await call(getCanonicalCatalogMatches, {
        make: " synthetic make ",
        model: " synthetic model ",
        year: 2020,
        engine: "1NZ-FE 1500",
        chassisCode: "ABC123-000123",
      })) as Record<string, unknown>[];
      expect(result.map((entry) => entry.id)).toEqual(["confirmed", "legacy"]);
      expect(result[0]).toMatchObject({
        fitment_confirmed: true,
        fitment_confidence: 0.95,
        match_reason: "Confirmed chassis fitment",
      });
      expect(result[1]).toMatchObject({
        fitment_confirmed: false,
        fitment_confidence: null,
        match_reason: "Legacy vehicle range",
      });
    });

    it("retains alphabetical ties and the default twelve-result limit without criteria", async () => {
      const rows = Array.from({ length: 13 }, (_, index) =>
        catalogRow({
          id: `synthetic-${index}`,
          title: `Synthetic ${String(index).padStart(2, "0")}`,
        }),
      ).reverse();
      setup(response(rows));
      const result = (await call(getCanonicalCatalogMatches, {})) as Record<string, unknown>[];
      expect(result.map((entry) => entry.id)).toEqual(
        Array.from({ length: 12 }, (_, index) => `synthetic-${index}`),
      );
      expect(result.every((entry) => entry.match_reason === "Catalogue result")).toBe(true);
    });

    it("sanitizes exceptions in existing nested catalogue processing instead of returning partial matches", async () => {
      setup(response([catalogRow(), catalogRow({ parts_product_numbers: {} })]));
      await rejectsRead(call(getCanonicalCatalogMatches, {}), cases[2].message);
    });

    it.each([
      ["limit", { limit: 51 }],
      ["year", { year: 1885 }],
      ["query length", { query: "x".repeat(121) }],
    ])(
      "retains existing catalogue %s validation before SDK construction",
      async (_label, input) => {
        await expect(call(getCanonicalCatalogMatches, input)).rejects.toBeInstanceOf(Error);
        expect(mocks.createClient).not.toHaveBeenCalled();
      },
    );
  });
});
