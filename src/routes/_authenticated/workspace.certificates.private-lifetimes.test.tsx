import React, { createContext, useContext, useEffect, type ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { flushSync } from "react-dom";
import { CertificatesContent } from "./workspace.certificates";

type Result = { data: unknown; error: unknown };
type Call = {
  account: string | null;
  table: string;
  operation: "select" | "insert" | "delete";
  projection: string;
  order: unknown[][];
  limit?: number;
  filters: unknown[][];
  payload?: unknown;
  signal?: AbortSignal;
};
type Scope = { id: string; invalidate: () => void; tables: string[]; active: boolean };
const state = vi.hoisted(() => ({
  account: "account-a" as string | null,
  loading: false,
  calls: [] as Call[],
  plan: undefined as ((call: Call) => Result | Promise<Result> | undefined) | undefined,
  scopes: [] as Scope[],
  buttons: [] as { name: string; click: React.MouseEventHandler<HTMLButtonElement> }[],
  inputs: [] as React.InputHTMLAttributes<HTMLInputElement>[],
  frames: [] as ((open: boolean) => void)[],
  selects: [] as ((value: string) => void)[],
  success: vi.fn(),
  error: vi.fn(),
  unexpected: [] as string[],
}));
vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: unknown) => ({ options }),
}));
vi.mock("@/hooks/use-auth", () => ({
  useAuth: () => ({
    user: state.account === null ? null : { id: state.account },
    loading: state.loading,
  }),
}));
vi.mock("sonner", () => ({
  toast: {
    success: (...args: unknown[]) => state.success(...args),
    error: (...args: unknown[]) => state.error(...args),
  },
}));
vi.mock("@/hooks/use-shop-realtime", () => ({
  useShopRealtime: function useShopRealtime(
    tables: string[],
    scope: Omit<Scope, "tables" | "active">,
  ) {
    const names = JSON.stringify(tables);
    useEffect(() => {
      const record = { ...scope, tables: JSON.parse(names) as string[], active: true };
      state.scopes.push(record);
      return () => {
        record.active = false;
      };
    }, [scope, names]);
  },
}));
function text(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(text).join("");
  return React.isValidElement<{ children?: ReactNode }>(node) ? text(node.props.children) : "";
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
    state.inputs.push(props);
    return <input {...props} />;
  },
}));
function Block({ children }: React.PropsWithChildren) {
  return <div>{children}</div>;
}
const DialogContext = createContext({ open: false, change: (_open: boolean) => {} });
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
    useContext(DialogContext).open ? <div role="dialog">{children}</div> : null,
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
        aria-label="Synthetic certificate choice"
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

function rows(account = "account-a") {
  return {
    staff_certificate_types: [{ id: `type-${account}`, name: `Type ${account}` }],
    staff_certificates: [
      {
        id: `cert-${account}`,
        staff_id: `staff-${account}`,
        certificate_type_id: `type-${account}`,
        certificate_number: `Secret ${account}`,
        issuing_authority: `Authority ${account}`,
        expiry_date: null,
      },
    ],
    technicians: [{ id: `staff-${account}`, first_name: "Private", last_name: account }],
  };
}
vi.mock("@/lib/shop-manager/db", () => ({
  smSupabase: {
    from: (table: string) => {
      const call: Call = {
        account: state.account,
        table,
        operation: "select",
        projection: "",
        order: [],
        filters: [],
      };
      state.calls.push(call);
      const builder = {
        select: (projection: string) => {
          call.projection = projection;
          return builder;
        },
        order: (...args: unknown[]) => {
          call.order.push(args);
          return builder;
        },
        limit: (limit: number) => {
          call.limit = limit;
          return builder;
        },
        abortSignal: (signal: AbortSignal) => {
          call.signal = signal;
          return builder;
        },
        insert: (payload: unknown) => {
          call.operation = "insert";
          call.payload = payload;
          return builder;
        },
        delete: () => {
          call.operation = "delete";
          return builder;
        },
        eq: (...args: unknown[]) => {
          call.filters.push(args);
          return builder;
        },
        then: (resolve: (value: Result) => unknown, reject: (reason: unknown) => unknown) =>
          Promise.resolve()
            .then(() => {
              const planned = state.plan?.(call);
              if (planned !== undefined) return planned;
              if (call.operation !== "select") return { data: null, error: null };
              const data = rows(call.account ?? "signed-out");
              if (!(table in data)) {
                state.unexpected.push(table);
                throw new Error("Unexpected synthetic table");
              }
              return { data: data[table as keyof typeof data], error: null };
            })
            .then(resolve, reject),
      };
      return builder;
    },
  },
}));

const clients: QueryClient[] = [];
function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}
function mount() {
  const client = new QueryClient({
    defaultOptions: {
      queries: { staleTime: Infinity, gcTime: Infinity, retry: false, refetchOnWindowFocus: false },
      mutations: { retry: 3, retryDelay: 0 },
    },
  });
  clients.push(client);
  const tree = () => (
    <QueryClientProvider client={client}>
      <CertificatesContent />
    </QueryClientProvider>
  );
  const rendered = render(tree());
  return { client, ...rendered, again: () => rendered.rerender(tree()) };
}
const reads = () => state.calls.filter((call) => call.operation === "select");
const writes = () => state.calls.filter((call) => call.operation !== "select");
async function ready(account = state.account ?? "account-a") {
  await screen.findByText(`#Secret ${account}`);
}
function query(client: QueryClient) {
  const result = client
    .getQueryCache()
    .getAll()
    .filter(
      (entry) =>
        entry.queryKey[1] === "staff-certificates-workspace" && entry.queryKey[2] === state.account,
    )
    .at(-1);
  if (!result) throw new Error("Missing synthetic query");
  return result;
}
function lastClick(name: string) {
  const item = state.buttons.filter((button) => button.name === name).at(-1);
  if (!item) throw new Error(`Missing synthetic callback ${name}`);
  return item.click;
}
function field(label: string) {
  const node = within(screen.getByRole("dialog"))
    .getByText(label, { exact: true })
    .parentElement?.querySelector("input,textarea");
  if (!node) throw new Error(`Missing field ${label}`);
  return node;
}
function openType(name = "New type") {
  fireEvent.click(screen.getByRole("button", { name: "Manage Types" }));
  fireEvent.change(screen.getByPlaceholderText("ASE Master Tech"), { target: { value: name } });
}
function openCert(staff = true) {
  fireEvent.click(screen.getByRole("button", { name: "New Certificate" }));
  const selects = within(screen.getByRole("dialog")).getAllByRole("combobox");
  expect(selects).toHaveLength(2);
  if (staff) fireEvent.change(selects[0], { target: { value: `staff-${state.account}` } });
  fireEvent.change(selects[1], { target: { value: `type-${state.account}` } });
}
function start(kind: "type" | "cert" | "delete") {
  if (kind === "type") {
    openType();
    fireEvent.click(screen.getByRole("button", { name: "Save Type" }));
  } else if (kind === "cert") {
    openCert();
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
  } else fireEvent.click(screen.getByRole("button", { name: "" }));
}
beforeEach(() => {
  state.account = "account-a";
  state.loading = false;
  state.calls.length = 0;
  state.scopes.length = 0;
  state.buttons.length = 0;
  state.inputs.length = 0;
  state.frames.length = 0;
  state.selects.length = 0;
  state.unexpected.length = 0;
  state.plan = undefined;
  state.success.mockReset();
  state.error.mockReset();
  vi.stubGlobal(
    "confirm",
    vi.fn(() => true),
  );
});
afterEach(() => {
  cleanup();
  for (const client of clients.splice(0)) client.clear();
  expect(state.unexpected).toEqual([]);
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("Certificates current-account private lifetimes (synthetic transport)", () => {
  it.each([
    { account: null, loading: false },
    { account: "", loading: false },
    { account: "   ", loading: false },
    { account: "account-a", loading: true },
  ])("does not read for inactive scope %j", ({ account, loading }) => {
    state.account = account;
    state.loading = loading;
    mount();
    expect(screen.getByRole("status")).toBeTruthy();
    expect(reads()).toHaveLength(0);
    expect(writes()).toHaveLength(0);
  });
  it("keeps original parallel read vectors, one signal and private options", async () => {
    const view = mount();
    await ready();
    expect(
      reads().map(({ table, projection, order, limit }) => ({ table, projection, order, limit })),
    ).toEqual([
      { table: "staff_certificate_types", projection: "*", order: [["name"]], limit: undefined },
      {
        table: "staff_certificates",
        projection: "*",
        order: [["expiry_date", { ascending: true, nullsFirst: false }]],
        limit: undefined,
      },
      { table: "technicians", projection: "id, first_name, last_name", order: [], limit: 500 },
    ]);
    const signals = reads().map((call) => call.signal);
    expect(signals[0]).toBeInstanceOf(AbortSignal);
    expect(signals.every((signal) => signal === signals[0])).toBe(true);
    expect(query(view.client).queryKey).toEqual([
      "shop-manager",
      "staff-certificates-workspace",
      "account-a",
      expect.any(String),
    ]);
    expect(query(view.client).options).toMatchObject({
      staleTime: 0,
      gcTime: 0,
      refetchOnMount: "always",
      retry: false,
      structuralSharing: false,
    });
    expect(state.scopes.at(-1)?.tables).toEqual(["staff_certificates", "staff_certificate_types"]);
  });
  it("shows genuine empty separately from loading and never shows inherited legacy rows", async () => {
    const gate = deferred<Result>();
    state.plan = (call) => (call.table === "staff_certificates" ? gate.promise : undefined);
    const view = mount();
    view.client.setQueryData(
      ["shop-manager", "staff_certificates"],
      [{ certificate_number: "Old private cache" }],
    );
    expect(screen.getByRole("status").textContent).toContain("Loading certificates");
    expect(screen.queryByText("No certificates yet.")).toBeNull();
    expect(screen.queryByText("#Old private cache")).toBeNull();
    await act(async () => {
      gate.resolve({ data: [], error: null });
      await gate.promise;
    });
    await screen.findByText("No certificates yet.");
    expect(writes()).toHaveLength(0);
  });
  it.each(["staff_certificate_types", "staff_certificates", "technicians"])(
    "fails closed and retries %s provider errors",
    async (table) => {
      state.plan = (call) =>
        call.table === table
          ? {
              data: rows()[table as keyof ReturnType<typeof rows>],
              error: { message: "Private provider detail" },
            }
          : undefined;
      mount();
      await screen.findByRole("alert");
      expect(screen.queryByText(/Private provider detail/)).toBeNull();
      expect(screen.queryByText("No certificates yet.")).toBeNull();
      state.plan = undefined;
      fireEvent.click(screen.getByRole("button", { name: "Retry certificates" }));
      await ready();
    },
  );
  it.each(["staff_certificate_types", "staff_certificates", "technicians"])(
    "rejects non-array %s",
    async (table) => {
      state.plan = (call) => (call.table === table ? { data: null, error: null } : undefined);
      mount();
      await screen.findByRole("alert");
      expect(screen.queryByText("No certificates yet.")).toBeNull();
      expect(writes()).toHaveLength(0);
    },
  );
  it("does not adopt late account A data after B or revive it on observed A-B-A", async () => {
    const gate = deferred<Result>();
    let hold = true;
    state.plan = (call) =>
      hold && call.account === "account-a" && call.table === "staff_certificates"
        ? gate.promise
        : undefined;
    const view = mount();
    await waitFor(() => expect(reads()).toHaveLength(3));
    const signal = reads()[0].signal;
    state.account = "account-b";
    view.again();
    await ready("account-b");
    expect(signal?.aborted).toBe(true);
    hold = false;
    state.account = "account-a";
    view.again();
    await ready();
    await act(async () => {
      gate.resolve({
        data: [{ ...rows().staff_certificates[0], certificate_number: "Retired private A" }],
        error: null,
      });
      await gate.promise;
    });
    expect(screen.queryByText("#Retired private A")).toBeNull();
    expect(writes()).toHaveLength(0);
  });
  it("retires a loaded draft on loading and signed-out transitions", async () => {
    const view = mount();
    await ready();
    openType("Unsent private draft");
    state.loading = true;
    view.again();
    expect(screen.queryByDisplayValue("Unsent private draft")).toBeNull();
    state.loading = false;
    view.again();
    await ready();
    openType();
    expect(screen.getByPlaceholderText("ASE Master Tech")).toHaveValue("New type");
    state.account = null;
    view.again();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(writes()).toHaveLength(0);
  });
  it("masks malformed cross-account cache and blocks a captured create callback", async () => {
    const view = mount();
    await ready();
    openType();
    const click = lastClick("Save Type");
    await act(async () => {
      view.client.setQueryData(query(view.client).queryKey, {
        accountId: "account-b",
        value: {
          types: rows().staff_certificate_types,
          certs: rows().staff_certificates,
          staff: rows().technicians,
        },
      });
    });
    await screen.findByRole("alert");
    act(() => click({} as React.MouseEvent<HTMLButtonElement>));
    expect(writes()).toHaveLength(0);
    expect(screen.queryByText("#Secret account-a")).toBeNull();
  });
  it.each(["types", "certs", "staff"] as const)(
    "masks malformed current-account %s cache rows",
    async (part) => {
      const view = mount();
      await ready();
      const original = rows();
      const value: Record<string, unknown> = {
        types: original.staff_certificate_types,
        certs: original.staff_certificates,
        staff: original.technicians,
      };
      if (part === "types")
        value.types = [{ id: "type-account-a", name: { private: "Malformed private cache" } }];
      if (part === "certs") value.certs = [{ ...original.staff_certificates[0], id: "" }];
      if (part === "staff")
        value.staff = [
          {
            id: "staff-account-a",
            first_name: { private: "Malformed private cache" },
            last_name: "account-a",
          },
        ];
      await act(async () => {
        view.client.setQueryData(query(view.client).queryKey, { accountId: "account-a", value });
      });
      await screen.findByRole("alert");
      expect(screen.queryByText("#Secret account-a")).toBeNull();
      expect(screen.queryByText("Malformed private cache")).toBeNull();
      expect(writes()).toHaveLength(0);
    },
  );
  it("contains a rejected read without provider-detail feedback", async () => {
    state.plan = (call) => {
      if (call.table === "technicians") throw new Error("Private rejection detail");
      return undefined;
    };
    mount();
    await screen.findByRole("alert");
    expect(screen.queryByText("Private rejection detail")).toBeNull();
    expect(state.error).not.toHaveBeenCalled();
    expect(writes()).toHaveLength(0);
  });
  it("observes invalidated idle and same-data state replacement, retiring drafts", async () => {
    const view = mount();
    await ready();
    openType("Retire draft");
    const click = lastClick("Save Type"),
      key = query(view.client).queryKey;
    await act(async () => {
      await view.client.invalidateQueries({ queryKey: key, exact: true, refetchType: "none" });
    });
    expect(screen.queryByDisplayValue("Retire draft")).toBeNull();
    act(() => click({} as React.MouseEvent<HTMLButtonElement>));
    expect(writes()).toHaveLength(0);
    fireEvent.click(screen.getByRole("button", { name: "Refresh certificates" }));
    await ready();
    openType("Replace draft");
    await act(async () => {
      view.client.setQueryData(key, (value: unknown) => value);
    });
    expect(screen.queryByDisplayValue("Replace draft")).toBeNull();
  });
  it("masks a synthetic paused read and disables refresh dispatch", async () => {
    const view = mount();
    await ready();
    const count = reads().length;
    await act(async () => {
      query(view.client).setState({ fetchStatus: "paused" });
    });
    expect(screen.queryByText("#Secret account-a")).toBeNull();
    expect(screen.getByRole("button", { name: "Refresh certificates" })).toBeDisabled();
    expect(reads()).toHaveLength(count);
  });
  it("preserves exact create-type DTO and numeric conversion", async () => {
    mount();
    await ready();
    openType("  Custom licence  ");
    fireEvent.change(field("Description"), { target: { value: "Private description" } });
    fireEvent.change(field("Default validity (months)"), { target: { value: "36" } });
    fireEvent.click(screen.getByRole("button", { name: "Save Type" }));
    await waitFor(() => expect(state.success).toHaveBeenCalledWith("Type added"));
    expect(writes()).toHaveLength(1);
    expect(writes()[0]).toMatchObject({
      table: "staff_certificate_types",
      operation: "insert",
      payload: {
        name: "  Custom licence  ",
        description: "Private description",
        requires_renewal: true,
        default_validity_months: 36,
      },
    });
  });
  it("preserves full certificate DTO, dates and notes", async () => {
    mount();
    await ready();
    openCert();
    for (const [label, value] of [
      ["Certificate #", "CERT-7"],
      ["Issue date", "2026-10-01"],
      ["Expiry date", "2027-10-01"],
      ["Issuing authority", "Test authority"],
      ["Notes", "Private note"],
    ])
      fireEvent.change(field(label), { target: { value } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(state.success).toHaveBeenCalledWith("Certificate added"));
    expect(writes()[0].payload).toEqual({
      staff_id: "staff-account-a",
      certificate_type_id: "type-account-a",
      certificate_number: "CERT-7",
      issue_date: "2026-10-01",
      expiry_date: "2027-10-01",
      issuing_authority: "Test authority",
      notes: "Private note",
      status: "active",
    });
  });
  it("retains nullable staff and dates with original blank defaults", async () => {
    mount();
    await ready();
    openCert(false);
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(writes()).toHaveLength(1));
    expect(writes()[0].payload).toEqual({
      staff_id: null,
      certificate_type_id: "type-account-a",
      certificate_number: "",
      issue_date: null,
      expiry_date: null,
      issuing_authority: "",
      notes: "",
      status: "active",
    });
  });
  it.each(["type", "staff"] as const)(
    "refuses foreign current %s choices without changing valid selection",
    async (kind) => {
      mount();
      await ready();
      openCert();
      const callbacks = state.selects.slice(-2);
      act(() => callbacks[kind === "staff" ? 0 : 1]("foreign-id"));
      fireEvent.click(screen.getByRole("button", { name: "Save" }));
      await waitFor(() => expect(writes()).toHaveLength(1));
      expect(writes()[0].payload).toMatchObject({
        staff_id: "staff-account-a",
        certificate_type_id: "type-account-a",
      });
      expect(JSON.stringify(writes()[0].payload)).not.toContain("foreign-id");
    },
  );
  it("deletes only the current row with the original confirmation and filter", async () => {
    mount();
    await ready();
    start("delete");
    await waitFor(() => expect(writes()).toHaveLength(1));
    expect(confirm).toHaveBeenCalledWith("Delete certificate?");
    expect(writes()[0]).toMatchObject({
      operation: "delete",
      table: "staff_certificates",
      filters: [["id", "cert-account-a"]],
    });
    expect(state.success).not.toHaveBeenCalled();
  });
  it("does not dispatch when confirmation is declined", async () => {
    vi.mocked(confirm).mockReturnValue(false);
    mount();
    await ready();
    start("delete");
    expect(writes()).toHaveLength(0);
  });
  it("rechecks the account after reentrant confirmation before dispatch", async () => {
    const view = mount();
    await ready();
    vi.mocked(confirm).mockImplementation(() => {
      flushSync(() => {
        state.account = "account-b";
        view.again();
      });
      return true;
    });
    start("delete");
    await ready("account-b");
    expect(writes()).toHaveLength(0);
  });
  it("rechecks exact state after confirmation even without an account change", async () => {
    const view = mount();
    await ready();
    const key = query(view.client).queryKey;
    vi.mocked(confirm).mockImplementation(() => {
      view.client.setQueryData(key, (value: unknown) => value);
      return true;
    });
    start("delete");
    expect(writes()).toHaveLength(0);
  });
  it("shares synchronous single-flight across captured create and delete intents", async () => {
    const gate = deferred<Result>();
    state.plan = (call) => (call.operation !== "select" ? gate.promise : undefined);
    mount();
    await ready();
    openType();
    const save = lastClick("Save Type"),
      remove = lastClick("");
    act(() => {
      save({} as React.MouseEvent<HTMLButtonElement>);
      remove({} as React.MouseEvent<HTMLButtonElement>);
      save({} as React.MouseEvent<HTMLButtonElement>);
    });
    await waitFor(() => expect(writes()).toHaveLength(1));
    expect(confirm).not.toHaveBeenCalled();
    await act(async () => {
      gate.resolve({ data: null, error: null });
      await gate.promise;
    });
  });
  it.each(["type", "cert", "delete"] as const)(
    "does not inherit mutation retries and latches %s errors",
    async (kind) => {
      state.plan = (call) =>
        call.operation !== "select"
          ? { data: null, error: { message: "Private write detail" } }
          : undefined;
      const view = mount();
      await ready();
      start(kind);
      const captured = lastClick(kind === "type" ? "Save Type" : kind === "cert" ? "Save" : "");
      await screen.findByRole("alert");
      await waitFor(() =>
        expect(view.client.getMutationCache().getAll().at(-1)?.state.status).toBe("error"),
      );
      expect(view.client.getMutationCache().getAll().at(-1)?.options.retry).toBe(false);
      expect(writes()).toHaveLength(1);
      expect(screen.queryByText("Private write detail")).toBeNull();
      act(() => captured({} as React.MouseEvent<HTMLButtonElement>));
      expect(writes()).toHaveLength(1);
      expect(state.error).not.toHaveBeenCalled();
    },
  );
  it.each(
    (["type", "cert", "delete"] as const).flatMap((kind) =>
      [false, true].map((error) => ({ kind, error })),
    ),
  )("ignores late $kind outcome after retirement, error=$error", async ({ kind, error }) => {
    const gate = deferred<Result>();
    state.plan = (call) => (call.operation !== "select" ? gate.promise : undefined);
    const view = mount();
    await ready();
    start(kind);
    await waitFor(() => expect(writes()).toHaveLength(1));
    state.account = "account-b";
    view.again();
    await ready("account-b");
    const bRead = query(view.client).state;
    state.success.mockClear();
    await act(async () => {
      gate.resolve({ data: null, error: error ? { message: "Private late error" } : null });
      await gate.promise;
    });
    expect(state.success).not.toHaveBeenCalled();
    expect(state.error).not.toHaveBeenCalled();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(query(view.client).state).toBe(bRead);
    expect(writes()).toHaveLength(1);
  });
  it("ignores captured fields, frame and save after read retirement", async () => {
    const view = mount();
    await ready();
    openType();
    const input = state.inputs
      .filter((props) => props.placeholder === "ASE Master Tech")
      .at(-1)?.onChange;
    const frame = state.frames.at(-2);
    const save = lastClick("Save Type");
    expect(input).toBeTypeOf("function");
    expect(frame).toBeTypeOf("function");
    state.account = "account-b";
    view.again();
    await ready("account-b");
    act(() => {
      input?.({ target: { value: "Retired draft" } } as React.ChangeEvent<HTMLInputElement>);
      frame?.(true);
      save({} as React.MouseEvent<HTMLButtonElement>);
    });
    expect(screen.queryByDisplayValue("Retired draft")).toBeNull();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(writes()).toHaveLength(0);
  });
  it("does not let a retired realtime scope invalidate B", async () => {
    const view = mount();
    await ready();
    const scope = state.scopes.at(-1)!;
    state.account = "account-b";
    view.again();
    await ready("account-b");
    const bRead = query(view.client).state;
    act(() => scope.invalidate());
    expect(scope.active).toBe(false);
    expect(query(view.client).state).toBe(bRead);
  });
  it("preserves native-Date floor expiry categories and null expiry", async () => {
    vi.spyOn(Date, "now").mockReturnValue(new Date("2026-10-18T12:00:00Z").getTime());
    const base = rows().staff_certificates[0];
    state.plan = (call) =>
      call.table === "staff_certificates"
        ? {
            data: [
              {
                ...base,
                id: "past",
                certificate_number: "Past",
                expiry_date: "2026-10-18T11:59:59Z",
              },
              {
                ...base,
                id: "edge",
                certificate_number: "Edge",
                expiry_date: "2026-11-17T12:00:00Z",
              },
              {
                ...base,
                id: "future",
                certificate_number: "Future",
                expiry_date: "2026-11-18T12:00:00Z",
              },
              { ...base, id: "none", certificate_number: "No expiry", expiry_date: null },
            ],
            error: null,
          }
        : undefined;
    mount();
    await screen.findByText("#Past");
    expect(screen.getByText("Expiring · 30d")).toBeTruthy();
    expect(screen.getByText("31d left")).toBeTruthy();
    expect(screen.getAllByText("Expired")).toHaveLength(2);
    expect(screen.getByText("#No expiry")).toBeTruthy();
    expect(writes()).toHaveLength(0);
  });
});
