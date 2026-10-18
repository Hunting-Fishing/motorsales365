import React, { createContext, useContext, useEffect, type ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { LeaveRequestsContent, Route } from "./workspace.leave-requests";

type Result = { data: unknown; error: unknown };
type AuthResult = { data: { user: { id: string } | null }; error: unknown };
type Reply = Result | Promise<Result>;
type Call = {
  account: string | null;
  table: string;
  operation: "select" | "insert" | "update" | "rpc";
  projection: string;
  payload: unknown;
  filters: [string, unknown][];
  orders: [string, unknown][];
  single: boolean;
  signal?: AbortSignal;
};
type Scope = { id: string; invalidate: () => void };
type Click = React.MouseEventHandler<HTMLButtonElement>;
type InputCapture = {
  type: string;
  placeholder?: string;
  change: React.ChangeEventHandler<HTMLInputElement>;
};
const state = vi.hoisted(() => ({
  account: "account-a" as string | null,
  loading: false,
  calls: [] as Call[],
  authCalls: [] as (string | null)[],
  scopes: [] as (Scope & { active: boolean; tables: string[] })[],
  plan: undefined as ((call: Call) => Reply | undefined) | undefined,
  authPlan: undefined as (() => AuthResult | Promise<AuthResult>) | undefined,
  rows: undefined as unknown[] | undefined,
  role: "owner",
  permission: false,
  buttons: [] as { name: string; click: Click }[],
  inputs: [] as InputCapture[],
  textareas: [] as React.ChangeEventHandler<HTMLTextAreaElement>[],
  frames: [] as ((open: boolean) => void)[],
  selects: [] as ((value: string) => void)[],
  unexpected: [] as string[],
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
    <main data-testid="layout">{children}</main>
  ),
}));
vi.mock("sonner", () => ({
  toast: {
    success: (...args: unknown[]) => state.success(...args),
    error: (...args: unknown[]) => state.error(...args),
  },
}));
vi.mock("@/hooks/use-shop-realtime", () => ({
  useShopRealtime: function useShopRealtime(tables: string[], scope: Scope) {
    const tablesKey = JSON.stringify(tables);
    useEffect(() => {
      const record = { ...scope, tables: JSON.parse(tablesKey) as string[], active: true };
      state.scopes.push(record);
      return () => {
        record.active = false;
      };
    }, [scope, tablesKey]);
  },
}));

function text(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(text).join("");
  if (React.isValidElement<{ children?: ReactNode }>(node)) return text(node.props.children);
  return "";
}
vi.mock("@/components/ui/button", () => ({
  Button: ({
    children,
    onClick,
    disabled,
    type = "button",
    className,
  }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: string; size?: string }) => {
    if (onClick) state.buttons.push({ name: text(children).trim(), click: onClick });
    return (
      <button type={type} onClick={onClick} disabled={disabled} className={className}>
        {children}
      </button>
    );
  },
}));
vi.mock("@/components/ui/input", () => ({
  Input: (props: React.InputHTMLAttributes<HTMLInputElement>) => {
    if (props.onChange)
      state.inputs.push({
        type: props.type ?? "text",
        placeholder: props.placeholder,
        change: props.onChange,
      });
    return <input {...props} />;
  },
}));
vi.mock("@/components/ui/textarea", () => ({
  Textarea: (props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) => {
    if (props.onChange) state.textareas.push(props.onChange);
    return <textarea {...props} />;
  },
}));
type DialogState = { open: boolean; change: (value: boolean) => void };
const DialogContext = createContext<DialogState>({ open: false, change: () => {} });
function Block({ children }: React.PropsWithChildren) {
  return <div>{children}</div>;
}
vi.mock("@/components/ui/dialog", () => ({
  Dialog: ({
    open,
    onOpenChange,
    children,
  }: React.PropsWithChildren<{ open: boolean; onOpenChange: (value: boolean) => void }>) => {
    state.frames.push(onOpenChange);
    return (
      <DialogContext.Provider value={{ open, change: onOpenChange }}>
        {children}
      </DialogContext.Provider>
    );
  },
  DialogTrigger: ({
    children,
  }: {
    children: React.ReactElement<React.ButtonHTMLAttributes<HTMLButtonElement>>;
  }) => {
    const dialog = useContext(DialogContext);
    return React.cloneElement(children, {
      onClick: (event) => {
        children.props.onClick?.(event);
        if (!event.defaultPrevented) dialog.change(true);
      },
    });
  },
  DialogContent: ({ children }: React.PropsWithChildren) =>
    useContext(DialogContext).open ? (
      <div role="dialog" aria-label="Request Time Off">
        {children}
      </div>
    ) : null,
  DialogHeader: Block,
  DialogFooter: Block,
  DialogTitle: ({ children }: React.PropsWithChildren) => <h2>{children}</h2>,
}));
function options(node: ReactNode): ReactNode[] {
  return React.Children.toArray(node).flatMap<ReactNode>((child) => {
    if (!React.isValidElement<{ value?: string; children?: ReactNode }>(child)) return [];
    if (typeof child.props.value === "string")
      return [
        <option key={child.props.value} value={child.props.value}>
          {child.props.children}
        </option>,
      ];
    return options(child.props.children);
  });
}
vi.mock("@/components/ui/select", () => ({
  Select: ({
    value,
    onValueChange,
    children,
  }: React.PropsWithChildren<{ value: string; onValueChange: (value: string) => void }>) => {
    state.selects.push(onValueChange);
    return (
      <select
        aria-label="Synthetic leave-type selector"
        value={value}
        onChange={(event) => onValueChange(event.target.value)}
      >
        <option value="">Select type</option>
        {options(children)}
      </select>
    );
  },
  SelectTrigger: Block,
  SelectContent: Block,
  SelectValue: () => null,
  SelectItem: ({ children }: React.PropsWithChildren) => <>{children}</>,
}));

function request(account = "account-a") {
  return {
    id: `request-${account}`,
    employee_id: "employee-other",
    leave_type_id: "leave-type",
    start_date: "2026-10-20",
    end_date: "2026-10-21",
    hours: 8,
    reason: `Private ${account} request`,
    status: "pending",
    reviewed_by: null,
    reviewed_at: null,
    review_notes: null,
    created_at: "2026-10-18T00:00:00Z",
  };
}
function readData(account = "account-a") {
  return {
    reqs: [request(account)],
    types: [{ id: "leave-type", name: "Annual Leave", color: null }],
    balances: [],
    currentUserId: account,
    canApprove: true,
  };
}
function defaultReply(call: Call): Result {
  if (call.operation === "insert" || call.operation === "update")
    return { data: null, error: null };
  if (call.operation === "rpc") return { data: state.permission, error: null };
  if (call.table === "leave_requests")
    return { data: state.rows ?? [request(call.account ?? "")], error: null };
  if (call.table === "leave_types")
    return { data: [{ id: "leave-type", name: "Annual Leave", color: null }], error: null };
  if (call.table === "profiles") return { data: { role: state.role }, error: null };
  if (call.table === "employee_leave_balances")
    return {
      data: call.single ? { id: "balance-1", used_hours: "2.5", balance_hours: "40" } : [],
      error: null,
    };
  state.unexpected.push(call.table);
  throw new Error("Unexpected synthetic table");
}
vi.mock("@/lib/shop-manager/db", () => ({
  smSupabase: { from: (table: string) => builder(table) },
  supabase: {
    auth: {
      getUser: () => {
        state.authCalls.push(state.account);
        return Promise.resolve(
          state.authPlan
            ? state.authPlan()
            : {
                data: { user: state.account === null ? null : { id: state.account } },
                error: null,
              },
        );
      },
    },
    rpc: (name: string, payload: unknown) => builder(name, "rpc", payload),
  },
}));
function builder(
  table: string,
  operation: Call["operation"] = "select",
  payload: unknown = undefined,
) {
  const record: Call = {
    table,
    account: state.account,
    operation,
    payload,
    projection: "",
    filters: [],
    orders: [],
    single: false,
  };
  const query = {
    select(value: string) {
      record.projection = value;
      return query;
    },
    order(field: string, settings?: unknown) {
      record.orders.push([field, settings]);
      return query;
    },
    eq(field: string, value: unknown) {
      record.filters.push([field, value]);
      return query;
    },
    maybeSingle() {
      record.single = true;
      return query;
    },
    abortSignal(signal: AbortSignal) {
      record.signal = signal;
      return query;
    },
    insert(value: unknown) {
      record.operation = "insert";
      record.payload = value;
      return query;
    },
    update(value: unknown) {
      record.operation = "update";
      record.payload = value;
      return query;
    },
    then(resolve: (result: Result) => unknown, reject: (reason: unknown) => unknown) {
      const call = { ...record, filters: [...record.filters], orders: [...record.orders] };
      state.calls.push(call);
      return Promise.resolve(state.plan?.(call) ?? defaultReply(call)).then(resolve, reject);
    },
  };
  return query;
}

const prefix = ["shop-manager", "leave_requests"] as const;
const readError = "Leave requests could not be loaded.";
const partialWarning =
  "The leave change could not be confirmed and may be partial. Check request history and reconcile balances before another attempt.";
const clients: QueryClient[] = [];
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
function show(client = newClient(), standalone = false) {
  const Page = standalone ? (Route.options.component as React.ComponentType) : LeaveRequestsContent;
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
function key(client: QueryClient) {
  const active = client
    .getQueryCache()
    .findAll({ queryKey: prefix })
    .filter((query) => query.getObserversCount() > 0 && query.queryKey[2] === state.account);
  expect(active).toHaveLength(1);
  return active[0].queryKey;
}
async function ready(client: QueryClient, account = state.account ?? "") {
  await waitFor(() => {
    expect(client.getQueryState(key(client))?.fetchStatus).toBe("idle");
    expect(screen.getByText(`Private ${account} request`)).toBeInTheDocument();
  });
}
function writes() {
  return state.calls.filter((call) => call.operation === "insert" || call.operation === "update");
}
function latest(name: string) {
  const found = [...state.buttons].reverse().find((button) => button.name === name);
  if (!found) throw new Error(`No captured ${name} callback`);
  return found.click;
}
function event() {
  return {
    defaultPrevented: false,
    preventDefault: vi.fn(),
    stopPropagation: vi.fn(),
  } as unknown as React.MouseEvent<HTMLButtonElement>;
}
function raw(click: Click) {
  act(() => {
    void click(event());
  });
}
function change(changeHandler: React.ChangeEventHandler<HTMLInputElement>, value: string) {
  changeHandler({ target: { value } } as React.ChangeEvent<HTMLInputElement>);
}
function reasonChange(changeHandler: React.ChangeEventHandler<HTMLTextAreaElement>, value: string) {
  changeHandler({ target: { value } } as React.ChangeEvent<HTMLTextAreaElement>);
}
function openForm(hours = "6.25", reason = "  synthetic\nrequest  ", leaveType = "leave-type") {
  fireEvent.click(screen.getByRole("button", { name: "New Request" }));
  const dialog = screen.getByRole("dialog", { name: "Request Time Off" });
  const dates = dialog.querySelectorAll<HTMLInputElement>('input[type="date"]');
  expect(dates).toHaveLength(2);
  fireEvent.change(dates[0], { target: { value: "2026-10-22" } });
  fireEvent.change(dates[1], { target: { value: "2026-10-23" } });
  fireEvent.change(within(dialog).getByRole("spinbutton"), { target: { value: hours } });
  fireEvent.change(within(dialog).getByRole("textbox"), { target: { value: reason } });
  fireEvent.change(within(dialog).getByRole("combobox"), { target: { value: leaveType } });
  return dialog;
}
function capture() {
  const dates = state.inputs.filter((input) => input.type === "date").slice(-2);
  const review = [...state.inputs]
    .reverse()
    .find((input) => input.placeholder === "Review notes (optional)");
  if (dates.length !== 2 || !review || !state.textareas.length)
    throw new Error("Expected current captured fields");
  return {
    submit: latest("Submit"),
    approve: latest("Approve"),
    reject: latest("Reject"),
    cancel: latest("Cancel"),
    frame: state.frames.at(-1)!,
    select: state.selects.at(-1)!,
    start: dates[0].change,
    end: dates[1].change,
    reason: state.textareas.at(-1)!,
    review: review.change,
  };
}
function invokeOld(old: ReturnType<typeof capture>) {
  old.submit(event());
  old.approve(event());
  old.reject(event());
  old.cancel(event());
  old.frame(false);
  old.select("retired-type");
  change(old.start, "2030-01-01");
  change(old.end, "2030-01-02");
  change(old.review, "retired review");
  reasonChange(old.reason, "retired reason");
}
function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((done, fail) => {
    resolve = done;
    reject = fail;
  });
  return { promise, resolve, reject };
}
async function settle<T>(held: ReturnType<typeof deferred<T>>, value: T) {
  await act(async () => {
    held.resolve(value);
    await Promise.resolve();
  });
}
async function noFeedback(view: ReturnType<typeof show>, invalidation: unknown) {
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
  });
  expect(state.success).not.toHaveBeenCalled();
  expect(state.error).not.toHaveBeenCalled();
  expect(invalidation).not.toHaveBeenCalled();
  expect(screen.queryByText("Private account-a request")).not.toBeInTheDocument();
  expect(screen.getByText("Private account-b request")).toBeInTheDocument();
  expect(view.client.getQueryState(key(view.client))?.status).toBe("success");
}

beforeEach(() => {
  state.account = "account-a";
  state.loading = false;
  state.calls = [];
  state.authCalls = [];
  state.scopes = [];
  state.plan = undefined;
  state.authPlan = undefined;
  state.rows = undefined;
  state.role = "owner";
  state.permission = false;
  state.buttons = [];
  state.inputs = [];
  state.textareas = [];
  state.frames = [];
  state.selects = [];
  state.unexpected = [];
  state.success.mockReset();
  state.error.mockReset();
});
afterEach(() => {
  cleanup();
  for (const client of clients.splice(0)) client.clear();
  expect(state.unexpected).toEqual([]);
  vi.restoreAllMocks();
});

// Actual leave reader/form, shared private-read helper, mutations, QueryClient
// and installed Tabs/Card/Badge execute. Thin native UI boundaries retain
// disabled state and capture RAW callbacks, allowing retired callbacks to be
// exercised without React internals. Auth/SDK/realtime/toasts are synthetic.
// No actual access policy, transaction, row affected-count, cancellation of an
// already-dispatched write, durable reconciliation or browser proof follows.
describe("leave requests private reads", () => {
  it("uses a fresh account-and-reader key, original SELECT vectors and one consumed signal", async () => {
    const view = show(newClient(), true);
    await ready(view.client);
    expect(screen.getAllByTestId("layout")).toHaveLength(1);
    expect(key(view.client)).toEqual([...prefix, "account-a", expect.any(String)]);
    expect(
      state.calls.map(({ table, projection, filters, orders, single }) => ({
        table,
        projection,
        filters,
        orders,
        single,
      })),
    ).toEqual([
      {
        table: "leave_requests",
        projection: "*",
        filters: [],
        orders: [["created_at", { ascending: false }]],
        single: false,
      },
      {
        table: "leave_types",
        projection: "id,name,color",
        filters: [["is_active", true]],
        orders: [],
        single: false,
      },
      {
        table: "employee_leave_balances",
        projection: "id,employee_id,leave_type_id,used_hours,balance_hours,accrued_hours",
        filters: [],
        orders: [],
        single: false,
      },
      {
        table: "profiles",
        projection: "role",
        filters: [["id", "account-a"]],
        orders: [],
        single: true,
      },
    ]);
    const signal = state.calls[0].signal;
    expect(signal).toBeInstanceOf(AbortSignal);
    expect(state.calls.every((call) => call.signal === signal)).toBe(true);
    expect(signal?.aborted).toBe(false);
    const query = view.client.getQueryCache().find({ queryKey: key(view.client), exact: true })!;
    expect(query.options).toMatchObject({
      staleTime: 0,
      gcTime: 0,
      retry: false,
      refetchOnMount: "always",
      structuralSharing: false,
    });
    expect(Reflect.get(query.options, "placeholderData")).toBeUndefined();
    expect(writes()).toEqual([]);
  });

  it("preserves the original admin RPC fallback and consumes the same read signal", async () => {
    state.role = "technician";
    state.permission = true;
    const view = show();
    await ready(view.client);
    const rpc = state.calls.find((call) => call.operation === "rpc")!;
    expect(rpc.table).toBe("has_role");
    expect(rpc.payload).toEqual({ _user_id: "account-a", _role: "admin" });
    expect(rpc.signal).toBe(state.calls[0].signal);
    expect(screen.getByRole("button", { name: "Approve" })).toBeInTheDocument();
  });

  it("does not adopt inherited unscoped, other-account or earlier-reader caches", async () => {
    const client = newClient();
    const cached = { ...readData(), reqs: [{ ...request(), reason: "Inherited private secret" }] };
    client.setQueryData(prefix, cached);
    client.setQueryData([...prefix, "account-b", "old-reader"], cached);
    client.setQueryData([...prefix, "account-a", "old-reader"], cached);
    const held = deferred<Result>();
    state.plan = (call) => (call.table === "leave_requests" ? held.promise : undefined);
    const view = show(client);
    expect(screen.getByRole("status")).toHaveTextContent("Loading leave requests…");
    expect(screen.queryByText("Inherited private secret")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "New Request" })).not.toBeInTheDocument();
    await settle(held, { data: [request()], error: null });
    await ready(view.client);
  });

  it.each([
    { account: null, loading: false },
    { account: "", loading: false },
    { account: "   ", loading: false },
    { account: "account-a", loading: true },
  ])("does not read for inactive Auth $account/$loading", ({ account, loading }) => {
    state.account = account;
    state.loading = loading;
    show();
    expect(screen.getByRole("status")).toHaveTextContent(
      loading ? "Loading leave requests…" : "Sign in to use leave requests.",
    );
    expect(state.calls).toEqual([]);
    expect(state.authCalls).toEqual([]);
    expect(state.scopes).toEqual([]);
  });

  it.each(["remount", "loading", "account ABA"] as const)(
    "requires a new read after observed %s while the old transport ignores abort",
    async (transition) => {
      const held = deferred<Result>();
      let first = true;
      state.plan = (call) => {
        if (call.table === "leave_requests" && first) {
          first = false;
          return held.promise;
        }
        return undefined;
      };
      const firstView = show();
      await waitFor(() =>
        expect(state.calls.some((call) => call.table === "leave_requests")).toBe(true),
      );
      const oldKey = key(firstView.client);
      const signal = state.calls[0].signal!;
      let currentView = firstView;
      if (transition === "remount") {
        firstView.unmount();
        currentView = show(firstView.client);
      } else if (transition === "loading") {
        firstView.auth("account-a", true);
        expect(screen.getByRole("status")).toHaveTextContent("Loading leave requests…");
        firstView.auth("account-a");
      } else {
        firstView.auth("account-b");
        await ready(firstView.client, "account-b");
        firstView.auth("account-a");
      }
      await ready(currentView.client);
      expect(key(currentView.client)).not.toEqual(oldKey);
      expect(signal.aborted).toBe(true);
      await settle(held, {
        data: [{ ...request(), reason: "Retired ignored-abort secret" }],
        error: null,
      });
      expect(screen.queryByText("Retired ignored-abort secret")).not.toBeInTheDocument();
      expect(screen.getByText("Private account-a request")).toBeInTheDocument();
      expect(writes()).toEqual([]);
    },
  );

  it("shows genuine empty only after a successful fresh array result", async () => {
    state.rows = [];
    const view = show();
    await screen.findByText("No pending requests.");
    expect(view.client.getQueryState(key(view.client))?.status).toBe("success");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "New Request" })).toBeInTheDocument();
  });

  it("rejects a read-time Auth identity mismatch before rendering rows or approval controls", async () => {
    state.authPlan = () => ({ data: { user: { id: "account-b" } }, error: null });
    show();
    expect(await screen.findByRole("alert")).toHaveTextContent(readError);
    expect(screen.queryByText("Private account-a request")).not.toBeInTheDocument();
    expect(screen.queryByText("No pending requests.")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "New Request" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Approve" })).not.toBeInTheDocument();
    expect(state.calls.some((call) => call.table === "profiles" || call.operation === "rpc")).toBe(
      false,
    );
    expect(writes()).toEqual([]);
  });

  it.each(["leave_requests", "leave_types", "employee_leave_balances", "profiles", "rpc", "auth"])(
    "masks %s failure instead of showing raw errors or false empty",
    async (source) => {
      if (source === "rpc") state.role = "technician";
      if (source === "auth")
        state.authPlan = () => ({
          data: { user: { id: "account-a" } },
          error: new Error("Private provider detail"),
        });
      else
        state.plan = (call) =>
          (source === "rpc" ? call.operation === "rpc" : call.table === source)
            ? {
                data: call.table === "leave_requests" ? [request()] : null,
                error: new Error("Private provider detail"),
              }
            : undefined;
      show();
      expect(await screen.findByRole("alert")).toHaveTextContent(readError);
      expect(screen.queryByText(/Private provider detail/)).not.toBeInTheDocument();
      expect(screen.queryByText("No pending requests.")).not.toBeInTheDocument();
      expect(screen.queryByText("Private account-a request")).not.toBeInTheDocument();
      expect(writes()).toEqual([]);
    },
  );

  it.each(["leave_requests", "leave_types", "employee_leave_balances"])(
    "rejects a malformed top-level %s container",
    async (table) => {
      state.plan = (call) => (call.table === table ? { data: null, error: null } : undefined);
      show();
      expect(await screen.findByRole("alert")).toHaveTextContent(readError);
      expect(screen.queryByText("No pending requests.")).not.toBeInTheDocument();
    },
  );

  it.each(["account", "array", "row"] as const)(
    "masks injected malformed fresh cache %s data",
    async (kind) => {
      const view = show();
      await ready(view.client);
      const data = readData();
      const bad =
        kind === "account"
          ? { ...data, currentUserId: "account-b" }
          : kind === "array"
            ? { ...data, reqs: null }
            : { ...data, reqs: [{ id: "bad", reason: "Injected private secret" }] };
      act(() => {
        view.client.setQueryData(key(view.client), bad);
      });
      expect(screen.getByRole("alert")).toHaveTextContent(readError);
      expect(screen.queryByText("Private account-a request")).not.toBeInTheDocument();
      expect(screen.queryByText("Injected private secret")).not.toBeInTheDocument();
      expect(writes()).toEqual([]);
    },
  );

  it("synchronously masks idle invalidation, fences captured actions and permits explicit refresh", async () => {
    const view = show();
    await ready(view.client);
    openForm();
    const old = capture();
    const oldKey = key(view.client);
    const authCount = state.authCalls.length;
    act(() => {
      void view.client.invalidateQueries({ queryKey: oldKey, exact: true, refetchType: "none" });
      invokeOld(old);
    });
    expect(screen.getByRole("status")).toHaveTextContent("Loading leave requests…");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(writes()).toEqual([]);
    expect(state.authCalls).toHaveLength(authCount);
    fireEvent.click(screen.getByRole("button", { name: "Refresh leave requests" }));
    await ready(view.client);
    openForm("", "", "");
    expect(within(screen.getByRole("dialog")).getByRole("textbox")).toHaveValue("");
  });

  it("destroys drafts during refetch and blocks all captured callbacks before the replacement settles", async () => {
    const view = show();
    await ready(view.client);
    openForm();
    const old = capture();
    const held = deferred<Result>();
    state.plan = (call) => (call.table === "leave_requests" ? held.promise : undefined);
    act(() => {
      void view.client.refetchQueries(
        { queryKey: key(view.client), exact: true },
        { cancelRefetch: false },
      );
      invokeOld(old);
    });
    await screen.findByRole("status");
    expect(screen.queryByText("Private account-a request")).not.toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(writes()).toEqual([]);
    await settle(held, { data: [request()], error: null });
    await ready(view.client);
    openForm("", "", "");
    expect(within(screen.getByRole("dialog")).getByRole("textbox")).toHaveValue("");
  });

  it("retires old callbacks on identical-data QueryState replacement and resets the editor", async () => {
    const view = show();
    await ready(view.client);
    openForm();
    const old = capture();
    const readKey = key(view.client);
    const data = view.client.getQueryData(readKey);
    act(() => {
      view.client.setQueryData(readKey, data);
      invokeOld(old);
    });
    await ready(view.client);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(writes()).toEqual([]);
    openForm("", "", "");
    expect(within(screen.getByRole("dialog")).getByRole("textbox")).toHaveValue("");
  });

  it("does not dispatch refresh from paused query state", async () => {
    const view = show();
    await ready(view.client);
    const query = view.client.getQueryCache().find({ queryKey: key(view.client), exact: true })!;
    act(() => {
      query.setState({ fetchStatus: "paused" });
    });
    const refresh = screen.getByRole("button", { name: "Refresh leave requests" });
    expect(refresh).toBeDisabled();
    const count = state.calls.length;
    raw(latest("Refresh leave requests"));
    expect(state.calls).toHaveLength(count);
    expect(writes()).toEqual([]);
  });

  it("singleflights current explicit retry without cancelling the replacement read", async () => {
    state.plan = (call) =>
      call.table === "leave_requests"
        ? { data: null, error: new Error("Private read error") }
        : undefined;
    const view = show();
    await screen.findByRole("alert");
    const retry = latest("Retry leave requests");
    const held = deferred<Result>();
    const before = state.calls.filter((call) => call.table === "leave_requests").length;
    state.plan = (call) => (call.table === "leave_requests" ? held.promise : undefined);
    act(() => {
      retry(event());
      retry(event());
    });
    await waitFor(() =>
      expect(state.calls.filter((call) => call.table === "leave_requests")).toHaveLength(
        before + 1,
      ),
    );
    const signal = state.calls.filter((call) => call.table === "leave_requests").at(-1)!.signal!;
    expect(signal.aborted).toBe(false);
    await settle(held, { data: [request()], error: null });
    await ready(view.client);
    expect(signal.aborted).toBe(false);
  });

  it("prevents an old Retry callback from starting reads after successful cache replacement", async () => {
    state.plan = (call) =>
      call.table === "leave_requests"
        ? Promise.reject(new Error("Private transport detail"))
        : undefined;
    const view = show();
    await screen.findByRole("alert");
    const old = latest("Retry leave requests");
    state.plan = undefined;
    raw(old);
    await ready(view.client);
    const count = state.calls.length;
    raw(old);
    expect(state.calls).toHaveLength(count);
    expect(screen.queryByText(/Private transport detail/)).not.toBeInTheDocument();
  });

  it("scopes realtime invalidation exactly and ignores retired account A-B-A callbacks", async () => {
    const view = show();
    await ready(view.client);
    const oldA = state.scopes.at(-1)!;
    view.auth("account-b");
    await ready(view.client, "account-b");
    const oldB = state.scopes.at(-1)!;
    view.auth("account-a");
    await ready(view.client);
    const current = state.scopes.at(-1)!;
    const currentKey = key(view.client);
    const otherKey = ["shop-manager", "leave_requests", "other-account", "other-reader"];
    view.client.setQueryData(otherKey, readData("other-account"));
    const otherState = view.client.getQueryState(otherKey);
    const invalidation = vi.spyOn(view.client, "invalidateQueries");
    act(() => {
      oldA.invalidate();
      oldB.invalidate();
    });
    expect(invalidation).not.toHaveBeenCalled();
    act(() => {
      current.invalidate();
    });
    expect(invalidation).toHaveBeenCalledExactlyOnceWith(
      { queryKey: currentKey, exact: true },
      { cancelRefetch: false },
    );
    expect(view.client.getQueryState(otherKey)).toBe(otherState);
    expect(current.tables).toEqual(["leave_requests", "leave_types", "employee_leave_balances"]);
    await ready(view.client);
  });
});

describe("leave request writers preserve DTOs but respect current private lifetimes", () => {
  it.each([
    {
      hours: "6.25",
      reason: "  synthetic\nrequest  ",
      type: "leave-type",
      expectedHours: 6.25,
      expectedReason: "  synthetic\nrequest  ",
      expectedType: "leave-type",
    },
    { hours: "", reason: "", type: "", expectedHours: 0, expectedReason: null, expectedType: null },
  ])(
    "preserves submit numeric/null/whitespace DTO for $hours",
    async ({ hours, reason, type, expectedHours, expectedReason, expectedType }) => {
      const view = show();
      await ready(view.client);
      openForm(hours, reason, type);
      const invalidation = vi.spyOn(view.client, "invalidateQueries");
      fireEvent.click(screen.getByRole("button", { name: "Submit" }));
      await waitFor(() => expect(state.success).toHaveBeenCalledWith("Leave request submitted"));
      expect(writes()).toEqual([
        expect.objectContaining({
          table: "leave_requests",
          operation: "insert",
          payload: {
            employee_id: "account-a",
            leave_type_id: expectedType,
            start_date: "2026-10-22",
            end_date: "2026-10-23",
            hours: expectedHours,
            reason: expectedReason,
            status: "pending",
          },
          filters: [],
        }),
      ]);
      expect(invalidation).toHaveBeenCalledWith(
        { queryKey: expect.arrayContaining([...prefix, "account-a"]), exact: true },
        { cancelRefetch: false },
      );
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    },
  );

  it.each([
    { notes: "", expectedNativeNotes: "" },
    {
      notes: "  reviewed\nwithout normalization  ",
      expectedNativeNotes: "  reviewedwithout normalization  ",
    },
  ])("preserves rejection DTO and optional notes %j", async ({ notes, expectedNativeNotes }) => {
    const view = show();
    await ready(view.client);
    fireEvent.change(screen.getByPlaceholderText("Review notes (optional)"), {
      target: { value: notes },
    });
    expect(screen.getByPlaceholderText("Review notes (optional)")).toHaveValue(expectedNativeNotes);
    const clock = vi
      .spyOn(Date.prototype, "toISOString")
      .mockReturnValue("2026-10-18T04:00:00.000Z");
    fireEvent.click(screen.getByRole("button", { name: "Reject" }));
    await waitFor(() => expect(state.success).toHaveBeenCalledWith("Rejected"));
    expect(writes()).toEqual([
      expect.objectContaining({
        table: "leave_requests",
        operation: "update",
        payload: {
          status: "rejected",
          reviewed_by: "account-a",
          reviewed_at: "2026-10-18T04:00:00.000Z",
          review_notes: expectedNativeNotes || null,
        },
        filters: [["id", "request-account-a"]],
      }),
    ]);
    expect(clock).toHaveBeenCalled();
    expect(
      state.calls.some((call) => call.single && call.table === "employee_leave_balances"),
    ).toBe(false);
  });

  it.each([true, false])(
    "preserves approval and optional balance adjustment DTOs when balance exists=%s",
    async (exists) => {
      state.rows = [{ ...request(), hours: 3.5 }];
      if (!exists)
        state.plan = (call) =>
          call.table === "employee_leave_balances" && call.single
            ? { data: null, error: null }
            : undefined;
      const view = show();
      await ready(view.client);
      vi.spyOn(Date.prototype, "toISOString").mockReturnValue("2026-10-18T05:00:00.000Z");
      fireEvent.click(screen.getByRole("button", { name: "Approve" }));
      await waitFor(() => expect(state.success).toHaveBeenCalledWith("Approved"));
      expect(writes()[0]).toMatchObject({
        table: "leave_requests",
        operation: "update",
        payload: {
          status: "approved",
          reviewed_by: "account-a",
          reviewed_at: "2026-10-18T05:00:00.000Z",
          review_notes: null,
        },
        filters: [["id", "request-account-a"]],
      });
      expect(
        state.calls.find((call) => call.table === "employee_leave_balances" && call.single),
      ).toMatchObject({
        projection: "id,used_hours,balance_hours",
        filters: [
          ["employee_id", "employee-other"],
          ["leave_type_id", "leave-type"],
        ],
      });
      expect(writes()).toHaveLength(exists ? 2 : 1);
      if (exists)
        expect(writes()[1]).toMatchObject({
          table: "employee_leave_balances",
          operation: "update",
          payload: { used_hours: 6, balance_hours: 36.5 },
          filters: [["id", "balance-1"]],
        });
    },
  );

  it.each(["own request", "non-approver"] as const)(
    "keeps existing review restrictions for %s",
    async (condition) => {
      if (condition === "own request") state.rows = [{ ...request(), employee_id: "account-a" }];
      else state.role = "technician";
      const view = show();
      await ready(view.client);
      expect(screen.queryByRole("button", { name: "Approve" })).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Reject" })).not.toBeInTheDocument();
      expect(writes()).toEqual([]);
    },
  );

  it("shares a synchronous busy gate across submit, review, field and frame callbacks", async () => {
    const view = show();
    await ready(view.client);
    openForm();
    const old = capture();
    const held = deferred<AuthResult>();
    state.authPlan = () => held.promise;
    const before = state.authCalls.length;
    act(() => {
      old.submit(event());
      old.submit(event());
      old.approve(event());
      old.reject(event());
      old.cancel(event());
      old.frame(false);
      old.select("");
      reasonChange(old.reason, "Busy poison");
    });
    await waitFor(() => expect(state.authCalls).toHaveLength(before + 1));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(within(screen.getByRole("dialog")).getByRole("textbox")).toHaveValue(
      "  synthetic\nrequest  ",
    );
    expect(writes()).toEqual([]);
    state.authPlan = undefined;
    await settle(held, { data: { user: { id: "account-a" } }, error: null });
    await waitFor(() => expect(writes()).toHaveLength(1));
    expect(writes()[0].operation).toBe("insert");
  });

  it("rejects a write-time Auth identity mismatch without dispatching the old form", async () => {
    const view = show();
    await ready(view.client);
    openForm();
    state.authPlan = () => ({ data: { user: { id: "account-b" } }, error: null });
    fireEvent.click(screen.getByRole("button", { name: "Submit" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(partialWarning);
    expect(writes()).toEqual([]);
    expect(state.success).not.toHaveBeenCalled();
    expect(state.error).not.toHaveBeenCalled();
  });

  it.each(["submit", "review"] as const)(
    "latches uncertainty against captured pre-error %s callbacks",
    async (kind) => {
      const view = show();
      await ready(view.client);
      openForm();
      const old = capture();
      state.plan = (call) =>
        call.operation === "insert" || call.operation === "update"
          ? { data: null, error: new Error("Private write detail") }
          : undefined;
      raw(kind === "submit" ? old.submit : old.approve);
      expect(await screen.findByRole("alert")).toHaveTextContent(partialWarning);
      const count = writes().length;
      const authCount = state.authCalls.length;
      act(() => {
        old.submit(event());
        old.approve(event());
        old.reject(event());
      });
      await act(async () => {
        await Promise.resolve();
      });
      expect(writes()).toHaveLength(count);
      expect(state.authCalls).toHaveLength(authCount);
      expect(screen.getByRole("button", { name: "Submit" })).toBeDisabled();
      expect(screen.queryByText(/Private write detail/)).not.toBeInTheDocument();
      expect(state.error).not.toHaveBeenCalled();
    },
  );

  it("retires captured account A and B controls after observed A-B-A without poisoning new A", async () => {
    const view = show();
    await ready(view.client);
    openForm();
    const oldA = capture();
    view.auth("account-b");
    await ready(view.client, "account-b");
    openForm();
    const oldB = capture();
    view.auth("account-a");
    await ready(view.client);
    openForm("4", "Current A", "leave-type");
    const invalidation = vi.spyOn(view.client, "invalidateQueries");
    act(() => {
      invokeOld(oldA);
      invokeOld(oldB);
    });
    expect(writes()).toEqual([]);
    expect(invalidation).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(within(screen.getByRole("dialog")).getByRole("textbox")).toHaveValue("Current A");
    expect(within(screen.getByRole("dialog")).getByRole("combobox")).toHaveValue("leave-type");
    fireEvent.click(screen.getByRole("button", { name: "Submit" }));
    await waitFor(() => expect(writes()).toHaveLength(1));
    expect(writes()[0].payload).toMatchObject({
      employee_id: "account-a",
      hours: 4,
      reason: "Current A",
    });
  });

  it.each([
    "submit Auth",
    "review Auth",
    "request update",
    "balance lookup",
    "balance update",
  ] as const)("stops old-scope work and feedback after the deferred %s phase", async (phase) => {
    const view = show();
    await ready(view.client);
    if (phase === "submit Auth") openForm();
    const auth = deferred<AuthResult>();
    const held = deferred<Result>();
    if (phase.endsWith("Auth")) state.authPlan = () => auth.promise;
    else
      state.plan = (call) =>
        (phase === "request update" &&
          call.operation === "update" &&
          call.table === "leave_requests") ||
        (phase === "balance lookup" &&
          call.operation === "select" &&
          call.table === "employee_leave_balances" &&
          call.single) ||
        (phase === "balance update" &&
          call.operation === "update" &&
          call.table === "employee_leave_balances")
          ? held.promise
          : undefined;
    const authCount = state.authCalls.length;
    raw(latest(phase === "submit Auth" ? "Submit" : "Approve"));
    await waitFor(() => {
      if (phase.endsWith("Auth")) expect(state.authCalls).toHaveLength(authCount + 1);
      else if (phase === "request update") expect(writes()).toHaveLength(1);
      else if (phase === "balance lookup")
        expect(
          state.calls.some((call) => call.table === "employee_leave_balances" && call.single),
        ).toBe(true);
      else expect(writes()).toHaveLength(2);
    });
    state.authPlan = undefined;
    state.plan = undefined;
    view.auth("account-b");
    await ready(view.client, "account-b");
    const invalidation = vi.spyOn(view.client, "invalidateQueries");
    if (phase.endsWith("Auth"))
      await settle(auth, { data: { user: { id: "account-a" } }, error: null });
    else
      await settle(held, {
        data:
          phase === "balance lookup" ? { id: "balance-1", used_hours: 2, balance_hours: 40 } : null,
        error: null,
      });
    await noFeedback(view, invalidation);
    expect(writes()).toHaveLength(phase.endsWith("Auth") ? 0 : phase === "balance update" ? 2 : 1);
  });

  it.each(["resolve", "reject"] as const)(
    "ignores late inserted-write %s after account retirement",
    async (outcome) => {
      const view = show();
      await ready(view.client);
      openForm();
      const held = deferred<Result>();
      state.plan = (call) => (call.operation === "insert" ? held.promise : undefined);
      fireEvent.click(screen.getByRole("button", { name: "Submit" }));
      await waitFor(() => expect(writes()).toHaveLength(1));
      state.plan = undefined;
      view.auth("account-b");
      await ready(view.client, "account-b");
      const invalidation = vi.spyOn(view.client, "invalidateQueries");
      if (outcome === "resolve") await settle(held, { data: null, error: null });
      else
        await act(async () => {
          held.reject(new Error("Retired private write detail"));
          await Promise.resolve();
        });
      await noFeedback(view, invalidation);
      expect(writes()).toHaveLength(1);
      expect(screen.queryByText(/Retired private write detail/)).not.toBeInTheDocument();
    },
  );

  it("rechecks current scope after reentrant success-toast retirement before invalidating", async () => {
    const view = show();
    await ready(view.client);
    openForm();
    const invalidation = vi.spyOn(view.client, "invalidateQueries");
    state.success.mockImplementation(() => {
      view.unmount();
    });
    fireEvent.click(screen.getByRole("button", { name: "Submit" }));
    await waitFor(() =>
      expect(state.success).toHaveBeenCalledExactlyOnceWith("Leave request submitted"),
    );
    expect(writes()).toHaveLength(1);
    expect(invalidation).not.toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
