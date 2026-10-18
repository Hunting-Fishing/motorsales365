// @vitest-environment jsdom
import React, { type ReactNode } from "react";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider, type Query } from "@tanstack/react-query";
import { flushSync } from "react-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Route } from "./workspace.appointments";

type Result = { data: unknown; error: unknown };
type Call = {
  account: string | null;
  table: string;
  operation: "select" | "insert";
  projection: string;
  filters: unknown[][];
  order: unknown[][];
  limit?: number;
  signal?: AbortSignal;
  payload?: unknown;
};
type ButtonCapture = { name: string; click: React.MouseEventHandler<HTMLButtonElement> };
type SelectCapture = { values: string[]; value?: string; change: (value: string) => void };
type LinkCapture = {
  href: string;
  click?: React.MouseEventHandler<HTMLAnchorElement>;
  aux?: React.MouseEventHandler<HTMLAnchorElement>;
};
const state = vi.hoisted(() => ({
  account: "account-a" as string | null,
  loading: false,
  calls: [] as Call[],
  plan: undefined as ((call: Call) => Result | Promise<Result> | undefined) | undefined,
  buttons: [] as ButtonCapture[],
  inputs: [] as React.InputHTMLAttributes<HTMLInputElement>[],
  textareas: [] as React.TextareaHTMLAttributes<HTMLTextAreaElement>[],
  selects: [] as SelectCapture[],
  frames: [] as ((open: boolean) => void)[],
  autofocus: [] as ((event: Event) => void)[],
  links: [] as LinkCapture[],
  success: vi.fn(),
  error: vi.fn(),
  successAction: undefined as (() => void) | undefined,
  allowWrites: false,
  forbidden: vi.fn(() => {
    throw new Error("Real Auth/API/Storage/realtime/provider/extra-write I/O forbidden.");
  }),
}));

function contentText(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(contentText).join("");
  return React.isValidElement<{ children?: ReactNode }>(node)
    ? contentText(node.props.children)
    : "";
}
function itemValues(node: ReactNode): string[] {
  return React.Children.toArray(node).flatMap((child) => {
    if (!React.isValidElement<{ value?: string; children?: ReactNode }>(child)) return [];
    return typeof child.props.value === "string"
      ? [child.props.value]
      : itemValues(child.props.children);
  });
}
vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: unknown) => ({ options }),
  Link: ({
    to,
    params,
    children,
    onClick,
    onAuxClick,
    ...props
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & {
    to: string;
    params?: Record<string, string>;
  }) => {
    const href = to.replace(/\$([a-zA-Z]+)/g, (_, key: string) => params?.[key] ?? `$${key}`);
    state.links.push({ href, click: onClick, aux: onAuxClick });
    return (
      <a {...props} href={href} onClick={onClick} onAuxClick={onAuxClick}>
        {children}
      </a>
    );
  },
}));
vi.mock("@/hooks/use-auth", () => ({
  useAuth: () => ({
    user: state.account === null ? null : { id: state.account },
    loading: state.loading,
  }),
}));
vi.mock("@/components/site-layout", () => ({
  SiteLayout: ({ children }: React.PropsWithChildren) => (
    <div data-testid="site-layout">{children}</div>
  ),
}));
vi.mock("sonner", () => ({
  toast: {
    success: (...args: unknown[]) => {
      state.success(...args);
      state.successAction?.();
    },
    error: (...args: unknown[]) => state.error(...args),
  },
}));
vi.mock("@/components/ui/button", async () => {
  const actual =
    await vi.importActual<typeof import("@/components/ui/button")>("@/components/ui/button");
  return {
    ...actual,
    Button: React.forwardRef<HTMLButtonElement, React.ComponentProps<typeof actual.Button>>(
      (props, ref) => {
        if (props.onClick)
          state.buttons.push({ name: contentText(props.children).trim(), click: props.onClick });
        return <actual.Button {...props} ref={ref} />;
      },
    ),
  };
});
vi.mock("@/components/ui/input", async () => {
  const actual =
    await vi.importActual<typeof import("@/components/ui/input")>("@/components/ui/input");
  return {
    ...actual,
    Input: React.forwardRef<HTMLInputElement, React.ComponentProps<typeof actual.Input>>(
      (props, ref) => {
        state.inputs.push(props);
        return <actual.Input {...props} ref={ref} />;
      },
    ),
  };
});
vi.mock("@/components/ui/textarea", async () => {
  const actual = await vi.importActual<typeof import("@/components/ui/textarea")>(
    "@/components/ui/textarea",
  );
  return {
    ...actual,
    Textarea: React.forwardRef<HTMLTextAreaElement, React.ComponentProps<typeof actual.Textarea>>(
      (props, ref) => {
        state.textareas.push(props);
        return <actual.Textarea {...props} ref={ref} />;
      },
    ),
  };
});
vi.mock("@/components/ui/select", async () => {
  const actual =
    await vi.importActual<typeof import("@/components/ui/select")>("@/components/ui/select");
  return {
    ...actual,
    Select: (props: React.ComponentProps<typeof actual.Select>) => {
      if (props.onValueChange)
        state.selects.push({
          values: itemValues(props.children),
          value: props.value,
          change: props.onValueChange,
        });
      return <actual.Select {...props} />;
    },
  };
});
vi.mock("@/components/ui/dialog", async () => {
  const actual =
    await vi.importActual<typeof import("@/components/ui/dialog")>("@/components/ui/dialog");
  return {
    ...actual,
    Dialog: (props: React.ComponentProps<typeof actual.Dialog>) => {
      if (props.onOpenChange) state.frames.push(props.onOpenChange);
      return <actual.Dialog {...props} />;
    },
    DialogContent: React.forwardRef<
      HTMLDivElement,
      React.ComponentProps<typeof actual.DialogContent>
    >((props, ref) => {
      if (props.onCloseAutoFocus) state.autofocus.push(props.onCloseAutoFocus);
      return <actual.DialogContent {...props} ref={ref} />;
    }),
  };
});

function appointment(account = "account-a", overrides: Record<string, unknown> = {}) {
  return {
    id: `appointment-${account}`,
    customer_id: `customer-${account}-1`,
    vehicle_id: `vehicle-${account}-1`,
    advisor_id: null,
    date: "2035-10-20T01:00:00.000Z",
    duration: 45,
    status: "confirmed",
    notes: `PRIVATE ${account}`,
    ...overrides,
  };
}
function customer(account = "account-a", n = 1) {
  return {
    id: `customer-${account}-${n}`,
    first_name: `Customer ${account}`,
    last_name: `Number ${n}`,
  };
}
function vehicle(account = "account-a", n = 1) {
  return {
    id: `vehicle-${account}-${n}`,
    customer_id: `customer-${account}-${n}`,
    year: 2020,
    make: `Make ${account}`,
    model: `Model ${n}`,
  };
}
function resultFor(call: Call): Result {
  if (call.operation === "insert") return { data: null, error: null };
  if (call.table === "appointments")
    return { data: [appointment(call.account ?? "none")], error: null };
  if (call.table === "customers")
    return {
      data: [customer(call.account ?? "none"), customer(call.account ?? "none", 2)],
      error: null,
    };
  if (call.table === "vehicles") {
    const id = call.filters.find(([name]) => name === "customer_id")?.[1];
    return {
      data: [vehicle(call.account ?? "none", String(id).endsWith("-2") ? 2 : 1)],
      error: null,
    };
  }
  return state.forbidden();
}
vi.mock("@/lib/shop-manager/db", () => ({
  smSupabase: {
    from: (table: string) => {
      if (!["appointments", "customers", "vehicles"].includes(table)) return state.forbidden();
      const call: Call = {
        account: state.account,
        table,
        operation: "select",
        projection: "",
        filters: [],
        order: [],
      };
      const chain: Record<string, unknown> = {
        select: (projection: string) => {
          call.projection = projection;
          return chain;
        },
        order: (...args: unknown[]) => {
          call.order.push(args);
          return chain;
        },
        eq: (...args: unknown[]) => {
          call.filters.push(args);
          return chain;
        },
        limit: (limit: number) => {
          call.limit = limit;
          return chain;
        },
        abortSignal: (signal: AbortSignal) => {
          call.signal = signal;
          return chain;
        },
        insert: (payload: unknown) => {
          call.operation = "insert";
          call.payload = payload;
          return chain;
        },
        update: state.forbidden,
        delete: state.forbidden,
        upsert: state.forbidden,
        then: (yes: (value: Result) => unknown, no: (reason: unknown) => unknown) => {
          state.calls.push(call);
          return Promise.resolve(state.plan?.(call) ?? resultFor(call)).then(yes, no);
        },
      };
      return chain;
    },
    auth: new Proxy({}, { get: () => state.forbidden() }),
    storage: { from: state.forbidden },
    rpc: state.forbidden,
    channel: state.forbidden,
  },
}));

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}
const clients: QueryClient[] = [];
const writes = () => state.calls.filter((call) => call.operation === "insert");
const reads = (table: string) =>
  state.calls.filter((call) => call.operation === "select" && call.table === table);
const event = () =>
  ({
    preventDefault: vi.fn(),
    defaultPrevented: false,
  }) as unknown as React.MouseEvent<HTMLButtonElement>;
const Page = (Route as unknown as { options: { component: React.ComponentType } }).options
  .component;
function mount(options: { client?: QueryClient; strict?: boolean } = {}) {
  const client =
    options.client ??
    new QueryClient({
      defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { retry: false } },
    });
  clients.push(client);
  const ui = () => (
    <QueryClientProvider client={client}>
      <Page />
    </QueryClientProvider>
  );
  const mounted = render(ui(), { reactStrictMode: options.strict });
  return {
    ...mounted,
    client,
    scope: (account: string | null, loading = false) => {
      flushSync(() => {
        state.account = account;
        state.loading = loading;
        mounted.rerender(ui());
      });
    },
  };
}
function queryFor(client: QueryClient, resource: string, scope?: string): Query {
  const matches = client
    .getQueryCache()
    .getAll()
    .filter(
      (query) =>
        query.queryKey[3] === resource && (scope === undefined || query.queryKey[4] === scope),
    );
  expect(matches.length).toBeGreaterThan(0);
  return matches.at(-1)!;
}

let scrollDescriptor: PropertyDescriptor | undefined;
beforeEach(() => {
  vi.clearAllMocks();
  state.account = "account-a";
  state.loading = false;
  state.calls = [];
  state.plan = undefined;
  state.buttons = [];
  state.inputs = [];
  state.textareas = [];
  state.selects = [];
  state.frames = [];
  state.autofocus = [];
  state.links = [];
  state.successAction = undefined;
  state.allowWrites = false;
  scrollDescriptor = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "scrollIntoView");
  Object.defineProperty(HTMLElement.prototype, "scrollIntoView", {
    configurable: true,
    value: () => {},
  });
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  vi.stubGlobal("fetch", state.forbidden);
});
afterEach(() => {
  cleanup();
  for (const client of clients.splice(0)) client.clear();
  expect(state.forbidden).not.toHaveBeenCalled();
  if (!state.allowWrites) expect(writes()).toEqual([]);
  if (scrollDescriptor)
    Object.defineProperty(HTMLElement.prototype, "scrollIntoView", scrollDescriptor);
  else delete (HTMLElement.prototype as Partial<HTMLElement>).scrollIntoView;
  vi.unstubAllGlobals();
});

async function ready(account = "account-a") {
  await screen.findByText(`PRIVATE ${account}`);
}
async function openForm() {
  fireEvent.click(screen.getByRole("button", { name: "New Appointment" }));
  const dialog = await screen.findByRole("dialog");
  await within(dialog).findByLabelText(/^Customer/);
  return dialog;
}
async function choose(label: RegExp, option: string) {
  const control = screen.getByLabelText(label);
  fireEvent.keyDown(control, { key: "Enter" });
  const item = await screen.findByRole("option", { name: option });
  fireEvent.keyDown(item, { key: "Enter" });
}
async function chooseCustomer(account = "account-a", n = 1) {
  await choose(/^Customer/, `Customer ${account} Number ${n}`);
  await waitFor(() =>
    expect(
      reads("vehicles").some((call) => call.filters[0]?.[1] === `customer-${account}-${n}`),
    ).toBe(true),
  );
  await waitFor(() => expect(screen.queryByText("Loading vehicles…")).not.toBeInTheDocument());
}
function lastButton(name: string) {
  const capture = state.buttons.filter((button) => button.name === name).at(-1);
  expect(capture).toBeDefined();
  return capture!.click;
}
function capturedSelect(value: string) {
  const capture = state.selects.filter((select) => select.values.includes(value)).at(-1);
  expect(capture).toBeDefined();
  return capture!.change;
}
function change(label: RegExp, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}
function suppressingEvent() {
  return {
    preventDefault: vi.fn(),
    defaultPrevented: false,
  } as unknown as React.MouseEvent<HTMLAnchorElement>;
}
function invalidate(client: QueryClient, query: Query) {
  act(() => {
    void client.invalidateQueries({ queryKey: query.queryKey, exact: true, refetchType: "none" });
  });
}

describe("appointments account/read/form lifetimes with synthetic SDK boundaries", () => {
  it("preserves the list vector, private options/key, single chrome, current links and past filtering", async () => {
    state.plan = (call) =>
      call.table === "appointments"
        ? {
            data: [
              appointment(),
              appointment("account-a", {
                id: "past",
                date: "2000-01-01T00:00:00.000Z",
                notes: "PAST PRIVATE",
              }),
              appointment("account-a", { id: "undated", date: null, notes: "UNDATED PRIVATE" }),
            ],
            error: null,
          }
        : undefined;
    const mounted = mount();
    await ready();
    expect(screen.getAllByTestId("site-layout")).toHaveLength(1);
    expect(reads("appointments")).toEqual([
      expect.objectContaining({
        table: "appointments",
        projection: "id,customer_id,vehicle_id,advisor_id,date,duration,status,notes",
        order: [["date", { ascending: true }]],
        filters: [],
        limit: 500,
        signal: expect.any(AbortSignal),
      }),
    ]);
    expect(reads("customers")).toEqual([]);
    expect(reads("vehicles")).toEqual([]);
    const query = queryFor(mounted.client, "list", "list");
    expect(query.queryKey).toEqual([
      "shop-manager",
      "appointments",
      "account-a",
      "list",
      "list",
      expect.any(String),
    ]);
    expect(query.state.data).toEqual({
      accountId: "account-a",
      resource: "list",
      scope: "list",
      rows: [
        appointment(),
        appointment("account-a", {
          id: "past",
          date: "2000-01-01T00:00:00.000Z",
          notes: "PAST PRIVATE",
        }),
        appointment("account-a", { id: "undated", date: null, notes: "UNDATED PRIVATE" }),
      ],
    });
    expect(query.options).toMatchObject({
      staleTime: 0,
      gcTime: 0,
      refetchOnMount: "always",
      placeholderData: undefined,
      retry: false,
      structuralSharing: false,
    });
    expect(screen.getByRole("link", { name: "Vehicle" })).toHaveAttribute(
      "href",
      "/workspace/vehicles/vehicle-account-a-1",
    );
    expect(screen.getByRole("link", { name: "Customer" })).toHaveAttribute(
      "href",
      "/workspace/customers/customer-account-a-1",
    );
    const currentLink = state.links.filter((link) => link.href.includes("vehicles/")).at(-1)!;
    const currentClick = suppressingEvent();
    const currentAux = suppressingEvent();
    act(() => {
      currentLink.click?.(currentClick);
      currentLink.aux?.(currentAux);
    });
    expect(currentClick.preventDefault).not.toHaveBeenCalled();
    expect(currentAux.preventDefault).not.toHaveBeenCalled();
    expect(screen.queryByText("PAST PRIVATE")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Show past" }));
    expect(screen.getByText("PAST PRIVATE")).toBeInTheDocument();
    expect(screen.queryByText("UNDATED PRIVATE")).not.toBeInTheDocument();
  });

  it.each(["loading", "signed out", "blank account"])(
    "does not dispatch private reads while %s",
    (mode) => {
      state.loading = mode === "loading";
      state.account = mode === "signed out" ? null : mode === "blank account" ? " " : "account-a";
      mount();
      expect(state.calls).toEqual([]);
      expect(screen.queryByText("PRIVATE account-a")).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "New Appointment" })).not.toBeInTheDocument();
    },
  );

  it("separates healthy empty from pending/error and does not expose raw provider text", async () => {
    const pending = deferred<Result>();
    state.plan = (call) => (call.table === "appointments" ? pending.promise : undefined);
    const mounted = mount();
    expect(screen.getByText("Loading appointments…")).toBeInTheDocument();
    expect(screen.queryByText("No upcoming appointments.")).not.toBeInTheDocument();
    await act(async () => {
      pending.resolve({ data: null, error: new Error("PRIVATE PROVIDER DETAIL") });
    });
    await screen.findByText("Appointments could not be loaded.");
    expect(screen.queryByText(/PRIVATE PROVIDER/)).not.toBeInTheDocument();
    state.plan = (call) => (call.table === "appointments" ? { data: [], error: null } : undefined);
    fireEvent.click(screen.getByRole("button", { name: "Retry appointments" }));
    await screen.findByText("No upcoming appointments.");
    fireEvent.click(screen.getByRole("button", { name: "Show past" }));
    expect(screen.getByText("No appointments.")).toBeInTheDocument();
    expect(queryFor(mounted.client, "list").options.retry).toBe(false);
  });

  it("masks inherited cache until a new reader's actual successful dispatch", async () => {
    const client = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } });
    client.setQueryData(
      ["shop-manager", "appointments", "account-a", "list", "list", "inherited"],
      {
        accountId: "account-a",
        resource: "list",
        scope: "list",
        rows: [appointment("account-a", { notes: "INHERITED SECRET" })],
      },
    );
    const pending = deferred<Result>();
    state.plan = (call) => (call.table === "appointments" ? pending.promise : undefined);
    const mounted = mount({ client });
    expect(screen.queryByText("INHERITED SECRET")).not.toBeInTheDocument();
    await waitFor(() => expect(reads("appointments")).toHaveLength(1));
    await act(async () => {
      pending.resolve(resultFor(reads("appointments")[0]));
    });
    await ready();
    expect(queryFor(mounted.client, "list").queryKey[5]).not.toBe("inherited");
  });

  it("retires abort-ignoring old reads through observed account A-B-A and unmount/remount", async () => {
    const pending = deferred<Result>();
    let first = true;
    state.plan = (call) =>
      call.table === "appointments" && first ? ((first = false), pending.promise) : undefined;
    const mounted = mount();
    await waitFor(() => expect(reads("appointments")).toHaveLength(1));
    const old = reads("appointments")[0];
    mounted.scope("account-b");
    await ready("account-b");
    expect(old.signal?.aborted).toBe(true);
    mounted.scope("account-a");
    await ready();
    await act(async () => {
      pending.resolve({
        data: [appointment("account-a", { notes: "LATE OLD READ" })],
        error: null,
      });
    });
    expect(screen.queryByText("LATE OLD READ")).not.toBeInTheDocument();
    const previous = queryFor(mounted.client, "list").queryKey[5];
    mounted.unmount();
    const remounted = mount({ client: mounted.client });
    await ready();
    expect(queryFor(remounted.client, "list").queryKey[5]).not.toBe(previous);
  });

  it("retires list links/toggle/open callbacks after exact same-data QueryState replacement", async () => {
    const mounted = mount();
    await ready();
    const oldLink = state.links.find((link) => link.href.includes("vehicles/"))!;
    const oldToggle = lastButton("Show past");
    const oldOpen = lastButton("New Appointment");
    const query = queryFor(mounted.client, "list");
    act(() => {
      query.setState({ data: query.state.data });
    });
    const click = suppressingEvent();
    const aux = suppressingEvent();
    act(() => {
      oldLink.click?.(click);
      oldLink.aux?.(aux);
      void oldToggle(event());
      void oldOpen(event());
    });
    expect(click.preventDefault).toHaveBeenCalled();
    expect(aux.preventDefault).toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Hide past" })).not.toBeInTheDocument();
  });

  it("masks invalidated/paused list state and rejects captured old Refresh callbacks", async () => {
    const mounted = mount();
    await ready();
    const query = queryFor(mounted.client, "list");
    invalidate(mounted.client, query);
    await screen.findByText("Appointments need a fresh read.");
    const oldRefresh = lastButton("Refresh appointments");
    expect(screen.queryByText("PRIVATE account-a")).not.toBeInTheDocument();
    act(() => {
      query.setState({ fetchStatus: "paused" });
    });
    const before = reads("appointments").length;
    act(() => {
      void oldRefresh(event());
    });
    expect(reads("appointments")).toHaveLength(before);
    mounted.scope("account-b");
    await ready("account-b");
    act(() => {
      void oldRefresh(event());
    });
    expect(screen.queryByText("PRIVATE account-a")).not.toBeInTheDocument();
  });

  it("keeps actual root StrictMode reads scoped through loading/signout", async () => {
    const mounted = mount({ strict: true });
    await ready();
    expect(reads("appointments").length).toBeGreaterThan(0);
    mounted.scope("account-a", true);
    expect(screen.queryByText("PRIVATE account-a")).not.toBeInTheDocument();
    mounted.scope(null);
    expect(screen.getByText("Sign in to view appointments.")).toBeInTheDocument();
  });

  it("reads the original customer/vehicle vectors only when needed and submits the exact original six-field DTO", async () => {
    state.allowWrites = true;
    const mounted = mount();
    await ready();
    const dialog = await openForm();
    expect(reads("vehicles")).toEqual([]);
    await chooseCustomer();
    expect(reads("customers")).toEqual([
      expect.objectContaining({
        projection: "id, first_name, last_name",
        order: [["last_name", { ascending: true }]],
        filters: [],
        limit: 500,
        signal: expect.any(AbortSignal),
      }),
    ]);
    expect(reads("vehicles")).toEqual([
      expect.objectContaining({
        projection: "id, customer_id, year, make, model",
        order: [],
        filters: [["customer_id", "customer-account-a-1"]],
        limit: 200,
        signal: expect.any(AbortSignal),
      }),
    ]);
    for (const [resource, scope] of [
      ["customers", "new"],
      ["vehicles", "customer-account-a-1"],
    ] as const) {
      const query = queryFor(mounted.client, resource, scope);
      expect(query.queryKey).toEqual([
        "shop-manager",
        "appointments",
        "account-a",
        resource,
        scope,
        expect.any(String),
      ]);
      expect(query.options).toMatchObject({
        staleTime: 0,
        gcTime: 0,
        refetchOnMount: "always",
        retry: false,
        structuralSharing: false,
      });
      expect(query.state.data).toMatchObject({
        accountId: "account-a",
        resource,
        scope,
        rows: expect.any(Array),
      });
    }
    await choose(/^Vehicle/, "2020 Make account-a Model 1");
    change(/^Date/, "2030-02-03");
    change(/^Time/, "13:45");
    change(/^Duration/, "17.5");
    await choose(/^Status/, "Confirmed");
    change(/^Notes/, "  First line\nSecond line  ");
    fireEvent.click(within(dialog).getByRole("button", { name: "Schedule" }));
    await waitFor(() => expect(writes()).toHaveLength(1));
    expect(writes()[0]).toMatchObject({
      account: "account-a",
      table: "appointments",
      operation: "insert",
      payload: {
        customer_id: "customer-account-a-1",
        vehicle_id: "vehicle-account-a-1",
        date: new Date("2030-02-03T13:45:00").toISOString(),
        duration: 17.5,
        status: "confirmed",
        notes: "First line\nSecond line",
      },
    });
    expect(Object.keys(writes()[0].payload as object)).toEqual([
      "customer_id",
      "vehicle_id",
      "date",
      "duration",
      "status",
      "notes",
    ]);
    await waitFor(() => expect(state.success).toHaveBeenCalledWith("Appointment scheduled"));
    expect(state.error).not.toHaveBeenCalled();
  });

  it("retains UTC-date/09:00/60/scheduled defaults, optional vehicle/null notes and Number fallback", async () => {
    state.allowWrites = true;
    mount();
    await ready();
    await openForm();
    const date = screen.getByLabelText(/^Date/) as HTMLInputElement;
    expect(date.value).toBe(new Date().toISOString().slice(0, 10));
    expect(screen.getByLabelText(/^Time/)).toHaveValue("09:00");
    expect(screen.getByLabelText(/^Duration/)).toHaveValue(60);
    await chooseCustomer();
    change(/^Duration/, "0");
    change(/^Notes/, "   ");
    fireEvent.click(screen.getByRole("button", { name: "Schedule" }));
    await waitFor(() => expect(writes()).toHaveLength(1));
    expect(writes()[0].payload).toEqual({
      customer_id: "customer-account-a-1",
      vehicle_id: null,
      date: new Date(`${date.value}T09:00:00`).toISOString(),
      duration: 60,
      status: "scheduled",
      notes: null,
    });
  });

  it.each(["list", "customers", "vehicles"])(
    "rejects malformed %s rows, missing own fields, thrown getters and over-limit arrays",
    async (resource) => {
      const table = resource === "list" ? "appointments" : resource;
      const base = () =>
        resource === "list" ? appointment() : resource === "customers" ? customer() : vehicle();
      const missing = { ...base() } as Record<string, unknown>;
      delete missing.id;
      const getter = { ...base() };
      Object.defineProperty(getter, "id", {
        get: () => {
          throw new Error("PRIVATE GETTER");
        },
      });
      const cases = [
        null,
        {},
        [missing],
        [getter],
        new Array(1),
        Array.from({ length: resource === "vehicles" ? 201 : 501 }, base),
      ];
      if (resource === "vehicles") cases.push([{ ...vehicle(), customer_id: "foreign-customer" }]);
      for (const data of cases) {
        state.plan = (call) => (call.table === table ? { data, error: null } : undefined);
        const mounted = mount();
        if (resource !== "list") {
          await ready();
          fireEvent.click(screen.getByRole("button", { name: "New Appointment" }));
        }
        if (resource === "vehicles") {
          await screen.findByLabelText(/^Customer/);
          await chooseCustomer();
        }
        await screen.findByText(
          resource === "list"
            ? "Appointments could not be loaded."
            : resource === "customers"
              ? "Customers could not be loaded."
              : "Vehicles could not be loaded.",
        );
        expect(screen.queryByText(/PRIVATE GETTER/)).not.toBeInTheDocument();
        expect(writes()).toEqual([]);
        mounted.unmount();
      }
    },
  );

  it.each(["accountId", "resource", "scope", "rows"])(
    "masks a malformed current list cache envelope %s",
    async (field) => {
      const mounted = mount();
      await ready();
      const query = queryFor(mounted.client, "list");
      const data = {
        ...(query.state.data as Record<string, unknown>),
        [field]: field === "rows" ? {} : "foreign",
      };
      act(() => {
        query.setState({ data });
      });
      expect(screen.queryByText("PRIVATE account-a")).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "New Appointment" })).not.toBeInTheDocument();
    },
  );

  it("separates customer pending/error/healthy-empty states and never defaults a failed read to choices", async () => {
    const pending = deferred<Result>();
    state.plan = (call) => (call.table === "customers" ? pending.promise : undefined);
    const mounted = mount();
    await ready();
    fireEvent.click(screen.getByRole("button", { name: "New Appointment" }));
    await screen.findByText("Loading customers…");
    expect(screen.queryByLabelText(/^Customer/)).not.toBeInTheDocument();
    await act(async () => {
      pending.resolve({ data: [], error: new Error("PRIVATE CUSTOMER ERROR") });
    });
    await screen.findByText("Customers could not be loaded.");
    expect(screen.queryByText(/PRIVATE CUSTOMER ERROR/)).not.toBeInTheDocument();
    state.plan = (call) => (call.table === "customers" ? { data: [], error: null } : undefined);
    fireEvent.click(screen.getByRole("button", { name: "Retry customers" }));
    await screen.findByLabelText(/^Customer/);
    expect(queryFor(mounted.client, "customers").state.data).toEqual({
      accountId: "account-a",
      resource: "customers",
      scope: "new",
      rows: [],
    });
    expect(screen.getByLabelText(/^Customer/)).toHaveTextContent("Pick a customer…");
    expect(reads("vehicles")).toEqual([]);
  });

  it("destroys drafts on close/reopen and fences retired input/select/submit/cancel callbacks", async () => {
    mount();
    await ready();
    await openForm();
    await chooseCustomer();
    change(/^Notes/, "PRIVATE DRAFT");
    const oldNotes = state.textareas.at(-1)!.onChange!;
    const oldCustomer = capturedSelect("customer-account-a-1");
    const oldSchedule = lastButton("Schedule");
    const oldCancel = lastButton("Cancel");
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    await openForm();
    act(() => {
      oldNotes({ target: { value: "RETIRED DRAFT" } } as React.ChangeEvent<HTMLTextAreaElement>);
      oldCustomer("customer-account-a-1");
      void oldSchedule(event());
      void oldCancel(event());
    });
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByLabelText(/^Notes/)).toHaveValue("");
    expect(state.error).not.toHaveBeenCalled();
    expect(writes()).toEqual([]);
  });

  it("destroys form drafts through customer/list read retirement and masks an invalidated prior read", async () => {
    const mounted = mount();
    await ready();
    await openForm();
    change(/^Notes/, "DRAFT BEFORE INVALIDATION");
    const oldSchedule = lastButton("Schedule");
    const customerQuery = queryFor(mounted.client, "customers");
    invalidate(mounted.client, customerQuery);
    await screen.findByText("Customers need a fresh read.");
    act(() => {
      void oldSchedule(event());
    });
    fireEvent.click(screen.getByRole("button", { name: "Refresh customers" }));
    await screen.findByLabelText(/^Customer/);
    expect(screen.getByLabelText(/^Notes/)).toHaveValue("");
    const listQuery = queryFor(mounted.client, "list");
    invalidate(mounted.client, listQuery);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.queryByText("PRIVATE account-a")).not.toBeInTheDocument();
  });

  it("binds vehicle selection to the current customer and exact read frame, never a revived same-ID choice", async () => {
    const mounted = mount();
    await ready();
    await openForm();
    await chooseCustomer();
    await choose(/^Vehicle/, "2020 Make account-a Model 1");
    const oldVehicle = capturedSelect("vehicle-account-a-1");
    const oldSubmit = lastButton("Schedule");
    const query = queryFor(mounted.client, "vehicles", "customer-account-a-1");
    act(() => {
      query.setState({ data: query.state.data });
    });
    act(() => {
      oldVehicle("vehicle-account-a-1");
      void oldSubmit(event());
    });
    expect(screen.getByLabelText(/^Vehicle/)).toHaveTextContent("(optional)");
    expect(writes()).toEqual([]);
    await choose(/^Vehicle/, "2020 Make account-a Model 1");
    await chooseCustomer("account-a", 2);
    expect(screen.getByLabelText(/^Vehicle/)).toHaveTextContent("(optional)");
    act(() => {
      oldVehicle("vehicle-account-a-1");
    });
    expect(screen.getByLabelText(/^Vehicle/)).toHaveTextContent("(optional)");
    await choose(/^Vehicle/, "2020 Make account-a Model 2");
    expect(screen.getByLabelText(/^Vehicle/)).toHaveTextContent("2020 Make account-a Model 2");
  });

  it("retires old form/frame/field/select callbacks through observed account A-B-A", async () => {
    const mounted = mount();
    await ready();
    await openForm();
    await chooseCustomer();
    change(/^Notes/, "A PRIVATE DRAFT");
    const oldNotes = state.textareas.at(-1)!.onChange!;
    const oldDate = state.inputs.filter((input) => input.type === "date").at(-1)!.onChange!;
    const oldCustomer = capturedSelect("customer-account-a-1");
    const oldSchedule = lastButton("Schedule");
    const oldCancel = lastButton("Cancel");
    const oldFrame = state.frames.at(-1)!;
    mounted.scope("account-b");
    await ready("account-b");
    mounted.scope("account-a");
    await ready();
    await openForm();
    const currentDate = (screen.getByLabelText(/^Date/) as HTMLInputElement).value;
    act(() => {
      oldNotes({ target: { value: "OLD CALLBACK" } } as React.ChangeEvent<HTMLTextAreaElement>);
      oldDate({ target: { value: "1999-01-01" } } as React.ChangeEvent<HTMLInputElement>);
      oldCustomer("customer-account-a-1");
      void oldSchedule(event());
      void oldCancel(event());
      oldFrame(false);
    });
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByLabelText(/^Notes/)).toHaveValue("");
    expect(screen.getByLabelText(/^Date/)).toHaveValue(currentDate);
    expect(screen.getByLabelText(/^Customer/)).toHaveTextContent("Pick a customer…");
    expect(state.error).not.toHaveBeenCalled();
  });

  it.each(["customers", "vehicles"])(
    "ignores an abort-ignoring late %s lookup after account retirement",
    async (resource) => {
      const pending = deferred<Result>();
      let first = true;
      state.plan = (call) =>
        call.table === resource && call.account === "account-a" && first
          ? ((first = false), pending.promise)
          : undefined;
      const mounted = mount();
      await ready();
      fireEvent.click(screen.getByRole("button", { name: "New Appointment" }));
      if (resource === "vehicles") {
        await screen.findByLabelText(/^Customer/);
        await choose(/^Customer/, "Customer account-a Number 1");
      }
      await waitFor(() =>
        expect(reads(resource).some((call) => call.account === "account-a")).toBe(true),
      );
      const old = reads(resource).find((call) => call.account === "account-a")!;
      mounted.scope("account-b");
      await ready("account-b");
      await openForm();
      if (resource === "vehicles") await chooseCustomer("account-b");
      expect(old.signal?.aborted).toBe(true);
      await act(async () => {
        pending.resolve({
          data: resource === "customers" ? [customer()] : [vehicle()],
          error: null,
        });
      });
      expect(screen.getByRole("dialog")).toBeInTheDocument();
      expect(queryFor(mounted.client, resource).state.data).toEqual({
        accountId: "account-b",
        resource,
        scope: resource === "customers" ? "new" : "customer-account-b-1",
        rows:
          resource === "customers"
            ? [customer("account-b"), customer("account-b", 2)]
            : [vehicle("account-b")],
      });
      expect(screen.getByLabelText(/^Customer/)).toHaveTextContent(
        resource === "customers" ? "Pick a customer…" : "Customer account-b Number 1",
      );
    },
  );

  it("keeps validation failures before insert distinct from an unknown dispatched outcome", async () => {
    state.allowWrites = true;
    mount();
    await ready();
    await openForm();
    fireEvent.click(screen.getByRole("button", { name: "Schedule" }));
    expect(writes()).toEqual([]);
    await chooseCustomer();
    change(/^Date/, "");
    fireEvent.click(screen.getByRole("button", { name: "Schedule" }));
    expect(writes()).toEqual([]);
    change(/^Date/, "2030-02-03");
    fireEvent.click(screen.getByRole("button", { name: "Schedule" }));
    await waitFor(() => expect(writes()).toHaveLength(1));
    await waitFor(() => expect(state.success).toHaveBeenCalledTimes(1));
  });

  it("uses synchronous single-flight and no automatic retry after an uncertain insert", async () => {
    state.allowWrites = true;
    const pending = deferred<Result>();
    state.plan = (call) => (call.operation === "insert" ? pending.promise : undefined);
    const mounted = mount();
    await ready();
    await openForm();
    await chooseCustomer();
    const save = lastButton("Schedule");
    act(() => {
      void save(event());
      void save(event());
    });
    await waitFor(() => expect(writes()).toHaveLength(1));
    expect(mounted.client.getMutationCache().getAll().at(-1)?.options.retry).toBe(false);
    await act(async () => {
      pending.resolve({ data: null, error: new Error("PRIVATE WRITE DETAIL") });
    });
    await waitFor(() => expect(state.error).toHaveBeenCalledTimes(1));
    expect(JSON.stringify(state.error.mock.calls)).not.toContain("PRIVATE WRITE DETAIL");
    act(() => {
      void save(event());
    });
    expect(writes()).toHaveLength(1);
    expect(state.success).not.toHaveBeenCalled();
  });

  it.each(["success", "provider error", "rejection"])(
    "suppresses late %s feedback/invalidation after the originating account retires",
    async (mode) => {
      state.allowWrites = true;
      const pending = deferred<Result>();
      state.plan = (call) => (call.operation === "insert" ? pending.promise : undefined);
      const mounted = mount();
      await ready();
      await openForm();
      await chooseCustomer();
      const invalidateSpy = vi.spyOn(mounted.client, "invalidateQueries");
      fireEvent.click(screen.getByRole("button", { name: "Schedule" }));
      await waitFor(() => expect(writes()).toHaveLength(1));
      mounted.scope("account-b");
      await ready("account-b");
      await act(async () => {
        if (mode === "rejection") pending.reject(new Error("PRIVATE LATE"));
        else
          pending.resolve({
            data: null,
            error: mode === "provider error" ? new Error("PRIVATE LATE") : null,
          });
      });
      expect(writes()).toHaveLength(1); // One already-dispatched synthetic insert, not cancellation.
      expect(state.success).not.toHaveBeenCalled();
      expect(state.error).not.toHaveBeenCalled();
      expect(invalidateSpy).not.toHaveBeenCalled();
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    },
  );

  it("rechecks the originating lifetime after synchronous success-toast account retirement", async () => {
    state.allowWrites = true;
    const mounted = mount();
    await ready();
    await openForm();
    await chooseCustomer();
    const invalidateSpy = vi.spyOn(mounted.client, "invalidateQueries");
    state.successAction = () => mounted.scope("account-b");
    fireEvent.click(screen.getByRole("button", { name: "Schedule" }));
    await ready("account-b");
    expect(writes()).toHaveLength(1);
    expect(state.success).toHaveBeenCalledTimes(1);
    expect(state.error).not.toHaveBeenCalled();
    expect(invalidateSpy).not.toHaveBeenCalled();
  });

  it("keeps normal No vehicle and accepted same-value callbacks editable without reviving an old submit", async () => {
    state.allowWrites = true;
    mount();
    await ready();
    await openForm();
    await chooseCustomer();
    const beforeNoVehicle = lastButton("Schedule");
    await choose(/^Vehicle/, "No vehicle");
    const sameValue = capturedSelect("__none__");
    const beforeSameValue = lastButton("Schedule");
    act(() => {
      sameValue("__none__");
      sameValue("__none__");
    });
    act(() => {
      void beforeNoVehicle(event());
      void beforeSameValue(event());
    });
    expect(writes()).toEqual([]);
    change(/^Notes/, "After normal no-op selection");
    expect(screen.getByLabelText(/^Notes/)).toHaveValue("After normal no-op selection");
    fireEvent.click(screen.getByRole("button", { name: "Schedule" }));
    await waitFor(() => expect(writes()).toHaveLength(1));
    expect(writes()[0].payload).toMatchObject({
      customer_id: "customer-account-a-1",
      vehicle_id: null,
      notes: "After normal no-op selection",
    });
    await waitFor(() => expect(state.success).toHaveBeenCalledTimes(1));
  });

  it("refuses captured disabled Schedule callbacks for pending/error vehicles and permits fresh healthy-empty null vehicle", async () => {
    state.allowWrites = true;
    const pending = deferred<Result>();
    state.plan = (call) => (call.table === "vehicles" ? pending.promise : undefined);
    mount();
    await ready();
    await openForm();
    await choose(/^Customer/, "Customer account-a Number 1");
    await screen.findByText("Loading vehicles…");
    expect(screen.getByRole("button", { name: "Schedule" })).toBeDisabled();
    const pendingSubmit = lastButton("Schedule");
    act(() => {
      void pendingSubmit(event());
    });
    expect(writes()).toEqual([]);
    await act(async () => {
      pending.resolve({ data: null, error: new Error("PRIVATE VEHICLE READ FAILURE") });
    });
    await screen.findByText("Vehicles could not be loaded.");
    expect(screen.getByRole("button", { name: "Schedule" })).toBeDisabled();
    const failedSubmit = lastButton("Schedule");
    act(() => {
      void failedSubmit(event());
    });
    expect(writes()).toEqual([]);
    expect(state.error).not.toHaveBeenCalled();
    state.plan = (call) => (call.table === "vehicles" ? { data: [], error: null } : undefined);
    fireEvent.click(screen.getByRole("button", { name: "Retry vehicles" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Schedule" })).toBeEnabled());
    act(() => {
      void pendingSubmit(event());
      void failedSubmit(event());
    });
    expect(writes()).toEqual([]);
    fireEvent.click(screen.getByRole("button", { name: "Schedule" }));
    await waitFor(() => expect(writes()).toHaveLength(1));
    expect(writes()[0].payload).toMatchObject({
      customer_id: "customer-account-a-1",
      vehicle_id: null,
    });
    await waitFor(() => expect(state.success).toHaveBeenCalledTimes(1));
  });

  it("returns normal Cancel focus to its owned trigger and refuses captured old autofocus after reopen/account change", async () => {
    const mounted = mount();
    await ready();
    const trigger = screen.getByRole("button", { name: "New Appointment" });
    expect(trigger).toHaveAttribute("aria-haspopup", "dialog");
    await openForm();
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("dialog").id).toBe(trigger.getAttribute("aria-controls"));
    const oldAutofocus = state.autofocus.at(-1)!;
    expect(oldAutofocus).toBeTypeOf("function");
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    await waitFor(() => expect(trigger).toHaveFocus());
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    await openForm();
    const reopenedNotes = screen.getByLabelText(/^Notes/);
    act(() => {
      reopenedNotes.focus();
    });
    const reopenedEvent = new Event("closeAutoFocus", { cancelable: true });
    act(() => {
      oldAutofocus(reopenedEvent);
    });
    expect(reopenedEvent.defaultPrevented).toBe(true);
    expect(reopenedNotes).toHaveFocus();
    mounted.scope("account-b");
    await ready("account-b");
    await openForm();
    const accountBNotes = screen.getByLabelText(/^Notes/);
    act(() => {
      accountBNotes.focus();
    });
    const retiredEvent = new Event("closeAutoFocus", { cancelable: true });
    act(() => {
      oldAutofocus(retiredEvent);
    });
    expect(retiredEvent.defaultPrevented).toBe(true);
    expect(accountBNotes).toHaveFocus();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("contains success-toast failure without an unknown-write latch, second feedback or automatic insert retry", async () => {
    state.allowWrites = true;
    const mounted = mount();
    await ready();
    await openForm();
    await chooseCustomer();
    const invalidateSpy = vi.spyOn(mounted.client, "invalidateQueries");
    state.successAction = () => {
      throw new Error("SYNTHETIC SUCCESS TOAST FAILURE");
    };
    fireEvent.click(screen.getByRole("button", { name: "Schedule" }));
    await waitFor(() => expect(writes()).toHaveLength(1));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    await ready();
    expect(state.success).toHaveBeenCalledTimes(1);
    expect(state.error).not.toHaveBeenCalled();
    expect(invalidateSpy).toHaveBeenCalledTimes(1);
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: ["shop-manager", "appointments", "account-a"],
    });
    expect(screen.queryByText(/Appointment outcome is unknown/)).not.toBeInTheDocument();
    expect(writes()).toHaveLength(1);
  });

  it("blocks a same-Form retired write with reconciliation guidance before and after late outcomes", async () => {
    state.allowWrites = true;
    // Independent synthetic fixtures, not permission to remount/retry a real unknown write.
    for (const outcome of ["success", "provider error"] as const) {
      const pending = deferred<Result>();
      state.plan = (call) => (call.operation === "insert" ? pending.promise : undefined);
      const beforeWrites = writes().length;
      const beforeSuccess = state.success.mock.calls.length;
      const beforeErrors = state.error.mock.calls.length;
      const mounted = mount();
      await ready();
      await openForm();
      await chooseCustomer();
      const oldSubmit = lastButton("Schedule");
      const invalidateSpy = vi.spyOn(mounted.client, "invalidateQueries");
      fireEvent.click(screen.getByRole("button", { name: "Schedule" }));
      await waitFor(() => expect(writes()).toHaveLength(beforeWrites + 1));
      const vehicles = queryFor(mounted.client, "vehicles", "customer-account-a-1");
      act(() => {
        vehicles.setState({ data: vehicles.state.data });
      });
      await screen.findByText(
        "Appointment read context changed after scheduling started. Check appointment history before scheduling again.",
      );
      expect(screen.queryByRole("button", { name: "Saving…" })).not.toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Read context changed" })).toBeDisabled();
      const newSubmit = lastButton("Read context changed");
      act(() => {
        void oldSubmit(event());
        void newSubmit(event());
      });
      expect(writes()).toHaveLength(beforeWrites + 1);
      await act(async () => {
        pending.resolve({
          data: null,
          error: outcome === "provider error" ? new Error("PRIVATE RETIRED INSERT") : null,
        });
      });
      await waitFor(() =>
        expect(mounted.client.getMutationCache().getAll().at(-1)?.state.status).toBe(
          outcome === "success" ? "success" : "error",
        ),
      );
      expect(screen.getByRole("button", { name: "Read context changed" })).toBeDisabled();
      expect(screen.queryByRole("button", { name: "Saving…" })).not.toBeInTheDocument();
      const settledSubmit = lastButton("Read context changed");
      act(() => {
        void oldSubmit(event());
        void newSubmit(event());
        void settledSubmit(event());
      });
      expect(writes()).toHaveLength(beforeWrites + 1); // The already-dispatched insert is not cancelled.
      expect(state.success).toHaveBeenCalledTimes(beforeSuccess);
      expect(state.error).toHaveBeenCalledTimes(beforeErrors);
      expect(screen.queryByText("PRIVATE RETIRED INSERT")).not.toBeInTheDocument();
      expect(invalidateSpy).not.toHaveBeenCalled();
      mounted.unmount();
    }
  });
});
