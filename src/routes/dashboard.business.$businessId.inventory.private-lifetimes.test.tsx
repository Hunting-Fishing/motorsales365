import type { ComponentType } from "react";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Route } from "./dashboard.business.$businessId.inventory";

const state = vi.hoisted(() => ({
  account: "account-a" as string | null,
  loading: false,
  business: "shop-a",
  inventory: vi.fn(),
  capability: vi.fn(),
  inquiries: vi.fn(),
  meta: vi.fn(),
  adjust: vi.fn(),
  remove: vi.fn(),
  link: vi.fn(),
  catalog: vi.fn(),
  update: vi.fn(),
  reserve: vi.fn(),
  release: vi.fn(),
  success: vi.fn(),
  error: vi.fn(),
  removeChannel: vi.fn(),
  channels: [] as { name: string; callbacks: (() => void)[] }[],
  metaSignals: [] as AbortSignal[],
}));
vi.mock("@/hooks/use-auth", () => ({
  useAuth: () => ({ user: state.account ? { id: state.account } : null, loading: state.loading }),
}));
vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: unknown) => ({ options }),
  useParams: () => ({ businessId: state.business }),
}));
vi.mock("@/lib/business-inventory.functions", () => ({
  listBusinessInventory: state.inventory,
  getCanonicalLinkCapability: state.capability,
  adjustBusinessInventory: state.adjust,
  deleteBusinessInventoryItem: state.remove,
  linkBusinessInventoryCanonicalPart: state.link,
}));
vi.mock("@/lib/parts-network-operations.functions", () => ({
  getCanonicalCatalogMatches: state.catalog,
}));
vi.mock("@/lib/network-stock.functions", () => ({
  listShopInquiries: state.inquiries,
  updateNetworkInquiryStatus: state.update,
  reserveNetworkInquiry: state.reserve,
  releaseNetworkInquiry: state.release,
  NETWORK_INQUIRY_STATUSES: ["pending", "accepted", "rejected", "fulfilled", "closed"],
}));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: () => {
      const builder = {
        select: () => builder,
        eq: () => builder,
        abortSignal: (signal: AbortSignal) => {
          state.metaSignals.push(signal);
          return builder;
        },
        maybeSingle: () => state.meta(),
      };
      return builder;
    },
    channel: (name: string) => {
      const record = { name, callbacks: [] as (() => void)[] };
      state.channels.push(record);
      const channel = {
        on: (_kind: unknown, _filter: unknown, callback: () => void) => {
          record.callbacks.push(callback);
          return channel;
        },
        subscribe: () => channel,
      };
      return channel;
    },
    removeChannel: state.removeChannel,
  },
}));
vi.mock("sonner", () => ({ toast: { success: state.success, error: state.error } }));
// Children have separate real-component suites. Here expose the private props
// handed to the editor so parent lifetime and stale-dialog boundaries are direct.
vi.mock("@/components/parts/network-exposure-card", () => ({
  NetworkExposureCard: () => <div>Exposure child</div>,
}));
vi.mock("@/components/business/inventory-item-form", () => ({
  InventoryItemFormDialog: (props: { open: boolean; editing: any; onSaved: () => void }) =>
    props.open ? (
      <div role="dialog" aria-label="Inventory editor">
        {props.editing?.supplier}
        <span>{props.editing?.cost}</span>
        <button onClick={props.onSaved}>Synthetic saved callback</button>
      </div>
    ) : null,
}));

const Page = Route.options.component as ComponentType;
const clients: QueryClient[] = [];
const item = () => ({
  id: "item-a",
  name: "Private part A",
  sku: "SKU-A",
  qty_on_hand: 10,
  unit: "pc",
  cost: 120,
  supplier: "PRIVATE-SUPPLIER-A",
  business_part_cross_references: [],
});
const inquiry = () => ({
  id: "request-a",
  part_name: "Private request A",
  contact_name: "Synthetic A",
  contact_email: "synthetic-a@example.invalid",
  quantity: 2,
  status: "pending",
  response_note: "PRIVATE-NOTE-A",
});
const key = (prefix = "business-inventory", account = "account-a", business = "shop-a") => [
  prefix,
  business,
  account,
];
function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}
function show(
  client = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity, gcTime: Infinity, retry: 3 } },
  }),
) {
  clients.push(client);
  const view = () => (
    <QueryClientProvider client={client}>
      <Page />
    </QueryClientProvider>
  );
  return { ...render(view()), client, view };
}
async function settle(work: () => void) {
  await act(async () => {
    work();
    await Promise.resolve();
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}
function capturedClick(control: HTMLElement) {
  const field = Object.getOwnPropertyNames(control).find((name) =>
    name.startsWith("__reactProps$"),
  );
  if (!field) throw new Error("Missing source click.");
  const props = Reflect.get(control, field);
  return () => props.onClick({});
}
async function ready() {
  await screen.findByText("Private part A");
}
function noPrivate() {
  expect(screen.queryByText("Private part A")).not.toBeInTheDocument();
  expect(screen.queryByText("Private request A")).not.toBeInTheDocument();
  expect(screen.queryByText("PRIVATE-SUPPLIER-A")).not.toBeInTheDocument();
  expect(screen.queryByRole("dialog", { name: "Inventory editor" })).not.toBeInTheDocument();
}
beforeEach(() => {
  state.account = "account-a";
  state.business = "shop-a";
  state.loading = false;
  for (const value of [
    state.inventory,
    state.capability,
    state.inquiries,
    state.meta,
    state.adjust,
    state.remove,
    state.link,
    state.catalog,
    state.update,
    state.reserve,
    state.release,
    state.success,
    state.error,
    state.removeChannel,
  ])
    value.mockReset();
  state.inventory.mockResolvedValue([item()]);
  state.capability.mockResolvedValue({ canManage: true, allowed: true });
  state.inquiries.mockResolvedValue([inquiry()]);
  state.meta.mockResolvedValue({ data: { type_slug: "parts" }, error: null });
  state.catalog.mockResolvedValue([]);
  state.adjust.mockResolvedValue(undefined);
  state.remove.mockResolvedValue(undefined);
  state.link.mockResolvedValue(undefined);
  state.update.mockResolvedValue(undefined);
  state.reserve.mockResolvedValue(undefined);
  state.release.mockResolvedValue(undefined);
  state.channels.length = 0;
  state.metaSignals.length = 0;
});
afterEach(() => {
  cleanup();
  clients.splice(0).forEach((client) => client.clear());
  vi.restoreAllMocks();
});

// Real React and QueryClient. Auth, readers/writers, realtime and child handoff
// are synthetic; no API/native authority, stock mutation or device proof.
describe("Parts inventory account and read lifetimes", () => {
  it("uses scoped fresh-only queries and consumed signals despite hostile cache defaults", async () => {
    const { client } = show();
    await ready();
    for (const prefix of [
      "business-inventory",
      "business-canonical-link-capability",
      "business-kind",
      "business-network-inquiries",
    ]) {
      const query = client.getQueryCache().find({ queryKey: key(prefix), exact: true });
      expect(query?.options).toMatchObject({
        staleTime: 0,
        gcTime: 0,
        retry: false,
        refetchOnMount: "always",
        structuralSharing: false,
      });
      expect(Reflect.get(query!.options, "placeholderData")).toBeUndefined();
    }
    for (const fn of [state.inventory, state.capability, state.inquiries])
      expect(fn.mock.calls[0][0]).toMatchObject({
        data: { businessId: "shop-a" },
        signal: expect.any(AbortSignal),
      });
    expect(state.metaSignals[0]).toBeInstanceOf(AbortSignal);
    expect(state.channels[0].name).toBe("inv-shop-a-account-a");
  });
  it.each([
    [null, false],
    [null, true],
    ["account-a", true],
  ] as const)("does not read during signed-out/loading scope %s/%s", (account, loading) => {
    state.account = account;
    state.loading = loading;
    const rendered = show();
    expect(rendered.container).toBeEmptyDOMElement();
    expect(state.inventory).not.toHaveBeenCalled();
    expect(state.meta).not.toHaveBeenCalled();
    expect(state.channels).toHaveLength(0);
  });
  it("masks unscoped and scoped caches until every current mount read has completed", async () => {
    const pending = deferred<any[]>();
    state.inventory.mockReturnValueOnce(pending.promise);
    const client = new QueryClient();
    client.setQueryData(["business-inventory", "shop-a"], [item()]);
    client.setQueryData(key(), [item()]);
    const rendered = show(client);
    noPrivate();
    await settle(() => pending.resolve([item()]));
    await ready();
    fireEvent.click(screen.getByRole("button", { name: "Edit Private part A" }));
    expect(screen.getByText("PRIVATE-SUPPLIER-A")).toBeVisible();
    rendered.unmount();
  });
  it("tears down editor, inquiry notes and search on an account change", async () => {
    const rendered = show();
    await ready();
    fireEvent.click(screen.getByRole("button", { name: "Edit Private part A" }));
    const pending = deferred<any[]>();
    state.inventory.mockReturnValueOnce(pending.promise);
    state.account = "account-b";
    rendered.rerender(rendered.view());
    noPrivate();
    await settle(() =>
      pending.resolve([{ ...item(), name: "B member part", cost: undefined, supplier: undefined }]),
    );
    await screen.findByText("B member part");
    expect(screen.queryByRole("dialog", { name: "Inventory editor" })).not.toBeInTheDocument();
    expect(screen.queryByText("PRIVATE-SUPPLIER-A")).not.toBeInTheDocument();
    expect(state.inventory.mock.calls[1][0].data).toEqual({ businessId: "shop-a" });
  });
  it("tears down editor and aborts abandoned reads when the business changes", async () => {
    const old = deferred<any[]>();
    state.inventory.mockReturnValueOnce(old.promise);
    const rendered = show();
    await waitFor(() => expect(state.inventory).toHaveBeenCalledTimes(1));
    const signal = state.inventory.mock.calls[0][0].signal;
    state.business = "shop-b";
    rendered.rerender(rendered.view());
    expect(signal.aborted).toBe(true);
    await ready();
    await settle(() => old.resolve([{ ...item(), name: "ABANDONED" }]));
    expect(screen.queryByText("ABANDONED")).not.toBeInTheDocument();
    expect(state.removeChannel).toHaveBeenCalled();
    expect(state.inventory.mock.calls[1][0].data).toEqual({ businessId: "shop-b" });
  });
  it.each(["inventory", "capability", "inquiries", "meta"] as const)(
    "masks all private content on %s failure, uses generic retryable feedback",
    async (read) => {
      state[read].mockRejectedValueOnce(new Error("PRIVATE DATABASE DETAIL"));
      show();
      await screen.findByRole("alert");
      noPrivate();
      expect(screen.queryByText(/PRIVATE DATABASE DETAIL/)).not.toBeInTheDocument();
      fireEvent.click(screen.getByRole("button", { name: "Refresh inventory" }));
      await ready();
    },
  );
  it("destroys editor and note edits on invalidated-idle reads and does not revive them after refresh", async () => {
    const rendered = show();
    await ready();
    fireEvent.click(screen.getByRole("button", { name: "Edit Private part A" }));
    fireEvent.change(
      screen.getByPlaceholderText("Short note to the customer (reason, callback time…)"),
      { target: { value: "UNSAVED-NOTE" } },
    );
    await settle(() => {
      void rendered.client.invalidateQueries({ queryKey: key(), exact: true, refetchType: "none" });
    });
    noPrivate();
    fireEvent.click(screen.getByRole("button", { name: "Refresh inventory" }));
    await ready();
    expect(screen.queryByRole("dialog", { name: "Inventory editor" })).not.toBeInTheDocument();
    expect(
      screen.getByPlaceholderText("Short note to the customer (reason, callback time…)"),
    ).toHaveValue("PRIVATE-NOTE-A");
  });
  it("rejects a rendered adjustment handler synchronously after invalidation before React commits", async () => {
    const rendered = show();
    await ready();
    const click = capturedClick(screen.getByRole("button", { name: "Increase" }));
    await act(async () => {
      void rendered.client.invalidateQueries({ queryKey: key(), exact: true, refetchType: "none" });
      click();
    });
    expect(state.adjust).not.toHaveBeenCalled();
  });
  it("rechecks the deletion witness after confirmation", async () => {
    const rendered = show();
    await ready();
    vi.spyOn(window, "confirm").mockImplementation(() => {
      void rendered.client.invalidateQueries({ queryKey: key(), exact: true, refetchType: "none" });
      return true;
    });
    fireEvent.click(screen.getByRole("button", { name: "Delete Private part A" }));
    expect(state.remove).not.toHaveBeenCalled();
  });
  it("preserves member adjustment role split and exact original DTO with single-flight", async () => {
    state.capability.mockResolvedValue({ canManage: false, allowed: false });
    const pending = deferred<void>();
    state.adjust.mockReturnValueOnce(pending.promise);
    show();
    await ready();
    expect(screen.queryByRole("button", { name: "Edit Private part A" })).not.toBeInTheDocument();
    const increase = screen.getByRole("button", { name: "Increase" });
    fireEvent.click(increase);
    fireEvent.click(increase);
    expect(state.adjust).toHaveBeenCalledTimes(1);
    expect(state.adjust).toHaveBeenCalledWith({
      data: { itemId: "item-a", businessId: "shop-a", delta: 1, reason: "Restock" },
    });
    await settle(() => pending.resolve());
  });
  it("ignores a late old adjustment failure across A-B-A without a new-scope notification", async () => {
    const pending = deferred<void>();
    state.adjust.mockReturnValueOnce(pending.promise);
    const rendered = show();
    await ready();
    fireEvent.click(screen.getByRole("button", { name: "Increase" }));
    state.account = "account-b";
    rendered.rerender(rendered.view());
    await ready();
    state.account = "account-a";
    rendered.rerender(rendered.view());
    await ready();
    await settle(() => pending.reject(new Error("PRIVATE FAILURE")));
    expect(state.error).not.toHaveBeenCalled();
  });
  it("ignores old realtime callbacks after account teardown", async () => {
    const rendered = show();
    await ready();
    const oldCallback = state.channels[0].callbacks[0];
    state.account = "account-b";
    rendered.rerender(rendered.view());
    await ready();
    const invalidation = vi.spyOn(rendered.client, "invalidateQueries");
    oldCallback();
    expect(invalidation).not.toHaveBeenCalled();
  });
  it("masks stale catalogue results and preserves link DTO after a fresh choice", async () => {
    const pending = deferred<any[]>();
    state.catalog.mockReturnValueOnce(pending.promise);
    const rendered = show();
    await ready();
    fireEvent.click(
      screen.getByRole("button", { name: "Link Private part A to canonical catalogue" }),
    );
    expect(screen.getByText("Searching approved catalogue…")).toBeVisible();
    await settle(() => pending.resolve([{ id: "catalog-a", title: "Fresh approved part" }]));
    fireEvent.click(await screen.findByRole("button", { name: "Fresh approved part" }));
    expect(state.catalog.mock.calls[0][0]).toMatchObject({
      data: { query: "SKU-A", limit: 20 },
      signal: expect.any(AbortSignal),
    });
    expect(
      rendered.client.getQueryState(["canonical-link-search", "shop-a", "account-a", "SKU-A"]),
    ).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: "Save catalogue link" }));
    await waitFor(() =>
      expect(state.link).toHaveBeenCalledWith({
        data: { businessId: "shop-a", itemId: "item-a", catalogPartId: "catalog-a" },
      }),
    );
  });
  it("rejects old inquiry handlers after invalidation and preserves current status DTO", async () => {
    const rendered = show();
    await ready();
    const click = capturedClick(screen.getByRole("button", { name: "rejected" }));
    await act(async () => {
      void rendered.client.invalidateQueries({
        queryKey: key("business-network-inquiries"),
        exact: true,
        refetchType: "none",
      });
      click();
    });
    expect(state.update).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Refresh inventory" }));
    await ready();
    fireEvent.click(screen.getByRole("button", { name: "rejected" }));
    await waitFor(() =>
      expect(state.update).toHaveBeenCalledWith({
        data: { id: "request-a", businessId: "shop-a", status: "rejected", note: "PRIVATE-NOTE-A" },
      }),
    );
  });
  it("silences a stale fulfillment validation callback after Auth teardown", async () => {
    const rendered = show();
    await ready();
    fireEvent.click(screen.getByRole("button", { name: "fulfilled" }));
    fireEvent.change(screen.getByPlaceholderText("e.g. 1250"), { target: { value: "-1" } });
    const click = capturedClick(screen.getByRole("button", { name: "Mark fulfilled" }));
    state.loading = true;
    rendered.rerender(rendered.view());
    await settle(click);
    expect(state.error).not.toHaveBeenCalled();
    expect(state.update).not.toHaveBeenCalled();
  });

  it("suppresses old inquiry success and invalidation after an account switch", async () => {
    const pending = deferred<void>();
    state.update.mockReturnValueOnce(pending.promise);
    const rendered = show();
    await ready();
    fireEvent.click(screen.getByRole("button", { name: "rejected" }));
    state.account = "account-b";
    rendered.rerender(rendered.view());
    await ready();
    const invalidate = vi.spyOn(rendered.client, "invalidateQueries");
    await settle(() => pending.resolve());
    expect(state.success).not.toHaveBeenCalled();
    expect(invalidate).not.toHaveBeenCalled();
  });
});
