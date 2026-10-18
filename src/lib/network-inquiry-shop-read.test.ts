import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { listShopInquiries } from "./network-stock.functions";

type Registration = {
  method: string;
  middleware: unknown[];
  validators: number;
  validated: unknown[];
  callable?: unknown;
};
const mocks = vi.hoisted(() => ({
  auth: { name: "synthetic-shop-auth" },
  registrations: [] as Registration[],
  createClient: vi.fn(() => {
    throw new Error("Unexpected SDK client creation in a context-client-only test");
  }),
}));
vi.mock("@tanstack/react-start", () => ({
  createServerFn: ({ method }: { method: string }) => {
    let validate = (value: unknown): unknown => value;
    const registration: Registration = {
      method,
      middleware: [],
      validators: 0,
      validated: [],
    };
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
      handler: (handler: (args: { data: unknown; context: unknown }) => unknown) => {
        const callable = async (args: { data?: unknown; context?: unknown }) => {
          const data = validate(args.data);
          registration.validated.push(data);
          return handler({ data, context: args.context });
        };
        registration.callable = callable;
        return callable;
      },
    };
    return builder;
  },
}));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: mocks.auth }));
vi.mock("@supabase/supabase-js", () => ({ createClient: mocks.createClient }));

type Step = [string, ...unknown[]];
type Fluent = {
  select: (columns: string) => Fluent;
  eq: (column: string, value: unknown) => Fluent;
  order: (column: string, options: unknown) => Fluent;
  limit: (value: number) => Fluent;
  then: (
    resolve: (value: unknown) => unknown,
    reject?: (error: unknown) => unknown,
  ) => Promise<unknown>;
};
const businessA = "a1000000-0000-4000-8000-000000000001";
const businessB = "a1000000-0000-4000-8000-000000000002";
const genericMessage = "Shop inquiries could not be loaded.";
const upstreamMessage = "PRIVATE synthetic shop transport detail";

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
    if (state.throwAt === method) throw new Error(upstreamMessage);
    return query;
  };
  const query: Fluent = {
    select: (columns) => step("select", columns),
    eq: (column, value) => step("eq", column, value),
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
  const supabase = { from: vi.fn((table: string) => step("from", table)) };
  return { state, steps, supabase, context: { supabase, userId: "synthetic-shop-member" } };
}
function call(context: unknown, data: unknown = { businessId: businessA }) {
  return (
    listShopInquiries as unknown as (args: { context: unknown; data: unknown }) => Promise<unknown>
  )({ context, data });
}
function registration() {
  const selected = mocks.registrations.find((entry) => entry.callable === listShopInquiries);
  if (!selected) throw new Error("Missing synthetic shop-read registration");
  return selected;
}
async function rejectsRead(promise: Promise<unknown>) {
  try {
    await promise;
  } catch (error) {
    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toBe(genericMessage);
    expect(String(error)).not.toContain(upstreamMessage);
    return error as Error;
  }
  throw new Error("Expected the synthetic shop read to reject");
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
function row() {
  return Object.freeze({
    id: "synthetic-shop-inquiry-a",
    business_id: businessA,
    requester_user_id: "synthetic-requester",
    contact_name: "Synthetic requester",
    contact_email: "synthetic@example.invalid",
    part_name: "Synthetic requested filter",
    quantity: "2.5",
    status: "accepted",
    response_note: "Synthetic reply",
    extra_selected_field: "Unchanged selected value",
  });
}

beforeEach(() => {
  mocks.createClient.mockClear();
  for (const entry of mocks.registrations) entry.validated.length = 0;
});
afterEach(() => {
  expect(mocks.createClient).not.toHaveBeenCalled();
  vi.restoreAllMocks();
});

// The actual validator and this selected handler run through a tiny framework
// mock. Auth is only a registration marker; no real middleware/JWT is executed.
// Invalid input can prove pre-handler context/query isolation, not ordering
// before real Auth I/O. Only the supplied synthetic context client is used.
// No env/key read, SDK construction, other export/writer, real provider/RLS/API/
// DB, membership policy, native ownership or live authorization proof follows.
describe("network inquiry shop read contract", () => {
  it("retains POST, the required-auth marker and the single input validator", () => {
    expect(registration()).toMatchObject({
      method: "POST",
      middleware: [mocks.auth],
      validators: 1,
    });
  });

  it("uses the exact business query and returns the selected row array without reconstruction", async () => {
    const selected = row();
    const rows = Object.freeze([selected]);
    const flow = fixture({ data: rows, error: null });
    const result = await call(flow.context);
    expect(result).toBe(rows);
    expect((result as readonly unknown[])[0]).toBe(selected);
    expect(flow.steps).toEqual([
      ["from", "network_part_inquiries"],
      ["select", "*"],
      ["eq", "business_id", businessA],
      ["order", "created_at", { ascending: false }],
      ["limit", 200],
    ]);
    expect(flow.supabase.from).toHaveBeenCalledExactlyOnceWith("network_part_inquiries");
    expect(flow.state.settlements).toBe(1);
  });

  it("preserves a genuine successful empty array and its identity", async () => {
    const rows: unknown[] = [];
    const flow = fixture({ data: rows, error: null });
    expect(await call(flow.context)).toBe(rows);
  });

  it("strips unknown input keys and binds only the parsed businessId without changing the fixed limit", async () => {
    const flow = fixture();
    const data = Object.freeze({
      businessId: businessB,
      requester_user_id: "another-synthetic-requester",
      userId: "another-synthetic-member",
      limit: 1,
      order: "ascending",
    });
    await expect(call(flow.context, data)).resolves.toEqual([]);
    expect(registration().validated).toEqual([{ businessId: businessB }]);
    expect(registration().validated[0]).not.toBe(data);
    expect(flow.steps).toEqual([
      ["from", "network_part_inquiries"],
      ["select", "*"],
      ["eq", "business_id", businessB],
      ["order", "created_at", { ascending: false }],
      ["limit", 200],
    ]);
  });

  it("does not invent handler-local membership or context userId targeting rules", async () => {
    const flow = fixture();
    const unexpectedContextRead = vi.fn(() => {
      throw new Error("Unexpected synthetic membership or targeting access");
    });
    const context = Object.defineProperties(
      { supabase: flow.supabase },
      {
        userId: { get: unexpectedContextRead },
        businessId: { get: unexpectedContextRead },
        membership: { get: unexpectedContextRead },
      },
    );
    await expect(call(context, { businessId: businessB })).resolves.toEqual([]);
    expect(unexpectedContextRead).not.toHaveBeenCalled();
    expect(flow.steps).toContainEqual(["eq", "business_id", businessB]);
  });

  it("retains container-only passthrough without adding row DTO or count validation", async () => {
    const rows = [
      null,
      { arbitrary_selected_value: true, quantity: -2.5, status: "legacy-status" },
      "legacy-selected-row",
    ];
    const flow = fixture({ data: rows, error: null, count: "not-selected-or-validated" });
    expect(await call(flow.context)).toBe(rows);
  });

  it("takes each invocation's context client and parsed business rather than reusing an earlier one", async () => {
    const rowsA = [row()];
    const rowsB = [{ id: "synthetic-shop-inquiry-b", business_id: businessB }];
    const first = fixture({ data: rowsA, error: null });
    const second = fixture({ data: rowsB, error: null });
    expect(await call(first.context, { businessId: businessA })).toBe(rowsA);
    expect(await call(second.context, { businessId: businessB })).toBe(rowsB);
    expect(first.steps).toContainEqual(["eq", "business_id", businessA]);
    expect(second.steps).toContainEqual(["eq", "business_id", businessB]);
    expect(first.supabase.from).toHaveBeenCalledTimes(1);
    expect(second.supabase.from).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["missing input", undefined],
    ["null input", null],
    ["array input", []],
    ["missing businessId", {}],
    ["undefined businessId", { businessId: undefined }],
    ["null businessId", { businessId: null }],
    ["numeric businessId", { businessId: 12 }],
    ["empty businessId", { businessId: "" }],
    ["invalid UUID", { businessId: "not-a-uuid" }],
    ["padded UUID", { businessId: ` ${businessA} ` }],
  ])(
    "rejects %s in the actual validator before handler context or query I/O",
    async (_label, data) => {
      const flow = fixture();
      const contextRead = vi.fn(() => {
        throw new Error(upstreamMessage);
      });
      const context = Object.defineProperty({}, "supabase", { get: contextRead });
      const result = (
        listShopInquiries as unknown as (args: {
          context: unknown;
          data: unknown;
        }) => Promise<unknown>
      )({ context, data });
      await expect(result).rejects.toMatchObject({ name: "ZodError" });
      expect(contextRead).not.toHaveBeenCalled();
      expect(flow.supabase.from).not.toHaveBeenCalled();
      expect(registration().validated).toEqual([]);
    },
  );

  it.each([
    ["null", null],
    ["undefined", undefined],
    ["missing client", {}],
    ["null client", { supabase: null }],
    ["client without from", { supabase: {} }],
  ])(
    "sanitizes %s context failures after valid input reaches the handler",
    async (_label, context) => {
      await rejectsRead(call(context));
      expect(registration().validated).toEqual([{ businessId: businessA }]);
    },
  );

  it("sanitizes a throwing context client accessor before query dispatch", async () => {
    const flow = fixture();
    const context = Object.defineProperty({}, "supabase", {
      get: () => {
        throw new Error(upstreamMessage);
      },
    });
    await rejectsRead(call(context));
    expect(flow.supabase.from).not.toHaveBeenCalled();
  });

  it.each(["from", "select", "eq", "order", "limit"])(
    "sanitizes a %s builder exception without awaiting a query",
    async (method) => {
      const flow = fixture();
      flow.state.throwAt = method;
      await rejectsRead(call(flow.context));
      expect(flow.state.settlements).toBe(0);
    },
  );

  it.each([
    ["Error", new Error(upstreamMessage)],
    ["string", upstreamMessage],
    ["object", { message: upstreamMessage }],
    ["Forbidden-looking Error", new Error("Forbidden")],
  ])(
    "sanitizes a rejected %s transport outcome without exposing provider text",
    async (_label, error) => {
      const flow = fixture();
      flow.state.rejection = error;
      await rejectsRead(call(flow.context));
      expect(flow.state.settlements).toBe(1);
    },
  );

  it.each([
    ["Error", new Error(upstreamMessage)],
    ["object", { message: upstreamMessage }],
    ["fixed-message-looking Error", new Error(genericMessage)],
  ])("rejects a provider %s even when selected rows coexist with it", async (_label, error) => {
    const flow = fixture({ data: [row()], error });
    const rejected = await rejectsRead(call(flow.context));
    expect(rejected).not.toBe(error);
    expect(flow.state.settlements).toBe(1);
  });

  it.each([
    ["null", null],
    ["undefined", undefined],
    ["object", {}],
    ["string", "[]"],
    ["boolean", false],
    ["number", 0],
  ])(
    "rejects %s data rather than normalizing it to healthy empty inquiries",
    async (_label, data) => {
      await rejectsRead(call(fixture({ data, error: null }).context));
    },
  );

  it.each([
    ["null", null],
    ["undefined", undefined],
    ["array", []],
  ])("sanitizes a malformed %s result envelope", async (_label, result) => {
    const flow = fixture();
    flow.state.result = result;
    await rejectsRead(call(flow.context));
  });

  it.each(["data", "error"])(
    "sanitizes a throwing result %s accessor instead of returning rows",
    async (property) => {
      const result = Object.defineProperty({ data: [row()], error: null }, property, {
        get: () => {
          throw new Error(upstreamMessage);
        },
      });
      await rejectsRead(call(fixture(result).context));
    },
  );

  it("waits for deferred query settlement before returning the exact selected array", async () => {
    const pending = deferred<unknown>();
    const flow = fixture(pending.promise);
    const rows = [row()];
    let settled = false;
    const result = call(flow.context).then((value) => {
      settled = true;
      return value;
    });
    await Promise.resolve();
    expect(flow.state.settlements).toBe(1);
    expect(settled).toBe(false);
    pending.resolve({ data: rows, error: null });
    expect(await result).toBe(rows);
    expect(settled).toBe(true);
  });

  it("sanitizes a deferred rejection without creating another client or retrying", async () => {
    const pending = deferred<unknown>();
    const flow = fixture(pending.promise);
    const result = call(flow.context);
    await Promise.resolve();
    expect(flow.state.settlements).toBe(1);
    pending.reject(new Error(upstreamMessage));
    await rejectsRead(result);
    expect(flow.supabase.from).toHaveBeenCalledTimes(1);
    expect(flow.state.settlements).toBe(1);
  });
});
