import React, { StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { NetworkPartOrderDialog } from "./network-part-order-dialog";
import type { NetworkStockRow } from "@/lib/network-stock.functions";
import type { PartsBusinessOption } from "@/lib/parts-network-operations.functions";

type ReadRequest = { signal?: AbortSignal };
type OrderData = {
  requesterBusinessId: string;
  supplierBusinessId: string;
  itemId: string;
  quantity: number;
  sourceLocationId: string | null;
  destinationLocationId: string | null;
  fulfillmentMethod: "pickup" | "delivery" | "courier" | "transfer";
  workOrderId: string | null;
  note: string | null;
};
type OrderResult = { order_number: string };
const state = vi.hoisted(() => ({
  userId: "" as string | null,
  loading: false,
  read: vi.fn<(options: ReadRequest) => Promise<PartsBusinessOption[]>>(),
  create: vi.fn<(options: { data: OrderData }) => Promise<OrderResult>>(),
  error: vi.fn(),
  success: vi.fn(),
}));
vi.mock("@/hooks/use-auth", () => ({
  useAuth: () => ({ user: state.userId ? { id: state.userId } : null, loading: state.loading }),
}));
vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock("@/lib/parts-network-operations.functions", () => ({
  listMyPartsBusinesses: state.read,
  createPartsNetworkOrder: state.create,
}));
vi.mock("sonner", () => ({ toast: { error: state.error, success: state.success } }));
vi.mock("@tanstack/react-router", () => ({
  Link: ({ to, children }: React.PropsWithChildren<{ to: string }>) => <a href={to}>{children}</a>,
}));
vi.mock("@/components/ui/dialog", async () => {
  const R = await import("react");
  const Context = R.createContext({ open: false, change: (_open: boolean) => {} });
  const Plain = ({ children }: React.PropsWithChildren) => <div>{children}</div>;
  return {
    Dialog: ({
      open,
      onOpenChange,
      children,
    }: React.PropsWithChildren<{ open: boolean; onOpenChange: (open: boolean) => void }>) => (
      <Context.Provider value={{ open, change: onOpenChange }}>{children}</Context.Provider>
    ),
    DialogContent: ({ children }: React.PropsWithChildren) => {
      const scope = R.useContext(Context);
      return scope.open ? (
        <section
          role="dialog"
          onKeyDown={(event) => {
            if (event.key === "Escape") scope.change(false);
          }}
        >
          {children}
        </section>
      ) : null;
    },
    DialogHeader: Plain,
    DialogFooter: Plain,
    DialogTitle: ({ children }: React.PropsWithChildren) => <h2>{children}</h2>,
    DialogDescription: ({ children }: React.PropsWithChildren) => <p>{children}</p>,
  };
});
vi.mock("@/components/ui/select", async () => {
  const R = await import("react");
  const Context = R.createContext({ value: "", change: (_value: string) => {}, disabled: false });
  return {
    Select: ({
      value = "",
      onValueChange,
      disabled = false,
      children,
    }: React.PropsWithChildren<{
      value?: string;
      onValueChange: (value: string) => void;
      disabled?: boolean;
    }>) => (
      <Context.Provider value={{ value, change: onValueChange, disabled }}>
        {children}
      </Context.Provider>
    ),
    SelectTrigger: ({
      children,
      "aria-label": label,
    }: React.PropsWithChildren<{ "aria-label"?: string }>) => {
      const scope = R.useContext(Context);
      return (
        <button
          type="button"
          role="combobox"
          aria-label={label}
          data-value={scope.value}
          disabled={scope.disabled}
        >
          {children}
        </button>
      );
    },
    SelectContent: ({ children }: React.PropsWithChildren) => <div>{children}</div>,
    SelectValue: () => null,
    SelectItem: ({
      value,
      disabled,
      children,
    }: React.PropsWithChildren<{ value: string; disabled?: boolean }>) => {
      const scope = R.useContext(Context);
      return (
        <button
          type="button"
          disabled={disabled || scope.disabled}
          onClick={() => scope.change(value)}
        >
          {children}
        </button>
      );
    },
  };
});

const accountA = "81000000-0000-4000-8000-000000000001";
const accountB = "81000000-0000-4000-8000-000000000002";
const supplierId = "82000000-0000-4000-8000-000000000001";
const requesterId = "82000000-0000-4000-8000-000000000002";
const requesterB = "82000000-0000-4000-8000-000000000003";
const itemA = "83000000-0000-4000-8000-000000000001";
const itemB = "83000000-0000-4000-8000-000000000002";
const sourceId = "84000000-0000-4000-8000-000000000001";
const destinationId = "84000000-0000-4000-8000-000000000002";
const destinationB = "84000000-0000-4000-8000-000000000003";
const workA = "85000000-0000-4000-8000-000000000001";
const workB = "85000000-0000-4000-8000-000000000002";
const notePlaceholder =
  "Work order, delivery window, contact person, or fitment confirmation needed";
const receivingLabel = "PRIVATE-RECEIVER-A — Synthetic province";
const destinationLabel = "PRIVATE-DESTINATION-A — Synthetic city";
const clients: QueryClient[] = [];
const created = vi.fn();
const closed = vi.fn();

function stock(overrides: Partial<NetworkStockRow> = {}): NetworkStockRow {
  return {
    id: itemA,
    business_id: supplierId,
    sku: "SYN-SKU",
    name: "Synthetic public part",
    category: "Parts",
    brand: "Synthetic brand",
    unit: "pc",
    qty_on_hand: 12,
    available_qty: 10,
    reserved_qty: 2,
    price: 125.5,
    catalog_part_id: null,
    manufacturer_part_number: "SYN-001",
    oem_part_number: null,
    catalog_manufacturer: null,
    catalog_part_number: null,
    item_condition: "new",
    lead_time_hours: 2,
    fulfillment_methods: ["pickup", "delivery", "courier"],
    warranty_months: 6,
    stock_location_id: sourceId,
    stock_location_name: "Public source location",
    updated_at: "2026-10-17T00:00:00.000Z",
    business_name: "Public synthetic supplier",
    business_slug: "synthetic-supplier",
    city: "Synthetic city",
    province: "Synthetic province",
    region: "Synthetic region",
    lat: null,
    lng: null,
    compatible_makes: null,
    compatible_models: null,
    year_min: null,
    year_max: null,
    fitment_profiles: [],
    ...overrides,
  };
}
function business(overrides: Partial<PartsBusinessOption> = {}): PartsBusinessOption {
  return {
    id: requesterId,
    name: "PRIVATE-RECEIVER-A",
    city: "Synthetic city",
    province: "Synthetic province",
    locations: [
      {
        id: destinationId,
        name: "PRIVATE-DESTINATION-A",
        code: "SYN-A",
        city: "Synthetic city",
        province: "Synthetic province",
      },
    ],
    ...overrides,
  };
}
function transferBusiness(): PartsBusinessOption {
  return business({
    id: supplierId,
    name: "PRIVATE-TRANSFER-BUSINESS",
    locations: [
      {
        id: sourceId,
        name: "PRIVATE-SOURCE",
        code: "SYN-SOURCE",
        city: "Synthetic city",
        province: null,
      },
      {
        id: destinationId,
        name: "PRIVATE-DESTINATION-A",
        code: "SYN-DEST",
        city: "Synthetic city",
        province: null,
      },
    ],
  });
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
type Props = React.ComponentProps<typeof NetworkPartOrderDialog>;
function show(initial: Partial<Props> = {}, client = newClient(), strict = false) {
  const defaults: Props = {
    row: stock(),
    workOrderId: workA,
    onClose: closed,
    onCreated: created,
    ...initial,
  };
  const view = (overrides: Partial<Props> = {}) => {
    const content = (
      <QueryClientProvider client={client}>
        <NetworkPartOrderDialog {...defaults} {...overrides} />
      </QueryClientProvider>
    );
    return strict ? <StrictMode>{content}</StrictMode> : content;
  };
  return { ...render(view()), view, client };
}
function currentKey(client: QueryClient) {
  const queries = client
    .getQueryCache()
    .getAll()
    .filter(
      (query) => query.queryKey[0] === "parts-order-businesses" && query.getObserversCount() > 0,
    );
  if (queries.length !== 1) throw new Error("Expected one current synthetic business read.");
  return queries[0].queryKey;
}
function form() {
  const result = screen.getByRole("spinbutton").closest("form");
  if (!result) throw new Error("Missing order form.");
  return result;
}
function rawHandler(control: HTMLElement, name: "onClick" | "onSubmit" | "onKeyDown") {
  const key = Object.getOwnPropertyNames(control).find((value) =>
    value.startsWith("__reactProps$"),
  );
  if (!key) throw new Error("Missing synthetic React handler.");
  const props: unknown = Reflect.get(control, key);
  if (!props || typeof props !== "object") throw new Error("Missing synthetic React handler.");
  const handler: unknown = Reflect.get(props, name);
  if (typeof handler !== "function") throw new Error("Missing synthetic React handler.");
  return () => handler({ preventDefault: () => {}, key: "Escape" });
}
function selected(label: string) {
  const parent = screen.getByText(label, { selector: "label" }).parentElement;
  const control = parent?.querySelector('[role="combobox"]');
  if (!control) throw new Error(`Missing synthetic select for ${label}.`);
  return control;
}
async function ready() {
  await screen.findByRole("button", { name: receivingLabel });
  await waitFor(() => expect(screen.getByRole("button", { name: "Submit order" })).toBeEnabled());
}
async function settle(work: () => void) {
  await act(async () => {
    work();
    await Promise.resolve();
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}
function noFeedback() {
  expect(state.error).not.toHaveBeenCalled();
  expect(state.success).not.toHaveBeenCalled();
  expect(created).not.toHaveBeenCalled();
  expect(closed).not.toHaveBeenCalled();
}

beforeEach(() => {
  state.userId = accountA;
  state.loading = false;
  state.read.mockReset().mockResolvedValue([business()]);
  state.create.mockReset().mockResolvedValue({ order_number: "SYN-ORDER-001" });
  state.error.mockReset();
  state.success.mockReset();
  created.mockReset();
  closed.mockReset();
});
afterEach(() => {
  cleanup();
  clients.splice(0).forEach((client) => client.clear());
  vi.restoreAllMocks();
});

// Actual component/React/QueryClient, with synthetic Auth, server functions,
// notifications and Dialog/Select DOM shells. No HTTP/JWT/RLS/native-role,
// stock/financial writer, cancellation, rollback, durable order or device proof.
describe("private network order dialog lifetimes", () => {
  it("preserves public sign-in/join links while excluding private reads and drafts", () => {
    state.userId = null;
    const view = show();
    expect(screen.getByRole("link", { name: "Sign in" })).toHaveAttribute("href", "/auth");
    expect(screen.getByRole("link", { name: "Join as an Associate" })).toHaveAttribute(
      "href",
      "/partners/parts/onboarding",
    );
    expect(screen.queryByRole("spinbutton")).not.toBeInTheDocument();
    expect(screen.queryByPlaceholderText(notePlaceholder)).not.toBeInTheDocument();
    expect(state.read).not.toHaveBeenCalled();
    view.rerender(view.view({ row: null }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("does not read or expose private content while Auth is loading, even with a retained user", () => {
    state.loading = true;
    show();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.queryByRole("spinbutton")).not.toBeInTheDocument();
    expect(screen.queryByText(receivingLabel)).not.toBeInTheDocument();
    expect(state.read).not.toHaveBeenCalled();
  });

  it("uses a user-prefixed source-scoped business key, consumed signal and fresh-only zero-retention options", async () => {
    const view = show();
    await ready();
    const key = currentKey(view.client);
    expect(key).toEqual(["parts-order-businesses", accountA, supplierId, itemA, sourceId, workA]);
    expect(state.read.mock.calls[0][0].signal).toBeInstanceOf(AbortSignal);
    const query = view.client.getQueryCache().find({ queryKey: key, exact: true });
    expect(query!.options).toMatchObject({
      staleTime: 0,
      gcTime: 0,
      refetchOnMount: "always",
      retry: false,
      structuralSharing: false,
    });
    expect(Reflect.get(query!.options, "placeholderData")).toBeUndefined();
    expect(view.client.getQueryData(["parts-order-businesses", accountA])).toBeUndefined();
    view.unmount();
    await waitFor(() => expect(view.client.getQueryCache().getAll()).toHaveLength(0));
  });

  it("retains the associate setup CTA for a fresh successful empty business list", async () => {
    state.read.mockResolvedValue([]);
    show();
    expect(
      await screen.findByRole("link", { name: "Set up an Associate business" }),
    ).toHaveAttribute("href", "/partners/parts/onboarding");
    expect(screen.queryByRole("spinbutton")).not.toBeInTheDocument();
    expect(state.create).not.toHaveBeenCalled();
  });

  it("masks both scoped seeded data and the previous user-only business bucket until a new read succeeds", async () => {
    const client = newClient();
    const prior = show({}, client);
    await ready();
    const key = currentKey(client);
    prior.unmount();
    await waitFor(() => expect(client.getQueryCache().getAll()).toHaveLength(0));
    client.setQueryData(key, [business({ name: "CACHED-PRIVATE-BUSINESS" })]);
    client.setQueryData(
      ["parts-order-businesses", accountA],
      [business({ name: "UNSCOPED-PRIVATE-BUSINESS" })],
    );
    const pending = deferred<PartsBusinessOption[]>();
    state.read.mockClear().mockReturnValue(pending.promise);
    show({}, client);
    expect(
      screen.queryByText(/CACHED-PRIVATE-BUSINESS|UNSCOPED-PRIVATE-BUSINESS/),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole("spinbutton")).not.toBeInTheDocument();
    expect(screen.queryByPlaceholderText(notePlaceholder)).not.toBeInTheDocument();
    await settle(() => pending.resolve([business()]));
    await ready();
    expect(state.read).toHaveBeenCalledTimes(1);
  });

  it.each([
    "account",
    "item",
    "supplier",
    "source-location",
    "work-order",
    "close",
    "auth-loading",
    "signout",
  ] as const)(
    "aborts the old private read and excludes its late result after %s changes",
    async (transition) => {
      const old = deferred<PartsBusinessOption[]>();
      const current = deferred<PartsBusinessOption[]>();
      state.read.mockReturnValueOnce(old.promise).mockReturnValue(current.promise);
      const view = show();
      const oldKey = currentKey(view.client);
      const signal = state.read.mock.calls[0][0].signal;
      const changes: Partial<Props> = {};
      if (transition === "account") state.userId = accountB;
      if (transition === "item") changes.row = stock({ id: itemB });
      if (transition === "supplier") changes.row = stock({ business_id: requesterB });
      if (transition === "source-location")
        changes.row = stock({ stock_location_id: destinationB });
      if (transition === "work-order") changes.workOrderId = workB;
      if (transition === "close") changes.row = null;
      if (transition === "auth-loading") state.loading = true;
      if (transition === "signout") state.userId = null;
      view.rerender(view.view(changes));
      expect(signal?.aborted).toBe(true);
      await settle(() => old.resolve([business({ name: "OLD-PRIVATE-BUSINESS" })]));
      expect(screen.queryByText(/OLD-PRIVATE-BUSINESS/)).not.toBeInTheDocument();
      expect(screen.queryByRole("spinbutton")).not.toBeInTheDocument();
      if (!["close", "auth-loading", "signout"].includes(transition)) {
        expect(currentKey(view.client)).not.toEqual(oldKey);
        await settle(() => current.resolve([business()]));
        await ready();
        expect(state.read).toHaveBeenCalledTimes(2);
      } else {
        expect(state.read).toHaveBeenCalledTimes(1);
      }
    },
  );

  it("requires a new A read across A-B-A and does not revive an older A response or draft", async () => {
    const oldA = deferred<PartsBusinessOption[]>();
    const oldB = deferred<PartsBusinessOption[]>();
    const freshA = deferred<PartsBusinessOption[]>();
    state.read
      .mockReturnValueOnce(oldA.promise)
      .mockReturnValueOnce(oldB.promise)
      .mockReturnValueOnce(freshA.promise);
    const view = show();
    state.userId = accountB;
    view.rerender(view.view());
    state.userId = accountA;
    view.rerender(view.view());
    await settle(() => {
      oldA.resolve([business({ name: "OLD-A-PRIVATE" })]);
      oldB.resolve([business({ name: "OLD-B-PRIVATE" })]);
    });
    expect(screen.queryByText(/OLD-A-PRIVATE|OLD-B-PRIVATE/)).not.toBeInTheDocument();
    expect(screen.queryByPlaceholderText(notePlaceholder)).not.toBeInTheDocument();
    await settle(() => freshA.resolve([business()]));
    await ready();
    expect(screen.getByPlaceholderText(notePlaceholder)).toHaveValue("");
    expect(state.read).toHaveBeenCalledTimes(3);
  });

  it("resets recipient, destination, quantity, fulfillment and note after invalidation instead of retaining a private draft", async () => {
    const view = show();
    await ready();
    fireEvent.click(screen.getByRole("button", { name: destinationLabel }));
    fireEvent.click(screen.getByRole("button", { name: "Courier" }));
    fireEvent.change(screen.getByRole("spinbutton"), { target: { value: "2.5" } });
    fireEvent.change(screen.getByPlaceholderText(notePlaceholder), {
      target: { value: "PRIVATE-DRAFT-NOTE" },
    });
    const submit = rawHandler(form(), "onSubmit");
    const clearBusiness = rawHandler(
      screen.getByRole("button", { name: "Choose your business" }),
      "onClick",
    );
    const key = currentKey(view.client);
    act(() => {
      void view.client.invalidateQueries({ queryKey: key, exact: true, refetchType: "none" });
      clearBusiness();
      submit();
    });
    expect(state.create).not.toHaveBeenCalled();
    noFeedback();
    expect(screen.queryByRole("spinbutton")).not.toBeInTheDocument();
    expect(screen.queryByPlaceholderText(notePlaceholder)).not.toBeInTheDocument();
    expect(screen.queryByText(receivingLabel)).not.toBeInTheDocument();
    const pending = deferred<PartsBusinessOption[]>();
    state.read.mockReturnValueOnce(pending.promise);
    fireEvent.click(screen.getByRole("button", { name: /Refresh/ }));
    expect(screen.queryByRole("spinbutton")).not.toBeInTheDocument();
    await settle(() => pending.resolve([business()]));
    await ready();
    act(() => {
      clearBusiness();
      submit();
    });
    expect(state.create).not.toHaveBeenCalled();
    expect(screen.getByRole("spinbutton")).toHaveValue(1);
    expect(screen.getByPlaceholderText(notePlaceholder)).toHaveValue("");
    expect(selected("Receiving business")).toHaveAttribute("data-value", requesterId);
    expect(selected("Receive into location (optional)")).toHaveAttribute("data-value", "__none__");
    expect(selected("Fulfillment")).toHaveAttribute("data-value", "pickup");
    noFeedback();
  });

  it("destroys the content draft while an explicit background refetch is pending", async () => {
    const view = show();
    await ready();
    fireEvent.change(screen.getByPlaceholderText(notePlaceholder), {
      target: { value: "PRIVATE-BACKGROUND-DRAFT" },
    });
    const pending = deferred<PartsBusinessOption[]>();
    state.read.mockReturnValueOnce(pending.promise);
    await settle(() => {
      void view.client.refetchQueries({ queryKey: currentKey(view.client), exact: true });
    });
    expect(screen.queryByPlaceholderText(notePlaceholder)).not.toBeInTheDocument();
    expect(screen.queryByRole("spinbutton")).not.toBeInTheDocument();
    await settle(() => pending.resolve([business()]));
    await ready();
    expect(screen.getByPlaceholderText(notePlaceholder)).toHaveValue("");
  });

  it("resets a populated draft on a source-row change, work-order change and close/reopen", async () => {
    const view = show();
    await ready();
    fireEvent.change(screen.getByPlaceholderText(notePlaceholder), {
      target: { value: "PRIVATE-OLD-SOURCE-DRAFT" },
    });
    view.rerender(view.view({ row: stock({ id: itemB }) }));
    await ready();
    expect(screen.getByPlaceholderText(notePlaceholder)).toHaveValue("");
    fireEvent.change(screen.getByPlaceholderText(notePlaceholder), {
      target: { value: "PRIVATE-OLD-WORK-DRAFT" },
    });
    view.rerender(view.view({ row: stock({ id: itemB }), workOrderId: workB }));
    await ready();
    expect(screen.getByPlaceholderText(notePlaceholder)).toHaveValue("");
    fireEvent.change(screen.getByPlaceholderText(notePlaceholder), {
      target: { value: "PRIVATE-CLOSED-DRAFT" },
    });
    view.rerender(view.view({ row: null, workOrderId: workB }));
    view.rerender(view.view({ row: stock({ id: itemB }), workOrderId: workB }));
    await ready();
    expect(screen.getByPlaceholderText(notePlaceholder)).toHaveValue("");
  });

  it("preserves the exact order DTO and numeric conversion without optimistic cache or callback changes", async () => {
    const pending = deferred<OrderResult>();
    state.create.mockReturnValueOnce(pending.promise);
    const view = show();
    await ready();
    fireEvent.click(screen.getByRole("button", { name: destinationLabel }));
    fireEvent.click(screen.getByRole("button", { name: "Courier" }));
    fireEvent.change(screen.getByRole("spinbutton"), { target: { value: "2.5" } });
    fireEvent.change(screen.getByPlaceholderText(notePlaceholder), {
      target: { value: "  Synthetic order note  " },
    });
    const writeCache = vi.spyOn(view.client, "setQueryData");
    const invalidate = vi.spyOn(view.client, "invalidateQueries");
    const submit = rawHandler(form(), "onSubmit");
    act(() => {
      submit();
      submit();
    });
    expect(state.create).toHaveBeenCalledExactlyOnceWith({
      data: {
        requesterBusinessId: requesterId,
        supplierBusinessId: supplierId,
        itemId: itemA,
        quantity: 2.5,
        sourceLocationId: sourceId,
        destinationLocationId: destinationId,
        fulfillmentMethod: "courier",
        workOrderId: workA,
        note: "  Synthetic order note  ",
      },
    });
    expect(screen.getByRole("button", { name: "Submitting…" })).toBeDisabled();
    expect(writeCache).not.toHaveBeenCalled();
    expect(invalidate).not.toHaveBeenCalled();
    noFeedback();
    await settle(() => pending.resolve({ order_number: "SYN-ORDER-001" }));
    await waitFor(() =>
      expect(created).toHaveBeenCalledExactlyOnceWith({ order_number: "SYN-ORDER-001" }),
    );
    expect(state.success).toHaveBeenCalledExactlyOnceWith("Order SYN-ORDER-001 submitted");
    expect(closed).toHaveBeenCalledTimes(1);
    expect(created.mock.invocationCallOrder[0]).toBeLessThan(
      state.success.mock.invocationCallOrder[0],
    );
    expect(state.success.mock.invocationCallOrder[0]).toBeLessThan(
      closed.mock.invocationCallOrder[0],
    );
  });

  it("preserves the transfer DTO while excluding the source location and requiring a destination", async () => {
    state.read.mockResolvedValue([transferBusiness()]);
    show({ workOrderId: null });
    await screen.findByRole("heading", { name: "Transfer stock" });
    const submit = screen.getByRole("button", { name: "Submit transfer" });
    expect(submit).toBeDisabled();
    expect(
      screen.queryByRole("button", { name: "PRIVATE-SOURCE — Synthetic city" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Business main location" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText("Fulfillment", { selector: "label" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: destinationLabel }));
    fireEvent.change(screen.getByRole("spinbutton"), { target: { value: "3" } });
    fireEvent.submit(form());
    await waitFor(() => expect(created).toHaveBeenCalledTimes(1));
    expect(state.create).toHaveBeenCalledExactlyOnceWith({
      data: {
        requesterBusinessId: supplierId,
        supplierBusinessId: supplierId,
        itemId: itemA,
        quantity: 3,
        sourceLocationId: sourceId,
        destinationLocationId: destinationId,
        fulfillmentMethod: "transfer",
        workOrderId: null,
        note: null,
      },
    });
    expect(state.success).toHaveBeenCalledExactlyOnceWith("Transfer SYN-ORDER-001 submitted");
  });

  it("does not dispatch a transfer with a missing source even when the disabled form handler is called directly", async () => {
    state.read.mockResolvedValue([transferBusiness()]);
    show({ row: stock({ stock_location_id: null }) });
    await screen.findByRole("heading", { name: "Transfer stock" });
    fireEvent.click(screen.getByRole("button", { name: destinationLabel }));
    expect(screen.getByRole("button", { name: "Submit transfer" })).toBeDisabled();
    act(() => {
      rawHandler(form(), "onSubmit")();
    });
    expect(state.create).not.toHaveBeenCalled();
    expect(created).not.toHaveBeenCalled();
    expect(closed).not.toHaveBeenCalled();
  });

  it("refuses a transfer source that is absent from the fresh active-location list despite a valid destination", async () => {
    const eligible = transferBusiness();
    state.read.mockResolvedValue([
      { ...eligible, locations: eligible.locations.filter((location) => location.id !== sourceId) },
    ]);
    show();
    await screen.findByRole("heading", { name: "Transfer stock" });
    fireEvent.click(screen.getByRole("button", { name: destinationLabel }));
    expect(screen.getByRole("button", { name: "Submit transfer" })).toBeDisabled();
    act(() => {
      rawHandler(form(), "onSubmit")();
    });
    expect(state.create).not.toHaveBeenCalled();
    expect(created).not.toHaveBeenCalled();
    expect(closed).not.toHaveBeenCalled();
  });

  it("shows a generic explicit-refresh read failure without private transport details or an empty-business claim", async () => {
    state.read.mockRejectedValueOnce(new Error("PRIVATE-READ-ERROR"));
    show();
    expect(await screen.findByRole("alert")).toHaveTextContent("Could not load your businesses.");
    expect(screen.queryByText("PRIVATE-READ-ERROR")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Set up an Associate business" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole("spinbutton")).not.toBeInTheDocument();
    expect(state.read).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: "Refresh businesses" }));
    await ready();
    expect(state.read).toHaveBeenCalledTimes(2);
  });

  it("remounts the private form for a new public source snapshot even when the business-read tuple is unchanged", async () => {
    const view = show();
    await ready();
    const key = currentKey(view.client);
    fireEvent.change(screen.getByPlaceholderText(notePlaceholder), {
      target: { value: "PRIVATE-OLD-PRICE-DRAFT" },
    });
    const pending = deferred<PartsBusinessOption[]>();
    state.read.mockReturnValueOnce(pending.promise);
    view.rerender(
      view.view({ row: stock({ price: 250, updated_at: "2026-10-17T01:00:00.000Z" }) }),
    );
    expect(currentKey(view.client)).toEqual(key);
    expect(screen.queryByPlaceholderText(notePlaceholder)).not.toBeInTheDocument();
    await settle(() => pending.resolve([business()]));
    await ready();
    expect(screen.getByPlaceholderText(notePlaceholder)).toHaveValue("");
    expect(screen.getByText("₱250")).toBeVisible();
    expect(state.read).toHaveBeenCalledTimes(2);
  });

  it("uses only current receiving businesses and clears the destination when the receiving business changes", async () => {
    state.read.mockResolvedValue([
      business(),
      business({
        id: requesterB,
        name: "PRIVATE-RECEIVER-B",
        locations: [
          {
            id: destinationB,
            name: "PRIVATE-DESTINATION-B",
            code: "SYN-B",
            city: null,
            province: null,
          },
        ],
      }),
    ]);
    show();
    await screen.findByRole("button", { name: receivingLabel });
    expect(screen.getByRole("button", { name: "Submit order" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: receivingLabel }));
    fireEvent.click(screen.getByRole("button", { name: destinationLabel }));
    fireEvent.click(screen.getByRole("button", { name: "Courier" }));
    fireEvent.change(screen.getByRole("spinbutton"), { target: { value: "4.5" } });
    fireEvent.change(screen.getByPlaceholderText(notePlaceholder), {
      target: { value: "PRIVATE-FIRST-RECIPIENT-NOTE" },
    });
    const oldLocation = rawHandler(
      screen.getByRole("button", { name: destinationLabel }),
      "onClick",
    );
    fireEvent.click(
      screen.getByRole("button", { name: "PRIVATE-RECEIVER-B — Synthetic province" }),
    );
    expect(screen.queryByRole("button", { name: destinationLabel })).not.toBeInTheDocument();
    expect(selected("Receive into location (optional)")).toHaveAttribute("data-value", "__none__");
    expect(screen.getByRole("spinbutton")).toHaveValue(1);
    expect(screen.getByPlaceholderText(notePlaceholder)).toHaveValue("");
    expect(selected("Fulfillment")).toHaveAttribute("data-value", "pickup");
    act(() => {
      oldLocation();
    });
    fireEvent.submit(form());
    expect(state.create).not.toHaveBeenCalled();
    expect(state.error).toHaveBeenCalledExactlyOnceWith(
      "Choose an available destination location for this order or transfer.",
    );
  });

  it.each([
    "account",
    "item",
    "work-order",
    "close",
    "auth-loading",
    "signout",
    "invalidation",
  ] as const)(
    "suppresses late order completion and cache invalidation after %s retires its private scope",
    async (transition) => {
      const pending = deferred<OrderResult>();
      state.create.mockReturnValueOnce(pending.promise);
      const view = show();
      await ready();
      fireEvent.submit(form());
      expect(state.create).toHaveBeenCalledTimes(1);
      const key = currentKey(view.client);
      if (transition === "account") state.userId = accountB;
      if (transition === "auth-loading") state.loading = true;
      if (transition === "signout") state.userId = null;
      if (transition === "invalidation")
        act(() => {
          void view.client.invalidateQueries({ queryKey: key, exact: true, refetchType: "none" });
        });
      else
        view.rerender(
          view.view(
            transition === "item"
              ? { row: stock({ id: itemB }) }
              : transition === "work-order"
                ? { workOrderId: workB }
                : transition === "close"
                  ? { row: null }
                  : {},
          ),
        );
      const invalidate = vi.spyOn(view.client, "invalidateQueries");
      await settle(() => pending.resolve({ order_number: "OLD-PRIVATE-ORDER" }));
      noFeedback();
      expect(invalidate).not.toHaveBeenCalled();
    },
  );

  it("does not notify or unlock the new A submission when an old A submission rejects after A-B-A", async () => {
    const old = deferred<OrderResult>();
    const current = deferred<OrderResult>();
    state.create.mockReturnValueOnce(old.promise).mockReturnValueOnce(current.promise);
    const view = show();
    await ready();
    const oldSubmit = rawHandler(form(), "onSubmit");
    fireEvent.submit(form());
    state.userId = accountB;
    view.rerender(view.view());
    state.userId = accountA;
    view.rerender(view.view());
    await ready();
    const currentSubmit = rawHandler(form(), "onSubmit");
    act(() => {
      oldSubmit();
      currentSubmit();
    });
    expect(state.create).toHaveBeenCalledTimes(2);
    await settle(() => old.reject(new Error("OLD-PRIVATE-ORDER-ERROR")));
    noFeedback();
    expect(screen.getByRole("button", { name: "Submitting…" })).toBeDisabled();
    act(() => {
      currentSubmit();
    });
    expect(state.create).toHaveBeenCalledTimes(2);
    await settle(() => current.resolve({ order_number: "SYN-CURRENT-ORDER" }));
    await waitFor(() =>
      expect(created).toHaveBeenCalledExactlyOnceWith({ order_number: "SYN-CURRENT-ORDER" }),
    );
    expect(state.success).toHaveBeenCalledExactlyOnceWith("Order SYN-CURRENT-ORDER submitted");
    expect(closed).toHaveBeenCalledTimes(1);
  });

  it("reports a generic current unknown outcome without private server error details or success callbacks", async () => {
    state.create.mockRejectedValueOnce(new Error("PRIVATE-COMMERCE-ERROR"));
    show();
    await ready();
    fireEvent.submit(form());
    await waitFor(() =>
      expect(state.error).toHaveBeenCalledExactlyOnceWith(
        "Could not confirm the order. Check order history before continuing.",
      ),
    );
    expect(screen.queryByText("PRIVATE-COMMERCE-ERROR")).not.toBeInTheDocument();
    expect(state.success).not.toHaveBeenCalled();
    expect(created).not.toHaveBeenCalled();
    expect(closed).not.toHaveBeenCalled();
    expect(state.create).toHaveBeenCalledTimes(1);
  });

  it.each(["unmount", "invalidate"] as const)(
    "rechecks scope after onCreated synchronously performs %s",
    async (effect) => {
      const pending = deferred<OrderResult>();
      state.create.mockReturnValueOnce(pending.promise);
      const view = show();
      await ready();
      const key = currentKey(view.client);
      created.mockImplementation(() => {
        if (effect === "unmount") view.unmount();
        else
          void view.client.invalidateQueries({ queryKey: key, exact: true, refetchType: "none" });
      });
      fireEvent.submit(form());
      await settle(() => pending.resolve({ order_number: "SYN-ACKNOWLEDGED" }));
      expect(created).toHaveBeenCalledExactlyOnceWith({ order_number: "SYN-ACKNOWLEDGED" });
      expect(state.success).not.toHaveBeenCalled();
      expect(state.error).not.toHaveBeenCalled();
      expect(closed).not.toHaveBeenCalled();
    },
  );

  it("suppresses a pending result when the current business cache identity changes before React commits", async () => {
    const pending = deferred<OrderResult>();
    state.create.mockReturnValueOnce(pending.promise);
    const view = show();
    await ready();
    const key = currentKey(view.client);
    fireEvent.submit(form());
    await settle(() => {
      view.client.setQueryData(key, [business({ name: "PRIVATE-REPLACEMENT-BUSINESS" })]);
      pending.resolve({ order_number: "OLD-BUSINESS-LIST-ORDER" });
    });
    noFeedback();
  });

  it("refuses captured stale cancel and frame-dismiss callbacks after invalidation", async () => {
    const view = show();
    await ready();
    const cancel = rawHandler(screen.getByRole("button", { name: "Cancel" }), "onClick");
    const dismiss = rawHandler(screen.getByRole("dialog"), "onKeyDown");
    act(() => {
      void view.client.invalidateQueries({
        queryKey: currentKey(view.client),
        exact: true,
        refetchType: "none",
      });
      cancel();
    });
    expect(closed).not.toHaveBeenCalled();
    act(() => {
      dismiss();
    });
    expect(closed).not.toHaveBeenCalled();
  });

  it("keeps current order creation available after StrictMode effect replay", async () => {
    show({}, newClient(), true);
    await ready();
    fireEvent.submit(form());
    await waitFor(() => expect(created).toHaveBeenCalledTimes(1));
    expect(state.create).toHaveBeenCalledTimes(1);
    expect(closed).toHaveBeenCalledTimes(1);
  });
});
