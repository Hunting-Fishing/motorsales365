import React, { createContext, useContext, useEffect, type ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { LeaveBalancesContent, Route } from "./workspace.leave";

type Result = { data: unknown; error: unknown };
type Call = {
  account: string | null;
  table: string;
  operation: "select" | "insert" | "update";
  projection: string;
  payload: unknown;
  orders: [string, unknown][];
  filters: [string, unknown][];
  limit?: number;
  signal?: AbortSignal;
};
type Scope = { id: string; invalidate: () => void };
type Click = React.MouseEventHandler<HTMLButtonElement>;
type Field = {
  dialog: string;
  type: string;
  placeholder?: string;
  change: React.ChangeEventHandler<HTMLInputElement>;
};
const state = vi.hoisted(() => ({
  account: "account-a" as string | null,
  loading: false,
  calls: [] as Call[],
  plan: undefined as ((call: Call) => Result | Promise<Result> | undefined) | undefined,
  empty: false,
  unexpected: [] as string[],
  buttons: [] as { name: string; dialog: string; click: Click }[],
  fields: [] as Field[],
  frames: [] as { name: string; change: (open: boolean) => void }[],
  selects: [] as { dialog: string; change: (value: string) => void }[],
  switches: [] as ((checked: boolean) => void)[],
  scopes: [] as (Scope & { tables: string[]; active: boolean })[],
  success: vi.fn(),
  error: vi.fn(),
  forbiddenAuth: vi.fn(),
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
    const signature = JSON.stringify(tables);
    useEffect(() => {
      const record = { ...scope, tables: JSON.parse(signature) as string[], active: true };
      state.scopes.push(record);
      return () => {
        record.active = false;
      };
    }, [scope, signature]);
  },
}));

function text(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(text).join("");
  return React.isValidElement<{ children?: ReactNode }>(node) ? text(node.props.children) : "";
}
type DialogState = { name: string; open: boolean; change: (value: boolean) => void };
const DialogContext = createContext<DialogState>({ name: "", open: false, change: () => {} });
function Block({ children }: React.PropsWithChildren) {
  return <div>{children}</div>;
}
function Title({ children }: React.PropsWithChildren) {
  return <h2>{children}</h2>;
}
function dialogTitle(node: ReactNode): string {
  for (const child of React.Children.toArray(node)) {
    if (!React.isValidElement<{ children?: ReactNode }>(child)) continue;
    if (child.type === Title) return text(child.props.children);
    const found = dialogTitle(child.props.children);
    if (found) return found;
  }
  return "";
}
vi.mock("@/components/ui/dialog", () => ({
  Dialog: ({
    open,
    onOpenChange,
    children,
  }: React.PropsWithChildren<{ open: boolean; onOpenChange: (value: boolean) => void }>) => {
    const name = dialogTitle(children);
    state.frames.push({ name, change: onOpenChange });
    return (
      <DialogContext.Provider value={{ name, open, change: onOpenChange }}>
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
  DialogContent: ({ children }: React.PropsWithChildren) => {
    const dialog = useContext(DialogContext);
    return dialog.open ? (
      <div role="dialog" aria-label={dialog.name}>
        {children}
      </div>
    ) : null;
  },
  DialogHeader: Block,
  DialogFooter: Block,
  DialogTitle: Title,
}));
vi.mock("@/components/ui/button", () => ({
  Button: ({
    children,
    onClick,
    disabled,
    type = "button",
    className,
  }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: string; size?: string }) => {
    const dialog = useContext(DialogContext);
    if (onClick)
      state.buttons.push({ name: text(children).trim(), dialog: dialog.name, click: onClick });
    return (
      <button type={type} className={className} disabled={disabled} onClick={onClick}>
        {children}
      </button>
    );
  },
}));
vi.mock("@/components/ui/input", () => ({
  Input: (props: React.InputHTMLAttributes<HTMLInputElement>) => {
    const dialog = useContext(DialogContext);
    if (props.onChange)
      state.fields.push({
        dialog: dialog.name,
        type: props.type ?? "text",
        placeholder: props.placeholder,
        change: props.onChange,
      });
    return <input {...props} />;
  },
}));
function options(node: ReactNode): ReactNode[] {
  return React.Children.toArray(node).flatMap<ReactNode>((child) => {
    if (!React.isValidElement<{ children?: ReactNode; value?: string }>(child)) return [];
    return typeof child.props.value === "string"
      ? [
          <option key={child.props.value} value={child.props.value}>
            {child.props.children}
          </option>,
        ]
      : options(child.props.children);
  });
}
vi.mock("@/components/ui/select", () => ({
  Select: ({
    value,
    onValueChange,
    children,
  }: React.PropsWithChildren<{ value: string; onValueChange: (value: string) => void }>) => {
    const dialog = useContext(DialogContext);
    state.selects.push({ dialog: dialog.name, change: onValueChange });
    return (
      <select
        aria-label="Synthetic current choice"
        value={value}
        onChange={(event) => onValueChange(event.target.value)}
      >
        <option value="">Select</option>
        {options(children)}
      </select>
    );
  },
  SelectTrigger: Block,
  SelectContent: Block,
  SelectValue: () => null,
  SelectItem: ({ children }: React.PropsWithChildren) => <>{children}</>,
}));
vi.mock("@/components/ui/switch", () => ({
  Switch: ({
    checked,
    onCheckedChange,
  }: {
    checked: boolean;
    onCheckedChange: (value: boolean) => void;
  }) => {
    state.switches.push(onCheckedChange);
    return (
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onCheckedChange(!checked)}
      >
        Synthetic paid switch
      </button>
    );
  },
}));

function data(account = "account-a") {
  return {
    types: [
      {
        id: `type-${account}`,
        name: `Private ${account} PTO`,
        color: "#336699",
        is_paid: true,
        default_hours_per_year: 80,
      },
    ],
    balances: [
      {
        id: `balance-${account}`,
        employee_id: `staff-${account}`,
        leave_type_id: `type-${account}`,
        balance_hours: 24.5,
        used_hours: 3.5,
        accrued_ytd: 8,
        year: 2026,
      },
    ],
    staff: [{ id: `staff-${account}`, first_name: "Private", last_name: account }],
  };
}
function defaultReply(call: Call): Result {
  if (call.operation !== "select") return { data: null, error: null };
  const value = data(call.account ?? "");
  if (call.table === "leave_types") return { data: state.empty ? [] : value.types, error: null };
  if (call.table === "employee_leave_balances")
    return { data: state.empty ? [] : value.balances, error: null };
  if (call.table === "technicians") return { data: state.empty ? [] : value.staff, error: null };
  state.unexpected.push(call.table);
  throw new Error("Unexpected synthetic table");
}
function builder(table: string) {
  const record: Call = {
    account: state.account,
    table,
    operation: "select",
    projection: "",
    payload: undefined,
    filters: [],
    orders: [],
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
    limit(value: number) {
      record.limit = value;
      return query;
    },
    eq(field: string, value: unknown) {
      record.filters.push([field, value]);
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
    then(resolve: (value: Result) => unknown, reject: (error: unknown) => unknown) {
      const call = { ...record, filters: [...record.filters], orders: [...record.orders] };
      state.calls.push(call);
      return Promise.resolve(state.plan?.(call) ?? defaultReply(call)).then(resolve, reject);
    },
  };
  return query;
}
vi.mock("@/lib/shop-manager/db", () => ({
  smSupabase: { from: (table: string) => builder(table) },
  supabase: {
    auth: { getUser: (...args: unknown[]) => state.forbiddenAuth(...args) },
    rpc: (...args: unknown[]) => state.forbiddenAuth(...args),
  },
}));

const prefix = ["shop-manager", "leave-balances-workspace"] as const;
const balanceDialog = "Add Leave Balance",
  typeDialog = "New Leave Type";
const failure = "Leave balances could not be loaded.";
const warning =
  "The leave change could not be confirmed. Check balances and reconcile the outcome before another attempt.";
const clients: QueryClient[] = [];
function newClient() {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false, staleTime: Infinity, gcTime: Infinity },
      mutations: { retry: 2 },
    },
  });
  clients.push(client);
  return client;
}
function show(client = newClient(), standalone = false, strict = false) {
  const Page = standalone ? (Route.options.component as React.ComponentType) : LeaveBalancesContent;
  const ui = () => (
    <QueryClientProvider client={client}>
      <Page />
    </QueryClientProvider>
  );
  const view = render(ui(), { reactStrictMode: strict });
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
  const matches = client
    .getQueryCache()
    .findAll({ queryKey: prefix })
    .filter((query) => query.getObserversCount() > 0 && query.queryKey[2] === state.account);
  expect(matches).toHaveLength(1);
  return matches[0].queryKey;
}
async function ready(client: QueryClient) {
  await waitFor(() => {
    expect(client.getQueryState(key(client))?.fetchStatus).toBe("idle");
    expect(screen.getByRole("heading", { name: "Leave Balances" })).toBeInTheDocument();
  });
}
function writes() {
  return state.calls.filter((call) => call.operation !== "select");
}
function latest(name: string, dialog = "") {
  const found = [...state.buttons]
    .reverse()
    .find((button) => button.name === name && button.dialog === dialog);
  if (!found) throw new Error(`No captured ${dialog}/${name}`);
  return found.click;
}
function frame(name: string) {
  const found = [...state.frames].reverse().find((item) => item.name === name);
  if (!found) throw new Error(`No captured ${name} frame`);
  return found.change;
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
function tab(name: string) {
  fireEvent.keyDown(screen.getByRole("tab", { name }), { key: "Enter" });
}
function openBalance(
  values = ["12.75", "3.5", "2.25", "2031"],
  employee = `staff-${state.account}`,
  leaveType = `type-${state.account}`,
) {
  tab("Balances");
  fireEvent.click(screen.getByRole("button", { name: "Add Balance" }));
  const dialog = screen.getByRole("dialog", { name: balanceDialog });
  const choices = within(dialog).getAllByRole("combobox");
  expect(choices).toHaveLength(2);
  fireEvent.change(choices[0], { target: { value: employee } });
  fireEvent.change(choices[1], { target: { value: leaveType } });
  const numbers = within(dialog).getAllByRole("spinbutton");
  expect(numbers).toHaveLength(4);
  numbers.forEach((input, index) => fireEvent.change(input, { target: { value: values[index] } }));
  return dialog;
}
function openType(name = "  Custom PTO  ", custom = true) {
  tab("Leave Types");
  fireEvent.click(screen.getByRole("button", { name: "New Type" }));
  const dialog = screen.getByRole("dialog", { name: typeDialog });
  fireEvent.change(within(dialog).getByPlaceholderText("Paid Time Off"), {
    target: { value: name },
  });
  if (custom) {
    fireEvent.change(within(dialog).getByRole("spinbutton"), { target: { value: "12.5" } });
    const color = dialog.querySelector<HTMLInputElement>('input[type="color"]');
    if (!color) throw new Error("Expected color field");
    fireEvent.change(color, { target: { value: "#abcdef" } });
    fireEvent.click(within(dialog).getByRole("switch"));
  }
  return dialog;
}
function controls() {
  openBalance();
  const balance = {
    save: latest("Save", balanceDialog),
    frame: frame(balanceDialog),
    selects: state.selects
      .filter((item) => item.dialog === balanceDialog)
      .slice(-2)
      .map((item) => item.change),
    fields: state.fields
      .filter((item) => item.dialog === balanceDialog && item.type === "number")
      .slice(-4)
      .map((item) => item.change),
    plus: latest("+8h"),
    use: latest("Use 8h"),
  };
  act(() => {
    balance.frame(false);
  });
  openType();
  const fields = state.fields.filter((item) => item.dialog === typeDialog).slice(-3);
  return {
    balance,
    type: {
      save: latest("Save", typeDialog),
      frame: frame(typeDialog),
      fields: fields.map((item) => item.change),
      paid: state.switches.at(-1)!,
    },
  };
}
function invokeOld(old: ReturnType<typeof controls>) {
  old.balance.save(event());
  old.balance.plus(event());
  old.balance.use(event());
  old.balance.frame(false);
  old.type.save(event());
  old.type.frame(false);
  old.balance.selects.forEach((select) => select("retired-choice"));
  old.balance.fields.forEach((change) =>
    change({ target: { value: "999" } } as React.ChangeEvent<HTMLInputElement>),
  );
  old.type.fields.forEach((change) =>
    change({ target: { value: "Retired" } } as React.ChangeEvent<HTMLInputElement>),
  );
  old.type.paid(true);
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
async function settle<T>(held: ReturnType<typeof deferred<T>>, result: T) {
  await act(async () => {
    held.resolve(result);
    await Promise.resolve();
  });
}
async function mutationSettled(client: QueryClient) {
  await waitFor(() =>
    expect(
      client
        .getMutationCache()
        .getAll()
        .every((mutation) => mutation.state.status !== "pending"),
    ).toBe(true),
  );
}
type Action = "type" | "balance" | "adjust";
function prepare(action: Action) {
  if (action === "type") {
    openType();
    return latest("Save", typeDialog);
  }
  if (action === "balance") {
    openBalance();
    return latest("Save", balanceDialog);
  }
  return latest("+8h");
}

beforeEach(() => {
  state.account = "account-a";
  state.loading = false;
  state.calls = [];
  state.plan = undefined;
  state.empty = false;
  state.unexpected = [];
  state.buttons = [];
  state.fields = [];
  state.frames = [];
  state.selects = [];
  state.switches = [];
  state.scopes = [];
  state.success.mockReset();
  state.error.mockReset();
  state.forbiddenAuth.mockReset().mockImplementation(() => {
    throw new Error("No Auth/provider calls in balance workflow");
  });
});
afterEach(() => {
  cleanup();
  clients.splice(0).forEach((client) => client.clear());
  expect(state.unexpected).toEqual([]);
  expect(state.forbiddenAuth).not.toHaveBeenCalled();
  vi.restoreAllMocks();
});

// Actual balance reader/form, both private helpers, mutations, QueryClient,
// Tabs/Card/Badge execute. Native callback-capture UI and SDK/Auth/realtime/
// toast boundaries are synthetic. No native session/role/RLS/affected-row,
// transaction, durable reconciliation, browser or real-write proof is claimed.
describe("leave balances fresh private reads", () => {
  it("retains the three original vectors with one consumed signal and fresh grouped key", async () => {
    const view = show(newClient(), true);
    await ready(view.client);
    expect(screen.getAllByTestId("layout")).toHaveLength(1);
    expect(key(view.client)).toEqual([...prefix, "account-a", expect.any(String)]);
    expect(
      state.calls.map(({ table, projection, orders, limit, filters }) => ({
        table,
        projection,
        orders,
        limit,
        filters,
      })),
    ).toEqual([
      {
        table: "leave_types",
        projection: "*",
        orders: [["name", undefined]],
        limit: undefined,
        filters: [],
      },
      {
        table: "employee_leave_balances",
        projection: "*",
        orders: [["year", { ascending: false }]],
        limit: undefined,
        filters: [],
      },
      {
        table: "technicians",
        projection: "id, first_name, last_name",
        orders: [],
        limit: 500,
        filters: [],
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
    expect(view.client.getQueryData(key(view.client))).toEqual({
      accountId: "account-a",
      value: data(),
    });
    expect(screen.getByText("24.5h")).toBeInTheDocument();
    expect(writes()).toEqual([]);
  });

  it("masks inherited legacy, other-account and prior-reader data until a fresh array read", async () => {
    const client = newClient();
    const cached = { accountId: "account-a", value: data() };
    client.setQueryData(["shop-manager", "leave_types"], [{ id: "old", name: "Inherited secret" }]);
    client.setQueryData([...prefix, "account-b", "old"], cached);
    client.setQueryData([...prefix, "account-a", "old"], cached);
    const held = deferred<Result>();
    state.plan = (call) => (call.table === "employee_leave_balances" ? held.promise : undefined);
    const view = show(client);
    expect(screen.getByRole("status")).toHaveTextContent("Loading leave balances…");
    expect(screen.queryByText("Inherited secret")).not.toBeInTheDocument();
    expect(screen.queryByText("No balances yet.")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Add Balance" })).not.toBeInTheDocument();
    await settle(held, { data: data().balances, error: null });
    await ready(view.client);
  });

  it.each([
    { account: null, loading: false },
    { account: "", loading: false },
    { account: "   ", loading: false },
    { account: "account-a", loading: true },
  ])("does no reads for inactive account $account/loading $loading", ({ account, loading }) => {
    state.account = account;
    state.loading = loading;
    show();
    expect(screen.getByRole("status")).toHaveTextContent(
      loading ? "Loading leave balances…" : "Sign in to use leave balances.",
    );
    expect(state.calls).toEqual([]);
    expect(state.scopes).toEqual([]);
  });

  it.each(["remount", "loading", "account ABA"] as const)(
    "requires a new read after %s even when the old transport ignores abort",
    async (transition) => {
      const held = deferred<Result>();
      let first = true;
      state.plan = (call) => {
        if (call.table === "employee_leave_balances" && first) {
          first = false;
          return held.promise;
        }
        return undefined;
      };
      const firstView = show();
      await waitFor(() => expect(state.calls).toHaveLength(3));
      const oldKey = key(firstView.client);
      const signal = state.calls[0].signal!;
      let view = firstView;
      if (transition === "remount") {
        firstView.unmount();
        view = show(firstView.client);
      } else if (transition === "loading") {
        firstView.auth("account-a", true);
        expect(screen.getByRole("status")).toHaveTextContent("Loading leave balances…");
        firstView.auth("account-a");
      } else {
        firstView.auth("account-b");
        await ready(firstView.client);
        firstView.auth("account-a");
      }
      await ready(view.client);
      expect(key(view.client)).not.toEqual(oldKey);
      expect(signal.aborted).toBe(true);
      await settle(held, { data: [{ ...data().balances[0], balance_hours: 999 }], error: null });
      expect(screen.queryByText("999.0h")).not.toBeInTheDocument();
      expect(screen.getByText("24.5h")).toBeInTheDocument();
      expect(writes()).toEqual([]);
    },
  );

  it("shows genuine empty only after all three arrays succeed", async () => {
    state.empty = true;
    const view = show();
    await screen.findByText("No balances yet.");
    expect(view.client.getQueryState(key(view.client))?.status).toBe("success");
    tab("Leave Types");
    expect(screen.getByText("No leave types yet.")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it.each(["leave_types", "employee_leave_balances", "technicians"])(
    "rejects %s provider errors without raw text or false empty",
    async (table) => {
      state.plan = (call) =>
        call.table === table
          ? { ...defaultReply(call), error: new Error("Private provider secret") }
          : undefined;
      show();
      expect(await screen.findByRole("alert")).toHaveTextContent(failure);
      expect(screen.queryByText(/Private provider secret/)).not.toBeInTheDocument();
      expect(screen.queryByText("No balances yet.")).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "+8h" })).not.toBeInTheDocument();
      expect(writes()).toEqual([]);
    },
  );

  it.each(["leave_types", "employee_leave_balances", "technicians"])(
    "rejects non-array %s results instead of normalizing to empty",
    async (table) => {
      state.plan = (call) => (call.table === table ? { data: null, error: null } : undefined);
      show();
      expect(await screen.findByRole("alert")).toHaveTextContent(failure);
      expect(screen.queryByText("No balances yet.")).not.toBeInTheDocument();
    },
  );

  it.each(["wrong account", "inherited envelope", "malformed row"] as const)(
    "masks a current-cache %s",
    async (kind) => {
      const view = show();
      await ready(view.client);
      const envelope = { accountId: "account-a", value: data() };
      const malformed =
        kind === "wrong account"
          ? { ...envelope, accountId: "account-b" }
          : kind === "inherited envelope"
            ? Object.create(envelope)
            : {
                ...envelope,
                value: {
                  ...data(),
                  balances: [{ id: "bad", employee_id: 42, leave_type_id: "bad" }],
                },
              };
      act(() => {
        view.client.setQueryData(key(view.client), malformed);
      });
      expect(screen.getByRole("alert")).toHaveTextContent(failure);
      expect(screen.queryByText("24.5h")).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Add Balance" })).not.toBeInTheDocument();
    },
  );

  it("synchronously fences every captured control on idle invalidation and allows explicit refresh", async () => {
    const view = show();
    await ready(view.client);
    const old = controls();
    const readKey = key(view.client);
    act(() => {
      void view.client.invalidateQueries({ queryKey: readKey, exact: true, refetchType: "none" });
      invokeOld(old);
    });
    expect(screen.getByRole("status")).toHaveTextContent("Loading leave balances…");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(writes()).toEqual([]);
    fireEvent.click(screen.getByRole("button", { name: "Refresh leave balances" }));
    await ready(view.client);
    openType("", false);
    expect(screen.getByPlaceholderText("Paid Time Off")).toHaveValue("");
  });

  it("masks refetch data and destroys drafts before the replacement settles", async () => {
    const view = show();
    await ready(view.client);
    const old = controls();
    const held = deferred<Result>();
    state.plan = (call) => (call.table === "employee_leave_balances" ? held.promise : undefined);
    act(() => {
      void view.client.refetchQueries(
        { queryKey: key(view.client), exact: true },
        { cancelRefetch: false },
      );
      invokeOld(old);
    });
    await screen.findByRole("status");
    expect(screen.queryByText("24.5h")).not.toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(writes()).toEqual([]);
    await settle(held, { data: data().balances, error: null });
    await ready(view.client);
    openBalance(["0", "0", "0", "2031"], "", "");
    expect(
      within(screen.getByRole("dialog"))
        .getAllByRole("combobox")
        .map((select) => (select as HTMLSelectElement).value),
    ).toEqual(["", ""]);
  });

  it("retires callbacks and drafts on identical-data QueryState replacement", async () => {
    const view = show();
    await ready(view.client);
    const old = controls();
    const readKey = key(view.client);
    const same = view.client.getQueryData(readKey);
    act(() => {
      view.client.setQueryData(readKey, same);
      invokeOld(old);
    });
    await ready(view.client);
    expect(writes()).toEqual([]);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    openType("", false);
    expect(screen.getByPlaceholderText("Paid Time Off")).toHaveValue("");
  });

  it("blocks refresh from paused state, including the raw callback", async () => {
    const view = show();
    await ready(view.client);
    const query = view.client.getQueryCache().find({ queryKey: key(view.client), exact: true })!;
    act(() => {
      query.setState({ fetchStatus: "paused" });
    });
    expect(screen.getByRole("button", { name: "Refresh leave balances" })).toBeDisabled();
    const count = state.calls.length;
    raw(latest("Refresh leave balances"));
    expect(state.calls).toHaveLength(count);
    expect(writes()).toEqual([]);
  });

  it("singleflights a non-cancelling Retry and retires the old retry after success", async () => {
    state.plan = (call) =>
      call.table === "technicians"
        ? Promise.reject(new Error("Private transport detail"))
        : undefined;
    const view = show();
    await screen.findByRole("alert");
    const retry = latest("Retry leave balances");
    const held = deferred<Result>();
    const count = state.calls.filter((call) => call.table === "technicians").length;
    state.plan = (call) => (call.table === "technicians" ? held.promise : undefined);
    act(() => {
      retry(event());
      retry(event());
    });
    await waitFor(() =>
      expect(state.calls.filter((call) => call.table === "technicians")).toHaveLength(count + 1),
    );
    const signal = state.calls.at(-1)!.signal!;
    expect(signal.aborted).toBe(false);
    await settle(held, { data: data().staff, error: null });
    await ready(view.client);
    const all = state.calls.length;
    raw(retry);
    expect(state.calls).toHaveLength(all);
    expect(screen.queryByText(/Private transport detail/)).not.toBeInTheDocument();
  });

  it("limits realtime refresh to the current exact key and retires A-B-A callbacks", async () => {
    const view = show();
    await ready(view.client);
    const oldA = state.scopes.at(-1)!;
    view.auth("account-b");
    await ready(view.client);
    const oldB = state.scopes.at(-1)!;
    view.auth("account-a");
    await ready(view.client);
    const current = state.scopes.at(-1)!;
    const readKey = key(view.client);
    const otherKey = [...prefix, "unrelated-account", "reader"];
    view.client.setQueryData(otherKey, {
      accountId: "unrelated-account",
      value: data("unrelated-account"),
    });
    const other = view.client.getQueryState(otherKey);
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
      { queryKey: readKey, exact: true },
      { cancelRefetch: false },
    );
    expect(view.client.getQueryState(otherKey)).toBe(other);
    expect(current.tables).toEqual(["employee_leave_balances", "leave_types"]);
    await ready(view.client);
  });
});

describe("leave balance writer DTOs and private action lifetimes", () => {
  it.each([false, true])("preserves create-type DTO with custom fields=%s", async (custom) => {
    const view = show();
    await ready(view.client);
    openType("  Custom PTO  ", custom);
    const invalidation = vi.spyOn(view.client, "invalidateQueries");
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Save" }));
    await waitFor(() => expect(state.success).toHaveBeenCalledWith("Leave type added"));
    expect(writes()).toEqual([
      expect.objectContaining({
        table: "leave_types",
        operation: "insert",
        payload: {
          name: "  Custom PTO  ",
          is_paid: !custom,
          default_hours_per_year: custom ? 12.5 : 80,
          color: custom ? "#abcdef" : "#3b82f6",
          is_active: true,
        },
        filters: [],
      }),
    ]);
    expect(invalidation).toHaveBeenCalledWith(
      { queryKey: expect.arrayContaining([...prefix, "account-a"]), exact: true },
      { cancelRefetch: false },
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("retains nonblank type-name validation without leaking raw validation text", async () => {
    const view = show();
    await ready(view.client);
    openType("   ", false);
    raw(latest("Save", typeDialog));
    expect(await screen.findByRole("alert")).toHaveTextContent(warning);
    expect(writes()).toEqual([]);
    expect(screen.queryByText("Name required")).not.toBeInTheDocument();
    expect(state.error).not.toHaveBeenCalled();
  });

  it.each([
    ["12.75", "3.5", "2.25", "2031"],
    ["", "", "", ""],
  ])("preserves balance numeric DTO for %j", async (balance, accrued, used, year) => {
    const view = show();
    await ready(view.client);
    openBalance([balance, accrued, used, year]);
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Save" }));
    await waitFor(() => expect(state.success).toHaveBeenCalledWith("Balance saved"));
    expect(writes()).toEqual([
      expect.objectContaining({
        table: "employee_leave_balances",
        operation: "insert",
        payload: {
          employee_id: "staff-account-a",
          leave_type_id: "type-account-a",
          balance_hours: Number(balance),
          accrued_ytd: Number(accrued),
          used_hours: Number(used),
          year: Number(year),
        },
        filters: [],
      }),
    ]);
  });

  it.each(["employee", "type"] as const)(
    "requires a current selected %s before creating balance",
    async (missing) => {
      const view = show();
      await ready(view.client);
      openBalance(
        undefined,
        missing === "employee" ? "" : "staff-account-a",
        missing === "type" ? "" : "type-account-a",
      );
      raw(latest("Save", balanceDialog));
      expect(await screen.findByRole("alert")).toHaveTextContent(warning);
      expect(writes()).toEqual([]);
    },
  );

  it("rejects foreign current choice callbacks without replacing valid selections", async () => {
    const view = show();
    await ready(view.client);
    const dialog = openBalance();
    const current = state.selects.filter((item) => item.dialog === balanceDialog).slice(-2);
    act(() => {
      current[0].change("staff-foreign");
      current[1].change("type-foreign");
    });
    expect(
      within(dialog)
        .getAllByRole("combobox")
        .map((select) => (select as HTMLSelectElement).value),
    ).toEqual(["staff-account-a", "type-account-a"]);
    fireEvent.click(within(dialog).getByRole("button", { name: "Save" }));
    await waitFor(() => expect(writes()).toHaveLength(1));
    expect(writes()[0].payload).toMatchObject({
      employee_id: "staff-account-a",
      leave_type_id: "type-account-a",
    });
  });

  it.each([
    { name: "+8h", payload: { balance_hours: 32.5 } },
    { name: "Use 8h", payload: { used_hours: 11.5 } },
  ])(
    "preserves the exact $name adjustment without adding a paired balance decrement",
    async ({ name, payload }) => {
      const view = show();
      await ready(view.client);
      const invalidation = vi.spyOn(view.client, "invalidateQueries");
      fireEvent.click(screen.getByRole("button", { name }));
      await waitFor(() => expect(invalidation).toHaveBeenCalled());
      expect(writes()).toEqual([
        expect.objectContaining({
          table: "employee_leave_balances",
          operation: "update",
          payload,
          filters: [["id", "balance-account-a"]],
        }),
      ]);
      expect(state.success).not.toHaveBeenCalled();
      expect(state.error).not.toHaveBeenCalled();
    },
  );

  it("shares synchronous busy across all three writers, fields, choices, switch and dismissal", async () => {
    const view = show();
    await ready(view.client);
    const old = controls();
    const held = deferred<Result>();
    state.plan = (call) => (call.operation !== "select" ? held.promise : undefined);
    act(() => {
      old.type.save(event());
      invokeOld(old);
    });
    await waitFor(() => expect(writes()).toHaveLength(1));
    expect(writes()[0].table).toBe("leave_types");
    expect(screen.getByRole("dialog")).toHaveAttribute("aria-label", typeDialog);
    expect(screen.getByPlaceholderText("Paid Time Off")).toHaveValue("  Custom PTO  ");
    expect(screen.getByRole("switch")).toHaveAttribute("aria-checked", "false");
    expect(
      view.client
        .getMutationCache()
        .getAll()
        .every((mutation) => mutation.options.retry === false),
    ).toBe(true);
    await settle(held, { data: null, error: null });
    await ready(view.client);
    expect(writes()).toHaveLength(1);
  });

  it.each(["type", "balance", "adjust"] as const)(
    "latches failed %s uncertainty against captured pre-error writers",
    async (action) => {
      const view = show();
      await ready(view.client);
      const old = controls();
      state.plan = (call) =>
        call.operation !== "select"
          ? { data: null, error: new Error("Private writer detail") }
          : undefined;
      raw(
        action === "type"
          ? old.type.save
          : action === "balance"
            ? old.balance.save
            : old.balance.plus,
      );
      expect(await screen.findByRole("alert")).toHaveTextContent(warning);
      await mutationSettled(view.client);
      const count = writes().length;
      act(() => {
        old.type.save(event());
        old.balance.save(event());
        old.balance.plus(event());
        old.balance.use(event());
      });
      await act(async () => {
        await Promise.resolve();
      });
      expect(writes()).toHaveLength(count);
      expect(
        view.client
          .getMutationCache()
          .getAll()
          .every((mutation) => mutation.options.retry === false),
      ).toBe(true);
      expect(screen.queryByText(/Private writer detail/)).not.toBeInTheDocument();
      expect(state.success).not.toHaveBeenCalled();
      expect(state.error).not.toHaveBeenCalled();
    },
  );

  it("retires every old A and B control after observed account A-B-A", async () => {
    const view = show();
    await ready(view.client);
    const oldA = controls();
    view.auth("account-b");
    await ready(view.client);
    const oldB = controls();
    view.auth("account-a");
    await ready(view.client);
    const dialog = openBalance(["1", "2", "3", "2035"]);
    const invalidation = vi.spyOn(view.client, "invalidateQueries");
    act(() => {
      invokeOld(oldA);
      invokeOld(oldB);
    });
    expect(writes()).toEqual([]);
    expect(invalidation).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog")).toBe(dialog);
    expect(
      within(dialog)
        .getAllByRole("spinbutton")
        .map((input) => (input as HTMLInputElement).value),
    ).toEqual(["1", "2", "3", "2035"]);
    expect(
      within(dialog)
        .getAllByRole("combobox")
        .map((select) => (select as HTMLSelectElement).value),
    ).toEqual(["staff-account-a", "type-account-a"]);
    fireEvent.click(within(dialog).getByRole("button", { name: "Save" }));
    await waitFor(() => expect(writes()).toHaveLength(1));
    expect(writes()[0].payload).toMatchObject({
      employee_id: "staff-account-a",
      balance_hours: 1,
      used_hours: 3,
    });
  });

  it.each(
    (["type", "balance", "adjust"] as const).flatMap((action) =>
      (["resolve", "reject"] as const).map((outcome) => ({ action, outcome })),
    ),
  )(
    "suppresses late $action $outcome without pretending to undo its dispatched write",
    async ({ action, outcome }) => {
      const view = show();
      await ready(view.client);
      const dispatch = prepare(action);
      const held = deferred<Result>();
      state.plan = (call) => (call.operation !== "select" ? held.promise : undefined);
      raw(dispatch);
      await waitFor(() => expect(writes()).toHaveLength(1));
      state.plan = undefined;
      view.auth("account-b");
      await ready(view.client);
      if (outcome === "resolve") {
        view.auth("account-a");
        await ready(view.client);
      }
      const currentAccount = state.account;
      const invalidation = vi.spyOn(view.client, "invalidateQueries");
      if (outcome === "resolve") await settle(held, { data: null, error: null });
      else
        await act(async () => {
          held.reject(new Error("Retired private failure"));
          await Promise.resolve();
        });
      await mutationSettled(view.client);
      expect(writes()).toHaveLength(1);
      expect(state.success).not.toHaveBeenCalled();
      expect(state.error).not.toHaveBeenCalled();
      expect(invalidation).not.toHaveBeenCalled();
      expect(screen.getByText(`Private ${currentAccount}`)).toBeInTheDocument();
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(screen.queryByText(/Retired private failure/)).not.toBeInTheDocument();
    },
  );

  it.each(["type", "balance"] as const)(
    "rechecks lifetime after reentrant %s success-toast unmount",
    async (action) => {
      const view = show();
      await ready(view.client);
      const dispatch = prepare(action);
      const invalidation = vi.spyOn(view.client, "invalidateQueries");
      state.success.mockImplementation(() => {
        view.unmount();
      });
      raw(dispatch);
      await waitFor(() => expect(state.success).toHaveBeenCalledTimes(1));
      expect(writes()).toHaveLength(1);
      expect(invalidation).not.toHaveBeenCalled();
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    },
  );

  it("requires a current fresh read under root StrictMode effect replay", async () => {
    const view = show(newClient(), false, true);
    await ready(view.client);
    expect(screen.getAllByRole("heading", { name: "Leave Balances" })).toHaveLength(1);
    expect(state.scopes.filter((scope) => scope.active)).toHaveLength(1);
    expect(
      state.calls
        .filter((call) => call.signal?.aborted)
        .every((call) => call.operation === "select"),
    ).toBe(true);
    openBalance();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(writes()).toEqual([]);
  });
});
