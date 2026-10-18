import React, { StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { InventoryItemFormDialog } from "./inventory-item-form";

type LocationRequest = { data: { businessId: string }; signal?: AbortSignal };
type CatalogRequest = { data: { query: string; limit: number }; signal?: AbortSignal };
type SaveRequest = { data: Record<string, unknown> };
type Location = { id: string; name: string; city: string; active: boolean };
type CatalogMatch = {
  id: string;
  manufacturer: string;
  manufacturer_part_number: string;
  title: string;
  match_reason: string;
  alternate_numbers: { number: string }[];
};
const state = vi.hoisted(() => ({
  userId: "" as string | null,
  loading: false,
  locations: vi.fn<(options: LocationRequest) => Promise<Location[]>>(),
  catalog: vi.fn<(options: CatalogRequest) => Promise<CatalogMatch[]>>(),
  save: vi.fn<(options: SaveRequest) => Promise<unknown>>(),
  toastError: vi.fn(),
  toastSuccess: vi.fn(),
  planLimit: vi.fn(),
}));
vi.mock("@/hooks/use-auth", () => ({
  useAuth: () => ({ user: state.userId ? { id: state.userId } : null, loading: state.loading }),
}));
vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock("@/lib/business-inventory.functions", () => ({ upsertBusinessInventoryItem: state.save }));
vi.mock("@/lib/parts-network-operations.functions", () => ({
  getCanonicalCatalogMatches: state.catalog,
  listBusinessPartsLocations: state.locations,
}));
vi.mock("sonner", () => ({ toast: { error: state.toastError, success: state.toastSuccess } }));
vi.mock("@/lib/plan-limit-toast", () => ({ handlePlanLimitResult: state.planLimit }));
vi.mock("@/components/ui/dialog", async () => {
  const R = await import("react");
  const Context = R.createContext(false);
  return {
    Dialog: ({ open, children }: React.PropsWithChildren<{ open: boolean }>) => (
      <Context.Provider value={open}>{children}</Context.Provider>
    ),
    DialogContent: ({ children }: React.PropsWithChildren) =>
      R.useContext(Context) ? <section role="dialog">{children}</section> : null,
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
    SelectValue: () => null,
    SelectContent: ({ children }: React.PropsWithChildren) => <div>{children}</div>,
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

const accountA = "71000000-0000-4000-8000-000000000001";
const accountB = "71000000-0000-4000-8000-000000000002";
const businessA = "72000000-0000-4000-8000-000000000001";
const businessB = "72000000-0000-4000-8000-000000000002";
const itemA = "73000000-0000-4000-8000-000000000001";
const itemB = "73000000-0000-4000-8000-000000000002";
const locationA = "74000000-0000-4000-8000-000000000001";
const catalogA = "75000000-0000-4000-8000-000000000001";
const catalogLabel = "Synthetic maker · SYN-001 · PRIVATE-CATALOG-A";
const locationLabel = "PRIVATE-LOCATION-A — Synthetic city";
const clients: QueryClient[] = [];
const saved = vi.fn();
const changed = vi.fn();

function item(overrides: Record<string, unknown> = {}) {
  return {
    id: itemA,
    name: "PRIVATE-ITEM-A",
    sku: "SYN-SKU",
    main_category: "Parts",
    category: "Synthetic category",
    manufacturer_part_number: "SYN-001",
    manufacturer: "Synthetic maker",
    supplier: "PRIVATE-SUPPLIER-A",
    brand: "Synthetic brand",
    cost: 120,
    price: 45,
    markup_percentage: 10,
    qty_on_hand: 4,
    ...overrides,
  };
}
function location(name = "PRIVATE-LOCATION-A"): Location {
  return { id: locationA, name, city: "Synthetic city", active: true };
}
function catalog(title = "PRIVATE-CATALOG-A"): CatalogMatch {
  return {
    id: catalogA,
    title,
    manufacturer: "Synthetic maker",
    manufacturer_part_number: "SYN-001",
    match_reason: "Synthetic reviewed number",
    alternate_numbers: [{ number: "SYN-ALT" }],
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
function locationKey(business = businessA, account = accountA) {
  return ["business-parts-locations", business, account];
}
function catalogKey(business = businessA, account = accountA, name = "PRIVATE-ITEM-A") {
  return ["inventory-canonical-match", business, account, "SYN-001", name];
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
type Props = React.ComponentProps<typeof InventoryItemFormDialog>;
function show(initial: Partial<Props> = {}, client = newClient(), strict = false) {
  const defaults: Props = {
    open: true,
    businessId: businessA,
    editing: item(),
    onSaved: saved,
    onOpenChange: changed,
    ...initial,
  };
  const view = (overrides: Partial<Props> = {}) => {
    const content = (
      <QueryClientProvider client={client}>
        <InventoryItemFormDialog {...defaults} {...overrides} />
      </QueryClientProvider>
    );
    return strict ? <StrictMode>{content}</StrictMode> : content;
  };
  return { ...render(view()), view, client };
}
function rawClick(control: HTMLElement) {
  const key = Object.getOwnPropertyNames(control).find((name) => name.startsWith("__reactProps$"));
  if (!key) throw new Error("Missing synthetic React handler.");
  const props: unknown = Reflect.get(control, key);
  if (
    !props ||
    typeof props !== "object" ||
    !("onClick" in props) ||
    typeof props.onClick !== "function"
  )
    throw new Error("Missing synthetic React handler.");
  const handler = props.onClick;
  return () => handler({});
}
async function settle(work: () => void) {
  await act(async () => {
    work();
    await Promise.resolve();
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}
async function readyCatalog() {
  return screen.findByRole("button", { name: catalogLabel });
}
function assertNoFeedback() {
  expect(state.toastError).not.toHaveBeenCalled();
  expect(state.toastSuccess).not.toHaveBeenCalled();
  expect(state.planLimit).not.toHaveBeenCalled();
  expect(saved).not.toHaveBeenCalled();
  expect(changed).not.toHaveBeenCalled();
}

beforeEach(() => {
  state.userId = accountA;
  state.loading = false;
  state.locations.mockReset().mockResolvedValue([location()]);
  state.catalog.mockReset().mockResolvedValue([catalog()]);
  state.save.mockReset().mockResolvedValue({ id: itemA });
  state.toastError.mockReset();
  state.toastSuccess.mockReset();
  state.planLimit.mockReset().mockReturnValue(false);
  saved.mockReset();
  changed.mockReset();
});
afterEach(() => {
  cleanup();
  clients.splice(0).forEach((client) => client.clear());
  vi.restoreAllMocks();
});

// Actual editor, React and QueryClient; only Auth, server functions, notifications
// and Dialog/Select DOM shells are synthetic. No API/RLS, stock-write authority,
// financial outcome, server cancellation, rollback or browser portal proof.
describe("private inventory editor lifetimes", () => {
  it("does not mount private fields or read while closed, signed out, or Auth is loading", () => {
    for (const [userId, loading, open] of [
      [null, false, true],
      [accountA, true, true],
      [accountA, false, false],
    ] as const) {
      state.userId = userId;
      state.loading = loading;
      const view = show({ open });
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(screen.queryByDisplayValue("PRIVATE-SUPPLIER-A")).not.toBeInTheDocument();
      view.unmount();
    }
    expect(state.locations).not.toHaveBeenCalled();
    expect(state.catalog).not.toHaveBeenCalled();
    expect(state.save).not.toHaveBeenCalled();
  });

  it("uses account/business lookup keys, consumed signals and fresh-only zero-retention options", async () => {
    const { client, unmount } = show();
    await readyCatalog();
    fireEvent.click(screen.getByRole("button", { name: "Inventory" }));
    await screen.findByRole("button", { name: locationLabel });
    expect(state.locations.mock.calls[0][0].data).toEqual({ businessId: businessA });
    expect(state.catalog.mock.calls[0][0].data).toEqual({ query: "SYN-001", limit: 12 });
    expect(state.locations.mock.calls[0][0].signal).toBeInstanceOf(AbortSignal);
    expect(state.catalog.mock.calls[0][0].signal).toBeInstanceOf(AbortSignal);
    for (const key of [locationKey(), catalogKey()]) {
      const query = client.getQueryCache().find({ queryKey: key, exact: true });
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
    expect(client.getQueryData(["business-parts-locations", businessA])).toBeUndefined();
    expect(
      client.getQueryData(["inventory-canonical-match", businessA, "SYN-001", "PRIVATE-ITEM-A"]),
    ).toBeUndefined();
    unmount();
    await waitFor(() => expect(client.getQueryCache().getAll()).toHaveLength(0));
  });

  it("masks scoped cached and old unscoped lookup rows until each fresh read resolves", async () => {
    const locations = deferred<Location[]>();
    const matches = deferred<CatalogMatch[]>();
    state.locations.mockReturnValue(locations.promise);
    state.catalog.mockReturnValue(matches.promise);
    const client = newClient();
    client.setQueryData(locationKey(), [location("CACHED-PRIVATE-LOCATION")]);
    client.setQueryData(catalogKey(), [catalog("CACHED-PRIVATE-CATALOG")]);
    client.setQueryData(
      ["business-parts-locations", businessA],
      [location("UNSCOPED-PRIVATE-LOCATION")],
    );
    client.setQueryData(
      ["inventory-canonical-match", businessA, "SYN-001", "PRIVATE-ITEM-A"],
      [catalog("UNSCOPED-PRIVATE-CATALOG")],
    );
    show({}, client);
    expect(
      screen.queryByText(/CACHED-PRIVATE-CATALOG|UNSCOPED-PRIVATE-CATALOG/),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Canonical catalogue match" })).toBeDisabled();
    await settle(() => matches.resolve([catalog()]));
    await readyCatalog();
    fireEvent.click(screen.getByRole("button", { name: "Inventory" }));
    expect(
      screen.queryByText(/CACHED-PRIVATE-LOCATION|UNSCOPED-PRIVATE-LOCATION/),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Network location" })).toBeDisabled();
    await settle(() => locations.resolve([location()]));
    expect(await screen.findByRole("button", { name: locationLabel })).toBeEnabled();
  });

  it("resets the draft and aborts old lookups across account A-B-A without reviving late A rows", async () => {
    const oldLocations = deferred<Location[]>();
    const oldCatalog = deferred<CatalogMatch[]>();
    const nextLocations = deferred<Location[]>();
    const nextCatalog = deferred<CatalogMatch[]>();
    const freshLocations = deferred<Location[]>();
    const freshCatalog = deferred<CatalogMatch[]>();
    state.locations
      .mockReturnValueOnce(oldLocations.promise)
      .mockReturnValueOnce(nextLocations.promise)
      .mockReturnValueOnce(freshLocations.promise);
    state.catalog
      .mockReturnValueOnce(oldCatalog.promise)
      .mockReturnValueOnce(nextCatalog.promise)
      .mockReturnValueOnce(freshCatalog.promise);
    const view = show();
    fireEvent.change(screen.getByPlaceholderText("Enter supplier name"), {
      target: { value: "PRIVATE-DRAFT-A" },
    });
    state.userId = accountB;
    view.rerender(
      view.view({
        editing: item({ id: itemB, name: "PRIVATE-ITEM-B", supplier: "PRIVATE-SUPPLIER-B" }),
      }),
    );
    expect(screen.queryByDisplayValue("PRIVATE-DRAFT-A")).not.toBeInTheDocument();
    expect(screen.getByDisplayValue("PRIVATE-SUPPLIER-B")).toBeVisible();
    expect(state.locations.mock.calls[0][0].signal?.aborted).toBe(true);
    expect(state.catalog.mock.calls[0][0].signal?.aborted).toBe(true);
    state.userId = accountA;
    view.rerender(view.view());
    expect(screen.getByDisplayValue("PRIVATE-SUPPLIER-A")).toBeVisible();
    await settle(() => {
      oldLocations.resolve([location("OLD-A-LOCATION")]);
      oldCatalog.resolve([catalog("OLD-A-CATALOG")]);
      nextLocations.resolve([location("OLD-B-LOCATION")]);
      nextCatalog.resolve([catalog("OLD-B-CATALOG")]);
    });
    expect(screen.queryByText(/OLD-A-CATALOG|OLD-B-CATALOG/)).not.toBeInTheDocument();
    await settle(() => {
      freshLocations.resolve([location()]);
      freshCatalog.resolve([catalog()]);
    });
    await readyCatalog();
    expect(view.client.getQueryData(catalogKey())).toEqual([catalog()]);
    expect(state.catalog).toHaveBeenCalledTimes(3);
  });

  it("resets business, edit-selection and reopen drafts instead of keeping the old editor instance", async () => {
    const view = show();
    await readyCatalog();
    fireEvent.change(screen.getByPlaceholderText("Enter supplier name"), {
      target: { value: "PRIVATE-DRAFT" },
    });
    view.rerender(
      view.view({
        businessId: businessB,
        editing: item({ id: itemB, name: "PRIVATE-ITEM-B", supplier: "PRIVATE-SUPPLIER-B" }),
      }),
    );
    expect(screen.queryByDisplayValue("PRIVATE-DRAFT")).not.toBeInTheDocument();
    expect(screen.getByDisplayValue("PRIVATE-SUPPLIER-B")).toBeVisible();
    await waitFor(() =>
      expect(state.locations).toHaveBeenCalledWith(
        expect.objectContaining({ data: { businessId: businessB } }),
      ),
    );
    view.rerender(
      view.view({
        businessId: businessB,
        editing: item({ id: itemA, supplier: "SELECTED-ITEM-B" }),
      }),
    );
    expect(screen.getByDisplayValue("SELECTED-ITEM-B")).toBeVisible();
    fireEvent.change(screen.getByPlaceholderText("Enter supplier name"), {
      target: { value: "REOPEN-DRAFT" },
    });
    view.rerender(view.view({ open: false }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    view.rerender(view.view());
    expect(screen.queryByDisplayValue("REOPEN-DRAFT")).not.toBeInTheDocument();
    expect(screen.getByDisplayValue("PRIVATE-SUPPLIER-A")).toBeVisible();
  });

  it("synchronously refuses an invalidated catalogue choice and permits an explicit fresh retry", async () => {
    const { client } = show();
    const choose = rawClick(await readyCatalog());
    act(() => {
      void client.invalidateQueries({ queryKey: catalogKey(), exact: true, refetchType: "none" });
      choose();
    });
    expect(screen.queryByRole("button", { name: catalogLabel })).not.toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Canonical catalogue match" })).toHaveAttribute(
      "data-value",
      "__none__",
    );
    expect(screen.getByRole("combobox", { name: "Canonical catalogue match" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Refresh catalogue matches" }));
    fireEvent.click(await readyCatalog());
    expect(screen.getByRole("combobox", { name: "Canonical catalogue match" })).toHaveAttribute(
      "data-value",
      catalogA,
    );
    expect(screen.getByText("Synthetic reviewed number")).toBeVisible();
  });

  it("synchronously refuses an invalidated location choice and masks rows until explicit refetch", async () => {
    const { client } = show();
    await readyCatalog();
    fireEvent.click(screen.getByRole("button", { name: "Inventory" }));
    const choose = rawClick(await screen.findByRole("button", { name: locationLabel }));
    act(() => {
      void client.invalidateQueries({ queryKey: locationKey(), exact: true, refetchType: "none" });
      choose();
    });
    expect(screen.queryByRole("button", { name: locationLabel })).not.toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Network location" })).toHaveAttribute(
      "data-value",
      "__none__",
    );
    expect(screen.getByRole("combobox", { name: "Network location" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Refresh locations" }));
    fireEvent.click(await screen.findByRole("button", { name: locationLabel }));
    expect(screen.getByRole("combobox", { name: "Network location" })).toHaveAttribute(
      "data-value",
      locationA,
    );
  });

  it("uses generic retryable lookup errors without showing transport details or false fresh rows", async () => {
    state.catalog.mockRejectedValueOnce(new Error("PRIVATE-CATALOG-ERROR"));
    state.locations.mockRejectedValueOnce(new Error("PRIVATE-LOCATION-ERROR"));
    show();
    expect(await screen.findByText("Could not load catalogue matches.")).toBeVisible();
    expect(
      screen.queryByText(/PRIVATE-CATALOG-ERROR|PRIVATE-LOCATION-ERROR/),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: catalogLabel })).not.toBeInTheDocument();
    expect(state.catalog).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: "Retry catalogue matches" }));
    await readyCatalog();
    fireEvent.click(screen.getByRole("button", { name: "Inventory" }));
    expect(await screen.findByText("Could not load inventory locations.")).toBeVisible();
    expect(screen.getByRole("combobox", { name: "Network location" })).toBeDisabled();
    expect(state.locations).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: "Retry locations" }));
    expect(await screen.findByRole("button", { name: locationLabel })).toBeEnabled();
  });

  it("preserves existing save fields with explicit empty Notes, plan-limit handling and current success callbacks", async () => {
    show();
    await readyCatalog();
    fireEvent.click(screen.getByRole("button", { name: "Update Item" }));
    await waitFor(() => expect(saved).toHaveBeenCalledTimes(1));
    expect(state.save).toHaveBeenCalledExactlyOnceWith({
      data: {
        id: itemA,
        businessId: businessA,
        name: "PRIVATE-ITEM-A",
        sku: "SYN-SKU",
        category: "Synthetic category",
        brand: "Synthetic brand",
        catalog_part_id: null,
        unit: "pc",
        qty_on_hand: 4,
        reorder_at: null,
        cost: 120,
        price: 45,
        location: null,
        location_id: null,
        network_visible: true,
        extra: {
          barcode: null,
          manufacturer_part_number: "SYN-001",
          main_category: "Parts",
          status: "active",
          manufacturer: "Synthetic maker",
          supplier: "PRIVATE-SUPPLIER-A",
          description: null,
          notes: null,
          markup_percentage: 10,
          date_purchased: null,
          last_price_update: null,
          qty_on_hold: 0,
          qty_on_order: 0,
          min_stock_level: null,
          max_stock_level: null,
          weight_lbs: null,
          dimensions: null,
          color: null,
          material: null,
          model_year: null,
          oem_part_number: null,
          warranty_period: null,
          universal_part: false,
          tax_rate: null,
          environmental_fee: null,
          core_charge: null,
          hazmat_fee: null,
          tax_exempt: false,
          date_last_ordered: null,
          date_last_used: null,
          web_links: [],
        },
      },
    });
    expect(state.planLimit).toHaveBeenCalledExactlyOnceWith(
      { id: itemA },
      { businessId: businessA },
    );
    expect(state.toastSuccess).toHaveBeenCalledExactlyOnceWith("Item updated");
    expect(changed).toHaveBeenCalledExactlyOnceWith(false);
  });

  it("keeps plan-limit refusal from reporting save success or closing the current editor", async () => {
    state.planLimit.mockReturnValue(true);
    show();
    await readyCatalog();
    fireEvent.click(screen.getByRole("button", { name: "Update Item" }));
    await waitFor(() => expect(state.planLimit).toHaveBeenCalledTimes(1));
    expect(state.toastSuccess).not.toHaveBeenCalled();
    expect(saved).not.toHaveBeenCalled();
    expect(changed).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog")).toBeVisible();
  });

  it("retains name/category validation before issuing any server write", async () => {
    const view = show({ editing: item({ name: "", main_category: "" }) });
    act(() => {
      rawClick(screen.getByRole("button", { name: "Update Item" }))();
    });
    expect(state.toastError).toHaveBeenLastCalledWith("Item name is required");
    fireEvent.change(screen.getByPlaceholderText("Enter item name"), {
      target: { value: "Synthetic valid name" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Update Item" }));
    expect(state.toastError).toHaveBeenLastCalledWith("Main category is required");
    expect(state.save).not.toHaveBeenCalled();
    view.unmount();
  });

  it("single-flights same-tick saves and reports a generic current failure before allowing retry", async () => {
    const pending = deferred<unknown>();
    state.save.mockReturnValueOnce(pending.promise);
    show();
    await readyCatalog();
    const save = rawClick(screen.getByRole("button", { name: "Update Item" }));
    act(() => {
      save();
      save();
    });
    expect(state.save).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "Saving…" })).toBeDisabled();
    await settle(() => pending.reject(new Error("PRIVATE-SAVE-ERROR")));
    expect(state.toastError).toHaveBeenCalledExactlyOnceWith("Could not save inventory item.");
    expect(screen.queryByText("PRIVATE-SAVE-ERROR")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Update Item" }));
    await waitFor(() => expect(saved).toHaveBeenCalledTimes(1));
    expect(state.save).toHaveBeenCalledTimes(2);
  });

  it.each(["account", "business", "selection", "closed", "auth-loading", "signout"] as const)(
    "suppresses late save success after %s retires the editor",
    async (transition) => {
      const pending = deferred<unknown>();
      state.save.mockReturnValue(pending.promise);
      const view = show();
      await readyCatalog();
      fireEvent.click(screen.getByRole("button", { name: "Update Item" }));
      expect(state.save).toHaveBeenCalledTimes(1);
      if (transition === "account") state.userId = accountB;
      if (transition === "auth-loading") state.loading = true;
      if (transition === "signout") state.userId = null;
      view.rerender(
        view.view(
          transition === "business"
            ? { businessId: businessB, editing: null }
            : transition === "selection"
              ? { editing: item({ id: itemB }) }
              : transition === "closed"
                ? { open: false }
                : {},
        ),
      );
      await settle(() => pending.resolve({ id: itemA }));
      assertNoFeedback();
    },
  );

  it("does not let an old A save error unlock or notify the new A instance after A-B-A", async () => {
    const oldSave = deferred<unknown>();
    const currentSave = deferred<unknown>();
    state.save.mockReturnValueOnce(oldSave.promise).mockReturnValueOnce(currentSave.promise);
    const view = show();
    await readyCatalog();
    const oldHandler = rawClick(screen.getByRole("button", { name: "Update Item" }));
    fireEvent.click(screen.getByRole("button", { name: "Update Item" }));
    state.userId = accountB;
    view.rerender(view.view({ editing: null }));
    state.userId = accountA;
    view.rerender(view.view());
    await readyCatalog();
    const currentHandler = rawClick(screen.getByRole("button", { name: "Update Item" }));
    act(() => {
      oldHandler();
      currentHandler();
    });
    expect(state.save).toHaveBeenCalledTimes(2);
    await settle(() => oldSave.reject(new Error("OLD-PRIVATE-SAVE-ERROR")));
    assertNoFeedback();
    expect(screen.getByRole("button", { name: "Saving…" })).toBeDisabled();
    act(() => {
      currentHandler();
    });
    expect(state.save).toHaveBeenCalledTimes(2);
    await settle(() => currentSave.resolve({ id: itemA }));
    await waitFor(() => expect(saved).toHaveBeenCalledTimes(1));
    expect(state.toastSuccess).toHaveBeenCalledTimes(1);
  });

  it("remounts same-item drafts when cost access becomes redacted and preserves restricted DTO omissions", async () => {
    const view = show();
    await readyCatalog();
    fireEvent.change(screen.getByPlaceholderText("Enter supplier name"), {
      target: { value: "PRIVATE-UNSAVED-SUPPLIER" },
    });
    view.rerender(
      view.view({
        editing: item({
          cost_restricted: true,
          supplier: null,
          cost: null,
          markup_percentage: null,
        }),
      }),
    );
    expect(screen.queryByDisplayValue("PRIVATE-UNSAVED-SUPPLIER")).not.toBeInTheDocument();
    expect(screen.getByPlaceholderText("Visible to owners and managers only")).toBeDisabled();
    expect(screen.getByPlaceholderText("Visible to owners and managers only")).toHaveValue("");
    fireEvent.click(screen.getByRole("button", { name: "Pricing" }));
    for (const control of screen.getAllByPlaceholderText("Visible to owners and managers only")) {
      expect(control).toBeDisabled();
      expect(control).toHaveValue(null);
    }
    fireEvent.click(screen.getByRole("button", { name: "Update Item" }));
    await waitFor(() => expect(saved).toHaveBeenCalledTimes(1));
    const data = state.save.mock.calls[0][0].data;
    expect(data).toHaveProperty("cost", undefined);
    expect(data.extra).not.toHaveProperty("supplier");
    expect(data.extra).not.toHaveProperty("markup_percentage");
  });

  it("keeps current saves available after StrictMode setup-cleanup replay", async () => {
    show({}, newClient(), true);
    await readyCatalog();
    fireEvent.click(screen.getByRole("button", { name: "Update Item" }));
    await waitFor(() => expect(saved).toHaveBeenCalledTimes(1));
    expect(state.save).toHaveBeenCalledTimes(1);
  });
});
