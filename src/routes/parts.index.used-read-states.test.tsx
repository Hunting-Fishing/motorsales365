import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { onlineManager, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ListingCardData } from "@/components/listing-card";
import type { GridDensity } from "@/hooks/use-grid-density";
import { Route } from "./parts.index";

type CardProps = { listing: ListingCardData; compact?: boolean };
type MapProps = { listings: ListingCardData[] };
const state = vi.hoisted(() => ({
  browse: vi.fn<(request: { data: { limit: number } }) => Promise<unknown>>(),
  countries: vi.fn<() => Promise<unknown[]>>(),
  analytics: vi.fn(),
  card: vi.fn<(props: CardProps) => void>(),
  map: vi.fn<(props: MapProps) => void>(),
}));
vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: unknown) => ({ options }),
  Link: ({ to, children }: React.PropsWithChildren<{ to: string; search?: unknown }>) => (
    <a href={to}>{children}</a>
  ),
}));
vi.mock("@/components/site-layout", () => ({
  SiteLayout: ({ children }: React.PropsWithChildren) => (
    <main data-testid="parts-page">{children}</main>
  ),
}));
vi.mock("@/components/parts/parts-wizard", () => ({
  PartsWizard: () => <p>Synthetic guided finder</p>,
}));
vi.mock("@/components/parts/oem-search", () => ({ OemSearch: () => <p>Synthetic OEM search</p> }));
vi.mock("@/components/parts/partner-products-grid", () => ({
  PartnerProductsGrid: () => <p>Synthetic partner products</p>,
}));
vi.mock("@/components/parts/fitment-bar", () => ({
  FitmentBar: () => <p>Synthetic fitment bar</p>,
  loadStoredYmm: () => ({ make: "", model: "", year: "" }),
}));
vi.mock("@/components/parts/ph-trust-strip", () => ({ PhTrustStrip: () => null }));
vi.mock("@/components/parts/parts-pilot-hub", () => ({ PartsPilotHub: () => null }));
vi.mock("@/components/parts/category-mega-grid", () => ({ CategoryMegaGrid: () => null }));
vi.mock("@/components/parts/brand-rail", () => ({ BrandRail: () => null }));
vi.mock("@/components/marketplace/listing-legend", () => ({ ListingLegend: () => null }));
vi.mock("@/components/listing-card", () => ({
  ListingCard: (props: CardProps) => {
    state.card(props);
    return (
      <article data-testid="used-card">
        <h3>{props.listing.title}</h3>
        <p>{props.listing.price_php}</p>
      </article>
    );
  },
}));
vi.mock("@/components/marketplace/listings-map-view.lazy", () => ({
  ListingsMapView: (props: MapProps) => {
    state.map(props);
    return (
      <section data-testid="used-map">
        {props.listings.map((listing) => (
          <p key={listing.id}>{listing.title}</p>
        ))}
      </section>
    );
  },
}));
vi.mock("@/components/marketplace/listing-card-skeleton", () => ({
  ListingCardSkeletonGrid: ({ count }: { count: number }) => (
    <div data-testid="used-skeleton" data-count={count}>
      Synthetic listing skeletons
    </div>
  ),
}));
vi.mock("@/hooks/use-grid-density", async () => {
  const R = await import("react");
  return {
    useGridDensity: (initial: GridDensity = 3) => R.useState<GridDensity>(initial),
    densityGridClass: (density: GridDensity) => `synthetic-density-${density}`,
  };
});
vi.mock("@/lib/parts-search.functions", () => ({ browseUsedParts: state.browse }));
vi.mock("@/lib/parts-catalog.functions", () => ({ listPartsCountries: state.countries }));
vi.mock("@/lib/parts-analytics.functions", () => ({ logPartsFilterEvent: state.analytics }));

const Page = Route.options.component as React.ComponentType;
const clients: QueryClient[] = [];
const readError = "Used parts could not be loaded.";
const rawError = "PRIVATE synthetic used-parts provider detail";
const emptyCopy = "No used parts listed yet.";

function listing(id = "synthetic-used-a", title = "Synthetic used gearbox"): ListingCardData {
  return {
    id,
    title,
    price_php: 1234,
    region: "Synthetic region",
    city: "Synthetic city",
    seller_type: "private",
    boost_until: null,
    category_slug: "parts",
  };
}
function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((yes) => {
    resolve = yes;
  });
  return { promise, resolve };
}
function newClient() {
  const client = new QueryClient({
    // Different defaults make the source's explicit overrides observable.
    defaultOptions: {
      queries: {
        retry: 2,
        staleTime: 0,
        refetchOnWindowFocus: "always",
        refetchOnReconnect: "always",
      },
    },
  });
  clients.push(client);
  return client;
}
function show(options: { client?: QueryClient; copies?: number } = {}) {
  const client = options.client ?? newClient();
  const ui = () => (
    <QueryClientProvider client={client}>
      {Array.from({ length: options.copies ?? 1 }, (_, index) => (
        <Page key={index} />
      ))}
    </QueryClientProvider>
  );
  const view = render(ui());
  return { ...view, client, rerenderPage: () => view.rerender(ui()) };
}
function usedToggle(container?: HTMLElement) {
  const scope = container ? within(container) : screen;
  return scope.getByRole("button", { name: /Used & salvage parts \(Banawe network\)/ });
}
function openUsed(container?: HTMLElement) {
  fireEvent.click(usedToggle(container));
}
function usedQuery(client: QueryClient) {
  const query = client
    .getQueryCache()
    .getAll()
    .find((entry) => entry.queryKey[0] === "parts-hub-used");
  if (!query) throw new Error("Missing synthetic used-parts query");
  return query;
}
async function readFailure() {
  const alert = await screen.findByRole("alert");
  expect(alert).toHaveTextContent(readError);
  expect(document.body).not.toHaveTextContent(rawError);
  expect(screen.queryByText(emptyCopy)).not.toBeInTheDocument();
  expect(screen.queryByText("0 results")).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Map view" })).not.toBeInTheDocument();
  expect(screen.queryByTestId("used-card")).not.toBeInTheDocument();
  expect(screen.queryByTestId("used-map")).not.toBeInTheDocument();
  expect(screen.queryByTestId("used-skeleton")).not.toBeInTheDocument();
  return alert;
}

beforeEach(() => {
  onlineManager.setOnline(true);
  state.browse.mockReset().mockResolvedValue({ listings: [] });
  state.countries.mockReset().mockResolvedValue([]);
  state.analytics.mockReset().mockResolvedValue(undefined);
  state.card.mockClear();
  state.map.mockClear();
});
afterEach(() => {
  cleanup();
  for (const client of clients.splice(0)) client.clear();
  onlineManager.setOnline(true);
  expect(state.analytics).not.toHaveBeenCalled();
  vi.restoreAllMocks();
});

// Actual route/React/QueryClient/MarketplaceToolbar, with synthetic listing/map/
// skeleton and all external transport/fitment/analytics boundaries. No live
// request, customer/Auth/provider/analytics write or browser-map claim follows.
// No timer-based GC, retention, private-lifetime or durable-outcome acceptance.
describe("Parts hub used-listing read states", () => {
  it("does not browse while collapsed or when only other secondary utilities are opened", async () => {
    show();
    await waitFor(() => expect(state.countries).toHaveBeenCalledTimes(1));
    expect(usedToggle()).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(screen.getByRole("button", { name: /Guided finder/ }));
    expect(screen.getByText("Synthetic guided finder")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Order OEM \(dealer network\)/ }));
    expect(screen.getByText("Synthetic OEM search")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Live network stock" })).toHaveAttribute(
      "href",
      "/parts/network",
    );
    expect(screen.queryByRole("button", { name: "Map view" })).not.toBeInTheDocument();
    expect(state.browse).not.toHaveBeenCalled();
  });

  it("uses the page-instance key, unchanged limit30 DTO and explicit single-read options", async () => {
    const view = show();
    const query = usedQuery(view.client);
    expect(query.queryKey).toHaveLength(2);
    expect(query.queryKey[0]).toBe("parts-hub-used");
    expect(typeof query.queryKey[1]).toBe("string");
    expect(query.queryKey[1]).not.toBe("");
    expect(query.state.fetchStatus).toBe("idle");
    for (const [option, value] of [
      ["staleTime", Infinity],
      ["retry", false],
      ["refetchOnWindowFocus", false],
      ["refetchOnReconnect", false],
    ] as const) {
      expect(Reflect.get(query.options, option)).toBe(value);
    }
    openUsed();
    await screen.findByText(emptyCopy);
    expect(state.browse).toHaveBeenCalledExactlyOnceWith({ data: { limit: 30 } });
    expect(state.browse.mock.calls[0]).toHaveLength(1);
    expect(usedQuery(view.client)).toBe(query);
  });

  it("shows a loading toolbar and density-aware skeletons while pending, never healthy empty", async () => {
    const pending = deferred<unknown>();
    state.browse.mockReturnValueOnce(pending.promise);
    show();
    openUsed();
    await screen.findByText("Loading…");
    expect(screen.getByTestId("used-skeleton")).toHaveAttribute("data-count", "6");
    expect(screen.queryByText(emptyCopy)).not.toBeInTheDocument();
    expect(screen.queryByText("0 results")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "4 per row" }));
    expect(screen.getByRole("button", { name: "4 per row" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByTestId("used-skeleton")).toHaveAttribute("data-count", "8");
    expect(screen.getByTestId("used-skeleton").parentElement).toHaveClass("synthetic-density-4");
    expect(state.browse).toHaveBeenCalledTimes(1);
    await act(async () => {
      pending.resolve({ listings: [listing()] });
    });
    await screen.findByText("Synthetic used gearbox");
    expect(screen.queryByTestId("used-skeleton")).not.toBeInTheDocument();
    expect(screen.getByTestId("used-card").parentElement).toHaveClass("synthetic-density-4");
  });

  it("renders the genuine successful empty state with a healthy zero-result toolbar", async () => {
    show();
    openUsed();
    await screen.findByText(emptyCopy);
    expect(screen.getByText("0 results")).toBeInTheDocument();
    expect(screen.queryByText("Loading…")).not.toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Retry used parts" })).not.toBeInTheDocument();
  });

  it("preserves original listing identities, compact grid, map and density toolbar callbacks", async () => {
    const rows = [listing(), listing("synthetic-used-b", "Synthetic used door")];
    state.browse.mockResolvedValue({ listings: rows });
    const view = show();
    openUsed();
    await screen.findByText("Synthetic used door");
    expect(screen.getByText("2 results")).toBeInTheDocument();
    expect(
      state.card.mock.calls.find(([props]) => props.listing.id === rows[0].id)?.[0].listing,
    ).toBe(rows[0]);
    expect(
      state.card.mock.calls.find(([props]) => props.listing.id === rows[1].id)?.[0],
    ).toMatchObject({ listing: rows[1], compact: true });
    expect(usedQuery(view.client).state.data).toBe(rows);
    fireEvent.click(screen.getByRole("button", { name: "2 per row" }));
    expect(screen.getAllByTestId("used-card")[0].parentElement).toHaveClass("synthetic-density-2");
    fireEvent.click(screen.getByRole("button", { name: "Map view" }));
    expect(screen.getByRole("button", { name: "Map view" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByTestId("used-map")).toHaveTextContent("Synthetic used door");
    expect(state.map.mock.calls.at(-1)?.[0].listings).toBe(rows);
    expect(screen.queryByTestId("used-card")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Grid view" }));
    expect(screen.getAllByTestId("used-card")).toHaveLength(2);
    expect(screen.queryByTestId("used-map")).not.toBeInTheDocument();
    expect(state.browse).toHaveBeenCalledTimes(1);
  });

  it("reuses a successful same-mount read through close and reopen without another request", async () => {
    state.browse.mockResolvedValue({ listings: [listing()] });
    const view = show();
    openUsed();
    await screen.findByText("Synthetic used gearbox");
    const original = usedQuery(view.client);
    openUsed();
    expect(screen.queryByTestId("used-card")).not.toBeInTheDocument();
    openUsed();
    await screen.findByText("Synthetic used gearbox");
    view.rerenderPage();
    expect(usedQuery(view.client)).toBe(original);
    expect(state.browse).toHaveBeenCalledTimes(1);
  });

  it("keeps a close-before-settlement result out of the closed UI and reuses its later success", async () => {
    const pending = deferred<unknown>();
    state.browse.mockReturnValueOnce(pending.promise);
    show();
    openUsed();
    await screen.findByText("Loading…");
    openUsed();
    await act(async () => {
      pending.resolve({ listings: [listing()] });
    });
    expect(screen.queryByText("Synthetic used gearbox")).not.toBeInTheDocument();
    openUsed();
    await screen.findByText("Synthetic used gearbox");
    expect(state.browse).toHaveBeenCalledTimes(1);
  });

  it("does not adopt a different reader's prefilled cache", async () => {
    const pending = deferred<unknown>();
    const client = newClient();
    client.setQueryData(
      ["parts-hub-used", "synthetic-inherited-reader"],
      [listing("old", "Inherited used listing")],
    );
    state.browse.mockReturnValueOnce(pending.promise);
    show({ client });
    openUsed();
    await screen.findByText("Loading…");
    expect(screen.queryByText("Inherited used listing")).not.toBeInTheDocument();
    expect(state.browse).toHaveBeenCalledTimes(1);
    await act(async () => {
      pending.resolve({ listings: [listing()] });
    });
    await screen.findByText("Synthetic used gearbox");
  });

  it("starts a separate fresh read after a new page mount on the same QueryClient", async () => {
    const client = newClient();
    state.browse.mockResolvedValueOnce({ listings: [listing("first", "First page used listing")] });
    const first = show({ client });
    openUsed();
    await screen.findByText("First page used listing");
    const firstKey = usedQuery(client).queryKey;
    first.unmount();
    const pending = deferred<unknown>();
    state.browse.mockReturnValueOnce(pending.promise);
    show({ client });
    openUsed();
    await screen.findByText("Loading…");
    expect(screen.queryByText("First page used listing")).not.toBeInTheDocument();
    const secondQuery = client
      .getQueryCache()
      .getAll()
      .find((entry) => entry.queryKey[0] === "parts-hub-used" && entry.queryKey[1] !== firstKey[1]);
    expect(secondQuery).toBeDefined();
    expect(state.browse).toHaveBeenCalledTimes(2);
    await act(async () => {
      pending.resolve({ listings: [listing("second", "Second page used listing")] });
    });
    await screen.findByText("Second page used listing");
  });

  it("isolates simultaneously mounted page readers rather than sharing the first instance's data", async () => {
    const first = deferred<unknown>();
    const second = deferred<unknown>();
    state.browse.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);
    const view = show({ copies: 2 });
    const pages = screen.getAllByTestId("parts-page");
    openUsed(pages[0]);
    openUsed(pages[1]);
    await waitFor(() => expect(state.browse).toHaveBeenCalledTimes(2));
    const queries = view.client
      .getQueryCache()
      .getAll()
      .filter((entry) => entry.queryKey[0] === "parts-hub-used");
    expect(queries).toHaveLength(2);
    expect(new Set(queries.map((entry) => entry.queryKey[1])).size).toBe(2);
    await act(async () => {
      first.resolve({ listings: [listing("first", "Instance A listing")] });
    });
    await within(pages[0]).findByText("Instance A listing");
    expect(within(pages[1]).queryByText("Instance A listing")).not.toBeInTheDocument();
    expect(within(pages[1]).getByText("Loading…")).toBeInTheDocument();
    await act(async () => {
      second.resolve({ listings: [listing("second", "Instance B listing")] });
    });
    await within(pages[1]).findByText("Instance B listing");
    expect(within(pages[0]).queryByText("Instance B listing")).not.toBeInTheDocument();
  });

  it.each([
    ["Error", new Error(rawError)],
    ["string", rawError],
    ["object", { message: rawError }],
  ])(
    "shows only the generic read failure for a rejected %s and does not automatically retry",
    async (_label, error) => {
      state.browse.mockRejectedValue(error);
      const view = show();
      openUsed();
      await readFailure();
      view.rerenderPage();
      await act(async () => {
        await Promise.resolve();
      });
      expect(state.browse).toHaveBeenCalledTimes(1);
      expect(screen.getByRole("button", { name: "Retry used parts" })).toBeEnabled();
    },
  );

  it("allows an explicit read-only retry and shows pending rather than empty until it succeeds", async () => {
    const pending = deferred<unknown>();
    state.browse.mockRejectedValueOnce(new Error(rawError)).mockReturnValueOnce(pending.promise);
    show();
    openUsed();
    await readFailure();
    fireEvent.click(screen.getByRole("button", { name: "Retry used parts" }));
    await screen.findByText("Loading…");
    expect(screen.queryByText(emptyCopy)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Retry used parts" })).not.toBeInTheDocument();
    expect(state.browse).toHaveBeenCalledTimes(2);
    await act(async () => {
      pending.resolve({ listings: [listing()] });
    });
    await screen.findByText("Synthetic used gearbox");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(state.browse.mock.calls).toEqual([[{ data: { limit: 30 } }], [{ data: { limit: 30 } }]]);
  });

  it("keeps a failed explicit retry generic and recoverable without a retry loop", async () => {
    state.browse.mockRejectedValue(new Error(rawError));
    const view = show();
    openUsed();
    await readFailure();
    fireEvent.click(screen.getByRole("button", { name: "Retry used parts" }));
    await waitFor(() => expect(state.browse).toHaveBeenCalledTimes(2));
    await readFailure();
    view.rerenderPage();
    expect(screen.getByRole("button", { name: "Retry used parts" })).toBeEnabled();
    expect(state.browse).toHaveBeenCalledTimes(2);
  });

  it("masks cached rows and the toolbar after a refetch failure and blocks duplicate pending retries", async () => {
    const pending = deferred<unknown>();
    state.browse
      .mockResolvedValueOnce({ listings: [listing()] })
      .mockRejectedValueOnce(new Error(rawError))
      .mockReturnValueOnce(pending.promise);
    const view = show();
    openUsed();
    await screen.findByText("Synthetic used gearbox");
    await act(async () => {
      await view.client.refetchQueries({ queryKey: ["parts-hub-used"] });
    });
    await readFailure();
    const retry = screen.getByRole("button", { name: "Retry used parts" });
    fireEvent.click(retry);
    await waitFor(() => expect(retry).toBeDisabled());
    expect(screen.queryByText("Synthetic used gearbox")).not.toBeInTheDocument();
    fireEvent.click(retry);
    fireEvent.click(retry);
    expect(state.browse).toHaveBeenCalledTimes(3);
    await act(async () => {
      pending.resolve({ listings: [listing("recovered", "Recovered used listing")] });
    });
    await screen.findByText("Recovered used listing");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(state.browse).toHaveBeenCalledTimes(3);
  });

  it("disables error recovery during a paused read rather than dispatching while offline", async () => {
    const pending = deferred<unknown>();
    state.browse
      .mockResolvedValueOnce({ listings: [listing()] })
      .mockRejectedValueOnce(new Error(rawError))
      .mockReturnValueOnce(pending.promise);
    const view = show();
    openUsed();
    await screen.findByText("Synthetic used gearbox");
    await act(async () => {
      await view.client.refetchQueries({ queryKey: ["parts-hub-used"] });
    });
    await readFailure();
    onlineManager.setOnline(false);
    fireEvent.click(screen.getByRole("button", { name: "Retry used parts" }));
    await waitFor(() => expect(usedQuery(view.client).state.fetchStatus).toBe("paused"));
    const retry = screen.getByRole("button", { name: "Retry used parts" });
    await waitFor(() => expect(retry).toBeDisabled());
    fireEvent.click(retry);
    expect(state.browse).toHaveBeenCalledTimes(2);
    await act(async () => {
      onlineManager.setOnline(true);
    });
    await waitFor(() => expect(state.browse).toHaveBeenCalledTimes(3));
    await act(async () => {
      pending.resolve({ listings: [] });
    });
    await screen.findByText(emptyCopy);
  });

  it.each([
    ["null result", null],
    ["undefined result", undefined],
    ["array result", []],
    ["missing listings", {}],
    ["null listings", { listings: null }],
    ["undefined listings", { listings: undefined }],
    ["object listings", { listings: {} }],
    ["string listings", { listings: "[]" }],
    ["boolean listings", { listings: false }],
    ["numeric listings", { listings: 0 }],
  ])(
    "rejects malformed %s without a healthy empty toolbar or implicit retries",
    async (_label, result) => {
      state.browse.mockResolvedValue(result);
      show();
      openUsed();
      await readFailure();
      expect(state.browse).toHaveBeenCalledExactlyOnceWith({ data: { limit: 30 } });
      expect(screen.getByRole("button", { name: "Retry used parts" })).toBeEnabled();
    },
  );
});
