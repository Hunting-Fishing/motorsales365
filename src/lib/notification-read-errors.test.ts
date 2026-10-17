import { afterEach, describe, expect, it, vi } from "vitest";
import { getWorkspaceNotifications } from "./workspace-notifications.functions";
import { listMyNotifications } from "./user-notifications.functions";

const mocks = vi.hoisted(() => ({
  auth: { name: "synthetic-notification-auth" },
  registrations: [] as { method: string; middleware: unknown[] }[],
}));
vi.mock("@tanstack/react-start", () => ({
  createServerFn: ({ method }: { method: string }) => {
    let validate = (data: unknown): unknown => data;
    const registration = { method, middleware: [] as unknown[] };
    mocks.registrations.push(registration);
    const builder = {
      middleware: (middleware: unknown[]) => {
        registration.middleware = middleware;
        return builder;
      },
      inputValidator: (validator: (data: unknown) => unknown) => {
        validate = validator;
        return builder;
      },
      handler:
        (handler: (args: { data: unknown; context: unknown }) => unknown) =>
        async (args: { data?: unknown; context: unknown }) =>
          handler({ ...args, data: validate(args.data) }),
    };
    return builder;
  },
}));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: mocks.auth }));

type Result = { data?: unknown; error?: unknown; count?: unknown };
type Step = [string, ...unknown[]];
type Plan = { table: string; result?: unknown; rejectWith?: unknown };
type Query = {
  table: string;
  steps: Step[];
  select: (columns: string, options?: unknown) => Query;
  eq: (column: string, value: unknown) => Query;
  in: (column: string, value: unknown) => Query;
  gte: (column: string, value: unknown) => Query;
  is: (column: string, value: unknown) => Query;
  order: (column: string, options: unknown) => Query;
  limit: (value: number) => Query;
  maybeSingle: () => Promise<unknown>;
  then: (
    resolve: (value: unknown) => unknown,
    reject?: (error: unknown) => unknown,
  ) => Promise<unknown>;
};
const accountId = "synthetic-notification-member";
const businessId = "synthetic-notification-business";
const ownerId = "synthetic-notification-owner";
const rawMessage = "PRIVATE upstream notification failure";
const workspaceError = "Workspace notifications could not be loaded.";
const personalError = "Notifications could not be loaded.";
const currentTime = Date.parse("2026-10-18T13:00:00.000Z");
const personalColumns =
  "id, category, title, body, link_url, entity_type, entity_id, metadata, read_at, created_at";
const listTables = ["tow_requests", "business_inquiries", "business_bookings", "messages"] as const;
const ok = (data: unknown): Result => ({ data, error: null });
const personalItem = {
  id: "synthetic-notification-a",
  category: "creative",
  title: "Synthetic notice",
  body: "Synthetic body",
  link_url: "/synthetic",
  entity_type: null,
  entity_id: null,
  metadata: {},
  read_at: null,
  created_at: "2026-10-18T12:00:00.000Z",
};
const workspaceRows = {
  tow: [
    {
      id: "synthetic-tow",
      vehicle_summary: "Synthetic vehicle",
      pickup_city: "Synthetic city",
      status: "open",
      urgency: "normal",
      created_at: "2026-10-18T12:00:00.000Z",
    },
  ],
  inquiries: [
    {
      id: "synthetic-inquiry",
      name: "Synthetic person",
      message: "Synthetic inquiry",
      created_at: "2026-10-18T12:00:00.000Z",
      status: "new",
    },
  ],
  bookings: [
    {
      id: "synthetic-booking",
      customer_name: "Synthetic person",
      starts_at: "2026-10-19T12:00:00.000Z",
      created_at: "2026-10-18T12:00:00.000Z",
      status: "pending",
    },
  ],
  messages: [
    {
      id: "synthetic-message",
      body: "Synthetic message",
      created_at: "2026-10-18T12:00:00.000Z",
      listing_id: null,
      sender_id: "synthetic-sender",
    },
  ],
};

function client(plans: Plan[], membership: unknown = ok(true), membershipRejection?: unknown) {
  const queries: Query[] = [];
  const sequence: string[] = [];
  let next = 0;
  const rpc = vi.fn(async (name: string, _args: unknown) => {
    sequence.push(`rpc:${name}`);
    if (membershipRejection !== undefined) throw membershipRejection;
    return membership;
  });
  const from = vi.fn((table: string) => {
    sequence.push(`from:${table}`);
    const plan = plans[next++];
    if (!plan || plan.table !== table)
      throw new Error("Unexpected synthetic notification query or retry");
    const result = () =>
      plan.rejectWith !== undefined
        ? Promise.reject(plan.rejectWith)
        : Promise.resolve(plan.result);
    const step = (name: string, ...args: unknown[]) => {
      query.steps.push([name, ...args]);
      return query;
    };
    const query: Query = {
      table,
      steps: [],
      select: (columns, options) =>
        options === undefined ? step("select", columns) : step("select", columns, options),
      eq: (column, value) => step("eq", column, value),
      in: (column, value) => step("in", column, value),
      gte: (column, value) => step("gte", column, value),
      is: (column, value) => step("is", column, value),
      order: (column, options) => step("order", column, options),
      limit: (value) => step("limit", value),
      maybeSingle: () => {
        step("maybeSingle");
        return result();
      },
      then: (resolve, reject) => result().then(resolve, reject),
    };
    queries.push(query);
    return query;
  });
  return { supabase: { rpc, from }, queries, sequence };
}
type Client = ReturnType<typeof client>;
function call(fn: unknown, data: unknown, flow: Client) {
  return (
    fn as (args: {
      data: unknown;
      context: { supabase: Client["supabase"]; userId: string };
    }) => Promise<unknown>
  )({ data, context: { supabase: flow.supabase, userId: accountId } });
}
function workspacePlans(owner: unknown = ok({ owner_id: ownerId })): Plan[] {
  return [
    { table: "businesses", result: owner },
    { table: "tow_requests", result: ok(workspaceRows.tow) },
    { table: "business_inquiries", result: ok(workspaceRows.inquiries) },
    { table: "business_bookings", result: ok(workspaceRows.bookings) },
    { table: "messages", result: ok(workspaceRows.messages) },
  ];
}
function personalPlans(
  items: Result = ok([personalItem]),
  count: Result = { count: 1, error: null },
): Plan[] {
  return [
    { table: "user_notifications", result: items },
    { table: "user_notifications", result: count },
  ];
}
function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((yes) => {
    resolve = yes;
  });
  return { promise, resolve };
}
async function rejectsRead(promise: Promise<unknown>, message: string) {
  try {
    await promise;
  } catch (error) {
    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toBe(message);
    expect(String(error)).not.toContain(rawMessage);
    return;
  }
  throw new Error("Expected the synthetic notification read to reject");
}

afterEach(() => {
  vi.restoreAllMocks();
});

// Actual input validators and read handlers; only the framework chain, Auth
// middleware registration and fluent transport are synthetic. No writer is
// invoked, and these tests do not establish real Auth/RLS/API/DB correctness.
describe("notification read failure contracts", () => {
  it("preserves POST and required-auth middleware registrations", () => {
    expect(mocks.registrations.length).toBeGreaterThanOrEqual(4);
    for (const registration of mocks.registrations)
      expect(registration).toEqual({ method: "POST", middleware: [mocks.auth] });
  });

  describe("workspace reads", () => {
    it("preserves membership, owner lookup, all four list vectors and the original DTO", async () => {
      vi.spyOn(Date, "now").mockReturnValue(currentTime);
      const flow = client(workspacePlans());
      await expect(call(getWorkspaceNotifications, { businessId }, flow)).resolves.toEqual({
        ...workspaceRows,
        ownerId,
      });
      expect(flow.supabase.rpc).toHaveBeenCalledExactlyOnceWith("is_business_member", {
        _user: accountId,
        _business: businessId,
      });
      expect(flow.sequence).toEqual([
        "rpc:is_business_member",
        "from:businesses",
        ...listTables.map((table) => `from:${table}`),
      ]);
      expect(flow.queries.map((query) => query.steps)).toEqual([
        [["select", "owner_id"], ["eq", "id", businessId], ["maybeSingle"]],
        [
          ["select", "id,vehicle_summary,pickup_city,status,urgency,created_at"],
          ["eq", "provider_id", ownerId],
          ["in", "status", ["open", "accepted"]],
          ["gte", "created_at", "2026-10-11T13:00:00.000Z"],
          ["order", "created_at", { ascending: false }],
          ["limit", 10],
        ],
        [
          ["select", "id,name,message,created_at,status"],
          ["eq", "business_id", businessId],
          ["eq", "status", "new"],
          ["order", "created_at", { ascending: false }],
          ["limit", 10],
        ],
        [
          ["select", "id,customer_name,starts_at,created_at,status"],
          ["eq", "business_id", businessId],
          ["eq", "status", "pending"],
          ["order", "created_at", { ascending: false }],
          ["limit", 10],
        ],
        [
          ["select", "id,body,created_at,listing_id,sender_id"],
          ["eq", "recipient_id", ownerId],
          ["is", "read_at", null],
          ["order", "created_at", { ascending: false }],
          ["limit", 10],
        ],
      ]);
    });

    it("does not start the owner lookup before verified membership or lists before the owner lookup settles", async () => {
      const membership = deferred<Result>();
      const owner = deferred<Result>();
      const flow = client(workspacePlans(owner.promise), membership.promise);
      const result = call(getWorkspaceNotifications, { businessId }, flow);
      expect(flow.supabase.from).not.toHaveBeenCalled();
      membership.resolve(ok(true));
      await vi.waitFor(() =>
        expect(flow.supabase.from).toHaveBeenCalledExactlyOnceWith("businesses"),
      );
      expect(flow.queries[0].steps).toEqual([
        ["select", "owner_id"],
        ["eq", "id", businessId],
        ["maybeSingle"],
      ]);
      owner.resolve(ok({ owner_id: ownerId }));
      await expect(result).resolves.toEqual({ ...workspaceRows, ownerId });
      expect(flow.sequence).toEqual([
        "rpc:is_business_member",
        "from:businesses",
        ...listTables.map((table) => `from:${table}`),
      ]);
    });

    it("retains valid empty lists as a successful empty workspace DTO", async () => {
      const plans = workspacePlans();
      for (const plan of plans.slice(1)) plan.result = ok([]);
      await expect(call(getWorkspaceNotifications, { businessId }, client(plans))).resolves.toEqual(
        { tow: [], inquiries: [], bookings: [], messages: [], ownerId },
      );
    });

    it.each([
      ["missing business row", null],
      ["explicit null owner", { owner_id: null }],
    ])(
      "preserves %s while skipping only owner-dependent tow and messages",
      async (_label, owner) => {
        const flow = client([
          { table: "businesses", result: ok(owner) },
          { table: "business_inquiries", result: ok(workspaceRows.inquiries) },
          { table: "business_bookings", result: ok(workspaceRows.bookings) },
        ]);
        await expect(call(getWorkspaceNotifications, { businessId }, flow)).resolves.toEqual({
          tow: [],
          inquiries: workspaceRows.inquiries,
          bookings: workspaceRows.bookings,
          messages: [],
          ownerId: null,
        });
        expect(flow.sequence).toEqual([
          "rpc:is_business_member",
          "from:businesses",
          "from:business_inquiries",
          "from:business_bookings",
        ]);
        expect(flow.queries.slice(1).map((query) => query.steps)).toEqual([
          [
            ["select", "id,name,message,created_at,status"],
            ["eq", "business_id", businessId],
            ["eq", "status", "new"],
            ["order", "created_at", { ascending: false }],
            ["limit", 10],
          ],
          [
            ["select", "id,customer_name,starts_at,created_at,status"],
            ["eq", "business_id", businessId],
            ["eq", "status", "pending"],
            ["order", "created_at", { ascending: false }],
            ["limit", 10],
          ],
        ]);
      },
    );

    it("does not normalize a verified nonblank owner id before using the existing filters", async () => {
      const suppliedOwner = "  synthetic-owner-with-space  ";
      const flow = client(workspacePlans(ok({ owner_id: suppliedOwner })));
      expect(await call(getWorkspaceNotifications, { businessId }, flow)).toEqual({
        ...workspaceRows,
        ownerId: suppliedOwner,
      });
      expect(flow.queries[1].steps).toContainEqual(["eq", "provider_id", suppliedOwner]);
      expect(flow.queries[4].steps).toContainEqual(["eq", "recipient_id", suppliedOwner]);
    });

    it("uses Forbidden only for verified false membership and starts no private lookup", async () => {
      const flow = client([], ok(false));
      await rejectsRead(call(getWorkspaceNotifications, { businessId }, flow), "Forbidden");
      expect(flow.supabase.from).not.toHaveBeenCalled();
    });

    it.each([
      ["null", null],
      ["undefined", undefined],
      ["zero", 0],
      ["one", 1],
      ["string", "true"],
      ["object", {}],
      ["array", []],
    ])(
      "rejects malformed %s membership data rather than treating it as an authorization result",
      async (_label, membership) => {
        const flow = client([], ok(membership));
        await rejectsRead(call(getWorkspaceNotifications, { businessId }, flow), workspaceError);
        expect(flow.supabase.from).not.toHaveBeenCalled();
      },
    );

    it.each([true, false])(
      "rejects membership errors even when they coexist with boolean %s data",
      async (membership) => {
        const flow = client([], { data: membership, error: { message: rawMessage } });
        await rejectsRead(call(getWorkspaceNotifications, { businessId }, flow), workspaceError);
        expect(flow.supabase.from).not.toHaveBeenCalled();
      },
    );

    it.each([
      ["null", null],
      ["undefined", undefined],
      ["array", []],
    ])(
      "rejects a malformed %s membership envelope before owner reads",
      async (_label, envelope) => {
        const flow = client([], Promise.resolve(envelope));
        await rejectsRead(call(getWorkspaceNotifications, { businessId }, flow), workspaceError);
        expect(flow.supabase.from).not.toHaveBeenCalled();
      },
    );

    it.each([rawMessage, "Forbidden"])(
      "sanitizes rejected membership transport text %s without spoofing native denial",
      async (message) => {
        const flow = client([], ok(true), new Error(message));
        await rejectsRead(call(getWorkspaceNotifications, { businessId }, flow), workspaceError);
        expect(flow.supabase.from).not.toHaveBeenCalled();
      },
    );

    it("rejects an owner query error even with a usable owner id", async () => {
      const flow = client([
        {
          table: "businesses",
          result: { data: { owner_id: ownerId }, error: { message: rawMessage } },
        },
      ]);
      await rejectsRead(call(getWorkspaceNotifications, { businessId }, flow), workspaceError);
      expect(flow.supabase.from).toHaveBeenCalledExactlyOnceWith("businesses");
    });

    it.each([
      ["undefined", undefined],
      ["missing field", {}],
      ["array", []],
      ["undefined owner", { owner_id: undefined }],
      ["blank owner", { owner_id: "" }],
      ["whitespace owner", { owner_id: " \n " }],
      ["number owner", { owner_id: 7 }],
      ["boolean owner", { owner_id: false }],
      ["string row", ownerId],
    ])("rejects malformed %s owner data without returning partial lists", async (_label, owner) => {
      const flow = client([{ table: "businesses", result: ok(owner) }]);
      await rejectsRead(call(getWorkspaceNotifications, { businessId }, flow), workspaceError);
      expect(flow.supabase.from).toHaveBeenCalledExactlyOnceWith("businesses");
    });

    it("does not treat an inherited owner id as a verified own owner field", async () => {
      const flow = client([
        { table: "businesses", result: ok(Object.create({ owner_id: ownerId })) },
      ]);
      await rejectsRead(call(getWorkspaceNotifications, { businessId }, flow), workspaceError);
      expect(flow.supabase.from).toHaveBeenCalledExactlyOnceWith("businesses");
    });

    it.each([
      ["null", null],
      ["undefined", undefined],
      ["array", []],
    ])("rejects a malformed %s owner envelope without starting lists", async (_label, envelope) => {
      const flow = client([{ table: "businesses", result: envelope }]);
      await rejectsRead(call(getWorkspaceNotifications, { businessId }, flow), workspaceError);
      expect(flow.supabase.from).toHaveBeenCalledExactlyOnceWith("businesses");
    });

    it("sanitizes rejected owner transport errors without starting any lists", async () => {
      const flow = client([{ table: "businesses", rejectWith: new Error(rawMessage) }]);
      await rejectsRead(call(getWorkspaceNotifications, { businessId }, flow), workspaceError);
      expect(flow.supabase.from).toHaveBeenCalledExactlyOnceWith("businesses");
    });

    for (const table of listTables) {
      it.each([
        [
          "error with existing rows",
          { data: [{ id: "untrusted-partial-row" }], error: { message: rawMessage } },
        ],
        ["null data", ok(null)],
        ["undefined data", ok(undefined)],
        ["nonarray data", ok({ id: "not-a-list" })],
        ["null envelope", null],
        ["undefined envelope", undefined],
        ["array envelope", []],
      ])(
        `rejects ${table} %s instead of returning a partly healthy workspace`,
        async (_label, response) => {
          const plans = workspacePlans();
          plans.find((plan) => plan.table === table)!.result = response;
          const flow = client(plans);
          await rejectsRead(call(getWorkspaceNotifications, { businessId }, flow), workspaceError);
          expect(flow.queries.map((query) => query.table)).toEqual(["businesses", ...listTables]);
        },
      );

      it(`sanitizes rejected ${table} transport errors rather than returning partial workspace rows`, async () => {
        const plans = workspacePlans();
        plans.find((plan) => plan.table === table)!.rejectWith = new Error(rawMessage);
        await rejectsRead(
          call(getWorkspaceNotifications, { businessId }, client(plans)),
          workspaceError,
        );
      });
    }
  });

  describe("personal reads", () => {
    it.each([
      ["empty options", {}],
      ["omitted options", undefined],
      ["null options", null],
    ])("preserves default limit and exact item/count vectors for %s", async (_label, options) => {
      const flow = client(personalPlans());
      await expect(call(listMyNotifications, options, flow)).resolves.toEqual({
        items: [personalItem],
        unreadCount: 1,
      });
      expect(flow.supabase.rpc).not.toHaveBeenCalled();
      expect(flow.sequence).toEqual(["from:user_notifications", "from:user_notifications"]);
      expect(flow.queries.map((query) => query.steps)).toEqual([
        [
          ["select", personalColumns],
          ["eq", "user_id", accountId],
          ["order", "created_at", { ascending: false }],
          ["limit", 20],
        ],
        [
          ["select", "id", { count: "exact", head: true }],
          ["eq", "user_id", accountId],
          ["is", "read_at", null],
        ],
      ]);
    });

    it("preserves explicit limit, unreadOnly and category while count remains category-scoped and unbounded", async () => {
      const flow = client(personalPlans());
      await expect(
        call(listMyNotifications, { limit: 37, unreadOnly: true, category: "creative" }, flow),
      ).resolves.toEqual({ items: [personalItem], unreadCount: 1 });
      expect(flow.queries.map((query) => query.steps)).toEqual([
        [
          ["select", personalColumns],
          ["eq", "user_id", accountId],
          ["order", "created_at", { ascending: false }],
          ["limit", 37],
          ["is", "read_at", null],
          ["eq", "category", "creative"],
        ],
        [
          ["select", "id", { count: "exact", head: true }],
          ["eq", "user_id", accountId],
          ["is", "read_at", null],
          ["eq", "category", "creative"],
        ],
      ]);
    });

    it("keeps unreadOnly false off the item query while still filtering unread counts and preserving category text", async () => {
      const flow = client(personalPlans());
      await call(
        listMyNotifications,
        { limit: 100, unreadOnly: false, category: "  creative  " },
        flow,
      );
      expect(flow.queries[0].steps).toEqual([
        ["select", personalColumns],
        ["eq", "user_id", accountId],
        ["order", "created_at", { ascending: false }],
        ["limit", 100],
        ["eq", "category", "  creative  "],
      ]);
      expect(flow.queries[1].steps).toEqual([
        ["select", "id", { count: "exact", head: true }],
        ["eq", "user_id", accountId],
        ["is", "read_at", null],
        ["eq", "category", "  creative  "],
      ]);
    });

    it.each([0, 4, Number.MAX_SAFE_INTEGER])(
      "preserves valid unread count %s even when recent items are nonempty",
      async (unreadCount) => {
        const flow = client(personalPlans(ok([personalItem]), { count: unreadCount, error: null }));
        await expect(call(listMyNotifications, {}, flow)).resolves.toEqual({
          items: [personalItem],
          unreadCount,
        });
      },
    );

    it("does not infer an unread count of zero from a valid empty item window", async () => {
      const flow = client(personalPlans(ok([]), { count: 9, error: null }));
      await expect(call(listMyNotifications, {}, flow)).resolves.toEqual({
        items: [],
        unreadCount: 9,
      });
    });

    it("retains a verified empty list and zero count as a successful empty personal DTO", async () => {
      const flow = client(personalPlans(ok([]), { count: 0, error: null }));
      await expect(call(listMyNotifications, {}, flow)).resolves.toEqual({
        items: [],
        unreadCount: 0,
      });
    });

    it("does not construct the unread count query before the item read settles successfully", async () => {
      const items = deferred<Result>();
      const plans = personalPlans();
      plans[0].result = items.promise;
      const flow = client(plans);
      const result = call(listMyNotifications, {}, flow);
      expect(flow.supabase.from).toHaveBeenCalledExactlyOnceWith("user_notifications");
      expect(flow.queries).toHaveLength(1);
      items.resolve(ok([personalItem]));
      await expect(result).resolves.toEqual({ items: [personalItem], unreadCount: 1 });
      expect(flow.supabase.from).toHaveBeenCalledTimes(2);
    });

    it("rejects count errors even when a valid count coexists with them", async () => {
      const flow = client(
        personalPlans(ok([personalItem]), { count: 4, error: { message: rawMessage } }),
      );
      await rejectsRead(call(listMyNotifications, {}, flow), personalError);
      expect(flow.supabase.from).toHaveBeenCalledTimes(2);
    });

    it.each([
      ["null", null],
      ["undefined", undefined],
      ["NaN", Number.NaN],
      ["negative", -1],
      ["fractional", 1.5],
      ["unsafe integer", Number.MAX_SAFE_INTEGER + 1],
      ["infinity", Number.POSITIVE_INFINITY],
      ["numeric string", "3"],
      ["boolean", true],
    ])("rejects %s unread counts instead of fabricating a healthy count", async (_label, count) => {
      const flow = client(personalPlans(ok([personalItem]), { count, error: null }));
      await rejectsRead(call(listMyNotifications, {}, flow), personalError);
      expect(flow.supabase.from).toHaveBeenCalledTimes(2);
    });

    it.each([
      ["null", null],
      ["undefined", undefined],
      ["array", []],
    ])(
      "rejects malformed %s count envelopes instead of returning items alone",
      async (_label, envelope) => {
        const plans = personalPlans();
        plans[1].result = envelope;
        await rejectsRead(call(listMyNotifications, {}, client(plans)), personalError);
      },
    );

    it("sanitizes rejected unread-count transport errors rather than returning recent items alone", async () => {
      const plans = personalPlans();
      plans[1].rejectWith = new Error(rawMessage);
      await rejectsRead(call(listMyNotifications, {}, client(plans)), personalError);
    });

    it("rejects item errors even when nonempty items coexist with them and does not start the count", async () => {
      const flow = client(personalPlans({ data: [personalItem], error: { message: rawMessage } }));
      await rejectsRead(call(listMyNotifications, {}, flow), personalError);
      expect(flow.supabase.from).toHaveBeenCalledExactlyOnceWith("user_notifications");
    });

    it.each([
      ["null", null],
      ["undefined", undefined],
      ["object", { id: "not-a-list" }],
      ["string", "not-a-list"],
      ["boolean", false],
    ])("rejects %s items without issuing an unread-count query", async (_label, items) => {
      const flow = client(personalPlans(ok(items)));
      await rejectsRead(call(listMyNotifications, {}, flow), personalError);
      expect(flow.supabase.from).toHaveBeenCalledExactlyOnceWith("user_notifications");
    });

    it.each([
      ["null", null],
      ["undefined", undefined],
      ["array", []],
    ])("rejects malformed %s item envelopes before count reads", async (_label, envelope) => {
      const plans = personalPlans();
      plans[0].result = envelope;
      const flow = client(plans);
      await rejectsRead(call(listMyNotifications, {}, flow), personalError);
      expect(flow.supabase.from).toHaveBeenCalledExactlyOnceWith("user_notifications");
    });

    it.each([rawMessage, "Forbidden"])(
      "sanitizes rejected item transport text %s before starting count reads",
      async (message) => {
        const plans = personalPlans();
        plans[0].rejectWith = new Error(message);
        const flow = client(plans);
        await rejectsRead(call(listMyNotifications, {}, flow), personalError);
        expect(flow.supabase.from).toHaveBeenCalledExactlyOnceWith("user_notifications");
      },
    );

    it.each([
      ["zero limit", { limit: 0 }],
      ["excessive limit", { limit: 101 }],
      ["fractional limit", { limit: 1.5 }],
      ["empty category", { category: "" }],
      ["long category", { category: "x".repeat(65) }],
      ["nonboolean unreadOnly", { unreadOnly: "true" }],
    ])("preserves existing %s input rejection before any transport", async (_label, options) => {
      const flow = client([]);
      await expect(call(listMyNotifications, options, flow)).rejects.toBeInstanceOf(Error);
      expect(flow.supabase.from).not.toHaveBeenCalled();
      expect(flow.supabase.rpc).not.toHaveBeenCalled();
    });
  });
});
