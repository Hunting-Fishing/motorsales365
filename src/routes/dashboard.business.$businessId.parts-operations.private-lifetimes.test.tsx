import React, { type ComponentType } from "react";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Route } from "./dashboard.business.$businessId.parts-operations";

type ReadRequest = { data: { businessId: string }; signal?: AbortSignal };
type WriteRequest = { data: Record<string, unknown> };
type Row = Record<string, unknown> & { id: string };
type Order = Row & { parts_order_lines: Row[] };
type Operations = {
  orders: Order[];
  returns: Row[];
  warranties: Row[];
  receivingExceptions: Row[];
  locations: Row[];
};
const state = vi.hoisted(() => ({
  account: "account-a" as string | null,
  business: "business-a",
  loading: false,
  responses: {} as Record<string, unknown>,
  requests: [] as (ReadRequest & { account: string | null })[],
  load: vi.fn<(request: ReadRequest) => Promise<unknown>>(),
  order: vi.fn<(request: WriteRequest) => Promise<unknown>>(),
  returned: vi.fn<(request: WriteRequest) => Promise<unknown>>(),
  warranty: vi.fn<(request: WriteRequest) => Promise<unknown>>(),
  exception: vi.fn<(request: WriteRequest) => Promise<unknown>>(),
  childWrite: vi.fn(),
  success: vi.fn(),
  error: vi.fn(),
}));
vi.mock("@/hooks/use-auth", () => ({
  useAuth: () => ({ user: state.account ? { id: state.account } : null, loading: state.loading }),
}));
vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: unknown) => ({ options }),
  useParams: () => ({ businessId: state.business }),
  Link: ({
    to,
    children,
    ...props
  }: React.PropsWithChildren<React.AnchorHTMLAttributes<HTMLAnchorElement> & { to: string }>) => (
    <a {...props} href={to}>
      {children}
    </a>
  ),
}));
vi.mock("@/lib/parts-network-operations.functions", () => ({
  listPartsOperations: state.load,
  transitionPartsNetworkOrder: state.order,
  transitionPartsReturn: state.returned,
  transitionPartsWarrantyClaim: state.warranty,
  transitionPartsReceivingException: state.exception,
  createPartsReceivingException: state.childWrite,
  createPartsReturn: state.childWrite,
  createPartsWarrantyClaim: state.childWrite,
  receivePartsNetworkOrder: state.childWrite,
  recordInstalledComponent: state.childWrite,
  upsertBusinessPartsLocation: state.childWrite,
}));
vi.mock("sonner", () => ({ toast: { success: state.success, error: state.error } }));
vi.mock("@/components/ui/card", () => ({
  Card: ({ children, ...props }: React.HTMLAttributes<HTMLElement>) => (
    <section {...props}>{children}</section>
  ),
  CardHeader: ({ children }: React.PropsWithChildren) => <div>{children}</div>,
  CardContent: ({ children }: React.PropsWithChildren) => <div>{children}</div>,
  CardTitle: ({ children }: React.PropsWithChildren) => <h2>{children}</h2>,
}));
vi.mock("@/components/ui/tabs", () => ({
  Tabs: ({ children }: React.PropsWithChildren) => <div>{children}</div>,
  TabsList: ({ children }: React.PropsWithChildren) => <div>{children}</div>,
  TabsTrigger: ({ children }: React.PropsWithChildren) => <button type="button">{children}</button>,
  TabsContent: ({ children }: React.PropsWithChildren) => <div>{children}</div>,
}));
vi.mock("@/components/ui/dialog", async () => {
  const R = await import("react");
  const Context = R.createContext({ open: false });
  const Plain = ({ children }: React.PropsWithChildren) => <div>{children}</div>;
  return {
    Dialog: ({ open, children }: React.PropsWithChildren<{ open: boolean }>) => (
      <Context.Provider value={{ open }}>{children}</Context.Provider>
    ),
    DialogContent: ({ children }: React.PropsWithChildren) =>
      R.useContext(Context).open ? <section role="dialog">{children}</section> : null,
    DialogHeader: Plain,
    DialogFooter: Plain,
    DialogTitle: ({ children }: React.PropsWithChildren) => <h2>{children}</h2>,
    DialogDescription: ({ children }: React.PropsWithChildren) => <p>{children}</p>,
  };
});
vi.mock("@/components/ui/select", () => ({
  Select: ({ children }: React.PropsWithChildren) => <div>{children}</div>,
  SelectTrigger: ({ children }: React.PropsWithChildren) => (
    <button type="button">{children}</button>
  ),
  SelectValue: ({ placeholder }: { placeholder?: string }) => <span>{placeholder}</span>,
  SelectContent: ({ children }: React.PropsWithChildren) => <div>{children}</div>,
  SelectItem: ({ children }: React.PropsWithChildren) => <span>{children}</span>,
}));

// Actual route component/reader/content, React and QueryClient. Server functions,
// Auth, routing and thin Tabs/Card/Dialog/Select shells are synthetic. Lower six
// dialogs have their own suite; only an unsaved location draft witnesses parent
// content retirement here. No API/native authority, stock/financial transition,
// database write cancellation, durable idempotency or unknown-outcome retry proof.
const Page = Route.options.component as ComponentType;
const accountA = "account-a";
const accountB = "account-b";
const businessA = "business-a";
const businessB = "business-b";
const clients: QueryClient[] = [];
const created = "2026-10-18T01:02:03.000Z";

function operations(tag = "A", business = businessA): Operations {
  const line = (suffix: string, received: number): Row => ({
    id: `line-${suffix}`,
    name_snapshot: `PRIVATE-PART-${suffix}`,
    requested_quantity: 2,
    received_quantity: received,
    sku_snapshot: `SYN-${suffix}`,
    part_number_snapshot: `PN-${suffix}`,
  });
  return {
    orders: [
      {
        id: `order-${tag}`,
        order_number: `PRIVATE-ORDER-${tag}`,
        supplier_business_id: business,
        requester_business_id: "other-business",
        order_kind: "purchase",
        status: "submitted",
        total: "250.50",
        created_at: created,
        requester: { name: `PRIVATE-BUYER-${tag}` },
        parts_order_lines: [line(tag, 0)],
        parts_order_events: [],
      },
      {
        id: `received-${tag}`,
        order_number: `PRIVATE-RECEIVED-${tag}`,
        supplier_business_id: "other-business",
        requester_business_id: business,
        order_kind: "purchase",
        status: "received",
        total: "99.25",
        work_order_id: `work-${tag}`,
        created_at: created,
        supplier: { name: `PRIVATE-SUPPLIER-${tag}` },
        parts_order_lines: [line(`received-${tag}`, 2)],
        parts_order_events: [],
      },
    ],
    returns: [
      {
        id: `return-${tag}`,
        return_number: `PRIVATE-RETURN-${tag}`,
        requester_business_id: "other-business",
        supplier_business_id: business,
        status: "requested",
        reason_code: "incorrect_part",
        requested_resolution: "refund",
        requester_note: `PRIVATE-RETURN-NOTE-${tag}`,
      },
    ],
    warranties: [
      {
        id: `warranty-${tag}`,
        claim_number: `PRIVATE-WARRANTY-${tag}`,
        claimant_business_id: "other-business",
        supplier_business_id: business,
        status: "submitted",
        parts_order_lines: { name_snapshot: `PRIVATE-WARRANTY-PART-${tag}` },
        issue_description: `PRIVATE-WARRANTY-NOTE-${tag}`,
      },
    ],
    receivingExceptions: [
      {
        id: `exception-${tag}`,
        exception_number: `PRIVATE-EXCEPTION-${tag}`,
        requester_business_id: "other-business",
        supplier_business_id: business,
        status: "reported",
        exception_type: "damaged",
        affected_quantity: 1,
        parts_order_lines: { name_snapshot: `PRIVATE-EXCEPTION-PART-${tag}` },
        description: `PRIVATE-EXCEPTION-NOTE-${tag}`,
      },
    ],
    locations: [
      {
        id: `location-${tag}`,
        name: `PRIVATE-LOCATION-${tag}`,
        code: `SYN-${tag}`,
        location_type: "store",
        city: "Synthetic City",
        province: "Synthetic Province",
        active: true,
        network_visible: false,
      },
    ],
  };
}
function responseKey(account: string | null, business: string) {
  return JSON.stringify([account, business]);
}
function queryKey(account = accountA, business = businessA) {
  return ["parts-operations", account, business];
}
function deferred<T = unknown>() {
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
    defaultOptions: { queries: { staleTime: Infinity, gcTime: Infinity, retry: 3 } },
  });
  clients.push(client);
  return client;
}
function show(client = newClient()) {
  const view = () => (
    <QueryClientProvider client={client}>
      <Page />
    </QueryClientProvider>
  );
  return { ...render(view()), view, client };
}
async function ready(tag = "A") {
  await screen.findByText(`PRIVATE-ORDER-${tag}`);
}
function noPrivate() {
  expect(screen.queryAllByText(/PRIVATE-/)).toHaveLength(0);
  expect(screen.queryByText("Buying / transfers")).not.toBeInTheDocument();
  expect(screen.queryByText("No network orders yet")).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Add location" })).not.toBeInTheDocument();
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
}
function rawClick(control: HTMLElement) {
  const key = Object.getOwnPropertyNames(control).find((name) => name.startsWith("__reactProps$"));
  if (!key) throw new Error("Missing synthetic React handler.");
  const props: unknown = Reflect.get(control, key);
  if (!props || typeof props !== "object") throw new Error("Missing synthetic React handler.");
  const click: unknown = Reflect.get(props, "onClick");
  if (typeof click !== "function") throw new Error("Missing synthetic React handler.");
  return () => click({ preventDefault() {} });
}
function card(number: string) {
  const element = screen.getByText(number).closest("section");
  if (!element) throw new Error("Missing synthetic card boundary.");
  return within(element);
}
const actions = [
  {
    kind: "order",
    number: "PRIVATE-ORDER-A",
    label: "Accept & reserve",
    data: { orderId: "order-A", status: "accepted" },
  },
  {
    kind: "returned",
    number: "PRIVATE-RETURN-A",
    label: "Approve",
    data: { id: "return-A", status: "approved" },
  },
  {
    kind: "warranty",
    number: "PRIVATE-WARRANTY-A",
    label: "Review",
    data: { id: "warranty-A", status: "reviewing" },
  },
  {
    kind: "exception",
    number: "PRIVATE-EXCEPTION-A",
    label: "Start review",
    data: { id: "exception-A", status: "supplier_review" },
  },
] as const;
function writerButton(action: (typeof actions)[number]) {
  return card(action.number).getByRole("button", { name: action.label });
}
async function settle(work: () => void) {
  await act(async () => {
    work();
    await Promise.resolve();
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

beforeEach(() => {
  state.account = accountA;
  state.business = businessA;
  state.loading = false;
  state.responses = {
    [responseKey(accountA, businessA)]: operations(),
    [responseKey(accountB, businessA)]: operations("B"),
    [responseKey(accountA, businessB)]: operations("SHOP-B", businessB),
  };
  state.requests = [];
  state.load.mockReset();
  state.load.mockImplementation((request) => {
    state.requests.push({ ...request, account: state.account });
    return Promise.resolve(state.responses[responseKey(state.account, request.data.businessId)]);
  });
  for (const action of actions) state[action.kind].mockReset().mockResolvedValue({});
  state.childWrite.mockReset().mockResolvedValue({});
  state.success.mockReset();
  state.error.mockReset();
});
afterEach(() => {
  cleanup();
  clients.splice(0).forEach((client) => client.clear());
  vi.restoreAllMocks();
});

describe("Parts Operations account/business private reader", () => {
  it.each(["loading", "signed-out", "blank business"] as const)(
    "starts no private read and masks inherited data while %s",
    (mode) => {
      if (mode === "loading") state.loading = true;
      if (mode === "signed-out") state.account = null;
      if (mode === "blank business") state.business = "  ";
      const client = newClient();
      client.setQueryData(["parts-operations", businessA], operations("CACHED"));
      client.setQueryData(queryKey(), operations("CACHED"));
      show(client);
      noPrivate();
      expect(state.load).not.toHaveBeenCalled();
      if (mode === "signed-out")
        expect(screen.getByText("Sign in to view Parts operations.")).toBeVisible();
    },
  );

  it("pins account+business identity, the unchanged read DTO, consumed signal and fresh-only options", async () => {
    const view = show();
    await ready();
    expect(state.load).toHaveBeenCalledTimes(1);
    expect(state.requests[0].data).toEqual({ businessId: businessA });
    expect(state.requests[0].signal).toBeInstanceOf(AbortSignal);
    expect(state.requests[0].signal?.aborted).toBe(false);
    const query = view.client.getQueryCache().find({ queryKey: queryKey(), exact: true });
    expect(query).toBeDefined();
    expect(query!.options).toMatchObject({
      staleTime: 0,
      gcTime: 0,
      refetchOnMount: "always",
      retry: false,
      structuralSharing: false,
    });
    expect(Reflect.get(query!.options, "placeholderData")).toBeUndefined();
    expect(view.client.getQueryData(["parts-operations", businessA])).toBeUndefined();
    expect(screen.getByText("PRIVATE-LOCATION-A")).toBeVisible();
    view.unmount();
    await waitFor(() => expect(view.client.getQueryCache().getAll()).toHaveLength(0));
  });

  it("masks inherited legacy/current caches and all private content until the current pending read completes", async () => {
    const pending = deferred();
    state.responses[responseKey(accountA, businessA)] = pending.promise;
    const client = newClient();
    client.setQueryData(["parts-operations", businessA], operations("LEGACY"));
    client.setQueryData(queryKey(), operations("SCOPED"));
    show(client);
    await waitFor(() => expect(state.load).toHaveBeenCalledTimes(1));
    noPrivate();
    await settle(() => pending.resolve(operations()));
    await ready();
    expect(screen.queryByText("PRIVATE-ORDER-LEGACY")).not.toBeInTheDocument();
    expect(screen.queryByText("PRIVATE-ORDER-SCOPED")).not.toBeInTheDocument();
  });

  it("shows the existing empty state only after a valid fresh empty response", async () => {
    state.responses[responseKey(accountA, businessA)] = {
      orders: [],
      returns: [],
      warranties: [],
      receivingExceptions: [],
      locations: [],
    };
    show();
    expect(await screen.findByText("No network orders yet")).toBeVisible();
    expect(screen.getByRole("button", { name: "Add location" })).toBeEnabled();
    expect(state.load).toHaveBeenCalledTimes(1);
  });

  it.each(["missing array", "blank case ID", "missing lines", "blank line ID"] as const)(
    "rejects a malformed %s response instead of rendering partial success",
    async (mode) => {
      const invalid: Record<string, unknown> = operations();
      if (mode === "missing array") invalid.warranties = undefined;
      if (mode === "blank case ID") invalid.returns = [{ ...operations().returns[0], id: "  " }];
      if (mode === "missing lines")
        invalid.orders = [{ ...operations().orders[0], parts_order_lines: null }];
      if (mode === "blank line ID")
        invalid.orders = [
          {
            ...operations().orders[0],
            parts_order_lines: [{ ...operations().orders[0].parts_order_lines[0], id: "  " }],
          },
        ];
      state.responses[responseKey(accountA, businessA)] = invalid;
      show();
      expect(await screen.findByText("Parts operations could not be loaded.")).toBeVisible();
      noPrivate();
      expect(screen.getByRole("button", { name: "Retry" })).toBeEnabled();
      expect(state.load).toHaveBeenCalledTimes(1);
    },
  );

  it("hides transport details and permits a current explicit retry without manufacturing empty data", async () => {
    state.responses[responseKey(accountA, businessA)] = Promise.reject(
      new Error("PRIVATE-READ-ERROR"),
    );
    show();
    await screen.findByText("Parts operations could not be loaded.");
    noPrivate();
    expect(screen.queryByText("PRIVATE-READ-ERROR")).not.toBeInTheDocument();
    expect(state.load).toHaveBeenCalledTimes(1);
    state.responses[responseKey(accountA, businessA)] = operations();
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    await ready();
    expect(state.load).toHaveBeenCalledTimes(2);
  });

  it("masks invalidated-idle and refetching rows, retiring the open draft before fresh settlement", async () => {
    const view = show();
    await ready();
    fireEvent.click(screen.getByRole("button", { name: "Add location" }));
    fireEvent.change(screen.getByPlaceholderText("MNL-01"), { target: { value: "SYN-DRAFT" } });
    const pending = deferred();
    state.responses[responseKey(accountA, businessA)] = pending.promise;
    act(() => {
      void view.client.invalidateQueries({
        queryKey: queryKey(),
        exact: true,
        refetchType: "none",
      });
    });
    noPrivate();
    expect(state.load).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    await waitFor(() => expect(state.load).toHaveBeenCalledTimes(2));
    noPrivate();
    await settle(() => pending.resolve(operations()));
    await ready();
    fireEvent.click(screen.getByRole("button", { name: "Add location" }));
    expect(screen.getByPlaceholderText("MNL-01")).toHaveValue("");
    expect(state.childWrite).not.toHaveBeenCalled();
  });

  it.each(["equivalent new data", "same data with new QueryState"] as const)(
    "destroys the content/draft epoch for %s instead of reviving retained form state",
    async (mode) => {
      const view = show();
      await ready();
      fireEvent.click(screen.getByRole("button", { name: "Add location" }));
      fireEvent.change(screen.getByPlaceholderText("MNL-01"), { target: { value: "SYN-DRAFT" } });
      const old = view.client.getQueryState(queryKey());
      const same = view.client.getQueryData<Operations>(queryKey());
      act(() => {
        if (mode === "equivalent new data") view.client.setQueryData(queryKey(), operations());
        else
          view.client
            .getQueryCache()
            .find({ queryKey: queryKey(), exact: true })!
            .setState({ data: same });
      });
      expect(view.client.getQueryState(queryKey())).not.toBe(old);
      await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
      await ready();
      fireEvent.click(screen.getByRole("button", { name: "Add location" }));
      expect(screen.getByPlaceholderText("MNL-01")).toHaveValue("");
      expect(state.load).toHaveBeenCalledTimes(1);
      expect(state.childWrite).not.toHaveBeenCalled();
    },
  );

  it.each(["account", "business", "loading", "signed-out", "unmount", "A-B-A"] as const)(
    "aborts pending old reads and rejects their late data across %s retirement",
    async (mode) => {
      const old = deferred();
      state.responses[responseKey(accountA, businessA)] = old.promise;
      const view = show();
      await waitFor(() => expect(state.load).toHaveBeenCalledTimes(1));
      const oldSignal = state.requests[0].signal;
      if (mode === "account" || mode === "A-B-A") state.account = accountB;
      if (mode === "business") state.business = businessB;
      if (mode === "loading") state.loading = true;
      if (mode === "signed-out") state.account = null;
      if (mode === "unmount") view.unmount();
      else view.rerender(view.view());
      if (mode === "account" || mode === "A-B-A") await ready("B");
      if (mode === "business") await ready("SHOP-B");
      if (mode === "A-B-A") {
        state.responses[responseKey(accountA, businessA)] = operations("FRESH-A");
        state.account = accountA;
        view.rerender(view.view());
        await ready("FRESH-A");
      }
      expect(oldSignal?.aborted).toBe(true);
      await settle(() => old.resolve(operations("OLD-A")));
      expect(screen.queryByText("PRIVATE-ORDER-OLD-A")).not.toBeInTheDocument();
      expect(screen.queryByText("PRIVATE-ORDER-A")).not.toBeInTheDocument();
      if (["loading", "signed-out", "unmount"].includes(mode)) noPrivate();
      expect(state.order).not.toHaveBeenCalled();
      expect(state.childWrite).not.toHaveBeenCalled();
    },
  );

  it("refuses a captured retry after its exact QueryState has been replaced", async () => {
    state.responses[responseKey(accountA, businessA)] = Promise.reject(
      new Error("PRIVATE-READ-ERROR"),
    );
    const view = show();
    await screen.findByText("Parts operations could not be loaded.");
    const retry = rawClick(screen.getByRole("button", { name: "Retry" }));
    act(() => {
      view.client.setQueryData(queryKey(), operations());
      retry();
    });
    await ready();
    expect(state.load).toHaveBeenCalledTimes(1);
    expect(state.error).not.toHaveBeenCalled();
  });

  it("synchronously refuses all four captured writers and dialog opening after an exact cache-state replacement", async () => {
    const view = show();
    await ready();
    const buttons = actions.map((action) => rawClick(writerButton(action)));
    const open = rawClick(screen.getByRole("button", { name: "Add location" }));
    act(() => {
      view.client.setQueryData(queryKey(), operations());
      for (const click of buttons) click();
      open();
    });
    for (const action of actions) expect(state[action.kind]).not.toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(state.success).not.toHaveBeenCalled();
    expect(state.error).not.toHaveBeenCalled();
  });
});

describe("Parts Operations four unchanged page action DTOs and client lifetimes", () => {
  it.each(actions)(
    "preserves $kind DTO, synchronous cross-writer single-flight and ordered scoped invalidation",
    async (action) => {
      const pending = deferred();
      state[action.kind].mockReturnValue(pending.promise);
      const view = show();
      await ready();
      const invalidate = vi.spyOn(view.client, "invalidateQueries");
      const button = writerButton(action);
      const click = rawClick(button);
      const other = actions.find((candidate) => candidate.kind !== action.kind)!;
      const otherClick = rawClick(writerButton(other));
      act(() => {
        click();
        click();
        otherClick();
      });
      expect(state[action.kind]).toHaveBeenCalledExactlyOnceWith({ data: action.data });
      expect(state[other.kind]).not.toHaveBeenCalled();
      expect(button).toBeDisabled();
      expect(state.success).not.toHaveBeenCalled();
      await settle(() => pending.resolve({}));
      await waitFor(() => expect(invalidate).toHaveBeenCalledTimes(3));
      expect(invalidate.mock.calls.map(([filters]) => filters)).toEqual([
        { queryKey: ["business-inventory", businessA] },
        { queryKey: ["network-stock"] },
        { queryKey: queryKey(), exact: true },
      ]);
      expect(state.success).toHaveBeenCalledTimes(1);
      expect(state.error).not.toHaveBeenCalled();
      expect(state.childWrite).not.toHaveBeenCalled();
    },
  );

  it.each(
    actions.flatMap((action) =>
      (["success", "error"] as const).map((outcome) => ({ action, outcome })),
    ),
  )(
    "suppresses retired $action.kind $outcome feedback, invalidation and old-flight settlement",
    async ({ action, outcome }) => {
      const old = deferred();
      state[action.kind].mockReturnValueOnce(old.promise);
      const view = show();
      await ready();
      fireEvent.click(writerButton(action));
      expect(state[action.kind]).toHaveBeenCalledExactlyOnceWith({ data: action.data });
      const invalidate = vi.spyOn(view.client, "invalidateQueries");
      let currentClick: (() => unknown) | undefined;
      if (action.kind === "order") {
        state.account = accountB;
        view.rerender(view.view());
        await ready("B");
        state.account = accountA;
        view.rerender(view.view());
        await ready();
        const fresh = deferred();
        state.order.mockReturnValueOnce(fresh.promise);
        currentClick = rawClick(writerButton(action));
        act(() => {
          currentClick?.();
        });
        expect(state.order).toHaveBeenCalledTimes(2);
      } else if (action.kind === "returned") {
        state.business = businessB;
        view.rerender(view.view());
        await ready("SHOP-B");
      } else if (action.kind === "warranty") {
        state.loading = true;
        view.rerender(view.view());
        noPrivate();
      } else {
        view.unmount();
        noPrivate();
      }
      await settle(() => {
        if (outcome === "success") old.resolve({});
        else old.reject(new Error("PRIVATE-LATE-WRITER-ERROR"));
      });
      expect(state.success).not.toHaveBeenCalled();
      expect(state.error).not.toHaveBeenCalled();
      expect(invalidate).not.toHaveBeenCalled();
      if (currentClick) {
        act(() => {
          currentClick?.();
        });
        expect(state.order).toHaveBeenCalledTimes(2);
      }
      expect(state.childWrite).not.toHaveBeenCalled();
    },
  );
});
