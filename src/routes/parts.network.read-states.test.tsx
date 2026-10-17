import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { onlineManager, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { NetworkStockPage, NetworkStockRow } from "@/lib/network-stock.functions";
import type { CatalogMatch } from "@/lib/parts-network-operations.functions";
import { Route } from "./parts.network";

type Search = {
  q: string;
  category: string;
  brand: string;
  make: string;
  model: string;
  year: number;
  province: string;
  vin: string;
  workOrderId: string;
};
type StockRequest = { data: Record<string, unknown> & { limit: number; offset: number } };
type Facets = { categories: string[]; brands: string[]; provinces: string[]; makes: string[] };
type SelectObservation = {
  value: string;
  disabled: boolean;
  onValueChange: (value: string) => void;
};
type InquiryProps = {
  row: NetworkStockRow | null;
  onClose: () => void;
  onSubmitted: () => unknown;
};
type OrderProps = {
  row: NetworkStockRow | null;
  workOrderId: string | null;
  onClose: () => void;
  onCreated: () => unknown;
};
const state = vi.hoisted(() => ({
  search: {
    q: "",
    category: "",
    brand: "",
    make: "",
    model: "",
    year: 0,
    province: "",
    vin: "",
    workOrderId: "",
  } as Search,
  stock: vi.fn<(request: StockRequest) => Promise<NetworkStockPage>>(),
  facets: vi.fn<() => Promise<Facets>>(),
  catalog: vi.fn<(request: { data: Record<string, unknown> }) => Promise<CatalogMatch[]>>(),
  vin: vi.fn(),
  navigate: vi.fn(),
  selectChanges: vi.fn<(observation: SelectObservation) => void>(),
  inquiry: vi.fn<(props: InquiryProps) => void>(),
  order: vi.fn<(props: OrderProps) => void>(),
  removeChannel: vi.fn(),
  success: vi.fn(),
  error: vi.fn(),
}));
vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: unknown) => ({ options, useSearch: () => state.search }),
  useNavigate: () => state.navigate,
  Link: ({
    to,
    params,
    children,
    ...props
  }: React.PropsWithChildren<
    React.AnchorHTMLAttributes<HTMLAnchorElement> & { to: string; params?: { slug: string } }
  >) => (
    <a {...props} href={to.replace("$slug", params?.slug ?? "")}>
      {children}
    </a>
  ),
}));
vi.mock("@/components/site-layout", () => ({
  SiteLayout: ({ children }: React.PropsWithChildren) => <main>{children}</main>,
}));
vi.mock("@/lib/network-stock.functions", () => ({
  searchNetworkStock: state.stock,
  getNetworkStockFacets: state.facets,
}));
vi.mock("@/lib/parts-network-operations.functions", () => ({
  getCanonicalCatalogMatches: state.catalog,
}));
vi.mock("@/lib/vin-decode.functions", () => ({ decodeVin: state.vin }));
vi.mock("sonner", () => ({ toast: { success: state.success, error: state.error } }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    channel: () => {
      const channel = { on: () => channel, subscribe: () => channel };
      return channel;
    },
    removeChannel: state.removeChannel,
  },
}));
vi.mock("@/components/parts/network-part-inquiry-dialog", () => ({
  NetworkPartInquiryDialog: (props: InquiryProps) => {
    state.inquiry(props);
    return props.row ? (
      <section role="dialog" aria-label="Synthetic quote">
        <p>{props.row.name}</p>
        <button onClick={props.onClose}>Close synthetic quote</button>
      </section>
    ) : null;
  },
}));
vi.mock("@/components/parts/network-part-order-dialog", () => ({
  NetworkPartOrderDialog: (props: OrderProps) => {
    state.order(props);
    return props.row ? (
      <section role="dialog" aria-label="Synthetic order">
        <p>{props.row.name}</p>
        <button onClick={props.onClose}>Close synthetic order</button>
      </section>
    ) : null;
  },
}));
vi.mock("@/components/ui/select", async () => {
  const R = await import("react");
  const Scope = R.createContext({ value: "", disabled: false, change: (_value: string) => {} });
  return {
    Select: ({
      value = "",
      disabled = false,
      onValueChange,
      children,
    }: React.PropsWithChildren<{
      value?: string;
      disabled?: boolean;
      onValueChange: (value: string) => void;
    }>) => {
      state.selectChanges({ value, disabled, onValueChange });
      return (
        <Scope.Provider value={{ value, disabled, change: onValueChange }}>
          {children}
        </Scope.Provider>
      );
    },
    SelectTrigger: ({ children }: React.PropsWithChildren) => {
      const scope = R.useContext(Scope);
      return (
        <button type="button" role="combobox" disabled={scope.disabled} data-value={scope.value}>
          {children}
        </button>
      );
    },
    SelectValue: ({ placeholder }: { placeholder?: string }) => <span>{placeholder}</span>,
    SelectContent: ({ children }: React.PropsWithChildren) => <div>{children}</div>,
    SelectItem: ({
      value,
      disabled,
      children,
    }: React.PropsWithChildren<{ value: string; disabled?: boolean }>) => {
      const scope = R.useContext(Scope);
      return (
        <button type="button" disabled={disabled} onClick={() => scope.change(value)}>
          {children}
        </button>
      );
    },
  };
});

const stockName = "Synthetic network filter";
const secondStockName = "Synthetic network belt";
const catalogTitle = "Synthetic canonical filter";
const stockError = "Network stock could not be loaded.";
const facetsError = "Filter options could not be loaded.";
const catalogError = "Canonical catalogue matches could not be loaded.";
const moreError = "More network stock could not be loaded. Previously loaded listings are shown.";
const Page = Route.options.component as React.ComponentType;
const clients: QueryClient[] = [];
const emptyFacets = (): Facets => ({ categories: [], brands: [], provinces: [], makes: [] });
function stockRow(overrides: Partial<NetworkStockRow> = {}): NetworkStockRow {
  return {
    id: "synthetic-stock-a",
    business_id: "synthetic-business",
    sku: "SYN-A",
    name: stockName,
    category: "Synthetic category",
    brand: "Synthetic brand",
    unit: "pc",
    qty_on_hand: 6,
    available_qty: 4,
    reserved_qty: 2,
    price: 1250,
    catalog_part_id: null,
    manufacturer_part_number: "SYN-PN",
    oem_part_number: null,
    catalog_manufacturer: null,
    catalog_part_number: null,
    item_condition: "new",
    lead_time_hours: null,
    fulfillment_methods: ["pickup"],
    warranty_months: null,
    stock_location_id: "synthetic-location",
    stock_location_name: "Synthetic branch",
    updated_at: "2026-10-18T08:00:00.000Z",
    business_name: "Synthetic supplier",
    business_slug: "synthetic-supplier",
    city: "Synthetic city",
    province: "Synthetic province",
    region: null,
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
function page(
  rows: NetworkStockRow[] = [stockRow()],
  nextOffset: number | null = null,
  total: number | null = rows.length,
): NetworkStockPage {
  return { rows, nextOffset, total };
}
function match(overrides: Partial<CatalogMatch> = {}): CatalogMatch {
  return {
    id: "synthetic-catalog-a",
    slug: "synthetic-catalog",
    title: catalogTitle,
    category: "Synthetic category",
    manufacturer: "Synthetic maker",
    manufacturer_part_number: "SYN-CATALOG",
    product_type: "part",
    warranty_months: null,
    compatible_makes: [],
    compatible_models: [],
    year_min: null,
    year_max: null,
    alternate_numbers: [{ number: "SYN-ALT", number_type: "alternate" }],
    match_reason: "Synthetic confirmed number",
    fitment_confidence: 1,
    fitment_confirmed: true,
    ...overrides,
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
function show(search: Partial<Search> = {}) {
  state.search = { ...state.search, ...search };
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  clients.push(client);
  return {
    ...render(
      <QueryClientProvider client={client}>
        <Page />
      </QueryClientProvider>,
    ),
    client,
  };
}
async function settle(work: () => void) {
  await act(async () => {
    work();
    await Promise.resolve();
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}
async function readyStock() {
  return screen.findByText(stockName);
}
function query(client: QueryClient, prefix: string) {
  const result = client
    .getQueryCache()
    .getAll()
    .find((entry) => entry.queryKey[0] === prefix);
  if (!result) throw new Error(`Missing synthetic ${prefix} query`);
  return result;
}
function assertNoStockEmpty() {
  expect(screen.queryByText("No listings yet.")).not.toBeInTheDocument();
  expect(screen.queryByText("No matching parts in the network.")).not.toBeInTheDocument();
}
function facetSelects() {
  const controls = screen.getAllByRole("combobox");
  expect(controls).toHaveLength(4);
  return controls;
}
async function refetch(client: QueryClient, prefix: string) {
  await act(async () => {
    await client.refetchQueries({ queryKey: [prefix] });
  });
}

beforeEach(() => {
  state.search = {
    q: "",
    category: "",
    brand: "",
    make: "",
    model: "",
    year: 0,
    province: "",
    vin: "",
    workOrderId: "",
  };
  state.stock.mockReset().mockResolvedValue(page());
  state.facets.mockReset().mockResolvedValue(emptyFacets());
  state.catalog.mockReset().mockResolvedValue([]);
  state.vin.mockReset();
  state.navigate.mockReset();
  state.selectChanges.mockReset();
  state.inquiry.mockReset();
  state.order.mockReset();
  state.removeChannel.mockReset().mockResolvedValue("ok");
  state.success.mockReset();
  state.error.mockReset();
  onlineManager.setOnline(true);
});
afterEach(() => {
  cleanup();
  clients.splice(0).forEach((client) => client.clear());
  onlineManager.setOnline(true);
  vi.restoreAllMocks();
});

// Real route + React + QueryClient. Router/Select/dialog shells and server/RT
// transports are synthetic. No live API, VIN/geo, inquiry/order write, private
// lifetime, reliable stock freshness or timer-based cache-retention proof.
describe("Parts network read states", () => {
  it("shows initial stock loading rather than a healthy empty result", async () => {
    const pending = deferred<NetworkStockPage>();
    state.stock.mockReturnValueOnce(pending.promise);
    show();
    expect(screen.getByText("Loading network stock…")).toBeVisible();
    assertNoStockEmpty();
    await settle(() => pending.resolve(page()));
    await readyStock();
    expect(screen.queryByText("Loading network stock…")).not.toBeInTheDocument();
  });

  it("keeps the original unfiltered empty copy only after a successful empty page", async () => {
    state.stock.mockResolvedValue(page([]));
    show();
    expect(await screen.findByText("No listings yet.")).toBeVisible();
    expect(screen.queryByText(stockError)).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Browse parts catalog" })).toHaveAttribute(
      "href",
      "/parts",
    );
  });

  it("keeps the original filtered empty copy and Clear filters control after successful empty stock", async () => {
    state.stock.mockResolvedValue(page([]));
    show({
      q: "Synthetic search",
      category: "Synthetic category",
      workOrderId: "synthetic-work-order",
    });
    expect(await screen.findByText("No matching parts in the network.")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(state.navigate).toHaveBeenCalledWith({
      search: {
        q: "",
        category: "",
        brand: "",
        make: "",
        model: "",
        year: 0,
        province: "",
        vin: "",
        workOrderId: "synthetic-work-order",
      },
    });
  });

  it("shows a generic first-page stock error and recovers through read-only Retry stock", async () => {
    state.stock.mockRejectedValueOnce(new Error("PRIVATE stock transport detail"));
    const view = show();
    expect(await screen.findByText(stockError)).toBeVisible();
    expect(screen.getByText(stockError).closest('[role="alert"]')).not.toBeNull();
    assertNoStockEmpty();
    expect(screen.queryByText("PRIVATE stock transport detail")).not.toBeInTheDocument();
    const fetch = vi.spyOn(query(view.client, "network-stock"), "fetch");
    fireEvent.click(screen.getByRole("button", { name: "Retry stock" }));
    await readyStock();
    expect(state.stock).toHaveBeenCalledTimes(2);
    expect(fetch.mock.calls[0][1]).toMatchObject({ cancelRefetch: false });
    expect(state.facets).toHaveBeenCalledTimes(1);
    expect(state.catalog).not.toHaveBeenCalled();
  });

  it("masks cached rows after a stock refetch error and disables retry throughout its replacement read", async () => {
    const view = show();
    await readyStock();
    state.stock.mockRejectedValueOnce(new Error("PRIVATE failed stock refresh"));
    await refetch(view.client, "network-stock");
    expect(await screen.findByText(stockError)).toBeVisible();
    expect(screen.queryByText(stockName)).not.toBeInTheDocument();
    expect(screen.queryByText(/Showing .* live listing/)).not.toBeInTheDocument();
    assertNoStockEmpty();
    const pending = deferred<NetworkStockPage>();
    state.stock.mockReturnValueOnce(pending.promise);
    const fetch = vi.spyOn(query(view.client, "network-stock"), "fetch");
    fireEvent.click(screen.getByRole("button", { name: "Retry stock" }));
    await waitFor(() => expect(state.stock).toHaveBeenCalledTimes(3));
    expect(screen.getByRole("button", { name: "Retry stock" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Retry stock" }));
    expect(state.stock).toHaveBeenCalledTimes(3);
    expect(fetch.mock.calls[0][1]).toMatchObject({ cancelRefetch: false });
    expect(screen.queryByText(stockName)).not.toBeInTheDocument();
    await settle(() => pending.resolve(page()));
    await readyStock();
  });

  it("preserves current stock details and opens only synthetic order and quote shells with the original row", async () => {
    show({ workOrderId: "synthetic-work-order" });
    await readyStock();
    expect(screen.getByText("Showing 1 of 1 live listing")).toBeVisible();
    expect(screen.getByText("4")).toBeVisible();
    expect(screen.getByText("2 on hold")).toBeVisible();
    expect(screen.getByText(`₱${Number(1250).toLocaleString()}`)).toBeVisible();
    expect(screen.getByRole("link", { name: "Synthetic supplier" })).toHaveAttribute(
      "href",
      "/b/synthetic-supplier",
    );
    fireEvent.click(screen.getByRole("button", { name: "Order" }));
    expect(screen.getByRole("dialog", { name: "Synthetic order" })).toBeVisible();
    expect(state.order.mock.calls.at(-1)![0]).toMatchObject({
      row: stockRow(),
      workOrderId: "synthetic-work-order",
    });
    fireEvent.click(screen.getByRole("button", { name: "Close synthetic order" }));
    fireEvent.click(screen.getByRole("button", { name: "Request quote" }));
    expect(screen.getByRole("dialog", { name: "Synthetic quote" })).toBeVisible();
    expect(state.inquiry.mock.calls.at(-1)![0].row).toEqual(stockRow());
    expect(state.vin).not.toHaveBeenCalled();
  });

  it("preserves every existing stock filter binding, page size, key and freshness/poll options", async () => {
    const filters = {
      query: "Synthetic search",
      category: "Brakes",
      brand: "Synthetic brand",
      make: "Synthetic make",
      model: "Synthetic model",
      year: 2020,
      province: "Synthetic province",
      originLat: undefined,
      originLng: undefined,
      radiusKm: undefined,
    };
    const view = show({
      q: "Synthetic search",
      category: "Brakes",
      brand: "Synthetic brand",
      make: "Synthetic make",
      model: "Synthetic model",
      year: 2020,
      province: "Synthetic province",
      vin: "SYNCHASSIS",
      workOrderId: "synthetic-work-order",
    });
    await readyStock();
    expect(state.stock.mock.calls[0][0]).toStrictEqual({
      data: { ...filters, limit: 20, offset: 0 },
    });
    const stockQuery = query(view.client, "network-stock");
    expect(stockQuery.queryKey).toStrictEqual(["network-stock", filters]);
    expect(Reflect.get(stockQuery.options, "initialPageParam")).toBe(0);
    expect(Reflect.get(stockQuery.options, "staleTime")).toBe(15_000);
    expect(Reflect.get(stockQuery.options, "refetchInterval")).toBe(60_000);
  });

  it("uses server nextOffset values for additional page20 reads, appends rows and stops on null", async () => {
    const second = stockRow({ id: "synthetic-stock-b", name: secondStockName });
    const third = stockRow({ id: "synthetic-stock-c", name: "Synthetic network hose" });
    state.stock
      .mockResolvedValueOnce(page([stockRow()], 37, 3))
      .mockResolvedValueOnce(page([second], 91, 3))
      .mockResolvedValueOnce(page([third], null, 3));
    show();
    await readyStock();
    fireEvent.click(screen.getByRole("button", { name: "Load more" }));
    await screen.findByText(secondStockName);
    expect(screen.getByText(stockName)).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Load more" }));
    await screen.findByText(third.name);
    expect(
      state.stock.mock.calls.map(([request]) => [request.data.limit, request.data.offset]),
    ).toEqual([
      [20, 0],
      [20, 37],
      [20, 91],
    ]);
    expect(screen.getByText("Showing 3 of 3 live listings")).toBeVisible();
    expect(screen.queryByRole("button", { name: "Load more" })).not.toBeInTheDocument();
  });

  it("keeps failed next-page rows explicitly previously loaded and retries the same offset without resetting them", async () => {
    const second = stockRow({ id: "synthetic-stock-b", name: secondStockName });
    state.stock
      .mockResolvedValueOnce(page([stockRow()], 37, 2))
      .mockRejectedValueOnce(new Error("PRIVATE next-page detail"))
      .mockResolvedValueOnce(page([second], null, 2));
    show();
    await readyStock();
    fireEvent.click(screen.getByRole("button", { name: "Load more" }));
    expect(await screen.findByText(moreError)).toBeVisible();
    expect(screen.getByText(stockName)).toBeVisible();
    expect(screen.getByText("Showing 1 of 2 previously loaded listings")).toBeVisible();
    expect(screen.queryByText(stockError)).not.toBeInTheDocument();
    expect(screen.queryByText("PRIVATE next-page detail")).not.toBeInTheDocument();
    assertNoStockEmpty();
    fireEvent.click(screen.getByRole("button", { name: "Retry more stock" }));
    await screen.findByText(secondStockName);
    expect(state.stock.mock.calls.map(([request]) => request.data.offset)).toEqual([0, 37, 37]);
    expect(screen.getByText(stockName)).toBeVisible();
    expect(screen.getByText("Showing 2 of 2 live listings")).toBeVisible();
    expect(screen.queryByText(moreError)).not.toBeInTheDocument();
  });

  it("disables Load more during any stock fetch without starting an overlapping page read", async () => {
    state.stock.mockResolvedValue(page([stockRow()], 37, 2));
    const view = show();
    await readyStock();
    const pending = deferred<NetworkStockPage>();
    state.stock.mockReturnValueOnce(pending.promise);
    act(() => {
      void view.client.refetchQueries({ queryKey: ["network-stock"] });
    });
    await waitFor(() => expect(screen.getByRole("button", { name: "Load more" })).toBeDisabled());
    fireEvent.click(screen.getByRole("button", { name: "Load more" }));
    expect(state.stock).toHaveBeenCalledTimes(2);
    await settle(() => pending.resolve(page([stockRow()], 37, 2)));
    await waitFor(() => expect(screen.getByRole("button", { name: "Load more" })).toBeEnabled());
    expect(state.stock).toHaveBeenCalledTimes(2);
  });

  it("keeps a paused initial stock read in Loading rather than treating no network call as empty", async () => {
    onlineManager.setOnline(false);
    show();
    expect(screen.getByText("Loading network stock…")).toBeVisible();
    assertNoStockEmpty();
    expect(state.stock).not.toHaveBeenCalled();
    act(() => {
      onlineManager.setOnline(true);
    });
    await readyStock();
  });

  it("shows pending filter options and disables exactly the four dependent selects, not free text", async () => {
    const pending = deferred<Facets>();
    state.facets.mockReturnValueOnce(pending.promise);
    show();
    expect(screen.getByRole("status")).toHaveTextContent("Loading filter options…");
    for (const select of facetSelects()) expect(select).toBeDisabled();
    expect(screen.getByPlaceholderText("e.g. Vios, Civic")).toBeEnabled();
    await readyStock();
    await settle(() => pending.resolve(emptyFacets()));
    for (const select of facetSelects()) expect(select).toBeEnabled();
  });

  it("shows a generic facets error and retries only the filter read", async () => {
    state.facets.mockRejectedValueOnce(new Error("PRIVATE facet detail"));
    const view = show();
    expect(await screen.findByText(facetsError)).toBeVisible();
    expect(screen.queryByText("PRIVATE facet detail")).not.toBeInTheDocument();
    for (const select of facetSelects()) expect(select).toBeDisabled();
    const fetch = vi.spyOn(query(view.client, "network-stock-facets"), "fetch");
    fireEvent.click(screen.getByRole("button", { name: "Retry filters" }));
    await waitFor(() => {
      for (const select of facetSelects()) expect(select).toBeEnabled();
    });
    expect(screen.queryByText(facetsError)).not.toBeInTheDocument();
    expect(state.facets).toHaveBeenCalledTimes(2);
    expect(fetch.mock.calls[0][1]).toMatchObject({ cancelRefetch: false });
    expect(state.stock).toHaveBeenCalledTimes(1);
  });

  it("withholds cached facet options after a refresh error and disables its in-flight retry", async () => {
    state.facets.mockResolvedValueOnce({
      categories: ["OLD category"],
      brands: ["OLD brand"],
      provinces: ["OLD province"],
      makes: ["OLD make"],
    });
    const view = show();
    expect(await screen.findByRole("button", { name: "OLD category" })).toBeEnabled();
    state.facets.mockRejectedValueOnce(new Error("PRIVATE stale facets"));
    await refetch(view.client, "network-stock-facets");
    await screen.findByText(facetsError);
    expect(
      screen.queryByText(/OLD category|OLD brand|OLD province|OLD make/),
    ).not.toBeInTheDocument();
    for (const select of facetSelects()) expect(select).toBeDisabled();
    expect(screen.getByPlaceholderText("e.g. Vios, Civic")).toBeEnabled();
    const pending = deferred<Facets>();
    state.facets.mockReturnValueOnce(pending.promise);
    fireEvent.click(screen.getByRole("button", { name: "Retry filters" }));
    await waitFor(() => expect(state.facets).toHaveBeenCalledTimes(3));
    expect(screen.getByRole("button", { name: "Retry filters" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Retry filters" }));
    expect(state.facets).toHaveBeenCalledTimes(3);
    await settle(() => pending.resolve(emptyFacets()));
    await waitFor(() => expect(screen.queryByText(facetsError)).not.toBeInTheDocument());
  });

  it("treats successful empty facets as normal usable All options, not pending or error", async () => {
    const view = show();
    await readyStock();
    await waitFor(() =>
      expect(screen.queryByText("Loading filter options…")).not.toBeInTheDocument(),
    );
    for (const select of facetSelects()) expect(select).toBeEnabled();
    expect(screen.queryByText(facetsError)).not.toBeInTheDocument();
    expect(state.facets.mock.calls).toEqual([[]]);
    expect(query(view.client, "network-stock-facets").queryKey).toEqual(["network-stock-facets"]);
    expect(Reflect.get(query(view.client, "network-stock-facets").options, "staleTime")).toBe(
      60_000,
    );
  });

  it("disables all four ALL items and directly refuses current disabled facet changes, then permits enabled selection", async () => {
    state.facets.mockRejectedValueOnce(new Error("Synthetic filter failure"));
    show({
      category: "Existing category",
      brand: "Existing brand",
      province: "Existing province",
      make: "Existing make",
    });
    await screen.findByText(facetsError);
    for (const name of ["All category", "All brand", "All province", "All make"]) {
      expect(screen.getByRole("button", { name })).toBeDisabled();
    }
    const currentDisabled = state.selectChanges.mock.calls
      .slice(-4)
      .map(([observation]) => observation);
    expect(currentDisabled).toHaveLength(4);
    expect(currentDisabled.every((observation) => observation.disabled)).toBe(true);
    act(() => {
      for (const observation of currentDisabled) observation.onValueChange("__all__");
    });
    expect(state.navigate).not.toHaveBeenCalled();
    state.facets.mockResolvedValueOnce({
      categories: ["Recovered category"],
      brands: ["Recovered brand"],
      provinces: ["Recovered province"],
      makes: ["Recovered make"],
    });
    fireEvent.click(screen.getByRole("button", { name: "Retry filters" }));
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Recovered category" })).toBeEnabled(),
    );
    for (const name of ["All category", "All brand", "All province", "All make"]) {
      expect(screen.getByRole("button", { name })).toBeEnabled();
    }
    fireEvent.click(screen.getByRole("button", { name: "All category" }));
    const clear = state.navigate.mock.calls.at(-1)![0] as { search: (previous: Search) => Search };
    expect(clear.search(state.search)).toEqual({ ...state.search, category: "" });
    fireEvent.click(screen.getByRole("button", { name: "Recovered category" }));
    const select = state.navigate.mock.calls.at(-1)![0] as { search: (previous: Search) => Search };
    expect(select.search(state.search)).toEqual({
      ...state.search,
      category: "Recovered category",
    });
    expect(state.navigate).toHaveBeenCalledTimes(2);
  });

  it("keeps successful facet options wired to the existing URL updates and Make clears Model", async () => {
    state.facets.mockResolvedValue({
      categories: ["Synthetic brakes"],
      brands: ["Synthetic maker"],
      provinces: ["Synthetic place"],
      makes: ["Synthetic make"],
    });
    show({ model: "Old model" });
    fireEvent.click(await screen.findByRole("button", { name: "Synthetic brakes" }));
    const category = state.navigate.mock.calls.at(-1)![0] as {
      search: (previous: Search) => Search;
    };
    expect(category.search(state.search)).toEqual({
      ...state.search,
      category: "Synthetic brakes",
    });
    fireEvent.click(screen.getByRole("button", { name: "Synthetic make" }));
    const make = state.navigate.mock.calls.at(-1)![0] as { search: (previous: Search) => Search };
    expect(make.search(state.search)).toEqual({
      ...state.search,
      make: "Synthetic make",
      model: "",
    });
  });

  it("does not request or display a catalogue panel without the original vehicle/search criteria", async () => {
    show();
    await readyStock();
    expect(state.catalog).not.toHaveBeenCalled();
    expect(screen.queryByText("Canonical catalogue matches")).not.toBeInTheDocument();
    expect(screen.queryByText("0 found")).not.toBeInTheDocument();
  });

  it("shows catalogue Matching while pending instead of zero found or a no-record claim", async () => {
    const pending = deferred<CatalogMatch[]>();
    state.catalog.mockReturnValueOnce(pending.promise);
    show({ q: "Synthetic criteria" });
    expect(screen.getByText("Matching…")).toBeVisible();
    expect(screen.getByText("Checking canonical numbers and vehicle profiles…")).toBeVisible();
    expect(screen.queryByText("0 found")).not.toBeInTheDocument();
    expect(screen.queryByText(/No confirmed catalogue record yet/)).not.toBeInTheDocument();
    await settle(() => pending.resolve([match()]));
    expect(await screen.findByText(catalogTitle)).toBeVisible();
  });

  it("uses generic catalogue Unavailable error copy and recovers with a catalogue-only retry", async () => {
    state.catalog
      .mockRejectedValueOnce(new Error("PRIVATE catalogue detail"))
      .mockResolvedValueOnce([match()]);
    const view = show({ q: "Synthetic criteria" });
    expect(await screen.findByText(catalogError)).toBeVisible();
    expect(screen.getByText("Unavailable")).toBeVisible();
    expect(screen.queryByText("0 found")).not.toBeInTheDocument();
    expect(screen.queryByText(/No confirmed catalogue record yet/)).not.toBeInTheDocument();
    expect(screen.queryByText("PRIVATE catalogue detail")).not.toBeInTheDocument();
    const fetch = vi.spyOn(query(view.client, "canonical-parts-catalog"), "fetch");
    fireEvent.click(screen.getByRole("button", { name: "Retry catalogue" }));
    expect(await screen.findByText(catalogTitle)).toBeVisible();
    expect(state.catalog).toHaveBeenCalledTimes(2);
    expect(fetch.mock.calls[0][1]).toMatchObject({ cancelRefetch: false });
    expect(state.stock).toHaveBeenCalledTimes(1);
    expect(state.facets).toHaveBeenCalledTimes(1);
  });

  it("prioritizes catalogue error over cached matches and Matching while its retry is fetching", async () => {
    state.catalog.mockResolvedValueOnce([match()]);
    const view = show({ q: "Synthetic criteria" });
    await screen.findByText(catalogTitle);
    state.catalog.mockRejectedValueOnce(new Error("PRIVATE catalogue refresh"));
    await refetch(view.client, "canonical-parts-catalog");
    await screen.findByText(catalogError);
    expect(screen.queryByText(catalogTitle)).not.toBeInTheDocument();
    const pending = deferred<CatalogMatch[]>();
    state.catalog.mockReturnValueOnce(pending.promise);
    fireEvent.click(screen.getByRole("button", { name: "Retry catalogue" }));
    await waitFor(() => expect(state.catalog).toHaveBeenCalledTimes(3));
    expect(screen.getByText(catalogError)).toBeVisible();
    expect(screen.getByText("Unavailable")).toBeVisible();
    expect(screen.queryByText("Matching…")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Retry catalogue" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Retry catalogue" }));
    expect(state.catalog).toHaveBeenCalledTimes(3);
    await settle(() => pending.resolve([match()]));
    await screen.findByText(catalogTitle);
  });

  it("reserves zero found and no confirmed catalogue record for a successful empty catalogue read", async () => {
    show({ q: "Synthetic criteria" });
    expect(await screen.findByText("0 found")).toBeVisible();
    expect(screen.getByText(/No confirmed catalogue record yet/)).toBeVisible();
    expect(screen.queryByText(catalogError)).not.toBeInTheDocument();
    await readyStock();
  });

  it("retains positive catalogue fitment, manufacturer, alternate number and count rendering", async () => {
    state.catalog.mockResolvedValue([match()]);
    show({ q: "Synthetic criteria" });
    expect(await screen.findByText(catalogTitle)).toBeVisible();
    expect(screen.getByText("1 found")).toBeVisible();
    expect(screen.getByText("Confirmed fit")).toBeVisible();
    expect(screen.getByText("Synthetic maker · SYN-CATALOG")).toBeVisible();
    expect(screen.getByText("Synthetic confirmed number")).toBeVisible();
    expect(screen.getByText("Also: SYN-ALT")).toBeVisible();
  });

  it("preserves the exact catalogue criteria DTO, limit8, key and stale option without invoking VIN decoding", async () => {
    const view = show({
      q: "Synthetic number",
      make: "Synthetic make",
      model: "Synthetic model",
      year: 2020,
      vin: "SYNCHASSIS",
    });
    await screen.findByText("0 found");
    expect(state.catalog.mock.calls[0][0]).toStrictEqual({
      data: {
        query: "Synthetic number",
        make: "Synthetic make",
        model: "Synthetic model",
        year: 2020,
        engine: undefined,
        chassisCode: "SYNCHASSIS",
        limit: 8,
      },
    });
    const catalogQuery = query(view.client, "canonical-parts-catalog");
    expect(catalogQuery.queryKey).toEqual([
      "canonical-parts-catalog",
      "Synthetic number",
      "Synthetic make",
      "Synthetic model",
      2020,
      "SYNCHASSIS",
      null,
    ]);
    expect(Reflect.get(catalogQuery.options, "staleTime")).toBe(60_000);
    expect(state.vin).not.toHaveBeenCalled();
  });

  it("reports independent simultaneous read failures and retries only the chosen read", async () => {
    state.stock.mockRejectedValueOnce(new Error("PRIVATE stock failure"));
    state.facets.mockRejectedValueOnce(new Error("PRIVATE facets failure"));
    state.catalog.mockRejectedValueOnce(new Error("PRIVATE catalogue failure"));
    show({ q: "Synthetic criteria" });
    await screen.findByText(stockError);
    await screen.findByText(facetsError);
    await screen.findByText(catalogError);
    assertNoStockEmpty();
    fireEvent.click(screen.getByRole("button", { name: "Retry filters" }));
    await waitFor(() => expect(screen.queryByText(facetsError)).not.toBeInTheDocument());
    expect(screen.getByText(stockError)).toBeVisible();
    expect(screen.getByText(catalogError)).toBeVisible();
    expect(state.facets).toHaveBeenCalledTimes(2);
    expect(state.stock).toHaveBeenCalledTimes(1);
    expect(state.catalog).toHaveBeenCalledTimes(1);
    expect(state.vin).not.toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
