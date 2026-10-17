import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { hashKey, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ShopHome } from "./workspace.index";

type Result = { data: unknown; error: unknown; count?: number | null };
type Response = Result | Promise<Result>;
type ReadKind = "workOrders" | "customers" | "inventory" | "invoices" | "lowStock" | "recent";
type RealtimeScope = { id: string; invalidate: () => void };
type Request = {
  account: string | null;
  kind: ReadKind | "context";
  table: string;
  projection: string;
  options: unknown;
  orders: [string, unknown][];
  limit: number | undefined;
  signal: AbortSignal | undefined;
};
const state = vi.hoisted(() => ({
  account: "" as string | null,
  loading: false,
  contexts: {} as Record<string, Response>,
  dashboards: {} as Record<string, Record<ReadKind, Response>>,
  requests: [] as Request[],
  contextRead: vi.fn(),
  tableRead: vi.fn(),
  navigate: vi.fn(),
  realtime: vi.fn<(tables: string[] | undefined, scope: RealtimeScope | undefined) => void>(),
}));
vi.mock("@/hooks/use-auth", () => ({
  useAuth: () => ({ user: state.account ? { id: state.account } : null, loading: state.loading }),
}));
vi.mock("@/hooks/use-shop-realtime", () => ({
  useShopRealtime: (tables: string[] | undefined, scope: RealtimeScope | undefined) =>
    state.realtime(tables, scope),
}));
vi.mock("@/components/site-layout", () => ({
  SiteLayout: ({ children }: React.PropsWithChildren) => <main>{children}</main>,
}));
vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: Record<string, unknown>) => ({ options }),
  Link: ({
    to,
    params,
    onClick,
    children,
    ...props
  }: React.PropsWithChildren<
    React.AnchorHTMLAttributes<HTMLAnchorElement> & { to: string; params?: { id: string } }
  >) => {
    const href = to.replace("$id", params?.id ?? "");
    return (
      <a
        {...props}
        href={href}
        onClick={(event) => {
          onClick?.(event);
          if (!event.defaultPrevented) {
            event.preventDefault();
            state.navigate(href);
          }
        }}
      >
        {children}
      </a>
    );
  },
}));
vi.mock("@/lib/shop-manager/db", () => ({
  smSupabase: {
    rpc: (name: string) => {
      const account = state.account;
      let signal: AbortSignal | undefined;
      const query = {
        abortSignal: (value: AbortSignal) => {
          signal = value;
          return query;
        },
        then: (resolve: (value: Result) => unknown, reject: (reason: unknown) => unknown) => {
          state.contextRead(name, account);
          state.requests.push({
            account,
            kind: "context",
            table: name,
            projection: "",
            options: undefined,
            orders: [],
            limit: undefined,
            signal,
          });
          return Promise.resolve(
            state.contexts[String(account)] ?? { data: null, error: null },
          ).then(resolve, reject);
        },
      };
      return query;
    },
    from: (table: string) => {
      const account = state.account;
      let projection = "";
      let options: unknown;
      let limit: number | undefined;
      let signal: AbortSignal | undefined;
      const orders: [string, unknown][] = [];
      const query = {
        select: (value: string, settings?: unknown) => {
          projection = value;
          options = settings;
          return query;
        },
        order: (value: string, settings?: unknown) => {
          orders.push([value, settings]);
          return query;
        },
        limit: (value: number) => {
          limit = value;
          return query;
        },
        abortSignal: (value: AbortSignal) => {
          signal = value;
          return query;
        },
        then: (resolve: (value: Result) => unknown, reject: (reason: unknown) => unknown) => {
          const kind: ReadKind =
            table === "customers"
              ? "customers"
              : table === "invoices"
                ? "invoices"
                : table === "inventory_items"
                  ? projection === "id"
                    ? "inventory"
                    : "lowStock"
                  : projection === "id,status"
                    ? "workOrders"
                    : "recent";
          state.tableRead(account, kind);
          state.requests.push({ account, kind, table, projection, options, orders, limit, signal });
          return Promise.resolve(
            state.dashboards[String(account)]?.[kind] ?? { data: [], error: null, count: 0 },
          ).then(resolve, reject);
        },
      };
      return query;
    },
  },
}));

const accountA = "a1000000-0000-4000-8000-000000000001";
const accountB = "a1000000-0000-4000-8000-000000000002";
const shopA = "a2000000-0000-4000-8000-000000000001";
const shopB = "a2000000-0000-4000-8000-000000000002";
const profileA = "a3000000-0000-4000-8000-000000000001";
const profileB = "a3000000-0000-4000-8000-000000000002";
const workA = "a4000000-0000-4000-8000-000000000001";
const stockA = "a5000000-0000-4000-8000-000000000001";
const kinds: ReadKind[] = [
  "workOrders",
  "customers",
  "inventory",
  "invoices",
  "lowStock",
  "recent",
];
const mapped = [
  ["Employee Operations", "operations"],
  ["Customers", "customers"],
  ["Vehicles", "vehicles"],
  ["Work Orders", "work_orders"],
  ["Inspections", "inspections"],
  ["Inventory", "inventory"],
  ["365 Parts Network", "parts_network"],
  ["Purchase Orders", "purchase_orders"],
  ["Invoices", "invoices"],
  ["Quotes", "quotes"],
  ["Calendar", "appointments"],
  ["Vendors", "vendors"],
  ["Vendor Bills", "vendor_bills"],
  ["Technicians", "technicians"],
  ["Reports", "reports"],
  ["Accounting", "accounting"],
  ["Discounts", "discounts"],
  ["Scheduling", "scheduling"],
  ["Settings", "settings"],
] as const;
const unsupported = [
  "Counter Sale",
  "Expenses",
  "Segments",
  "Service Reminders",
  "Loyalty",
  "Stock Alerts",
  "Automation",
  "Certificates",
  "Leave",
  "Leave Requests",
  "General Ledger",
  "P&L Statement",
];
const clients: QueryClient[] = [];
function context(overrides: Record<string, unknown> = {}) {
  return {
    shop_id: shopA,
    profile_id: profileA,
    allowed_modules: mapped.map(([, module]) => module),
    ...overrides,
  };
}
function result(data: unknown, count?: number | null): Result {
  return { data, error: null, count };
}
function dashboard(suffix = "A"): Record<ReadKind, Result> {
  return {
    workOrders: result(
      ["in_progress", "queued", "completed", "CLOSED", "cancelled", "CANCELED", null].map(
        (status, index) => ({ id: `synthetic-${index}`, status }),
      ),
      17,
    ),
    customers: result(null, 23),
    inventory: result(null, 31),
    invoices: result([
      { total: "100.25", status: "paid" },
      { total: "50.5", status: "sent" },
      { total: null, status: "void" },
      { total: "25", status: "CANCELLED" },
      { total: "0", status: "draft" },
    ]),
    lowStock: result([
      { id: stockA, name: `PRIVATE-LOW-${suffix}`, sku: "SYN-LOW", quantity: 2, reorder_point: 2 },
      { id: "synthetic-high", name: "NOT-LOW-STOCK", quantity: 5, reorder_point: 2 },
    ]),
    recent: result([
      {
        id: workA,
        work_order_number: `PRIVATE-WO-${suffix}`,
        status: "queued",
        created_at: "2026-10-18T00:00:00.000Z",
        total_cost: "123.45",
        customers: { first_name: "PRIVATE-CUSTOMER", last_name: suffix },
      },
    ]),
  };
}
function contextKey(account = accountA) {
  return ["shop-manager", "employee-operations", "context", account];
}
function dashboardKey(account = accountA, current = context()) {
  return ["shop-manager", "dashboard", account, hashKey([current])];
}
function cachedDashboard(suffix = "CACHED") {
  return {
    counts: {
      workOrders: 99,
      openWO: 98,
      customers: 97,
      inventory: 96,
      invoiceTotal: 999,
      outstandingInvoices: 95,
    },
    lowStock: [{ id: stockA, name: `PRIVATE-LOW-${suffix}`, quantity: 1 }],
    recent: [
      {
        id: workA,
        work_order_number: `PRIVATE-WO-${suffix}`,
        customers: { first_name: "PRIVATE-CUSTOMER", last_name: suffix },
        status: "queued",
      },
    ],
  };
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
function newClient() {
  const client = new QueryClient({
    defaultOptions: {
      queries: { staleTime: Infinity, gcTime: Infinity, retry: 3 },
      mutations: { retry: false },
    },
  });
  clients.push(client);
  return client;
}
function show(client = newClient(), strict = false) {
  const view = () => (
    <QueryClientProvider client={client}>
      <ShopHome />
    </QueryClientProvider>
  );
  return { ...render(view(), { reactStrictMode: strict }), view, client };
}
async function ready(suffix = "A") {
  await screen.findByText(`PRIVATE-WO-${suffix}`);
}
function noPrivateContent() {
  expect(screen.queryByText(/PRIVATE-WO-|PRIVATE-CUSTOMER|PRIVATE-LOW-/)).not.toBeInTheDocument();
  expect(screen.queryByText("Open Work Orders")).not.toBeInTheDocument();
  expect(screen.queryByText("Recent Work Orders")).not.toBeInTheDocument();
  expect(screen.queryByRole("link", { name: "Settings" })).not.toBeInTheDocument();
  expect(screen.queryByText("healthy")).not.toBeInTheDocument();
  expect(screen.queryByText("All items above reorder point.")).not.toBeInTheDocument();
}
function modules() {
  const grid = screen.getByRole("heading", { name: "Modules" }).nextElementSibling;
  if (!(grid instanceof HTMLElement)) throw new Error("Missing synthetic module grid.");
  return within(grid);
}
function rawClick(control: HTMLElement) {
  const key = Object.getOwnPropertyNames(control).find((name) => name.startsWith("__reactProps$"));
  if (!key) throw new Error("Missing synthetic React handler.");
  const props: unknown = Reflect.get(control, key);
  if (!props || typeof props !== "object") throw new Error("Missing synthetic React handler.");
  const handler: unknown = Reflect.get(props, "onClick");
  if (typeof handler !== "function") throw new Error("Missing synthetic React handler.");
  return () => {
    const event = {
      defaultPrevented: false,
      preventDefault() {
        this.defaultPrevented = true;
      },
    };
    handler(event);
    return event;
  };
}
async function settle(work: () => void) {
  await act(async () => {
    work();
    await Promise.resolve();
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}
function realtimeScope(account = accountA) {
  const scopes = state.realtime.mock.calls
    .map(([, scope]) => scope)
    .filter((scope) => scope?.id === account);
  const scope = scopes.at(-1);
  if (!scope) throw new Error("Missing synthetic scoped realtime options.");
  return scope;
}

beforeEach(() => {
  state.account = accountA;
  state.loading = false;
  state.contexts = {
    [accountA]: result(context()),
    [accountB]: result(context({ shop_id: shopB, profile_id: profileB })),
  };
  state.dashboards = { [accountA]: dashboard(), [accountB]: dashboard("B") };
  state.requests = [];
  state.contextRead.mockReset();
  state.tableRead.mockReset();
  state.navigate.mockReset();
  state.realtime.mockReset();
});
afterEach(() => {
  cleanup();
  clients.splice(0).forEach((client) => client.clear());
  vi.restoreAllMocks();
});

// Actual ShopHome, React and QueryClient with fluent read-only SDK, Auth, Link,
// SiteLayout and realtime-hook doubles. No native role/RLS, live subscription,
// server cancellation, complete31-module policy, financial, device or live proof.
describe("private Shop Home context and dashboard lifetimes", () => {
  it.each(["signed-out", "loading"] as const)(
    "does not start private reads or content while %s",
    (mode) => {
      if (mode === "signed-out") state.account = null;
      else state.loading = true;
      const client = newClient();
      client.setQueryData(["shop-manager", "dashboard"], cachedDashboard());
      client.setQueryData(contextKey(), context());
      client.setQueryData(dashboardKey(), cachedDashboard());
      show(client);
      noPrivateContent();
      expect(state.contextRead).not.toHaveBeenCalled();
      expect(state.tableRead).not.toHaveBeenCalled();
      expect(state.realtime).not.toHaveBeenCalled();
      if (mode === "signed-out")
        expect(screen.getByText("Sign in to view your shop dashboard.")).toBeVisible();
    },
  );

  it("pins both scoped keys, all seven consumed signals and the unchanged six projection/count/order/limit vectors", async () => {
    const view = show();
    await ready();
    expect(state.contextRead).toHaveBeenCalledExactlyOnceWith(
      "employee_operating_context",
      accountA,
    );
    expect(state.requests).toHaveLength(7);
    expect(state.requests.every((request) => request.signal instanceof AbortSignal)).toBe(true);
    const reads = state.requests.filter((request) => request.kind !== "context");
    expect(new Set(reads.map((request) => request.signal)).size).toBe(1);
    expect(
      reads.map(({ table, projection, options, orders, limit }) => ({
        table,
        projection,
        options,
        orders,
        limit,
      })),
    ).toEqual([
      {
        table: "work_orders",
        projection: "id,status",
        options: { count: "exact" },
        orders: [],
        limit: 1000,
      },
      {
        table: "customers",
        projection: "id",
        options: { count: "exact", head: true },
        orders: [],
        limit: undefined,
      },
      {
        table: "inventory_items",
        projection: "id",
        options: { count: "exact", head: true },
        orders: [],
        limit: undefined,
      },
      {
        table: "invoices",
        projection: "id,total,status",
        options: undefined,
        orders: [],
        limit: 1000,
      },
      {
        table: "inventory_items",
        projection: "id,name,sku,quantity,reorder_point",
        options: undefined,
        orders: [["quantity", { ascending: true }]],
        limit: 6,
      },
      {
        table: "work_orders",
        projection:
          "id,work_order_number,status,created_at,total_cost,customers(first_name,last_name)",
        options: undefined,
        orders: [["created_at", { ascending: false }]],
        limit: 6,
      },
    ]);
    for (const key of [contextKey(), dashboardKey()]) {
      const query = view.client.getQueryCache().find({ queryKey: key, exact: true });
      expect(query).toBeDefined();
      expect(query!.options).toMatchObject({
        staleTime: 0,
        gcTime: 0,
        refetchOnMount: "always",
        retry: false,
        structuralSharing: false,
      });
      expect(Reflect.get(query!.options, "placeholderData")).toBeUndefined();
    }
    expect(
      view.client.getQueryData(["shop-manager", "employee-operations", "context"]),
    ).toBeUndefined();
    expect(view.client.getQueryData(["shop-manager", "dashboard"])).toBeUndefined();
    view.unmount();
    await waitFor(() => expect(view.client.getQueryCache().getAll()).toHaveLength(0));
  });

  it("preserves numeric totals/status exclusions, reorder equality, recent identity and working current links", async () => {
    show();
    await ready();
    expect(screen.getByRole("link", { name: /^Open Work Orders/ })).toHaveTextContent("3");
    expect(screen.getByRole("link", { name: /^Open Work Orders/ })).toHaveTextContent("17 total");
    expect(screen.getByRole("link", { name: /Customers.*23/ })).toBeVisible();
    expect(screen.getByRole("link", { name: /^Inventory Items/ })).toHaveTextContent("31");
    expect(screen.getByRole("link", { name: /^Inventory Items/ })).toHaveTextContent("1 low-stock");
    expect(screen.getByRole("link", { name: /^Invoiced/ })).toHaveTextContent("₱175.75");
    expect(screen.getByRole("link", { name: /^Invoiced/ })).toHaveTextContent("2 outstanding");
    expect(screen.getByText("PRIVATE-LOW-A")).toBeVisible();
    expect(screen.queryByText("NOT-LOW-STOCK")).not.toBeInTheDocument();
    const recent = screen.getByRole("link", { name: /^PRIVATE-WO-A/ });
    expect(recent).toHaveAttribute("href", `/workspace/work-orders/${workA}`);
    fireEvent.click(recent);
    expect(state.navigate).toHaveBeenCalledExactlyOnceWith(`/workspace/work-orders/${workA}`);
  });

  it("masks inherited unscoped and current scoped caches until fresh context and all six dashboard reads finish", async () => {
    const access = deferred<Result>();
    const recent = deferred<Result>();
    state.contexts[accountA] = access.promise;
    state.dashboards[accountA].recent = recent.promise;
    const client = newClient();
    client.setQueryData(["shop-manager", "employee-operations", "context"], context());
    client.setQueryData(["shop-manager", "dashboard"], cachedDashboard("UNSCOPED"));
    client.setQueryData(contextKey(), context());
    client.setQueryData(dashboardKey(), cachedDashboard("SCOPED"));
    show(client);
    await waitFor(() => expect(state.contextRead).toHaveBeenCalledTimes(1));
    noPrivateContent();
    expect(state.tableRead).not.toHaveBeenCalled();
    await settle(() => access.resolve(result(context())));
    await waitFor(() => expect(state.tableRead).toHaveBeenCalledTimes(6));
    noPrivateContent();
    await settle(() => recent.resolve(dashboard().recent));
    await ready();
    expect(screen.queryByText(/PRIVATE-WO-SCOPED|PRIVATE-WO-UNSCOPED/)).not.toBeInTheDocument();
  });

  it.each([
    ["null", null],
    ["array", []],
    ["missing fields", {}],
    ["empty shop", context({ shop_id: "" })],
    ["blank shop", context({ shop_id: "  " })],
    ["empty profile", context({ profile_id: "" })],
    ["blank profile", context({ profile_id: "  " })],
    ["non-array modules", context({ allowed_modules: "customers" })],
    ["non-string module", context({ allowed_modules: [1] })],
    ["empty module", context({ allowed_modules: [""] })],
    ["blank module", context({ allowed_modules: ["  "] })],
  ])("fails closed for malformed context: %s", async (_label, value) => {
    state.contexts[accountA] = result(value);
    show();
    expect(await screen.findByText("Your shop dashboard could not be loaded.")).toBeVisible();
    expect(screen.getByRole("button", { name: "Refresh dashboard" })).toBeEnabled();
    noPrivateContent();
    expect(state.contextRead).toHaveBeenCalledTimes(1);
    expect(state.tableRead).not.toHaveBeenCalled();
  });

  it("does not interpret a valid empty module list as permission for all links or start dashboard reads", async () => {
    state.contexts[accountA] = result(context({ allowed_modules: [] }));
    show();
    expect(
      await screen.findByText("No shop modules are available for this account."),
    ).toBeVisible();
    noPrivateContent();
    expect(screen.queryByRole("heading", { name: "Modules" })).not.toBeInTheDocument();
    expect(state.tableRead).not.toHaveBeenCalled();
  });

  it("preserves the nineteen mapped module cards for a current nonempty context", async () => {
    show();
    await ready();
    for (const [title] of mapped)
      expect(modules().getByRole("link", { name: title })).toBeVisible();
    for (const title of unsupported)
      expect(modules().getByRole("link", { name: title })).toBeVisible();
    expect(modules().getAllByRole("link")).toHaveLength(31);
  });

  it("filters existing mapped cards but explicitly retains the twelve unsupported mappings pending A12 policy", async () => {
    state.contexts[accountA] = result(context({ allowed_modules: ["customers"] }));
    show();
    await ready();
    expect(modules().getByRole("link", { name: "Customers" })).toBeVisible();
    for (const [title] of mapped.filter(([, module]) => module !== "customers"))
      expect(modules().queryByRole("link", { name: title })).not.toBeInTheDocument();
    for (const title of unsupported)
      expect(modules().getByRole("link", { name: title })).toBeVisible();
    expect(modules().getAllByRole("link")).toHaveLength(13);
  });

  it("reports a generic context transport error and permits an explicit fresh retry rather than showing zero KPIs", async () => {
    state.contexts[accountA] = { data: null, error: { message: "PRIVATE-CONTEXT-ERROR" } };
    show();
    await screen.findByText("Your shop dashboard could not be loaded.");
    noPrivateContent();
    expect(screen.queryByText("PRIVATE-CONTEXT-ERROR")).not.toBeInTheDocument();
    expect(state.contextRead).toHaveBeenCalledTimes(1);
    state.contexts[accountA] = result(context());
    fireEvent.click(screen.getByRole("button", { name: "Refresh dashboard" }));
    await ready();
    expect(state.contextRead).toHaveBeenCalledTimes(2);
  });

  it.each(kinds)(
    "treats a failed %s response as a generic retryable dashboard error, not healthy partial data",
    async (kind) => {
      state.dashboards[accountA][kind] = {
        data: null,
        error: { message: `PRIVATE-${kind}-ERROR` },
      };
      show();
      await screen.findByText("Your shop dashboard could not be loaded.");
      noPrivateContent();
      expect(screen.queryByText(`PRIVATE-${kind}-ERROR`)).not.toBeInTheDocument();
      expect(state.tableRead).toHaveBeenCalledTimes(6);
      state.dashboards[accountA][kind] = dashboard()[kind];
      fireEvent.click(screen.getByRole("button", { name: "Refresh dashboard" }));
      await ready();
      expect(state.contextRead).toHaveBeenCalledTimes(1);
      expect(state.tableRead).toHaveBeenCalledTimes(12);
    },
  );

  it.each(["context", "dashboard"] as const)(
    "synchronously blocks every captured private link when %s becomes invalidated-idle and permits explicit refresh",
    async (target) => {
      const view = show();
      await ready();
      const links = screen
        .getAllByRole("link")
        .filter((link) => link.getAttribute("href") !== "/shop-manager")
        .map(rawClick);
      const key = target === "context" ? contextKey() : dashboardKey();
      act(() => {
        void view.client.invalidateQueries({ queryKey: key, exact: true, refetchType: "none" });
        for (const follow of links) expect(follow().defaultPrevented).toBe(true);
      });
      expect(state.navigate).not.toHaveBeenCalled();
      noPrivateContent();
      expect(screen.getByText("Refresh to view your shop dashboard.")).toBeVisible();
      expect(state.contextRead).toHaveBeenCalledTimes(1);
      expect(state.tableRead).toHaveBeenCalledTimes(6);
      fireEvent.click(screen.getByRole("button", { name: "Refresh dashboard" }));
      await ready();
      expect(state.contextRead).toHaveBeenCalledTimes(target === "context" ? 2 : 1);
      expect(state.tableRead).toHaveBeenCalledTimes(12);
      act(() => {
        for (const follow of links) follow();
      });
      expect(state.navigate).not.toHaveBeenCalled();
    },
  );

  it.each(["context", "dashboard"] as const)(
    "blocks a captured private link when the %s cache data identity changes before render",
    async (target) => {
      const view = show();
      await ready();
      const follow = rawClick(modules().getByRole("link", { name: "Customers" }));
      act(() => {
        if (target === "context")
          view.client.setQueryData(contextKey(), context({ profile_id: profileB }));
        else view.client.setQueryData(dashboardKey(), cachedDashboard("REPLACED"));
        expect(follow().defaultPrevented).toBe(true);
      });
      expect(state.navigate).not.toHaveBeenCalled();
    },
  );

  it.each(["context", "dashboard"] as const)(
    "refuses a captured %s retry once that exact cache state has changed",
    async (target) => {
      if (target === "context")
        state.contexts[accountA] = { data: null, error: new Error("PRIVATE-CONTEXT-ERROR") };
      else
        state.dashboards[accountA].recent = {
          data: null,
          error: new Error("PRIVATE-DASHBOARD-ERROR"),
        };
      const view = show();
      await screen.findByText("Your shop dashboard could not be loaded.");
      const retry = rawClick(screen.getByRole("button", { name: "Refresh dashboard" }));
      act(() => {
        if (target === "context") view.client.setQueryData(contextKey(), context());
        else view.client.setQueryData(dashboardKey(), cachedDashboard("RECOVERED"));
        retry();
      });
      expect(state.contextRead).toHaveBeenCalledTimes(1);
      if (target === "dashboard") expect(state.tableRead).toHaveBeenCalledTimes(6);
    },
  );

  it.each(["context", "dashboard"] as const)(
    "ignores captured %s retry after the account scope has retired",
    async (target) => {
      if (target === "context")
        state.contexts[accountA] = { data: null, error: new Error("PRIVATE-CONTEXT-ERROR") };
      else
        state.dashboards[accountA].recent = {
          data: null,
          error: new Error("PRIVATE-DASHBOARD-ERROR"),
        };
      const view = show();
      await screen.findByText("Your shop dashboard could not be loaded.");
      const retry = rawClick(screen.getByRole("button", { name: "Refresh dashboard" }));
      const oldReads = state.requests.filter((request) => request.account === accountA).length;
      state.account = accountB;
      view.rerender(view.view());
      act(() => {
        retry();
      });
      await ready("B");
      expect(state.requests.filter((request) => request.account === accountA)).toHaveLength(
        oldReads,
      );
      expect(state.navigate).not.toHaveBeenCalled();
    },
  );

  it("requires fresh context across account A-B-A and ignores late old context responses", async () => {
    const oldA = deferred<Result>();
    const oldB = deferred<Result>();
    const freshA = deferred<Result>();
    state.contexts[accountA] = oldA.promise;
    state.contexts[accountB] = oldB.promise;
    const view = show();
    await waitFor(() => expect(state.contextRead).toHaveBeenCalledTimes(1));
    const oldASignal = state.requests[0].signal;
    state.account = accountB;
    view.rerender(view.view());
    await waitFor(() => expect(state.contextRead).toHaveBeenCalledTimes(2));
    const oldBSignal = state.requests[1].signal;
    state.contexts[accountA] = freshA.promise;
    state.account = accountA;
    view.rerender(view.view());
    await waitFor(() => expect(state.contextRead).toHaveBeenCalledTimes(3));
    expect(oldASignal?.aborted).toBe(true);
    expect(oldBSignal?.aborted).toBe(true);
    await settle(() => {
      oldA.resolve(result(context({ shop_id: "OLD-PRIVATE-SHOP" })));
      oldB.resolve(result(context({ shop_id: shopB })));
    });
    noPrivateContent();
    expect(state.tableRead).not.toHaveBeenCalled();
    await settle(() => freshA.resolve(result(context())));
    await ready();
    expect(view.client.getQueryData(contextKey())).toEqual(context());
    expect(state.tableRead).toHaveBeenCalledTimes(6);
  });

  it("aborts the shared old dashboard signal across A-B-A and prevents its late result from reviving", async () => {
    const oldRecent = deferred<Result>();
    const otherContext = deferred<Result>();
    const freshContext = deferred<Result>();
    state.dashboards[accountA].recent = oldRecent.promise;
    state.contexts[accountB] = otherContext.promise;
    const view = show();
    await waitFor(() => expect(state.tableRead).toHaveBeenCalledTimes(6));
    const oldSignals = state.requests
      .filter((request) => request.kind !== "context")
      .map((request) => request.signal);
    state.account = accountB;
    view.rerender(view.view());
    await waitFor(() => expect(state.contextRead).toHaveBeenCalledTimes(2));
    state.contexts[accountA] = freshContext.promise;
    state.dashboards[accountA] = dashboard("FRESH-A");
    state.account = accountA;
    view.rerender(view.view());
    await waitFor(() => expect(state.contextRead).toHaveBeenCalledTimes(3));
    expect(oldSignals.every((signal) => signal?.aborted)).toBe(true);
    await settle(() => {
      oldRecent.resolve(dashboard("OLD-A").recent);
      otherContext.resolve(result(context({ shop_id: shopB })));
    });
    noPrivateContent();
    await settle(() => freshContext.resolve(result(context())));
    await ready("FRESH-A");
    expect(screen.queryByText("PRIVATE-WO-OLD-A")).not.toBeInTheDocument();
    expect(state.tableRead).toHaveBeenCalledTimes(12);
  });

  it("changes dashboard identity and destroys old content when fresh context selects a different shop for the same account", async () => {
    const view = show();
    await ready();
    const oldFollow = rawClick(modules().getByRole("link", { name: "Settings" }));
    const next = context({ shop_id: shopB, profile_id: profileB });
    state.contexts[accountA] = result(next);
    state.dashboards[accountA] = dashboard("NEW-SHOP");
    await settle(() => {
      void view.client.invalidateQueries({
        queryKey: contextKey(),
        exact: true,
        refetchType: "none",
      });
    });
    noPrivateContent();
    fireEvent.click(screen.getByRole("button", { name: "Refresh dashboard" }));
    await ready("NEW-SHOP");
    expect(dashboardKey(accountA, next)).not.toEqual(dashboardKey());
    expect(view.client.getQueryData(dashboardKey(accountA, next))).toBeDefined();
    expect(view.client.getQueryData(contextKey())).toEqual(next);
    act(() => {
      oldFollow();
    });
    expect(state.navigate).not.toHaveBeenCalled();
  });

  it.each(["loading", "signed-out"] as const)(
    "tears down already-visible private content on %s and requires fresh context when the same account returns",
    async (transition) => {
      const view = show();
      await ready();
      const oldFollow = rawClick(screen.getByRole("link", { name: /^PRIVATE-WO-A/ }));
      if (transition === "loading") state.loading = true;
      else state.account = null;
      view.rerender(view.view());
      noPrivateContent();
      act(() => {
        oldFollow();
      });
      expect(state.navigate).not.toHaveBeenCalled();
      const pending = deferred<Result>();
      state.contexts[accountA] = pending.promise;
      state.loading = false;
      state.account = accountA;
      view.rerender(view.view());
      await waitFor(() => expect(state.contextRead).toHaveBeenCalledTimes(2));
      noPrivateContent();
      expect(state.tableRead).toHaveBeenCalledTimes(6);
      await settle(() => pending.resolve(result(context())));
      await ready();
      expect(state.tableRead).toHaveBeenCalledTimes(12);
    },
  );

  it("does not reuse a previous mount's successful reads for the same account", async () => {
    const client = newClient();
    const first = show(client);
    await ready();
    first.unmount();
    await waitFor(() => expect(client.getQueryCache().getAll()).toHaveLength(0));
    const pending = deferred<Result>();
    state.contexts[accountA] = pending.promise;
    show(client);
    await waitFor(() => expect(state.contextRead).toHaveBeenCalledTimes(2));
    noPrivateContent();
    expect(state.tableRead).toHaveBeenCalledTimes(6);
    await settle(() => pending.resolve(result(context())));
    await ready();
    expect(state.tableRead).toHaveBeenCalledTimes(12);
  });

  it("memoizes account-scoped realtime options and invalidates only its exact context and own dashboard prefix", async () => {
    const view = show();
    await ready();
    const scope = realtimeScope();
    view.rerender(view.view());
    expect(realtimeScope()).toBe(scope);
    const invalidate = vi.spyOn(view.client, "invalidateQueries");
    act(() => {
      scope.invalidate();
    });
    expect(invalidate).toHaveBeenCalledTimes(2);
    expect(invalidate.mock.calls[0][0]).toMatchObject({ queryKey: contextKey(), exact: true });
    expect(invalidate.mock.calls[1][0]).toMatchObject({
      queryKey: ["shop-manager", "dashboard", accountA],
    });
    expect(
      invalidate.mock.calls.some(([filters]) =>
        JSON.stringify(filters?.queryKey).includes(accountB),
      ),
    ).toBe(false);
  });

  it("ignores captured retired realtime options after account replacement instead of invalidating the next account", async () => {
    const view = show();
    await ready();
    const old = realtimeScope();
    state.account = accountB;
    view.rerender(view.view());
    await ready("B");
    const invalidate = vi.spyOn(view.client, "invalidateQueries");
    act(() => {
      old.invalidate();
    });
    expect(invalidate).not.toHaveBeenCalled();
    expect(realtimeScope(accountB).id).toBe(accountB);
  });

  it("keeps current private reads and guarded navigation usable after StrictMode effect replay", async () => {
    show(newClient(), true);
    await ready();
    fireEvent.click(modules().getByRole("link", { name: "Customers" }));
    expect(state.navigate).toHaveBeenCalledExactlyOnceWith("/workspace/customers");
    expect(state.requests.every((request) => request.signal instanceof AbortSignal)).toBe(true);
  });
});
