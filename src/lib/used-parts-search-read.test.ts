import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { searchUsedParts } from "./parts-search.functions";

type Registration = {
  method: string;
  middleware: unknown[];
  validators: number;
  validated: unknown[];
  callable?: unknown;
  rawHandler?: (args: unknown) => Promise<unknown>;
};
const mocks = vi.hoisted(() => ({
  registrations: [] as Registration[],
  client: undefined as unknown,
  clientError: undefined as unknown,
  access: vi.fn(),
  createClient: vi.fn(() => {
    throw new Error("Unexpected real SDK construction in synthetic search test");
  }),
}));
vi.mock("@tanstack/react-start", () => ({
  createServerFn: ({ method }: { method: string }) => {
    let validate = (value: unknown): unknown => value;
    const registration: Registration = { method, middleware: [], validators: 0, validated: [] };
    mocks.registrations.push(registration);
    const builder = {
      middleware: (middleware: unknown[]) => {
        registration.middleware = middleware;
        return builder;
      },
      inputValidator: (validator: (value: unknown) => unknown) => {
        registration.validators++;
        validate = validator;
        return builder;
      },
      handler: (handler: (args: { data: unknown }) => Promise<unknown>) => {
        const callable = async (args: { data: unknown }) => {
          const data = validate(args.data);
          registration.validated.push(data);
          return handler({ data });
        };
        registration.callable = callable;
        registration.rawHandler = handler as Registration["rawHandler"];
        return callable;
      },
    };
    return builder;
  },
}));
vi.mock("@/integrations/supabase/client.server", () => ({
  get supabaseAdmin() {
    mocks.access();
    if (mocks.clientError !== undefined) throw mocks.clientError;
    return mocks.client;
  },
}));
vi.mock("@supabase/supabase-js", () => ({ createClient: mocks.createClient }));

const sources = ["listing_fitment", "listings"] as const;
type Source = (typeof sources)[number];
type Step = [Source, string, ...unknown[]];
type Fluent = {
  select: (columns: string) => Fluent;
  ilike: (column: string, value: unknown) => Fluent;
  eq: (column: string, value: unknown) => Fluent;
  in: (column: string, values: unknown[]) => Fluent;
  order: (column: string, options: unknown) => Fluent;
  limit: (value: unknown) => Fluent;
  or: (value: string) => Fluent;
  then: (
    resolve: (value: unknown) => unknown,
    reject?: (error: unknown) => unknown,
  ) => Promise<unknown>;
};
type Result = { listings: Record<string, unknown>[] };
const message = "Used parts search could not be loaded.";
const upstream = "PRIVATE synthetic used-parts search detail";
const projection =
  "id,title,price_php,negotiable,price_hidden,region,city,seller_type,boost_until,status,category_slug,view_count,attributes,user_id,created_at,listing_media(url,type)";
function fixture(
  listings: unknown = { data: [], error: null },
  fitment: unknown = { data: [], error: null },
) {
  const states = {
    listing_fitment: {
      result: fitment,
      rejection: undefined as unknown,
      throwAt: null as string | null,
      settlements: 0,
    },
    listings: {
      result: listings,
      rejection: undefined as unknown,
      throwAt: null as string | null,
      settlements: 0,
    },
  };
  const steps: Step[] = [];
  function queryFor(source: Source) {
    const state = states[source];
    const step = (method: string, ...args: unknown[]) => {
      steps.push([source, method, ...args]);
      const target =
        method === "order"
          ? `order:${steps.filter(([table, name]) => table === source && name === "order").length}`
          : method;
      if (state.throwAt === target) throw new Error(upstream);
      return query;
    };
    const query: Fluent = {
      select: (columns) => step("select", columns),
      ilike: (column, value) => step("ilike", column, value),
      eq: (column, value) => step("eq", column, value),
      in: (column, values) => step("in", column, values),
      order: (column, options) => step("order", column, options),
      limit: (value) => step("limit", value),
      or: (value) => step("or", value),
      then: (resolve, reject) => {
        state.settlements++;
        return (
          state.rejection === undefined
            ? Promise.resolve(state.result)
            : Promise.reject(state.rejection)
        ).then(resolve, reject);
      },
    };
    return { start: () => step("from", source) };
  }
  const queries = { listing_fitment: queryFor("listing_fitment"), listings: queryFor("listings") };
  const client = {
    from: vi.fn((source: Source) => {
      if (!sources.includes(source)) throw new Error("Unexpected synthetic table");
      return queries[source].start();
    }),
  };
  mocks.client = client;
  return { states, steps, client };
}
function registration() {
  const entry = mocks.registrations.find((item) => item.callable === searchUsedParts);
  if (!entry) throw new Error("Missing search registration");
  return entry;
}
function search(input: unknown) {
  return (searchUsedParts as unknown as (args: { data: unknown }) => Promise<Result>)({
    data: input,
  });
}
async function rejectsRead(promise: Promise<unknown>) {
  try {
    await promise;
  } catch (error) {
    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toBe(message);
    expect(String(error)).not.toContain(upstream);
    return error as Error;
  }
  throw new Error("Expected synthetic used-parts search rejection");
}
function row(id = "a", overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id,
    title: `Synthetic part ${id}`,
    category_slug: "parts",
    created_at: "2026-01-01T00:00:00Z",
    ...overrides,
  };
}
function fit(id = "a", overrides: Record<string, unknown> = {}) {
  return {
    listing_id: id,
    make: "Toyota",
    model: "Corolla",
    year_min: 2010,
    year_max: 2030,
    ...overrides,
  };
}
function ids(result: Result) {
  return result.listings.map((listing) => listing.id);
}
function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}
function baseSteps(limit = 120): Step[] {
  return [
    ["listings", "from", "listings"],
    ["listings", "select", projection],
    ["listings", "eq", "status", "active"],
    ["listings", "in", "category_slug", ["parts", "salvage"]],
    ["listings", "order", "boost_until", { ascending: false, nullsFirst: false }],
    ["listings", "order", "created_at", { ascending: false }],
    ["listings", "limit", limit],
  ];
}

beforeEach(() => {
  mocks.createClient.mockClear();
  mocks.access.mockClear();
  mocks.client = undefined;
  mocks.clientError = undefined;
  for (const entry of mocks.registrations) entry.validated.length = 0;
});
afterEach(() => {
  vi.useRealTimers();
  expect(mocks.createClient).not.toHaveBeenCalled();
  vi.restoreAllMocks();
});

// Actual selected validator/handler/mapper; framework and dynamic admin export
// are synthetic. Query calls RECORD rather than execute SQL filtering/RLS.
// No real client.server/SDK/env/key/provider/API/Auth/DB or other export/writer.
// Export-getter failure is NOT import-loader rejection proof. Legacy parsing,
// scoring and nonthrowing mapper behavior are retained, not a new row schema.
describe("used-parts search server read contract", () => {
  it("retains POST, one plain validator and no Auth middleware", () => {
    expect(registration()).toMatchObject({ method: "POST", validators: 1, middleware: [] });
  });

  it("defaults every original input field and uses only the exact candidate query when make is absent", async () => {
    const flow = fixture();
    expect(await search({ ignored: "not a new input field" })).toEqual({ listings: [] });
    expect(registration().validated).toEqual([
      {
        make: null,
        model: null,
        year: null,
        partKeys: null,
        systems: null,
        oemPreference: "any",
        partNumber: null,
        limit: 60,
      },
    ]);
    expect(flow.steps).toEqual(baseSteps());
    expect(flow.states.listing_fitment.settlements).toBe(0);
    expect(flow.states.listings.settlements).toBe(1);
  });

  it("runs fitment first, deduplicates truthy IDs and records the original make OR and limits", async () => {
    const flow = fixture(
      { data: [], error: null },
      { data: [fit("b"), fit("b"), fit("a"), fit("")], error: null },
    );
    await search({ make: "Toyota", model: "Corolla", year: 2020, limit: 80 });
    expect(flow.steps).toEqual([
      ["listing_fitment", "from", "listing_fitment"],
      ["listing_fitment", "select", "listing_id,make,model,year_min,year_max"],
      ["listing_fitment", "ilike", "make", "Toyota"],
      ["listing_fitment", "limit", 4000],
      ...baseSteps(160),
      ["listings", "or", "id.in.(b,a),attributes->>make.ilike.Toyota"],
    ]);
    expect(flow.states.listing_fitment.settlements).toBe(1);
    expect(flow.states.listings.settlements).toBe(1);
  });

  it("accepts empty fitment without inventing an ID clause or treating it as a read failure", async () => {
    const flow = fixture();
    expect(await search({ make: "Toyota" })).toEqual({ listings: [] });
    expect(flow.steps.at(-1)).toEqual(["listings", "or", "attributes->>make.ilike.Toyota"]);
  });

  it.each([
    ["omitted", undefined, 60, 120, 5],
    ["null", null, 60, 120, 5],
    ["zero", 0, 0, 120, 0],
    ["negative", -1, -1, 120, 4],
    ["fractional", 2.5, 2.5, 120, 2],
    ["capped", 121, 120, 240, 5],
    ["infinity", Infinity, 120, 240, 5],
    ["negative infinity", -Infinity, -Infinity, 120, 0],
    ["NaN", NaN, NaN, NaN, 0],
    ["numeric string", "2", 2, 120, 2],
  ])(
    "preserves %s legacy limit normalization, candidate bound and native slice outcome",
    async (_label, limit, normalized, bound, length) => {
      const flow = fixture({
        data: [row("a"), row("b"), row("c"), row("d"), row("e")],
        error: null,
      });
      const result = await search({ limit });
      expect((registration().validated[0] as { limit: unknown }).limit).toBe(normalized);
      expect(flow.steps.at(-1)).toEqual(["listings", "limit", bound]);
      expect(result.listings).toHaveLength(length as number);
    },
  );

  it("retains supplied fields, nullish defaults and part-number-only trimming without mutating frozen input", async () => {
    const partKeys = Object.freeze(["brake"]);
    const systems = Object.freeze(["braking"]);
    const input = Object.freeze({
      make: " Toyota ",
      model: " Corolla ",
      year: 0,
      partKeys,
      systems,
      oemPreference: "legacy",
      partNumber: " AbC ",
      limit: 12,
      ignored: true,
    });
    fixture();
    await search(input);
    expect(registration().validated).toEqual([
      {
        make: " Toyota ",
        model: " Corolla ",
        year: 0,
        partKeys,
        systems,
        oemPreference: "legacy",
        partNumber: "AbC",
        limit: 12,
      },
    ]);
    expect((registration().validated[0] as { partKeys: unknown }).partKeys).toBe(partKeys);
    expect(input.partNumber).toBe(" AbC ");
  });

  it.each([
    ["null", null],
    ["undefined", undefined],
    ["invalid part number", { partNumber: 123 }],
    ["BigInt limit", { limit: 1n }],
  ])("keeps %s validator failure outside the handler catch", async (_label, input) => {
    await expect(search(input)).rejects.toBeInstanceOf(TypeError);
    expect(mocks.access).not.toHaveBeenCalled();
  });

  it("keeps a throwing validator getter outside the body sanitization", async () => {
    const error = new Error(upstream);
    const input = Object.defineProperty({}, "make", {
      get: () => {
        throw error;
      },
    });
    await expect(search(input)).rejects.toBe(error);
    expect(mocks.access).not.toHaveBeenCalled();
  });

  it.each([
    ["null", null],
    ["undefined", undefined],
  ])("retains pre-body %s parameter-binding failure", async (_label, args) => {
    await expect(registration().rawHandler!(args)).rejects.toBeInstanceOf(TypeError);
    expect(mocks.access).not.toHaveBeenCalled();
  });

  it("does not claim the body catch handles a throwing parameter data getter", async () => {
    const error = new Error(upstream);
    const args = Object.defineProperty({}, "data", {
      get: () => {
        throw error;
      },
    });
    await expect(registration().rawHandler!(args)).rejects.toBe(error);
    expect(mocks.access).not.toHaveBeenCalled();
  });

  it.each([
    ["keys", { partKeys: ["brake"] }, ["a", "c", "d"]],
    ["systems", { systems: ["braking"] }, ["a", "b", "c"]],
    ["both", { partKeys: ["brake"], systems: ["braking"] }, ["a", "c"]],
    ["falsy filter members", { partKeys: ["", null, false], systems: [] }, ["a", "b", "c", "d"]],
  ] as const)(
    "preserves local %s filter behavior and legacy singular-system fallback",
    async (_label, input, expected) => {
      fixture({
        data: [
          row("a", { attributes: { part_keys: ["brake"], part_systems: ["braking"] } }),
          row("b", { attributes: { part_keys: ["belt"], part_systems: ["braking"] } }),
          row("c", { attributes: { part_keys: ["brake"], part_system: "braking" } }),
          row("d", { attributes: { part_keys: ["brake"], part_systems: ["engine"] } }),
        ],
        error: null,
      });
      expect(ids(await search(input))).toEqual(expected);
    },
  );

  it.each([
    ["oem", ["a", "e"]],
    ["aftermarket", ["b"]],
    ["any", ["a", "b", "c", "d", "e"]],
    ["legacy", ["a", "b", "c", "d", "e"]],
  ] as const)(
    "preserves %s preference substring and nullish legacy-field behavior",
    async (preference, expected) => {
      fixture({
        data: [
          row("a", {
            attributes: { oem_or_aftermarket: "OEM dealer", oem_aftermarket: "aftermarket" },
          }),
          row("b", { attributes: { oem_aftermarket: "AFTERmarket" } }),
          row("c"),
          row("d", { attributes: { oem_or_aftermarket: "", oem_aftermarket: "OEM" } }),
          row("e", { attributes: { oem_or_aftermarket: null, oem_aftermarket: "OEM" } }),
        ],
        error: null,
      });
      expect(ids(await search({ oemPreference: preference }))).toEqual(expected);
    },
  );

  it.each([
    [" AbC ", ["a"]],
    ["234", ["b"]],
  ] as const)(
    "preserves case-insensitive part-number substring matching for %s",
    async (partNumber, expected) => {
      fixture({
        data: [
          row("a", { attributes: { part_number: "XX-aBc-9" } }),
          row("b", { attributes: { part_number: 12345 } }),
          row("c"),
        ],
        error: null,
      });
      expect(ids(await search({ partNumber }))).toEqual(expected);
    },
  );

  it.each([
    ["make only", { make: "Toyota" }, fit("a", { model: "Other" }), 2],
    ["wrong model", { make: "Toyota", model: "Other" }, fit(), 1],
    ["exact model", { make: "TOYOTA", model: "COROLLA" }, fit(), 2],
    [
      "inclusive year",
      { make: "Toyota", model: "Corolla", year: 2020 },
      fit("a", { year_min: 2020, year_max: 2020 }),
      3,
    ],
    ["outside year", { make: "Toyota", model: "Corolla", year: 2031 }, fit(), 2],
    [
      "open bounds",
      { make: "Toyota", model: "Corolla", year: 0 },
      fit("a", { year_min: null, year_max: null }),
      3,
    ],
    ["wrong make", { make: "Honda", model: "Corolla" }, fit(), 0],
  ] as const)("preserves %s fitment scoring", async (_label, input, fitmentRow, expected) => {
    fixture({ data: [row()], error: null }, { data: [fitmentRow], error: null });
    const result = await search(input);
    expect(result.listings[0]?.match_score ?? 0).toBe(expected);
    if (expected === 0) expect(result.listings).toEqual([]);
  });

  it("uses the maximum fitment score, not a sum, and preserves attribute fallback scores", async () => {
    fixture(
      {
        data: [
          row("a"),
          row("b", { attributes: { make: "TOYOTA", model: "COROLLA" } }),
          row("c", { attributes: { make: "Toyota", model: "Other" } }),
          row("d", { attributes: { make: "Honda" } }),
        ],
        error: null,
      },
      { data: [fit("a", { model: "Other" }), fit("a", { year_max: 2019 }), fit("a")], error: null },
    );
    const result = await search({ make: "Toyota", model: "Corolla", year: 2020 });
    expect(result.listings.map((entry) => [entry.id, entry.match_score])).toEqual([
      ["a", 3],
      ["b", 2],
      ["c", 1],
    ]);
  });

  it("does not introduce a model/year filter or fitment read when make is absent", async () => {
    const flow = fixture({ data: [row("a"), row("b")], error: null });
    const result = await search({ model: "Other", year: 2020 });
    expect(result.listings.map((entry) => entry.match_score)).toEqual([0, 0]);
    expect(flow.steps).toEqual(baseSteps());
  });

  it("preserves boosted-first then score then descending-created ordering under a fixed Date-only clock", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-10-18T00:00:00Z"));
    const rows = [
      row("low", { boost_until: "2027-01-01T00:00:00Z" }),
      row("high-old", { created_at: "2025-01-01T00:00:00Z" }),
      row("high-new", { boost_until: "2026-10-18T00:00:00Z", created_at: "2026-01-01T00:00:00Z" }),
      row("boost-high", { boost_until: "2027-01-01T00:00:00Z" }),
      row("unboost-low"),
    ];
    fixture(
      { data: rows, error: null },
      {
        data: [
          fit("low", { model: "Other" }),
          fit("high-old"),
          fit("high-new"),
          fit("boost-high"),
          fit("unboost-low", { model: "Other" }),
        ],
        error: null,
      },
    );
    expect(ids(await search({ make: "Toyota", model: "Corolla", year: 2020 }))).toEqual([
      "boost-high",
      "low",
      "high-new",
      "high-old",
      "unboost-low",
    ]);
  });

  it("retains the exact mapped DTO/media/defaults from frozen input with a nonzero match score", async () => {
    const attributes = Object.freeze({ make: "Toyota", model: "Corolla" });
    const media = Object.freeze([
      Object.freeze({ type: "video", url: "https://synthetic.invalid/video" }),
      Object.freeze({ type: "photo", url: "https://synthetic.invalid/first" }),
      Object.freeze({ type: "photo", url: "https://synthetic.invalid/second" }),
    ]);
    const selected = Object.freeze(
      row("a", {
        price_php: "12.5",
        region: "",
        city: null,
        seller_type: "business",
        boost_until: null,
        view_count: "7",
        user_id: "synthetic-seller",
        status: "active",
        negotiable: false,
        price_hidden: true,
        attributes,
        listing_media: media,
        unmapped: "not returned",
      }),
    );
    const original = Object.freeze([selected]);
    fixture({ data: original, error: null }, { data: [fit()], error: null });
    const result = await search({ make: "Toyota", model: "Corolla", year: 2020 });
    expect(result).toEqual({
      listings: [
        {
          id: "a",
          title: "Synthetic part a",
          price_php: 12.5,
          region: "",
          city: null,
          seller_type: "business",
          boost_until: null,
          category_slug: "parts",
          view_count: "7",
          cover_url: "https://synthetic.invalid/first",
          photo_count: 2,
          has_video: true,
          seller_user_id: "synthetic-seller",
          status: "active",
          attributes,
          negotiable: false,
          price_hidden: true,
          match_score: 3,
        },
      ],
    });
    expect(result.listings).not.toBe(original);
    expect(result.listings[0].attributes).toBe(attributes);
    expect(Reflect.get(selected, "listing_media")).toBe(media);
  });

  it("keeps nonthrowing legacy mapper NaN/default/falsy outcomes rather than adding row validation", async () => {
    fixture({
      data: [
        row("a", {
          price_php: "bad",
          region: "",
          seller_type: "",
          listing_media: {},
          user_id: "",
          negotiable: false,
        }),
      ],
      error: null,
    });
    expect((await search({})).listings[0]).toMatchObject({
      price_php: NaN,
      region: "",
      city: null,
      seller_type: "",
      cover_url: null,
      photo_count: 0,
      has_video: false,
      seller_user_id: "",
      negotiable: false,
      price_hidden: null,
      match_score: 0,
    });
  });

  it("sanitizes a dynamic export getter failure without claiming loader rejection or making a query", async () => {
    const flow = fixture();
    mocks.clientError = new Error(upstream);
    await rejectsRead(search({}));
    expect(flow.client.from).not.toHaveBeenCalled();
    expect(mocks.access).toHaveBeenCalled();
  });
  it.each([
    ["undefined", undefined],
    ["null", null],
    ["missing from", {}],
  ])("sanitizes a %s client export", async (_label, client) => {
    mocks.client = client;
    await rejectsRead(search({}));
  });

  describe.each(sources)("%s read boundary", (source) => {
    const methods =
      source === "listing_fitment"
        ? ["from", "select", "ilike", "limit"]
        : ["from", "select", "eq", "in", "order:1", "order:2", "limit", "or"];
    it.each(methods)("sanitizes %s builder failure without retrying", async (method) => {
      const flow = fixture();
      flow.states[source].throwAt = method;
      await rejectsRead(search({ make: "Toyota" }));
      expect(flow.states[source].settlements).toBe(0);
      expect(flow.client.from).toHaveBeenCalledTimes(source === "listing_fitment" ? 1 : 2);
    });
    it.each([
      ["Error", new Error(upstream)],
      ["string", upstream],
      ["object", { message: upstream }],
    ])("sanitizes rejected %s transport after one settlement", async (_label, error) => {
      const flow = fixture();
      flow.states[source].rejection = error;
      await rejectsRead(search({ make: "Toyota" }));
      expect(flow.states[source].settlements).toBe(1);
      if (source === "listing_fitment") expect(flow.states.listings.settlements).toBe(0);
    });
    it.each([
      ["Error", new Error(upstream)],
      ["object", { message: upstream }],
      ["fixed-message Error", new Error(message)],
    ])("rejects coexisting data/provider %s with a fresh fixed Error", async (_label, error) => {
      const flow = fixture();
      flow.states[source].result = {
        data: source === "listing_fitment" ? [fit()] : [row()],
        error,
      };
      expect(await rejectsRead(search({ make: "Toyota" }))).not.toBe(error);
      if (source === "listing_fitment") expect(flow.states.listings.settlements).toBe(0);
    });
    it.each([
      ["null", null],
      ["undefined", undefined],
      ["object", {}],
      ["string", "[]"],
      ["boolean", false],
      ["number", 0],
    ])("rejects %s data instead of a healthy empty read", async (_label, data) => {
      const flow = fixture();
      flow.states[source].result = { data, error: null };
      await rejectsRead(search({ make: "Toyota" }));
      if (source === "listing_fitment") expect(flow.states.listings.settlements).toBe(0);
    });
    it.each([
      ["null", null],
      ["undefined", undefined],
      ["array", []],
    ])("sanitizes a malformed %s result envelope", async (_label, result) => {
      const flow = fixture();
      flow.states[source].result = result;
      await rejectsRead(search({ make: "Toyota" }));
    });
    it.each(["data", "error"])("sanitizes a throwing result %s getter", async (property) => {
      const flow = fixture();
      flow.states[source].result = Object.defineProperty({ data: [], error: null }, property, {
        get: () => {
          throw new Error(upstream);
        },
      });
      await rejectsRead(search({ make: "Toyota" }));
    });
    it("waits for a deferred success without proceeding early or retrying", async () => {
      const pending = deferred<unknown>();
      const flow = fixture();
      flow.states[source].result = pending.promise;
      let settled = false;
      const result = search({ make: "Toyota" }).then((value) => {
        settled = true;
        return value;
      });
      await vi.waitFor(() => expect(flow.states[source].settlements).toBe(1));
      expect(settled).toBe(false);
      if (source === "listing_fitment") expect(flow.states.listings.settlements).toBe(0);
      pending.resolve({ data: [], error: null });
      expect(await result).toEqual({ listings: [] });
      expect(flow.states[source].settlements).toBe(1);
    });
    it("sanitizes a deferred rejection after one attempt", async () => {
      const pending = deferred<unknown>();
      const flow = fixture();
      flow.states[source].result = pending.promise;
      const result = search({ make: "Toyota" });
      await vi.waitFor(() => expect(flow.states[source].settlements).toBe(1));
      pending.reject(new Error(upstream));
      await rejectsRead(result);
      expect(flow.states[source].settlements).toBe(1);
    });
  });

  it.each([
    ["null row", () => [null]],
    [
      "ID getter",
      () => [
        Object.defineProperty({}, "listing_id", {
          get: () => {
            throw new Error(upstream);
          },
        }),
      ],
    ],
    ["make value", () => [fit("a", { make: null })]],
    ["model value", () => [fit("a", { model: null })]],
  ] as const)("sanitizes fitment %s processing failure", async (_label, rows) => {
    fixture({ data: [row()], error: null }, { data: rows(), error: null });
    await rejectsRead(search({ make: "Toyota", model: "Corolla" }));
  });

  it.each([
    ["null row", () => [null]],
    [
      "attribute getter",
      () => [
        Object.defineProperty(row(), "attributes", {
          get: () => {
            throw new Error(upstream);
          },
        }),
      ],
    ],
    [
      "price getter",
      () => [
        Object.defineProperty(row(), "price_php", {
          get: () => {
            throw new Error(upstream);
          },
        }),
      ],
    ],
    [
      "Number conversion",
      () => [
        row("a", {
          price_php: {
            valueOf: () => {
              throw new Error(upstream);
            },
          },
        }),
      ],
    ],
    ["null media", () => [row("a", { listing_media: [null] })]],
    [
      "array filter getter",
      () =>
        Object.defineProperty([], "filter", {
          get: () => {
            throw new Error(upstream);
          },
        }),
    ],
  ] as const)("sanitizes listing %s processing or mapping failure", async (_label, rows) => {
    fixture({ data: rows(), error: null }, { data: [fit()], error: null });
    await rejectsRead(search({ make: "Toyota", model: "Corolla" }));
  });

  it.each(["partKeys", "systems"])(
    "sanitizes a legacy malformed %s container inside the body rather than inventing validation",
    async (field) => {
      fixture();
      await rejectsRead(search({ [field]: "legacy-string" }));
    },
  );
  it("sanitizes a legacy nonstring model processing exception inside the body", async () => {
    fixture();
    await rejectsRead(search({ make: "Toyota", model: 123 }));
  });
});
