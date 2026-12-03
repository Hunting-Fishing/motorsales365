import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { browseUsedParts } from "./parts-search.functions";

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
  adminAccess: vi.fn(),
  createClient: vi.fn(() => {
    throw new Error("Unexpected SDK construction in synthetic browse test");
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
    mocks.adminAccess();
    if (mocks.clientError !== undefined) throw mocks.clientError;
    return mocks.client;
  },
}));
vi.mock("@supabase/supabase-js", () => ({ createClient: mocks.createClient }));

type Step = [string, ...unknown[]];
type Fluent = {
  select: (columns: string) => Fluent;
  eq: (column: string, value: unknown) => Fluent;
  in: (column: string, values: unknown[]) => Fluent;
  order: (column: string, options: unknown) => Fluent;
  limit: (value: unknown) => Fluent;
  then: (
    resolve: (value: unknown) => unknown,
    reject?: (error: unknown) => unknown,
  ) => Promise<unknown>;
};
const message = "Used parts could not be loaded.";
const upstream = "PRIVATE synthetic used-parts provider detail";
const projection =
  "id,title,price_php,negotiable,price_hidden,region,city,seller_type,boost_until,status,category_slug,view_count,attributes,user_id,listing_media(url,type)";
function fixture(result: unknown = { data: [], error: null }) {
  const state = {
    result,
    throwAt: null as string | null,
    rejection: undefined as unknown,
    settlements: 0,
  };
  const steps: Step[] = [];
  const step = (method: string, ...args: unknown[]) => {
    steps.push([method, ...args]);
    const target =
      method === "order" ? `order:${steps.filter(([name]) => name === "order").length}` : method;
    if (state.throwAt === target) throw new Error(upstream);
    return query;
  };
  const query: Fluent = {
    select: (columns) => step("select", columns),
    eq: (column, value) => step("eq", column, value),
    in: (column, values) => step("in", column, values),
    order: (column, options) => step("order", column, options),
    limit: (value) => step("limit", value),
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
  const entry = mocks.registrations.find((candidate) => candidate.callable === browseUsedParts);
  if (!entry) throw new Error("Missing synthetic browse registration");
  return entry;
}
function call(input: unknown) {
  return (browseUsedParts as unknown as (args: { data: unknown }) => Promise<unknown>)({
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
  throw new Error("Expected synthetic browse rejection");
}
function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}
function rawRow(overrides: Record<string, unknown> = {}) {
  return {
    id: "synthetic-used-a",
    title: "Synthetic used gearbox",
    category_slug: "parts",
    ...overrides,
  };
}
async function mappedRow(raw: unknown) {
  fixture({ data: [raw], error: null });
  const result = (await call({})) as { listings: Record<string, unknown>[] };
  return result.listings[0];
}

beforeEach(() => {
  mocks.createClient.mockClear();
  mocks.adminAccess.mockClear();
  mocks.clientError = undefined;
  mocks.client = undefined;
  for (const entry of mocks.registrations) entry.validated.length = 0;
});
afterEach(() => {
  expect(mocks.createClient).not.toHaveBeenCalled();
  vi.restoreAllMocks();
});

// Actual selected validator/handler/mapper, tiny synthetic framework and dynamic
// client-module getter. The real client.server/SDK/env/keys are never loaded.
// Getter failure is NOT rejected import-loader proof. Registration is not real
// Auth/RLS/provider/DB/public-column or native availability acceptance. No other
// export/writer is invoked; legacy input and mapping behavior are not tightened.
describe("used-parts browse server read contract", () => {
  it("retains POST, the original single validator and no Auth middleware", () => {
    expect(registration()).toMatchObject({ method: "POST", middleware: [], validators: 1 });
  });

  it("preserves all seven query vectors and maps frozen rows/media into the exact existing DTO", async () => {
    const attributes = Object.freeze({ part_type: "gearbox", extra: "Unchanged attribute" });
    const media = Object.freeze([
      Object.freeze({ type: "video", url: "https://synthetic.invalid/video" }),
      Object.freeze({ type: "photo", url: "https://synthetic.invalid/first" }),
      Object.freeze({ type: "other", url: "https://synthetic.invalid/other" }),
      Object.freeze({ type: "photo", url: "https://synthetic.invalid/second" }),
    ]);
    const selected = Object.freeze(
      rawRow({
        price_php: "1234.50",
        region: "",
        city: null,
        seller_type: "business",
        boost_until: "synthetic-boost",
        status: "active",
        view_count: "9",
        user_id: "synthetic-seller",
        attributes,
        negotiable: false,
        price_hidden: true,
        listing_media: media,
        private_extra: "Not mapped",
      }),
    );
    const rows = Object.freeze([selected]);
    const flow = fixture({ data: rows, error: null });
    const result = (await call({})) as { listings: Record<string, unknown>[] };
    expect(flow.steps).toEqual([
      ["from", "listings"],
      ["select", projection],
      ["eq", "status", "active"],
      ["in", "category_slug", ["parts", "salvage"]],
      ["order", "boost_until", { ascending: false, nullsFirst: false }],
      ["order", "created_at", { ascending: false }],
      ["limit", 30],
    ]);
    expect(result).toEqual({
      listings: [
        {
          id: "synthetic-used-a",
          title: "Synthetic used gearbox",
          price_php: 1234.5,
          region: "",
          city: null,
          seller_type: "business",
          boost_until: "synthetic-boost",
          category_slug: "parts",
          view_count: "9",
          cover_url: "https://synthetic.invalid/first",
          photo_count: 2,
          has_video: true,
          seller_user_id: "synthetic-seller",
          status: "active",
          attributes,
          negotiable: false,
          price_hidden: true,
          match_score: 0,
        },
      ],
    });
    expect(result.listings).not.toBe(rows);
    expect(result.listings[0]).not.toBe(selected);
    expect(result.listings[0].attributes).toBe(attributes);
    expect(Reflect.get(selected, "listing_media")).toBe(media);
    expect(flow.client.from).toHaveBeenCalledExactlyOnceWith("listings");
    expect(flow.state.settlements).toBe(1);
  });

  it("accepts genuine empty data and retains the mapped listings envelope", async () => {
    const rows: unknown[] = [];
    fixture({ data: rows, error: null });
    const result = (await call({})) as { listings: unknown[] };
    expect(result).toEqual({ listings: [] });
    expect(result.listings).not.toBe(rows);
  });

  it("retains accepted systems and strips unrelated input keys without adding a systems query filter", async () => {
    const systems = Object.freeze(["engine", "legacy-system"]);
    const input = Object.freeze({ systems, limit: 9, userId: "ignored", category: "ignored" });
    const flow = fixture();
    await call(input);
    expect(registration().validated).toEqual([{ systems, limit: 9 }]);
    expect((registration().validated[0] as { systems: unknown }).systems).toBe(systems);
    expect(flow.steps.filter(([name]) => name === "in")).toEqual([
      ["in", "category_slug", ["parts", "salvage"]],
    ]);
    expect(flow.steps).toHaveLength(7);
    expect(flow.steps.at(-1)).toEqual(["limit", 9]);
  });

  it.each([
    ["omitted", undefined, 30],
    ["null", null, 30],
    ["zero", 0, 0],
    ["negative", -3, -3],
    ["fractional", 2.5, 2.5],
    ["above cap", 121, 120],
    ["positive infinity", Infinity, 120],
    ["negative infinity", -Infinity, -Infinity],
    ["NaN", NaN, NaN],
    ["numeric string", "7", 7],
  ])(
    "preserves the legacy %s limit normalization rather than adding an input policy",
    async (_label, limit, expected) => {
      const flow = fixture();
      await call({ limit });
      expect((registration().validated[0] as { limit: unknown }).limit).toBe(expected);
      expect(flow.steps.at(-1)).toEqual(["limit", expected]);
    },
  );

  it("preserves nullish systems defaults and unchecked legacy nonarray systems", async () => {
    const flow = fixture();
    await call({ systems: null });
    await call({ systems: "legacy-system" });
    expect(registration().validated).toEqual([
      { systems: [], limit: 30 },
      { systems: "legacy-system", limit: 30 },
    ]);
    expect(flow.steps.filter(([name]) => name === "in")).toEqual([
      ["in", "category_slug", ["parts", "salvage"]],
      ["in", "category_slug", ["parts", "salvage"]],
    ]);
  });

  it.each([
    ["null", null],
    ["undefined", undefined],
  ])("leaves %s input-validator failures outside handler sanitization", async (_label, input) => {
    await expect(call(input)).rejects.toBeInstanceOf(TypeError);
    expect(mocks.adminAccess).not.toHaveBeenCalled();
  });

  it.each(["systems", "limit"])(
    "leaves a throwing validator %s getter outside the handler catch",
    async (property) => {
      const error = new Error(upstream);
      const input = Object.defineProperty({}, property, {
        get: () => {
          throw error;
        },
      });
      await expect(call(input)).rejects.toBe(error);
      expect(mocks.adminAccess).not.toHaveBeenCalled();
    },
  );

  it.each([
    ["BigInt", 1n],
    ["Symbol", Symbol("synthetic-limit")],
  ])(
    "preserves a legacy %s Math.min validation failure before client access",
    async (_label, limit) => {
      await expect(call({ limit })).rejects.toBeInstanceOf(TypeError);
      expect(mocks.adminAccess).not.toHaveBeenCalled();
    },
  );

  it.each([
    ["null", null],
    ["undefined", undefined],
  ])(
    "does not claim to catch pre-body %s handler-parameter destructuring",
    async (_label, args) => {
      await expect(registration().rawHandler!(args)).rejects.toBeInstanceOf(TypeError);
      expect(mocks.adminAccess).not.toHaveBeenCalled();
    },
  );

  it("leaves a throwing handler parameter data getter outside its body catch", async () => {
    const error = new Error(upstream);
    const args = Object.defineProperty({}, "data", {
      get: () => {
        throw error;
      },
    });
    await expect(registration().rawHandler!(args)).rejects.toBe(error);
    expect(mocks.adminAccess).not.toHaveBeenCalled();
  });

  it("sanitizes the mocked dynamic module export getter without constructing a real SDK client", async () => {
    const flow = fixture();
    mocks.clientError = new Error(upstream);
    await rejectsRead(call({}));
    expect(mocks.adminAccess).toHaveBeenCalled();
    expect(flow.client.from).not.toHaveBeenCalled();
  });

  it.each([
    ["undefined", undefined],
    ["null", null],
    ["missing from", {}],
  ])("sanitizes a %s client export within the body", async (_label, client) => {
    mocks.client = client;
    await rejectsRead(call({}));
  });

  it.each([
    ["from", "from"],
    ["select", "select"],
    ["eq", "eq"],
    ["in", "in"],
    ["first order", "order:1"],
    ["second order", "order:2"],
    ["limit", "limit"],
  ])("sanitizes a %s fluent exception without awaiting or retrying", async (_label, target) => {
    const flow = fixture();
    flow.state.throwAt = target;
    await rejectsRead(call({}));
    expect(flow.state.settlements).toBe(0);
    expect(flow.client.from).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["Error", new Error(upstream)],
    ["string", upstream],
    ["object", { message: upstream }],
  ])("sanitizes a rejected %s transport without another attempt", async (_label, error) => {
    const flow = fixture();
    flow.state.rejection = error;
    await rejectsRead(call({}));
    expect(flow.state.settlements).toBe(1);
    expect(flow.client.from).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["Error", new Error(upstream)],
    ["object", { message: upstream }],
    ["fixed-message Error", new Error(message)],
  ])("rejects coexisting rows/provider %s with a fresh fixed Error", async (_label, error) => {
    fixture({ data: [rawRow()], error });
    expect(await rejectsRead(call({}))).not.toBe(error);
  });

  it.each([
    ["null", null],
    ["undefined", undefined],
    ["object", {}],
    ["string", "[]"],
    ["boolean", false],
    ["number", 0],
  ])("rejects %s data instead of manufacturing healthy empty listings", async (_label, data) => {
    fixture({ data, error: null });
    await rejectsRead(call({}));
  });

  it.each([
    ["null", null],
    ["undefined", undefined],
    ["array", []],
  ])("sanitizes a malformed %s result envelope", async (_label, result) => {
    const flow = fixture();
    flow.state.result = result;
    await rejectsRead(call({}));
  });

  it.each(["data", "error"])("sanitizes a throwing result %s getter", async (property) => {
    const result = Object.defineProperty({ data: [rawRow()], error: null }, property, {
      get: () => {
        throw new Error(upstream);
      },
    });
    fixture(result);
    await rejectsRead(call({}));
  });

  it.each([
    ["null row", () => [null]],
    ["undefined row", () => [undefined]],
    ["null media entry", () => [rawRow({ listing_media: [null] })]],
    [
      "media type getter",
      () => [
        rawRow({
          listing_media: [
            Object.defineProperty({}, "type", {
              get: () => {
                throw new Error(upstream);
              },
            }),
          ],
        }),
      ],
    ],
    [
      "price getter",
      () => [
        Object.defineProperty(rawRow(), "price_php", {
          get: () => {
            throw new Error(upstream);
          },
        }),
      ],
    ],
    [
      "Number conversion",
      () => [
        rawRow({
          price_php: {
            valueOf: () => {
              throw new Error(upstream);
            },
          },
        }),
      ],
    ],
    [
      "array map getter",
      () =>
        Object.defineProperty([], "map", {
          get: () => {
            throw new Error(upstream);
          },
        }),
    ],
  ] as const)(
    "sanitizes %s mapping failure without a partial successful envelope",
    async (_label, rows) => {
      const flow = fixture({ data: rows(), error: null });
      await rejectsRead(call({}));
      expect(flow.state.settlements).toBe(1);
      expect(flow.client.from).toHaveBeenCalledTimes(1);
    },
  );

  it.each([
    ["undefined", undefined, 0],
    ["null", null, 0],
    ["empty string", "", 0],
    ["numeric string", "12.5", 12.5],
    ["negative", -2.5, -2.5],
    ["nonnumeric string", "bad", NaN],
    ["infinity", Infinity, Infinity],
  ])("preserves existing %s price Number/nullish mapping", async (_label, price, expected) => {
    expect((await mappedRow(rawRow({ price_php: price }))).price_php).toBe(expected);
  });

  it.each([
    ["undefined", undefined],
    ["null", null],
    ["object", {}],
    ["string", "[]"],
  ])("retains empty media defaults for a nonarray %s media value", async (_label, media) => {
    expect(await mappedRow(rawRow({ listing_media: media }))).toMatchObject({
      cover_url: null,
      photo_count: 0,
      has_video: false,
    });
  });

  it("keeps nullish defaults and nonnull falsy selected values without inventing a row schema", async () => {
    expect(await mappedRow({})).toEqual({
      id: undefined,
      title: undefined,
      price_php: 0,
      region: null,
      city: null,
      seller_type: "private",
      boost_until: null,
      category_slug: undefined,
      view_count: 0,
      cover_url: null,
      photo_count: 0,
      has_video: false,
      seller_user_id: null,
      status: undefined,
      attributes: undefined,
      negotiable: null,
      price_hidden: null,
      match_score: 0,
    });
    expect(
      await mappedRow(
        rawRow({
          region: "",
          city: "",
          seller_type: "",
          boost_until: "",
          view_count: 0,
          user_id: "",
          negotiable: false,
          price_hidden: false,
        }),
      ),
    ).toMatchObject({
      region: "",
      city: "",
      seller_type: "",
      boost_until: "",
      view_count: 0,
      seller_user_id: "",
      negotiable: false,
      price_hidden: false,
      match_score: 0,
    });
  });

  it("waits for deferred transport settlement before mapping and returning listings", async () => {
    const pending = deferred<unknown>();
    const flow = fixture(pending.promise);
    let settled = false;
    const result = call({}).then((value) => {
      settled = true;
      return value;
    });
    await vi.waitFor(() => expect(flow.state.settlements).toBe(1));
    expect(settled).toBe(false);
    pending.resolve({ data: [rawRow()], error: null });
    expect(await result).toMatchObject({ listings: [{ id: "synthetic-used-a", match_score: 0 }] });
    expect(flow.state.settlements).toBe(1);
  });

  it("sanitizes deferred rejection after one attempt", async () => {
    const pending = deferred<unknown>();
    const flow = fixture(pending.promise);
    const result = call({});
    await vi.waitFor(() => expect(flow.state.settlements).toBe(1));
    pending.reject(new Error(upstream));
    await rejectsRead(result);
    expect(flow.client.from).toHaveBeenCalledTimes(1);
    expect(flow.state.settlements).toBe(1);
  });
});
