import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { suggestCatalogParts } from "./parts-search.functions";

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
    throw new Error("Unexpected SDK construction in synthetic catalog test");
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

type Step = [string, ...unknown[]];
type Fluent = {
  select: (columns: string) => Fluent;
  eq: (column: string, value: unknown) => Fluent;
  order: (column: string, options: unknown) => Fluent;
  limit: (value: number) => Fluent;
  in: (column: string, values: unknown) => Fluent;
  then: (
    resolve: (value: unknown) => unknown,
    reject?: (error: unknown) => unknown,
  ) => Promise<unknown>;
};
type Result = { suggestions: Record<string, unknown>[] };
const message = "Catalog suggestions could not be loaded.";
const upstream = "PRIVATE synthetic catalog provider detail";
const projection =
  "id,slug,title,description,category,base_price_php,photo_url,compatible_makes,compatible_models,year_min,year_max";
function fixture(result: unknown = { data: [], error: null }) {
  const state = {
    result,
    rejection: undefined as unknown,
    throwAt: null as string | null,
    settlements: 0,
  };
  const steps: Step[] = [];
  const step = (method: string, ...args: unknown[]) => {
    steps.push([method, ...args]);
    if (state.throwAt === method) throw new Error(upstream);
    return query;
  };
  const query: Fluent = {
    select: (columns) => step("select", columns),
    eq: (column, value) => step("eq", column, value),
    order: (column, options) => step("order", column, options),
    limit: (value) => step("limit", value),
    in: (column, values) => step("in", column, values),
    then: (resolve, reject) => {
      state.settlements++;
      return (
        state.rejection === undefined
          ? Promise.resolve(state.result)
          : Promise.reject(state.rejection)
      ).then(resolve, reject);
    },
  };
  const client = { from: vi.fn((table: string) => step("from", table)) };
  mocks.client = client;
  return { state, steps, client };
}
function registration() {
  const entry = mocks.registrations.find((item) => item.callable === suggestCatalogParts);
  if (!entry) throw new Error("Missing catalog registration");
  return entry;
}
function suggest(input: unknown) {
  return (suggestCatalogParts as unknown as (args: { data: unknown }) => Promise<Result>)({
    data: input,
  });
}
function row(id = "a", overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id,
    slug: `synthetic-${id}`,
    title: `Suggestion ${id}`,
    description: null,
    category: "engine",
    ...overrides,
  };
}
function ids(result: Result) {
  return result.suggestions.map((entry) => entry.id);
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
  throw new Error("Expected synthetic catalog rejection");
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
function baseSteps(): Step[] {
  return [
    ["from", "parts_catalog"],
    ["select", projection],
    ["eq", "active", true],
    ["order", "sort_order", { ascending: true }],
    ["limit", 60],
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
  expect(mocks.createClient).not.toHaveBeenCalled();
  vi.restoreAllMocks();
});

// Actual selected validator/handler/scoring/mapping; synthetic framework,
// dynamic export getter and fluent responses. Queries RECORD, not execute SQL.
// No real client.server/SDK/env/key/provider/API/Auth/RLS/DB/other export/writer.
// Getter failure is NOT import-loader rejection proof; array guards are NOT a
// complete row/input schema or native/public-reader authorization acceptance.
describe("catalog suggestions server read contract", () => {
  it("retains POST, one plain validator and no Auth middleware", () => {
    expect(registration()).toMatchObject({ method: "POST", validators: 1, middleware: [] });
  });

  it("retains every default and the exact five base query vectors, accepting genuine empty rows", async () => {
    const flow = fixture();
    expect(await suggest({ ignored: "not retained" })).toEqual({ suggestions: [] });
    expect(registration().validated).toEqual([
      { partKeys: [], partLabels: [], systems: [], make: null, model: null, year: null, limit: 6 },
    ]);
    expect(flow.steps).toEqual(baseSteps());
    expect(flow.state.settlements).toBe(1);
    expect(flow.client.from).toHaveBeenCalledExactlyOnceWith("parts_catalog");
  });

  it("preserves explicit nullish optional defaults without inventing input validation", async () => {
    const flow = fixture();
    expect(
      await suggest({
        partKeys: null,
        partLabels: null,
        systems: null,
        make: null,
        model: null,
        year: null,
        limit: null,
      }),
    ).toEqual({ suggestions: [] });
    expect(registration().validated).toEqual([
      { partKeys: [], partLabels: [], systems: [], make: null, model: null, year: null, limit: 6 },
    ]);
    expect(flow.steps).toEqual(baseSteps());
  });

  it("adds only the original conditional category IN and preserves frozen supplied input without normalization", async () => {
    const partKeys = Object.freeze(["oil_filter"]);
    const partLabels = Object.freeze([" OIL "]);
    const systems = Object.freeze(["engine"]);
    const input = Object.freeze({
      partKeys,
      partLabels,
      systems,
      make: " TOYOTA ",
      model: " COROLLA ",
      year: 0,
      limit: 9,
      ignored: true,
    });
    const flow = fixture();
    await suggest(input);
    expect(registration().validated).toEqual([
      { partKeys, partLabels, systems, make: " TOYOTA ", model: " COROLLA ", year: 0, limit: 9 },
    ]);
    expect((registration().validated[0] as { systems: unknown }).systems).toBe(systems);
    expect(input.partLabels[0]).toBe(" OIL ");
    expect(flow.steps).toEqual([...baseSteps(), ["in", "category", systems]]);
    expect(flow.steps.at(-1)?.[2]).toBe(systems);
  });

  it.each([
    ["omitted", undefined, 6, 6],
    ["null", null, 6, 6],
    ["zero", 0, 0, 0],
    ["negative", -1, -1, 7],
    ["fractional", 2.5, 2.5, 2],
    ["capped", 13, 12, 8],
    ["infinity", Infinity, 12, 8],
    ["negative infinity", -Infinity, -Infinity, 0],
    ["NaN", NaN, NaN, 0],
    ["numeric string", "2", 2, 2],
  ])(
    "preserves %s legacy limit/default/cap/native-slice behavior with a constant provider limit60",
    async (_label, limit, expected, length) => {
      const flow = fixture({
        data: Array.from({ length: 8 }, (_, index) => row(String(index))),
        error: null,
      });
      const result = await suggest({ limit });
      expect((registration().validated[0] as { limit: unknown }).limit).toBe(expected);
      expect(result.suggestions).toHaveLength(length as number);
      expect(flow.steps.at(-1)).toEqual(["limit", 60]);
    },
  );

  it.each([
    ["null", null],
    ["undefined", undefined],
    ["BigInt limit", { limit: 1n }],
  ])("leaves %s validation failure outside the handler catch", async (_label, input) => {
    await expect(suggest(input)).rejects.toBeInstanceOf(TypeError);
    expect(mocks.access).not.toHaveBeenCalled();
  });
  it.each(["partKeys", "limit"])(
    "retains a throwing validator %s getter without new sanitization",
    async (property) => {
      const error = new Error(upstream);
      const input = Object.defineProperty({}, property, {
        get: () => {
          throw error;
        },
      });
      await expect(suggest(input)).rejects.toBe(error);
      expect(mocks.access).not.toHaveBeenCalled();
    },
  );
  it.each([
    ["null", null],
    ["undefined", undefined],
  ])("retains pre-body %s handler parameter failure", async (_label, args) => {
    await expect(registration().rawHandler!(args)).rejects.toBeInstanceOf(TypeError);
    expect(mocks.access).not.toHaveBeenCalled();
  });
  it("keeps a throwing parameter data getter outside the body catch", async () => {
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
    [
      "exact3 versus partial2 versus partial1",
      { partLabels: ["brake fluid"] },
      [
        row("one", { title: "Brake rotor" }),
        row("two", { title: "Fluid and brake" }),
        row("exact", { title: "Brake fluid" }),
        row("none"),
      ],
      ["exact", "two", "one"],
    ],
    [
      "partial words require length above3",
      { partLabels: ["pad kit"] },
      [row("short", { title: "Pad holder" }), row("exact", { title: "PAD KIT" })],
      ["exact"],
    ],
    [
      "duplicate tokens remain additive",
      { partLabels: ["brake", "brake", "fluid"] },
      [
        row("fluid", { title: "Fluid" }),
        row("brake", { title: "Brake" }),
        row("both", { title: "Brake fluid" }),
      ],
      ["both", "brake", "fluid"],
    ],
    [
      "key underscores become spaces",
      { partKeys: ["oil_filter"] },
      [
        row("raw", { title: "Oil_filter" }),
        row("exact", { title: "Oil filter" }),
        row("partial", { title: "Filter accessory" }),
      ],
      ["exact", "raw", "partial"],
    ],
    [
      "labels lowercase without trimming",
      { partLabels: [" BRAKE "] },
      [row("bare", { title: "Brake" }), row("surrounded", { title: "The brake assembly" })],
      ["surrounded", "bare"],
    ],
    [
      "title slug and description all contribute",
      { partLabels: ["brake"] },
      [
        row("title", { title: "Brake" }),
        row("slug", { title: "Unknown", slug: "BRAKE" }),
        row("description", { title: "Unknown", description: "Brake component" }),
        row("none"),
      ],
      ["title", "slug", "description"],
    ],
  ] as const)("preserves token scoring: %s", async (_label, input, rows, expected) => {
    fixture({ data: rows, error: null });
    expect(ids(await suggest(input))).toEqual(expected);
  });

  it.each([
    [
      "make +1 wildcard/match and -2 mismatch",
      { make: "Toyota" },
      [
        row("bad", { compatible_makes: ["Honda"] }),
        row("missing", { compatible_makes: "legacy" }),
        row("empty", { compatible_makes: [] }),
        row("match", { compatible_makes: ["TOYOTA"] }),
      ],
      ["empty", "match", "missing", "bad"],
    ],
    [
      "model +1 wildcard/match and -1 mismatch",
      { model: "Corolla" },
      [
        row("bad", { compatible_models: ["Civic"] }),
        row("missing", { compatible_models: {} }),
        row("empty", { compatible_models: [] }),
        row("match", { compatible_models: ["COROLLA"] }),
      ],
      ["empty", "match", "missing", "bad"],
    ],
    [
      "make penalty is stronger than model penalty",
      { make: "Toyota", model: "Corolla" },
      [
        row("make-bad", { compatible_makes: ["Honda"] }),
        row("model-bad", { compatible_models: ["Civic"] }),
        row("none"),
        row("both", { compatible_makes: ["Toyota"], compatible_models: ["Corolla"] }),
      ],
      ["both", "none", "model-bad", "make-bad"],
    ],
    [
      "zero score is removed with real label tokens",
      { partLabels: ["brake"], make: "Toyota", model: "Corolla" },
      [
        row("zero", { title: "Brake", compatible_makes: ["Honda"], compatible_models: ["Civic"] }),
        row("make-bad", { title: "Brake", compatible_makes: ["Honda"] }),
        row("model-bad", { title: "Brake", compatible_models: ["Civic"] }),
        row("wildcard", { title: "Brake", compatible_makes: [], compatible_models: [] }),
      ],
      ["wildcard", "model-bad", "make-bad"],
    ],
    [
      "empty tokens retain nonpositive compatibility scores",
      { partLabels: [""], make: "Toyota", model: "Corolla" },
      [
        row("negative", { compatible_makes: ["Honda"], compatible_models: ["Civic"] }),
        row("zero"),
        row("positive", { compatible_makes: [], compatible_models: [] }),
      ],
      ["positive", "zero", "negative"],
    ],
  ] as const)(
    "preserves compatibility/filter behavior: %s",
    async (_label, input, rows, expected) => {
      fixture({ data: rows, error: null });
      expect(ids(await suggest(input))).toEqual(expected);
    },
  );

  it.each([
    ["inclusive", 2020, 2020, 2020, true],
    ["below", 2019, 2020, 2020, false],
    ["above", 2021, 2020, 2020, false],
    ["zero", 0, 1, 2020, false],
    ["open bounds", 0, null, null, true],
    ["null requested year", null, 2020, 2020, true],
    ["NaN", NaN, 2020, 2020, true],
    ["numeric string", "2020", 2020, 2020, true],
    ["infinity", Infinity, 2020, 2020, false],
  ])(
    "retains the existing one-point year penalty and %s comparison semantics",
    async (_label, year, minimum, maximum, retained) => {
      fixture({
        data: [row("a", { title: "Brake assembly", year_min: minimum, year_max: maximum })],
        error: null,
      });
      expect(ids(await suggest({ partLabels: ["brake fluid"], year }))).toEqual(
        retained ? ["a"] : [],
      );
    },
  );

  it("keeps descending score ranking stable for ties and slices only after ranking", async () => {
    fixture({
      data: [
        row("z", { title: "Brake" }),
        row("a", { title: "Brake" }),
        row("m", { title: "Brake" }),
      ],
      error: null,
    });
    expect(ids(await suggest({ partLabels: ["brake"], limit: 2 }))).toEqual(["z", "a"]);
  });

  it("returns exactly the original seven mapped fields without mutating frozen candidates", async () => {
    const makes = Object.freeze(["Toyota"]);
    const selected = Object.freeze(
      row("a", {
        title: "Brake",
        description: "Synthetic description",
        base_price_php: "12.5",
        photo_url: "https://synthetic.invalid/photo",
        compatible_makes: makes,
        extra: "not mapped",
      }),
    );
    const original = Object.freeze([selected]);
    fixture({ data: original, error: null });
    const result = await suggest({ partLabels: ["brake"], make: "Toyota" });
    expect(result).toEqual({
      suggestions: [
        {
          id: "a",
          slug: "synthetic-a",
          title: "Brake",
          description: "Synthetic description",
          category: "engine",
          base_price_php: 12.5,
          photo_url: "https://synthetic.invalid/photo",
        },
      ],
    });
    expect(Object.keys(result.suggestions[0]).sort()).toEqual(
      ["id", "slug", "title", "description", "category", "base_price_php", "photo_url"].sort(),
    );
    expect(result.suggestions).not.toBe(original);
    expect(Reflect.get(selected, "compatible_makes")).toBe(makes);
  });

  it.each([
    ["undefined", undefined, null],
    ["null", null, null],
    ["empty string", "", 0],
    ["numeric string", "12.5", 12.5],
    ["nonnumeric", "bad", NaN],
    ["negative", -1, -1],
    ["infinity", Infinity, Infinity],
  ])("retains %s mapped price Number/null semantics", async (_label, price, expected) => {
    fixture({ data: [row("a", { base_price_php: price })], error: null });
    expect((await suggest({})).suggestions[0].base_price_php).toBe(expected);
  });
  it("does not invent a full row schema for nonthrowing missing fields", async () => {
    fixture({ data: [{}], error: null });
    expect(await suggest({})).toEqual({
      suggestions: [
        {
          id: undefined,
          slug: undefined,
          title: undefined,
          description: undefined,
          category: undefined,
          base_price_php: null,
          photo_url: undefined,
        },
      ],
    });
  });

  it("sanitizes a mocked dynamic export getter without claiming import-loader rejection", async () => {
    const flow = fixture();
    mocks.clientError = new Error(upstream);
    await rejectsRead(suggest({}));
    expect(mocks.access).toHaveBeenCalled();
    expect(flow.client.from).not.toHaveBeenCalled();
  });
  it.each([
    ["undefined", undefined],
    ["null", null],
    ["missing from", {}],
  ])("sanitizes a %s client export", async (_label, client) => {
    mocks.client = client;
    await rejectsRead(suggest({}));
  });
  it.each(["from", "select", "eq", "order", "limit", "in"])(
    "sanitizes %s query-builder failure without awaiting or retrying",
    async (method) => {
      const flow = fixture();
      flow.state.throwAt = method;
      await rejectsRead(suggest({ systems: ["engine"] }));
      expect(flow.state.settlements).toBe(0);
      expect(flow.client.from).toHaveBeenCalledTimes(1);
    },
  );
  it.each([
    ["Error", new Error(upstream)],
    ["string", upstream],
    ["object", { message: upstream }],
  ])("sanitizes a rejected %s transport in one attempt", async (_label, error) => {
    const flow = fixture();
    flow.state.rejection = error;
    await rejectsRead(suggest({}));
    expect(flow.state.settlements).toBe(1);
    expect(flow.client.from).toHaveBeenCalledTimes(1);
  });
  it.each([
    ["Error", new Error(upstream)],
    ["object", { message: upstream }],
    ["fixed-message Error", new Error(message)],
  ])("rejects coexisting rows/provider %s with a fresh fixed Error", async (_label, error) => {
    fixture({ data: [row()], error });
    expect(await rejectsRead(suggest({}))).not.toBe(error);
  });
  it.each([
    ["null", null],
    ["undefined", undefined],
    ["object", {}],
    ["string", "[]"],
    ["boolean", false],
    ["number", 0],
  ])("rejects %s rows instead of healthy empty suggestions", async (_label, data) => {
    fixture({ data, error: null });
    await rejectsRead(suggest({}));
  });
  it.each([
    ["null", null],
    ["undefined", undefined],
    ["array", []],
  ])("sanitizes a malformed %s result envelope", async (_label, result) => {
    const flow = fixture();
    flow.state.result = result;
    await rejectsRead(suggest({}));
  });
  it.each(["data", "error"])("sanitizes a throwing result %s getter", async (property) => {
    fixture(
      Object.defineProperty({ data: [row()], error: null }, property, {
        get: () => {
          throw new Error(upstream);
        },
      }),
    );
    await rejectsRead(suggest({}));
  });

  it.each([
    ["part-label container", { partLabels: {} }, () => [row()]],
    ["part-key container", { partKeys: {} }, () => [row()]],
    ["label entry", { partLabels: [123] }, () => [row()]],
    ["key entry", { partKeys: [123] }, () => [row()]],
    ["make value", { make: 123 }, () => [row()]],
    ["model value", { model: 123 }, () => [row()]],
    ["null row", {}, () => [null]],
    [
      "title getter",
      {},
      () => [
        Object.defineProperty(row(), "title", {
          get: () => {
            throw new Error(upstream);
          },
        }),
      ],
    ],
    ["make-array entry", { make: "Toyota" }, () => [row("a", { compatible_makes: [123] })]],
    ["model-array entry", { model: "Corolla" }, () => [row("a", { compatible_models: [123] })]],
    ["year bound", { year: 2020 }, () => [row("a", { year_min: Symbol("synthetic-bound") })]],
    [
      "price getter",
      {},
      () => [
        Object.defineProperty(row(), "base_price_php", {
          get: () => {
            throw new Error(upstream);
          },
        }),
      ],
    ],
    [
      "Number conversion",
      {},
      () => [
        row("a", {
          base_price_php: {
            valueOf: () => {
              throw new Error(upstream);
            },
          },
        }),
      ],
    ],
    [
      "array map getter",
      {},
      () =>
        Object.defineProperty([], "map", {
          get: () => {
            throw new Error(upstream);
          },
        }),
    ],
  ] as const)(
    "sanitizes %s processing/mapping failure rather than returning partial suggestions",
    async (_label, input, rows) => {
      const flow = fixture({ data: rows(), error: null });
      await rejectsRead(suggest(input));
      expect(flow.state.settlements).toBe(1);
      expect(flow.client.from).toHaveBeenCalledTimes(1);
    },
  );

  it("waits for deferred settlement before scoring and returning a suggestion", async () => {
    const pending = deferred<unknown>();
    const flow = fixture(pending.promise);
    let settled = false;
    const result = suggest({}).then((value) => {
      settled = true;
      return value;
    });
    await vi.waitFor(() => expect(flow.state.settlements).toBe(1));
    expect(settled).toBe(false);
    pending.resolve({ data: [row()], error: null });
    expect(ids(await result)).toEqual(["a"]);
    expect(flow.state.settlements).toBe(1);
  });
  it("sanitizes a deferred rejection without constructing another client or retrying", async () => {
    const pending = deferred<unknown>();
    const flow = fixture(pending.promise);
    const result = suggest({});
    await vi.waitFor(() => expect(flow.state.settlements).toBe(1));
    pending.reject(new Error(upstream));
    await rejectsRead(result);
    expect(flow.client.from).toHaveBeenCalledTimes(1);
    expect(flow.state.settlements).toBe(1);
  });
});
