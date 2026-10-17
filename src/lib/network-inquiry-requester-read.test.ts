import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { listMyNetworkInquiries } from "./network-stock.functions";

type Registration = {
  method: string;
  middleware: unknown[];
  validators: number;
  callable?: unknown;
};
const mocks = vi.hoisted(() => ({
  auth: { name: "synthetic-requester-auth" },
  registrations: [] as Registration[],
  createClient: vi.fn(() => {
    throw new Error("Unexpected SDK client creation in a context-client-only test");
  }),
}));
vi.mock("@tanstack/react-start", () => ({
  createServerFn: ({ method }: { method: string }) => {
    let validate = (value: unknown): unknown => value;
    const registration: Registration = { method, middleware: [], validators: 0 };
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
        const callable = async (args: { data?: unknown; context?: unknown }) =>
          handler({ data: validate(args.data), context: args.context });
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
const accountA = "synthetic-requester-a";
const accountB = "synthetic-requester-b";
const genericMessage = "Requests could not be loaded.";
const upstreamMessage = "PRIVATE synthetic requester transport detail";
const projection = "*, businesses:business_id(name, slug, city, province)";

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
  return { state, steps, supabase, context: { supabase, userId: accountA } };
}
function call(context: unknown, data?: unknown) {
  return (
    listMyNetworkInquiries as unknown as (args: {
      context: unknown;
      data?: unknown;
    }) => Promise<unknown>
  )({ context, data });
}
async function rejectsRead(promise: Promise<unknown>) {
  try {
    await promise;
  } catch (error) {
    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toBe(genericMessage);
    expect(String(error)).not.toContain(upstreamMessage);
    return;
  }
  throw new Error("Expected the synthetic requester read to reject");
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
    id: "synthetic-inquiry-a",
    requester_user_id: accountA,
    part_name: "Synthetic requested filter",
    sku: "SYN-001",
    quantity: "2.5",
    status: "accepted",
    response_note: "Synthetic reply",
    businesses: Object.freeze({
      name: "Synthetic shop",
      slug: "synthetic-shop",
      city: null,
      province: "Synthetic province",
    }),
    extra_selected_field: "Unchanged selected value",
  });
}

beforeEach(() => {
  mocks.createClient.mockClear();
});
afterEach(() => {
  expect(mocks.createClient).not.toHaveBeenCalled();
  vi.restoreAllMocks();
});

// The real requester handler is exercised through a tiny framework mock;
// Auth is a registration marker, never real middleware/JWT.
// Only this export is invoked, using its supplied synthetic context client.
// No env/key read, SDK client construction, real query/RLS/API/DB, writer,
// row-schema, native ownership or live requester-authorization proof follows.
describe("network inquiry requester read contract", () => {
  it("retains POST, the required-auth marker and no input validator", () => {
    const registration = mocks.registrations.find(
      (entry) => entry.callable === listMyNetworkInquiries,
    );
    expect(registration).toMatchObject({ method: "POST", middleware: [mocks.auth], validators: 0 });
  });

  it("uses the exact context-client query and returns the selected row array without reconstruction", async () => {
    const selected = row();
    const rows = Object.freeze([selected]);
    const flow = fixture({ data: rows, error: null });
    const result = await call(flow.context);
    expect(result).toBe(rows);
    expect((result as readonly unknown[])[0]).toBe(selected);
    expect(flow.steps).toEqual([
      ["from", "network_part_inquiries"],
      ["select", projection],
      ["eq", "requester_user_id", accountA],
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

  it("ignores unvalidated input targeting hints and binds the requester only from context", async () => {
    const flow = fixture();
    await expect(
      call(flow.context, {
        userId: accountB,
        requester_user_id: accountB,
        businessId: "another-synthetic-business",
        limit: 1,
      }),
    ).resolves.toEqual([]);
    expect(flow.steps).toEqual([
      ["from", "network_part_inquiries"],
      ["select", projection],
      ["eq", "requester_user_id", accountA],
      ["order", "created_at", { ascending: false }],
      ["limit", 200],
    ]);
  });

  it("retains container-only passthrough without inventing row DTO or count bounds", async () => {
    const rows = [
      null,
      { arbitrary_selected_value: true, quantity: -2.5, status: "legacy-status" },
      "legacy-selected-row",
    ];
    const flow = fixture({ data: rows, error: null, count: "not-selected-or-validated" });
    expect(await call(flow.context)).toBe(rows);
  });

  it("does not invent a handler-local userId rule beyond the existing middleware boundary", async () => {
    const flow = fixture();
    await expect(call({ supabase: flow.supabase })).resolves.toEqual([]);
    expect(flow.steps).toContainEqual(["eq", "requester_user_id", undefined]);
  });

  it("takes each invocation's client and requester from that invocation's context", async () => {
    const rowsA = [row()];
    const rowsB = [{ id: "synthetic-inquiry-b", requester_user_id: accountB }];
    const first = fixture({ data: rowsA, error: null });
    const second = fixture({ data: rowsB, error: null });
    expect(await call(first.context)).toBe(rowsA);
    expect(await call({ supabase: second.supabase, userId: accountB })).toBe(rowsB);
    expect(first.steps).toContainEqual(["eq", "requester_user_id", accountA]);
    expect(second.steps).toContainEqual(["eq", "requester_user_id", accountB]);
    expect(first.supabase.from).toHaveBeenCalledTimes(1);
    expect(second.supabase.from).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["null", null],
    ["undefined", undefined],
    ["missing client", {}],
    ["null client", { supabase: null, userId: accountA }],
    ["client without from", { supabase: {}, userId: accountA }],
  ])("sanitizes %s context failures within the selected handler", async (_label, context) => {
    await rejectsRead(call(context));
  });

  it.each(["supabase", "userId"])(
    "sanitizes a throwing context %s accessor before query dispatch",
    async (property) => {
      const flow = fixture();
      const context = Object.defineProperty({ ...flow.context }, property, {
        get: () => {
          throw new Error(upstreamMessage);
        },
      });
      await rejectsRead(call(context));
      expect(flow.supabase.from).not.toHaveBeenCalled();
    },
  );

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
  ])("rejects a provider %s even when selected rows coexist with it", async (_label, error) => {
    const flow = fixture({ data: [row()], error });
    await rejectsRead(call(flow.context));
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
    "rejects %s data rather than normalizing it to healthy empty requests",
    async (_label, data) => {
      const flow = fixture({ data, error: null });
      await rejectsRead(call(flow.context));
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

  it("sanitizes a deferred query rejection without creating another client or retrying", async () => {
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
