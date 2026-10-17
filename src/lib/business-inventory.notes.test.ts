import { beforeEach, describe, expect, it, vi, type Mock } from "vitest";
import { listBusinessInventory, upsertBusinessInventoryItem } from "./business-inventory.functions";
import { INVENTORY_MEMBER_SELECT } from "./security/restricted-columns";

const mocks = vi.hoisted(() => ({
  auth: { name: "synthetic-required-auth" },
  middlewares: [] as unknown[][],
  enforceLimit: vi.fn(),
  planPayload: vi.fn(),
  PlanLimitError: class extends Error {},
}));
vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => {
    let validate = (data: unknown): unknown => data;
    const builder = {
      middleware: (middlewares: unknown[]) => {
        mocks.middlewares.push(middlewares);
        return builder;
      },
      inputValidator: (validator: (data: unknown) => unknown) => {
        validate = validator;
        return builder;
      },
      handler:
        (handler: (args: { data: unknown; context: unknown }) => unknown) =>
        async (args: { data: unknown; context: unknown }) =>
          handler({ ...args, data: validate(args.data) }),
    };
    return builder;
  },
}));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: mocks.auth }));
vi.mock("@/lib/business-plan-enforcement.server", () => ({
  enforceLimit: mocks.enforceLimit,
  planLimitErrorPayload: mocks.planPayload,
  PlanLimitError: mocks.PlanLimitError,
}));

type Row = Record<string, unknown> & { id: string; business_id: string };
type Result = { data: unknown; error: unknown };
type QueryBuilder = {
  table: string;
  operation: "read" | "insert" | "update";
  payload?: Record<string, unknown>;
  filters: [string, unknown][];
  select: Mock<(columns: string) => QueryBuilder>;
  eq: Mock<(column: string, value: unknown) => QueryBuilder>;
  order: Mock<(column: string, options: unknown) => QueryBuilder>;
  insert: Mock<(payload: Record<string, unknown>) => QueryBuilder>;
  update: Mock<(payload: Record<string, unknown>) => QueryBuilder>;
  single: Mock<() => Promise<Result>>;
  maybeSingle: Mock<() => Promise<Result>>;
  then: (
    resolve: (value: Result) => unknown,
    reject?: (error: unknown) => unknown,
  ) => Promise<unknown>;
};
const businessA = "notes-business-a";
const businessB = "notes-business-b";
const actor = "notes-manager-a";
const itemA = "notes-item-a";
const catalogA = "notes-catalog-a";
const ok = (data: unknown): Result => ({ data, error: null });

function storedRow(overrides: Partial<Row> = {}): Row {
  return {
    id: itemA,
    business_id: businessA,
    name: "Stored synthetic part",
    notes: "Stored note",
    cost: 18,
    supplier: "Stored supplier",
    markup_percentage: 12,
    qty_on_hand: 3,
    ...overrides,
  };
}
function fixture(rows: Row[] = [storedRow()]) {
  const state = {
    rows: rows.map((row) => ({ ...row })),
    queries: [] as QueryBuilder[],
    manager: true,
    member: true,
    canViewCosts: true,
    canonicalActive: true,
    writeError: null as unknown,
    catalogError: null as unknown,
    costGateError: null as unknown,
  };
  function memberRow(row: Row) {
    const copy = { ...row };
    delete copy.cost;
    delete copy.supplier;
    delete copy.markup_percentage;
    return copy;
  }
  function query(table: string): QueryBuilder {
    if (table !== "business_inventory_items" && table !== "parts_catalog")
      throw new Error("Unexpected synthetic table");
    const terminal = (): Result => {
      if (table === "parts_catalog")
        return state.catalogError
          ? { data: null, error: state.catalogError }
          : ok(state.canonicalActive ? { id: catalogA } : null);
      const matches = () =>
        state.rows.filter((row) => builder.filters.every(([key, value]) => row[key] === value));
      if (builder.operation === "read") return ok(matches().map(memberRow));
      if (state.writeError) return { data: null, error: state.writeError };
      if (!builder.payload) throw new Error("Missing synthetic write payload");
      if (builder.operation === "insert") {
        const row = { ...builder.payload, id: "notes-created-item" } as Row;
        state.rows.push(row);
        return ok(memberRow(row));
      }
      const row = matches()[0];
      if (!row) return { data: null, error: new Error("Synthetic scoped row missing") };
      Object.assign(row, builder.payload);
      return ok(memberRow(row));
    };
    const builder: QueryBuilder = {
      table,
      operation: "read",
      filters: [],
      select: vi.fn((_columns: string) => builder),
      eq: vi.fn((column: string, value: unknown) => {
        builder.filters.push([column, value]);
        return builder;
      }),
      order: vi.fn((_column: string, _options: unknown) => builder),
      insert: vi.fn((payload: Record<string, unknown>) => {
        builder.operation = "insert";
        builder.payload = { ...payload };
        return builder;
      }),
      update: vi.fn((payload: Record<string, unknown>) => {
        builder.operation = "update";
        builder.payload = { ...payload };
        return builder;
      }),
      single: vi.fn(async () => terminal()),
      maybeSingle: vi.fn(async () => terminal()),
      then: (resolve, reject) => Promise.resolve().then(terminal).then(resolve, reject),
    };
    state.queries.push(builder);
    return builder;
  }
  const supabase = {
    from: vi.fn(query),
    rpc: vi.fn(async (name: string, args: Record<string, unknown>): Promise<Result> => {
      if (name === "has_business_role") return ok(state.manager);
      if (name === "is_business_member") return ok(state.member);
      if (name === "can_view_business_inventory_costs")
        return state.costGateError
          ? { data: null, error: state.costGateError }
          : ok(state.canViewCosts);
      if (name === "get_business_inventory_costs") {
        const ids = args._item_ids;
        return ok(
          state.rows
            .filter(
              (row) =>
                row.business_id === args._business_id &&
                (!Array.isArray(ids) || ids.includes(row.id)),
            )
            .map((row) => ({
              item_id: row.id,
              cost: row.cost ?? null,
              supplier: row.supplier ?? null,
              markup_percentage: row.markup_percentage ?? null,
            })),
        );
      }
      throw new Error("Unexpected synthetic RPC");
    }),
  };
  return { state, supabase };
}
type Fixture = ReturnType<typeof fixture>;
function call(fn: unknown, data: unknown, flow: Fixture) {
  return (
    fn as (args: {
      data: unknown;
      context: { supabase: Fixture["supabase"]; userId: string };
    }) => Promise<unknown>
  )({ data, context: { supabase: flow.supabase, userId: actor } });
}
function input(overrides: Record<string, unknown> = {}) {
  return {
    id: itemA,
    businessId: businessA,
    name: "  Synthetic replacement  ",
    extra: { notes: "New note" },
    ...overrides,
  };
}
function write(flow: Fixture) {
  const query = flow.state.queries.find((entry) => entry.operation !== "read");
  if (!query || !query.payload) throw new Error("Expected one synthetic write");
  return query;
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.enforceLimit.mockResolvedValue(undefined);
  mocks.planPayload.mockReturnValue({ code: "plan_limit", resource: "inventory_skus" });
});

// The actual validator, handler, cost sanitizer and cost merger execute here.
// The table is an intentionally small JS fixture, not PostgreSQL persistence,
// RLS/role enforcement, a live write, native stock authority or a release gate.
describe("business inventory Notes handler contract", () => {
  it("retains authentication middleware and member-readable Notes projection", () => {
    expect(mocks.middlewares.length).toBeGreaterThanOrEqual(2);
    for (const middleware of mocks.middlewares) expect(middleware).toEqual([mocks.auth]);
    expect(INVENTORY_MEMBER_SELECT.split(",")).toContain("notes");
    expect(INVENTORY_MEMBER_SELECT.split(",")).not.toContain("cost");
  });

  it.each([
    ["multiline", "First line\nSecond line\n"],
    ["whitespace", "  \n\t  "],
    ["Unicode", "Paalaala 🔧 — 日本語"],
    ["empty string", ""],
    ["null", null],
    ["long untruncated text", "Synthetic note ".repeat(800)],
  ])(
    "keeps %s Notes exact through the scoped update, returned row and synthetic list readback",
    async (_label, notes) => {
      const flow = fixture();
      const result = await call(upsertBusinessInventoryItem, input({ extra: { notes } }), flow);
      expect(write(flow).payload!.notes).toBe(notes);
      expect(write(flow).filters).toEqual([
        ["id", itemA],
        ["business_id", businessA],
      ]);
      expect(write(flow).select).toHaveBeenCalledExactlyOnceWith(INVENTORY_MEMBER_SELECT);
      expect(result).toMatchObject({ id: itemA, business_id: businessA, notes });
      const readback = await call(listBusinessInventory, { businessId: businessA }, flow);
      expect(readback).toEqual([expect.objectContaining({ id: itemA, notes })]);
      const read = flow.state.queries.at(-1)!;
      expect(read.filters).toEqual([["business_id", businessA]]);
      expect(read.order).toHaveBeenCalledExactlyOnceWith("name", { ascending: true });
      expect(mocks.enforceLimit).not.toHaveBeenCalled();
    },
  );

  it.each(["Created note\n  Exact spacing  ", null])(
    "includes %s Notes on insert without changing creation plan enforcement",
    async (notes) => {
      const flow = fixture([]);
      const result = await call(
        upsertBusinessInventoryItem,
        input({ id: undefined, extra: { notes } }),
        flow,
      );
      const mutation = write(flow);
      expect(mutation.operation).toBe("insert");
      expect(mutation.payload).toMatchObject({
        business_id: businessA,
        name: "Synthetic replacement",
        notes,
      });
      expect(mutation.filters).toEqual([]);
      expect(mutation.select).toHaveBeenCalledExactlyOnceWith(INVENTORY_MEMBER_SELECT);
      expect(mocks.enforceLimit).toHaveBeenCalledExactlyOnceWith(
        flow.supabase,
        businessA,
        "inventory_skus",
        actor,
      );
      expect(result).toMatchObject({ id: "notes-created-item", notes, cost_restricted: false });
      expect(await call(listBusinessInventory, { businessId: businessA }, flow)).toEqual([
        expect.objectContaining({ notes }),
      ]);
    },
  );

  it.each([
    ["omitted extras", undefined],
    ["null extras", null],
    ["empty extras", {}],
    ["other extras", { description: "Updated description" }],
  ])("does not overwrite stored Notes when %s omit the own Notes field", async (_label, extra) => {
    const flow = fixture();
    const result = await call(upsertBusinessInventoryItem, input({ extra }), flow);
    expect(Object.hasOwn(write(flow).payload!, "notes")).toBe(false);
    expect(result).toMatchObject({ notes: "Stored note" });
    expect(flow.state.rows[0].notes).toBe("Stored note");
  });

  it("does not promote inherited Notes into a writable field", async () => {
    const extra: Record<string, unknown> = Object.create({ notes: 17 });
    extra.description = "Own description";
    const flow = fixture();
    expect(await call(upsertBusinessInventoryItem, input({ extra }), flow)).toMatchObject({
      notes: "Stored note",
      description: "Own description",
    });
    expect(Object.hasOwn(write(flow).payload!, "notes")).toBe(false);
  });

  it.each([
    ["undefined", undefined],
    ["number", 3],
    ["boolean", false],
    ["array", []],
    ["object", { text: "not text" }],
    ["function", () => "not text"],
    ["symbol", Symbol("not text")],
    ["bigint", BigInt(3)],
  ])(
    "rejects own %s Notes before any authorization, table or plan-limit I/O",
    async (_label, notes) => {
      const flow = fixture();
      await expect(
        call(upsertBusinessInventoryItem, input({ id: undefined, extra: { notes } }), flow),
      ).rejects.toThrow("Notes must be text or null");
      expect(flow.supabase.rpc).not.toHaveBeenCalled();
      expect(flow.supabase.from).not.toHaveBeenCalled();
      expect(mocks.enforceLimit).not.toHaveBeenCalled();
      expect(flow.state.rows[0].notes).toBe("Stored note");
    },
  );

  it("retains required-name validation ahead of Notes and every I/O path", async () => {
    const flow = fixture();
    await expect(
      call(
        upsertBusinessInventoryItem,
        input({ name: " \n ", extra: { notes: "Valid note" } }),
        flow,
      ),
    ).rejects.toThrow("Name required");
    expect(flow.supabase.rpc).not.toHaveBeenCalled();
    expect(flow.supabase.from).not.toHaveBeenCalled();
    expect(mocks.enforceLimit).not.toHaveBeenCalled();
  });

  it("preserves manager authorization and refuses Notes without reaching a write or plan check", async () => {
    const flow = fixture();
    flow.state.manager = false;
    await expect(call(upsertBusinessInventoryItem, input({ id: undefined }), flow)).rejects.toThrow(
      "Forbidden",
    );
    expect(flow.supabase.rpc).toHaveBeenCalledExactlyOnceWith("has_business_role", {
      _user: actor,
      _business: businessA,
      _role: "manager",
    });
    expect(flow.supabase.from).not.toHaveBeenCalled();
    expect(mocks.enforceLimit).not.toHaveBeenCalled();
    expect(flow.state.rows[0].notes).toBe("Stored note");
  });

  it("keeps a same-id row in another business outside the update filters", async () => {
    const flow = fixture([
      storedRow({ business_id: businessB, notes: "Other business private note" }),
    ]);
    await expect(call(upsertBusinessInventoryItem, input(), flow)).rejects.toThrow(
      "Synthetic scoped row missing",
    );
    expect(write(flow).filters).toEqual([
      ["id", itemA],
      ["business_id", businessA],
    ]);
    expect(flow.state.rows[0].notes).toBe("Other business private note");
    expect(flow.supabase.rpc.mock.calls.map(([name]) => name)).toEqual(["has_business_role"]);
  });

  it("retains canonical catalogue validation before accepting a Notes write", async () => {
    const flow = fixture();
    await call(upsertBusinessInventoryItem, input({ catalog_part_id: catalogA }), flow);
    const canonical = flow.state.queries[0];
    expect(canonical.table).toBe("parts_catalog");
    expect(canonical.select).toHaveBeenCalledExactlyOnceWith("id");
    expect(canonical.filters).toEqual([
      ["id", catalogA],
      ["active", true],
      ["catalog_status", "active"],
    ]);
    expect(canonical.maybeSingle).toHaveBeenCalledTimes(1);
    expect(write(flow).payload).toMatchObject({ catalog_part_id: catalogA, notes: "New note" });
  });

  it("refuses an inactive canonical product without writing Notes", async () => {
    const flow = fixture();
    flow.state.canonicalActive = false;
    await expect(
      call(upsertBusinessInventoryItem, input({ catalog_part_id: catalogA }), flow),
    ).rejects.toThrow("Select an active canonical catalogue product");
    expect(flow.state.queries).toHaveLength(1);
    expect(flow.state.queries[0].operation).toBe("read");
    expect(flow.state.rows[0].notes).toBe("Stored note");
  });

  it("keeps creation plan-limit refusal separate from Notes success", async () => {
    const flow = fixture();
    const error = new mocks.PlanLimitError("Synthetic limit");
    mocks.enforceLimit.mockRejectedValue(error);
    await expect(
      call(upsertBusinessInventoryItem, input({ id: undefined }), flow),
    ).resolves.toEqual({ code: "plan_limit", resource: "inventory_skus" });
    expect(mocks.planPayload).toHaveBeenCalledExactlyOnceWith(error);
    expect(flow.supabase.from).not.toHaveBeenCalled();
    expect(flow.state.rows[0].notes).toBe("Stored note");
  });

  it("preserves cost omission semantics and existing stock/numeric fields beside Notes", async () => {
    const flow = fixture();
    const result = await call(
      upsertBusinessInventoryItem,
      input({
        qty_on_hand: 4.25,
        reorder_at: 1.5,
        price: 8.75,
        cost: undefined,
        extra: {
          notes: "Stock unchanged by Notes handling",
          qty_on_hold: 0.5,
          qty_on_order: 2.5,
          description: "Existing description",
        },
      }),
      flow,
    );
    const payload = write(flow).payload!;
    expect(Object.hasOwn(payload, "cost")).toBe(false);
    expect(Object.hasOwn(payload, "supplier")).toBe(false);
    expect(Object.hasOwn(payload, "markup_percentage")).toBe(false);
    expect(payload).toMatchObject({
      qty_on_hand: 4.25,
      reorder_at: 1.5,
      price: 8.75,
      qty_on_hold: 0.5,
      qty_on_order: 2.5,
      notes: "Stock unchanged by Notes handling",
    });
    expect(result).toMatchObject({
      cost: 18,
      supplier: "Stored supplier",
      markup_percentage: 12,
      notes: "Stock unchanged by Notes handling",
    });
    expect(flow.supabase.rpc).toHaveBeenCalledWith("can_view_business_inventory_costs", {
      _user: actor,
      _business: businessA,
    });
    expect(flow.supabase.rpc).toHaveBeenCalledWith("get_business_inventory_costs", {
      _business_id: businessA,
      _item_ids: [itemA],
    });
  });

  it("keeps explicit manager cost writes and the extras whitelist unchanged beside Notes", async () => {
    const flow = fixture();
    const result = await call(
      upsertBusinessInventoryItem,
      input({
        cost: null,
        extra: {
          notes: "Allowed note",
          supplier: "New supplier",
          markup_percentage: 7.5,
          business_id: businessB,
          id: "forged-id",
          cost: 999,
          unknown_column: "not allowed",
        },
      }),
      flow,
    );
    const payload = write(flow).payload!;
    expect(payload).toMatchObject({
      business_id: businessA,
      notes: "Allowed note",
      cost: null,
      supplier: "New supplier",
      markup_percentage: 7.5,
    });
    expect(Object.hasOwn(payload, "id")).toBe(false);
    expect(Object.hasOwn(payload, "unknown_column")).toBe(false);
    expect(result).toMatchObject({
      id: itemA,
      business_id: businessA,
      cost: null,
      supplier: "New supplier",
      markup_percentage: 7.5,
      notes: "Allowed note",
    });
  });

  it("retains Notes for a member while cost fields remain redacted by the existing merger", async () => {
    const flow = fixture();
    flow.state.canViewCosts = false;
    const result = await call(listBusinessInventory, { businessId: businessA }, flow);
    expect(result).toEqual([
      expect.objectContaining({ id: itemA, notes: "Stored note", cost_restricted: true }),
    ]);
    const row = (result as Record<string, unknown>[])[0];
    for (const key of ["cost", "supplier", "markup_percentage"])
      expect(Object.hasOwn(row, key)).toBe(false);
    expect(flow.supabase.rpc.mock.calls.map(([name]) => name)).toEqual([
      "is_business_member",
      "can_view_business_inventory_costs",
    ]);
  });

  it("propagates an unconfirmed write error without returning synthetic Notes success", async () => {
    const flow = fixture();
    const error = new Error("Synthetic write not confirmed");
    flow.state.writeError = error;
    await expect(call(upsertBusinessInventoryItem, input(), flow)).rejects.toBe(error);
    expect(flow.state.rows[0].notes).toBe("Stored note");
    expect(flow.supabase.rpc.mock.calls.map(([name]) => name)).toEqual(["has_business_role"]);
  });
});
