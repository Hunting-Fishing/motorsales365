import React, { useEffect } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Route } from "./workspace.hr";
import { Route as RequestsRoute } from "./workspace.leave-requests";
import { Route as BalancesRoute } from "./workspace.leave";
import { Route as CertificatesRoute } from "./workspace.certificates";

type Result = { data: unknown; error: unknown };
type Response = Result | Promise<Result>;
type QueryRecord = {
  table: string;
  select: string;
  orders: [string, unknown][];
  filters: [string, unknown][];
  limit: number | undefined;
  single: boolean;
};
type RealtimeRecord = { account: string | null; tables: string[]; active: boolean };
const state = vi.hoisted(() => ({
  account: "account-a" as string | null,
  loading: false,
  responses: {} as Record<string, Response>,
  reads: [] as QueryRecord[],
  signals: [] as AbortSignal[],
  realtime: [] as RealtimeRecord[],
  getUser: vi.fn(),
  rpc: vi.fn(),
  insert: vi.fn(),
  update: vi.fn(),
  remove: vi.fn(),
  success: vi.fn(),
  error: vi.fn(),
}));

vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: Record<string, unknown>) => ({ options }),
}));
vi.mock("@/hooks/use-auth", () => ({
  useAuth: () => ({
    user: state.account === null ? null : { id: state.account },
    loading: state.loading,
  }),
}));
vi.mock("@/components/site-layout", () => ({
  SiteLayout: ({ children }: React.PropsWithChildren) => (
    <div data-testid="site-layout">
      <header data-testid="shared-chrome">Synthetic shared chrome</header>
      <main>{children}</main>
    </div>
  ),
}));
vi.mock("@/hooks/use-shop-realtime", () => ({
  useShopRealtime: function useShopRealtime(tables: string[]) {
    const tablesKey = JSON.stringify(tables);
    useEffect(() => {
      const record: RealtimeRecord = {
        account: state.account,
        tables: JSON.parse(tablesKey) as string[],
        active: true,
      };
      state.realtime.push(record);
      return () => {
        record.active = false;
      };
    }, [tablesKey]);
  },
}));
vi.mock("sonner", () => ({
  toast: {
    success: (...args: unknown[]) => state.success(...args),
    error: (...args: unknown[]) => state.error(...args),
  },
}));
vi.mock("@/lib/shop-manager/db", () => ({
  smSupabase: {
    from: (table: string) => {
      const record: QueryRecord = {
        table,
        select: "",
        orders: [],
        filters: [],
        limit: undefined,
        single: false,
      };
      const query = {
        select(value: string) {
          record.select = value;
          return query;
        },
        order(field: string, options?: unknown) {
          record.orders.push([field, options]);
          return query;
        },
        eq(field: string, value: unknown) {
          record.filters.push([field, value]);
          return query;
        },
        limit(value: number) {
          record.limit = value;
          return query;
        },
        maybeSingle() {
          record.single = true;
          return query;
        },
        abortSignal(signal: AbortSignal) {
          state.signals.push(signal);
          return query;
        },
        insert: (...args: unknown[]) => state.insert(...args),
        update: (...args: unknown[]) => state.update(...args),
        delete: (...args: unknown[]) => state.remove(...args),
        then(resolve: (result: Result) => unknown, reject: (reason: unknown) => unknown) {
          state.reads.push({
            ...record,
            orders: [...record.orders],
            filters: [...record.filters],
          });
          return Promise.resolve(state.responses[table] ?? { data: [], error: null }).then(
            resolve,
            reject,
          );
        },
      };
      return query;
    },
  },
  supabase: {
    auth: { getUser: (...args: unknown[]) => state.getUser(...args) },
    rpc: (...args: unknown[]) => {
      const response = state.rpc(...args);
      const query = {
        abortSignal(signal: AbortSignal) {
          state.signals.push(signal);
          return query;
        },
        then(resolve: (result: Result) => unknown, reject: (reason: unknown) => unknown) {
          return Promise.resolve(response).then(resolve, reject);
        },
      };
      return query;
    },
  },
}));

const HrPage = Route.options.component as React.ComponentType;
const kinds = ["requests", "balances", "certificates"] as const;
type Kind = (typeof kinds)[number];
const labels: Record<Kind, string> = {
  requests: "Leave requests",
  balances: "Leave balances",
  certificates: "Certificates",
};
const queryKeys = {
  requests: [["shop-manager", "leave_requests"]],
  balances: [["shop-manager", "leave-balances-workspace"]],
  certificates: [["shop-manager", "staff-certificates-workspace"]],
} as const;
const tables: Record<Kind, string[]> = {
  requests: ["leave_requests", "leave_types", "employee_leave_balances"],
  balances: ["employee_leave_balances", "leave_types"],
  certificates: ["staff_certificates", "staff_certificate_types"],
};
const clients: QueryClient[] = [];

function fixtures(): Record<string, Result> {
  return {
    leave_types: {
      data: [
        {
          id: "leave-type",
          name: "Annual Leave",
          color: "#336699",
          is_paid: true,
          default_hours_per_year: 80,
          is_active: true,
        },
      ],
      error: null,
    },
    employee_leave_balances: {
      data: [
        {
          id: "balance",
          employee_id: "staff-1",
          leave_type_id: "leave-type",
          balance_hours: 72,
          used_hours: 8,
          accrued_ytd: 16,
          accrued_hours: 16,
          year: 2026,
        },
      ],
      error: null,
    },
    technicians: {
      data: [{ id: "staff-1", first_name: "Synthetic", last_name: "Technician" }],
      error: null,
    },
    profiles: { data: { role: "owner" }, error: null },
    leave_requests: {
      data: [
        {
          id: "request-pending",
          employee_id: "staff-1",
          leave_type_id: "leave-type",
          start_date: "2026-10-20",
          end_date: "2026-10-20",
          hours: 8,
          reason: "Synthetic pending leave",
          status: "pending",
          reviewed_by: null,
          reviewed_at: null,
          review_notes: null,
          created_at: "2026-10-18T00:00:00Z",
        },
        {
          id: "request-approved",
          employee_id: "staff-1",
          leave_type_id: "leave-type",
          start_date: "2026-10-10",
          end_date: "2026-10-10",
          hours: 4,
          reason: "Synthetic approved leave",
          status: "approved",
          reviewed_by: "synthetic-manager",
          reviewed_at: "2026-10-09T00:00:00Z",
          review_notes: "Synthetic review",
          created_at: "2026-10-08T00:00:00Z",
        },
      ],
      error: null,
    },
    staff_certificate_types: {
      data: [
        {
          id: "cert-type",
          name: "Synthetic Safety",
          description: "Synthetic fixture",
          requires_renewal: true,
          default_validity_months: 24,
        },
      ],
      error: null,
    },
    staff_certificates: {
      data: [
        {
          id: "cert-1",
          staff_id: "staff-1",
          certificate_type_id: "cert-type",
          certificate_number: "SAFE-001",
          issue_date: null,
          expiry_date: null,
          issuing_authority: "Synthetic authority",
          notes: "Synthetic notes",
          status: "active",
        },
      ],
      error: null,
    },
  };
}

function newClient() {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false, staleTime: Infinity, gcTime: Infinity },
      mutations: { retry: false },
    },
  });
  clients.push(client);
  return client;
}
function show(client = newClient(), Page = HrPage) {
  const ui = () => (
    <QueryClientProvider client={client}>
      <Page />
    </QueryClientProvider>
  );
  const view = render(ui());
  return {
    ...view,
    client,
    auth(account: string | null, loading = false) {
      state.account = account;
      state.loading = loading;
      view.rerender(ui());
    },
  };
}
async function ready(client: QueryClient, kind: Kind) {
  await waitFor(() => {
    const key = kind === "requests" ? requestKey(client) : groupedKey(client, kind);
    expect(client.getQueryState(key)?.status).toBe("success");
    expect(
      screen.getByText(
        kind === "requests"
          ? "Synthetic pending leave"
          : kind === "balances"
            ? "72.0h"
            : "#SAFE-001",
      ),
    ).toBeInTheDocument();
  });
}
function requestKey(client: QueryClient) {
  const active = client
    .getQueryCache()
    .findAll({ queryKey: queryKeys.requests[0] })
    .filter((query) => query.getObserversCount() > 0 && query.queryKey[2] === state.account);
  expect(active).toHaveLength(1);
  return active[0].queryKey;
}
function groupedKey(client: QueryClient, kind: "balances" | "certificates") {
  const active = client
    .getQueryCache()
    .findAll({ queryKey: queryKeys[kind][0] })
    .filter((query) => query.getObserversCount() > 0 && query.queryKey[2] === state.account);
  expect(active).toHaveLength(1);
  return active[0].queryKey;
}
function tab(kind: Kind) {
  return within(screen.getByRole("tablist", { name: "HR workflows" })).getByRole("tab", {
    name: labels[kind],
  });
}
function activate(element: HTMLElement) {
  // Installed Radix Tabs handles Enter directly. This is synthetic DOM tab
  // activation, not a claim about real keyboard/focus or modal navigation.
  fireEvent.keyDown(element, { key: "Enter" });
}
async function choose(client: QueryClient, kind: Kind) {
  activate(tab(kind));
  expect(tab(kind)).toHaveAttribute("aria-selected", "true");
  await ready(client, kind);
}
function expectOneChrome() {
  expect(screen.getAllByTestId("site-layout")).toHaveLength(1);
  expect(screen.getAllByTestId("shared-chrome")).toHaveLength(1);
  // A real modal may hide outside chrome from the accessibility tree; this
  // count checks wrapper duplication, not modal accessibility/focus policy.
  expect(screen.getAllByRole("main", { hidden: true })).toHaveLength(1);
}
async function openDraft(client: QueryClient, kind: Kind, value?: string) {
  await choose(client, kind);
  if (kind === "balances") activate(screen.getByRole("tab", { name: "Leave Types" }));
  const buttonName =
    kind === "requests" ? "New Request" : kind === "balances" ? "New Type" : "Manage Types";
  fireEvent.click(screen.getByRole("button", { name: buttonName }));
  const name =
    kind === "requests"
      ? "Request Time Off"
      : kind === "balances"
        ? "New Leave Type"
        : "Add Certificate Type";
  const dialog = await screen.findByRole("dialog", { name });
  const input =
    kind === "requests"
      ? within(dialog).getByRole("textbox")
      : within(dialog).getByPlaceholderText(
          kind === "balances" ? "Paid Time Off" : "ASE Master Tech",
        );
  if (value !== undefined) fireEvent.change(input, { target: { value } });
  return { dialog, input };
}
function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

beforeEach(() => {
  state.account = "account-a";
  state.loading = false;
  state.responses = fixtures();
  state.reads = [];
  state.signals = [];
  state.realtime = [];
  state.getUser.mockReset().mockImplementation(async () => ({
    data: { user: state.account === null ? null : { id: state.account } },
    error: null,
  }));
  state.rpc.mockReset().mockResolvedValue({ data: false, error: null });
  for (const write of [state.insert, state.update, state.remove]) {
    write.mockReset().mockImplementation(() => {
      throw new Error("Unexpected synthetic HR write");
    });
  }
  state.success.mockReset();
  state.error.mockReset();
});
afterEach(() => {
  cleanup();
  for (const client of clients.splice(0)) client.clear();
  for (const write of [state.insert, state.update, state.remove])
    expect(write).not.toHaveBeenCalled();
  expect(state.success).not.toHaveBeenCalled();
  expect(state.error).not.toHaveBeenCalled();
  vi.restoreAllMocks();
});

// Actual hub, all three extracted workflow bodies, QueryClient and installed
// Tabs/Dialog/Select/Button/Input components execute. Only transport/Auth,
// realtime, toast and the outer layout/router boundaries are synthetic.
// Direct privacy cohorts cover the scoped read/write guards separately.
// This cohort preserves composition and local drafts. No mutation is activated, no real
// SDK/Auth/provider/notification/hosted request occurs, and no browser claim
// follows from these composition and local-draft lifecycle assertions.
describe("HR workspace composition and preserved read workflows", () => {
  it("defaults to requests with one layout and no eager inactive workflow queries", async () => {
    const { client } = show();
    await ready(client, "requests");
    expectOneChrome();
    expect(screen.getByRole("region", { name: "HR & leave management" })).toBeInTheDocument();
    expect(screen.getByText("Synthetic pending leave")).toBeInTheDocument();
    expect(tab("requests")).toHaveAttribute("aria-selected", "true");
    expect(tab("balances")).toHaveAttribute("aria-selected", "false");
    expect(tab("certificates")).toHaveAttribute("aria-selected", "false");
    expect(state.reads.map((read) => read.table)).toEqual([
      "leave_requests",
      "leave_types",
      "employee_leave_balances",
      "profiles",
    ]);
    expect(client.getQueryState(queryKeys.balances[0])).toBeUndefined();
    expect(client.getQueryState(queryKeys.certificates[0])).toBeUndefined();
    expect(screen.queryByRole("heading", { name: "Leave Balances" })).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Staff Certificates" })).not.toBeInTheDocument();
  });

  it("preserves standalone requests chrome, SELECT, role lookup and existing query key", async () => {
    const { client } = show(newClient(), RequestsRoute.options.component as React.ComponentType);
    await ready(client, "requests");
    expectOneChrome();
    expect(screen.queryByRole("tablist", { name: "HR workflows" })).not.toBeInTheDocument();
    expect(state.reads).toEqual([
      {
        table: "leave_requests",
        select: "*",
        orders: [["created_at", { ascending: false }]],
        filters: [],
        limit: undefined,
        single: false,
      },
      {
        table: "leave_types",
        select: "id,name,color",
        orders: [],
        filters: [["is_active", true]],
        limit: undefined,
        single: false,
      },
      {
        table: "employee_leave_balances",
        select: "id,employee_id,leave_type_id,used_hours,balance_hours,accrued_hours",
        orders: [],
        filters: [],
        limit: undefined,
        single: false,
      },
      {
        table: "profiles",
        select: "role",
        orders: [],
        filters: [["id", "account-a"]],
        limit: undefined,
        single: true,
      },
    ]);
    expect(state.getUser).toHaveBeenCalledTimes(1);
    expect(state.rpc).not.toHaveBeenCalled();
    expect(
      client
        .getQueryCache()
        .getAll()
        .map((query) => query.queryKey),
    ).toEqual([[...queryKeys.requests[0], "account-a", expect.any(String)]]);
  });

  it("preserves standalone balances chrome, numeric display and its three read vectors", async () => {
    const { client } = show(newClient(), BalancesRoute.options.component as React.ComponentType);
    await ready(client, "balances");
    expect(groupedKey(client, "balances")).toEqual([
      ...queryKeys.balances[0],
      "account-a",
      expect.any(String),
    ]);
    expect(screen.getByRole("heading", { name: "Leave Balances" })).toBeInTheDocument();
    expect(screen.getByText("Synthetic Technician")).toBeInTheDocument();
    for (const value of ["72.0h", "8.0h", "16.0h", "Year 2026"])
      expect(screen.getByText(value)).toBeInTheDocument();
    expect(state.reads).toEqual([
      {
        table: "leave_types",
        select: "*",
        orders: [["name", undefined]],
        filters: [],
        limit: undefined,
        single: false,
      },
      {
        table: "employee_leave_balances",
        select: "*",
        orders: [["year", { ascending: false }]],
        filters: [],
        limit: undefined,
        single: false,
      },
      {
        table: "technicians",
        select: "id, first_name, last_name",
        orders: [],
        filters: [],
        limit: 500,
        single: false,
      },
    ]);
    expect(screen.queryByText("Synthetic pending leave")).not.toBeInTheDocument();
    expect(state.reads.some((read) => read.table === "staff_certificates")).toBe(false);
    expect(screen.queryByRole("tablist", { name: "HR workflows" })).not.toBeInTheDocument();
    expectOneChrome();
  });

  it("preserves standalone certificates chrome, staff/type read vectors and display", async () => {
    const { client } = show(
      newClient(),
      CertificatesRoute.options.component as React.ComponentType,
    );
    await ready(client, "certificates");
    expect(groupedKey(client, "certificates")).toEqual([
      ...queryKeys.certificates[0],
      "account-a",
      expect.any(String),
    ]);
    expect(screen.getByRole("heading", { name: "Staff Certificates" })).toBeInTheDocument();
    for (const text of ["Synthetic Safety", "Synthetic Technician", "#SAFE-001"])
      expect(screen.getByText(text)).toBeInTheDocument();
    expect(state.reads).toEqual([
      {
        table: "staff_certificate_types",
        select: "*",
        orders: [["name", undefined]],
        filters: [],
        limit: undefined,
        single: false,
      },
      {
        table: "staff_certificates",
        select: "*",
        orders: [["expiry_date", { ascending: true, nullsFirst: false }]],
        filters: [],
        limit: undefined,
        single: false,
      },
      {
        table: "technicians",
        select: "id, first_name, last_name",
        orders: [],
        filters: [],
        limit: 500,
        single: false,
      },
    ]);
    expect(screen.queryByRole("tablist", { name: "HR workflows" })).not.toBeInTheDocument();
    expectOneChrome();
  });

  it("uses installed tab selection and labelled panels for all three workflows", async () => {
    const { client } = show();
    await ready(client, "requests");
    for (const kind of kinds) {
      await choose(client, kind);
      const selected = tab(kind);
      const panel = screen.getByRole("tabpanel", { name: labels[kind] });
      expect(selected).toHaveAttribute("aria-controls", panel.id);
      expect(panel).toHaveAttribute("aria-labelledby", selected.id);
      expect(panel).not.toHaveAttribute("hidden");
      for (const other of kinds.filter((candidate) => candidate !== kind)) {
        expect(tab(other)).toHaveAttribute("aria-selected", "false");
        expect(screen.queryByRole("tabpanel", { name: labels[other] })).not.toBeInTheDocument();
      }
      expectOneChrome();
    }
  });

  it("retains request history and approval affordances without invoking any writer", async () => {
    const { client } = show();
    await ready(client, "requests");
    expect(screen.getByRole("button", { name: "Approve" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reject" })).toBeInTheDocument();
    activate(screen.getByRole("tab", { name: "History (1)" }));
    expect(screen.getByText("Synthetic approved leave")).toBeInTheDocument();
    expect(screen.getByText("Reviewer: Synthetic review")).toBeInTheDocument();
    expect(screen.getByText("Approved")).toBeInTheDocument();
    expect(screen.queryByText("Synthetic pending leave")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Approve" })).not.toBeInTheDocument();
  });

  it("keeps only the mounted workflow realtime boundary active and cleans up on unmount", async () => {
    const view = show();
    await ready(view.client, "requests");
    for (const kind of kinds) {
      await choose(view.client, kind);
      expect(
        state.realtime.filter((record) => record.active).map((record) => record.tables),
      ).toEqual([tables[kind]]);
      expectOneChrome();
    }
    view.unmount();
    expect(state.realtime.every((record) => !record.active)).toBe(true);
  });

  it("starts only the default workflow after Auth loading is observed to finish", async () => {
    state.loading = true;
    const view = show();
    expect(screen.getByRole("status")).toHaveTextContent("Loading your workspace…");
    expect(state.reads).toHaveLength(0);
    expect(state.realtime).toHaveLength(0);
    view.auth("account-a");
    await ready(view.client, "requests");
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(screen.getByText("Synthetic pending leave")).toBeInTheDocument();
    expect(state.reads.some((read) => read.table === "technicians")).toBe(false);
    expectOneChrome();
  });
});

describe("HR hub pending and inactive states", () => {
  it.each([
    { account: "account-a", loading: true, copy: "Loading your workspace…" },
    { account: null, loading: false, copy: "Sign in to use HR & leave management." },
    { account: "", loading: false, copy: "Sign in to use HR & leave management." },
    { account: "   ", loading: false, copy: "Sign in to use HR & leave management." },
  ])(
    "keeps workflows unmounted for Auth $account / loading $loading",
    ({ account, loading, copy }) => {
      state.account = account;
      state.loading = loading;
      show();
      expect(screen.getByRole("status")).toHaveTextContent(copy);
      expect(screen.queryByRole("tablist")).not.toBeInTheDocument();
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(state.reads).toHaveLength(0);
      expect(state.getUser).not.toHaveBeenCalled();
      expect(state.realtime).toHaveLength(0);
      expectOneChrome();
    },
  );

  it.each(kinds)("keeps the real %s pending branch separate from ready data", async (kind) => {
    const held = deferred<Result>();
    const tableName =
      kind === "requests"
        ? "leave_requests"
        : kind === "balances"
          ? "employee_leave_balances"
          : "staff_certificates";
    const response = state.responses[tableName];
    if (kind === "requests") state.responses[tableName] = held.promise;
    const view = show();
    if (kind !== "requests") {
      await ready(view.client, "requests");
      state.responses[tableName] = held.promise;
      activate(tab(kind));
    }
    const key = kind === "requests" ? requestKey(view.client) : groupedKey(view.client, kind);
    await waitFor(() => expect(view.client.getQueryState(key)?.fetchStatus).toBe("fetching"));
    expect(view.client.getQueryState(key)?.status).toBe("pending");
    if (kind === "requests") {
      expect(screen.queryByRole("tab", { name: "Pending (1)" })).not.toBeInTheDocument();
      expect(screen.queryByText("No pending requests.")).not.toBeInTheDocument();
    } else {
      expect(screen.getByRole("status")).toHaveTextContent(
        kind === "balances" ? "Loading leave balances…" : "Loading certificates…",
      );
      expect(
        screen.queryByText(kind === "balances" ? "No balances yet." : "No certificates yet."),
      ).not.toBeInTheDocument();
    }
    expect(
      screen.queryByText(
        kind === "requests"
          ? "Synthetic pending leave"
          : kind === "balances"
            ? "72.0h"
            : "#SAFE-001",
      ),
    ).not.toBeInTheDocument();
    await act(async () => {
      held.resolve(await response);
    });
    await ready(view.client, kind);
    expect(
      screen.getByText(
        kind === "requests"
          ? "Synthetic pending leave"
          : kind === "balances"
            ? "72.0h"
            : "#SAFE-001",
      ),
    ).toBeInTheDocument();
    expectOneChrome();
  });
});

describe("HR workflow local draft lifetimes", () => {
  it.each(kinds)("destroys the %s draft when its tab content is unmounted", async (kind) => {
    const view = show();
    await ready(view.client, "requests");
    const other: Kind = kind === "requests" ? "certificates" : "requests";
    const otherTab = tab(other);
    const { input } = await openDraft(view.client, kind, `Old ${kind} draft`);
    expect(input).toHaveValue(`Old ${kind} draft`);
    // Captured installed trigger exercises the parent transition even while
    // the real modal hides outside nodes from accessible DOM queries.
    activate(otherTab);
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    await ready(view.client, other);
    const fresh = await openDraft(view.client, kind);
    expect(fresh.input).toHaveValue("");
    expect(fresh.input).not.toBe(input);
    expectOneChrome();
  });

  it.each(kinds)("resets the %s draft for observed account A-B-A", async (kind) => {
    const view = show();
    await ready(view.client, "requests");
    await openDraft(view.client, kind, "Old A draft");
    view.auth("account-b");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(tab("requests")).toHaveAttribute("aria-selected", "true");
    const b = await openDraft(view.client, kind);
    expect(b.input).toHaveValue("");
    fireEvent.change(b.input, { target: { value: "B draft" } });
    view.auth("account-a");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(tab("requests")).toHaveAttribute("aria-selected", "true");
    const newA = await openDraft(view.client, kind);
    expect(newA.input).toHaveValue("");
    expectOneChrome();
  });

  it.each([
    { name: "Auth loading", account: "account-a", loading: true, copy: "Loading your workspace…" },
    {
      name: "sign-out",
      account: null,
      loading: false,
      copy: "Sign in to use HR & leave management.",
    },
  ])(
    "tears down the request draft during $name and restores fresh local defaults",
    async ({ account, loading, copy }) => {
      const view = show();
      await ready(view.client, "requests");
      await openDraft(view.client, "requests", "Retired request draft");
      const reads = state.reads.length;
      view.auth(account, loading);
      await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
      expect(screen.getByRole("status")).toHaveTextContent(copy);
      expect(screen.queryByRole("tablist")).not.toBeInTheDocument();
      expect(state.realtime.every((record) => !record.active)).toBe(true);
      expect(state.reads).toHaveLength(reads);
      view.auth("account-a");
      const fresh = await openDraft(view.client, "requests");
      expect(fresh.input).toHaveValue("");
      expectOneChrome();
    },
  );

  it("resets request drafts and default tab after unmount/remount with the same client", async () => {
    const first = show();
    await ready(first.client, "requests");
    const old = await openDraft(first.client, "requests", "Prior mounted draft");
    first.unmount();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    const second = show(first.client);
    await ready(second.client, "requests");
    expect(tab("requests")).toHaveAttribute("aria-selected", "true");
    const fresh = await openDraft(second.client, "requests");
    expect(fresh.input).toHaveValue("");
    expect(fresh.input).not.toBe(old.input);
    expectOneChrome();
  });
});
