// @vitest-environment jsdom
import * as React from "react";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { QueryClient } from "@tanstack/react-query";
import type {
  ComparisonListingsResult,
  ComparisonMarketResult,
  PublicComparisonListing,
} from "@/lib/listing-comparison.functions";
import { comparisonDistanceKm, summarizeComparisonPrices } from "@/lib/comparison-summary";
import {
  COMPARISON_CATEGORY_SPEC_KEYS,
  COMPARISON_CATEGORY_SPEC_PROJECTION,
  COMPARISON_CATEGORY_SPECS,
  formatComparisonCategorySpec,
  getComparisonCategorySpecs,
  type ComparisonCategory,
  type ComparisonCategorySpecKey,
} from "@/lib/comparison-category-specs";
import { BODY_TYPES } from "@/lib/category-attributes";

const transport = vi.hoisted(() => ({ listings: vi.fn(), market: vi.fn() }));

vi.mock("@/lib/listing-comparison.functions", () => ({
  getComparisonListings: transport.listings,
  getComparisonMarket: transport.market,
}));
vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock("@tanstack/react-router", async () => {
  const react = await import("react");
  return {
    createFileRoute: () => (options: unknown) => options,
    Link: ({
      to,
      params,
      children,
      ...props
    }: {
      to: string;
      params?: { id: string };
      children?: React.ReactNode;
    } & React.AnchorHTMLAttributes<HTMLAnchorElement>) =>
      react.createElement(
        "a",
        {
          ...props,
          href: to === "/listing/$id" ? `/listing/${params?.id}` : to,
        },
        children,
      ),
  };
});
vi.mock("@/components/site-layout", async () => {
  const react = await import("react");
  return {
    SiteLayout: ({ children }: { children?: React.ReactNode }) =>
      react.createElement("div", { "data-testid": "layout-boundary" }, children),
  };
});

const KEY = "365_listing_comparison_v1";
const IDS = [
  "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1",
  "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb2",
  "cccccccc-cccc-4ccc-8ccc-ccccccccccc3",
  "dddddddd-dddd-4ddd-8ddd-ddddddddddd4",
  "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee5",
] as const;

function listing(id: string = IDS[0], title = "Alpha public car"): PublicComparisonListing {
  return {
    id,
    title,
    categorySlug: "car",
    status: "active",
    coverUrl: null,
    pricing: {
      hidden: false,
      askingPhp: 100000,
      monthlyPhp: 1000,
      downPaymentPhp: 20000,
      negotiable: true,
    },
    location: { city: "Manila", region: "Metro Manila", lat: 0, lng: 1 },
    specs: {
      make: "Toyota",
      model: "Vios",
      year: "2020",
      engine: "1.3L",
      transmission: "Manual",
      fuel: "Gasoline",
      partType: null,
      partBrand: null,
      oemAftermarket: null,
    },
    categorySpecs: Object.fromEntries(
      COMPARISON_CATEGORY_SPEC_KEYS.map((key) => [key, null]),
    ) as PublicComparisonListing["categorySpecs"],
    seller: { type: "private", verification: "unavailable", tier: "unavailable" },
  };
}

function market(
  prices: number[] = [50000, 100000, 150000],
  matchCount = prices.length,
): ComparisonMarketResult {
  return { samplePricesPhp: prices, matchCount, sampleLimit: 200 };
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

const clients = new Set<QueryClient>();
const originalGeolocation = Object.getOwnPropertyDescriptor(navigator, "geolocation");

beforeEach(() => {
  cleanup();
  vi.restoreAllMocks();
  window.localStorage.clear();
  transport.listings.mockReset().mockResolvedValue({ listings: [listing()], unavailableIds: [] });
  transport.market.mockReset().mockResolvedValue(market());
});
afterEach(() => {
  cleanup();
  for (const client of clients) client.clear();
  clients.clear();
  vi.restoreAllMocks();
  if (originalGeolocation) Object.defineProperty(navigator, "geolocation", originalGeolocation);
  else Reflect.deleteProperty(navigator, "geolocation");
});

/** Fresh production module state, while React and each Query context stay paired. */
async function fixture(seed: unknown = []) {
  window.localStorage.setItem(KEY, typeof seed === "string" ? seed : JSON.stringify(seed));
  vi.resetModules();
  vi.doMock("react", () => React);
  const [store, toggle, route, query] = await Promise.all([
    import("@/hooks/use-listing-comparison"),
    import("@/components/listings/compare-toggle"),
    import("@/routes/compare"),
    import("@tanstack/react-query"),
  ]);
  const client = new query.QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        refetchOnWindowFocus: false,
        refetchOnReconnect: false,
      },
    },
  });
  clients.add(client);
  const Probe = () => (
    <div data-testid="tray-ids">{JSON.stringify(store.useListingComparison())}</div>
  );
  return {
    store,
    client,
    Probe,
    renderProbe: () => render(<Probe />),
    renderToggle: (id: string = IDS[0], title = "Alpha") =>
      render(<toggle.CompareToggle id={id} title={title} />),
    renderPage: () =>
      render(
        <query.QueryClientProvider client={client}>
          <route.ComparePage />
        </query.QueryClientProvider>,
      ),
  };
}

const tray = () => JSON.parse(screen.getByTestId("tray-ids").textContent ?? "[]") as string[];
const row = (name: string) => screen.getByRole("rowheader", { name }).closest("tr")!;
async function ready() {
  return screen.findByRole("table");
}
async function explore() {
  fireEvent.click(
    screen.getByRole("button", { name: "Explore price versus public asking prices" }),
  );
  return screen.findByRole("heading", { name: "Public asking-price information" });
}
function priceRegion() {
  return screen
    .getByRole("heading", { name: "Public asking-price information" })
    .closest("section")!;
}
function position(lat: number, lng: number): GeolocationPosition {
  return {
    coords: {
      latitude: lat,
      longitude: lng,
      accuracy: 100,
      altitude: null,
      altitudeAccuracy: null,
      heading: null,
      speed: null,
    },
    timestamp: 1,
  } as GeolocationPosition;
}
function geolocation() {
  const successes: PositionCallback[] = [];
  const errors: Array<PositionErrorCallback | null | undefined> = [];
  const getCurrentPosition = vi.fn(
    (success: PositionCallback, error?: PositionErrorCallback | null) => {
      successes.push(success);
      errors.push(error);
    },
  );
  Object.defineProperty(navigator, "geolocation", {
    configurable: true,
    value: { getCurrentPosition },
  });
  return { successes, errors, getCurrentPosition };
}

describe("public comparison selection and actual toggle", () => {
  it("hydrates only normalized public IDs and shows the current pressed state", async () => {
    const f = await fixture([IDS[0].toUpperCase(), IDS[1]]);
    f.renderProbe();
    f.renderToggle();
    expect(tray()).toEqual([IDS[0], IDS[1]]);
    expect(screen.getByRole("button", { name: "Remove from comparison: Alpha" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("link", { name: "View comparison (2/4)" })).toHaveAttribute(
      "href",
      "/compare",
    );
  });

  it("rejects entire malformed persisted trays without partially admitting values", async () => {
    const invalidSeeds = [
      ["invalid JSON", "{"],
      ["object", {}],
      ["null", null],
      ["nonstring", [1]],
      ["invalid UUID", ["not-a-listing"]],
      ["invalid version", ["aaaaaaaa-aaaa-0aaa-8aaa-aaaaaaaaaaa1"]],
      ["duplicate after case folding", [IDS[0], IDS[0].toUpperCase()]],
      ["over limit", [...IDS]],
    ];
    for (const [name, seed] of invalidSeeds) {
      const f = await fixture(seed);
      const view = f.renderProbe();
      expect(tray(), String(name)).toEqual([]);
      view.unmount();
    }
  });

  it("enforces four IDs, supports removal and never persists listing rows", async () => {
    const f = await fixture();
    f.renderProbe();
    for (const id of IDS.slice(0, 4))
      act(() => {
        expect(f.store.toggleComparisonId(id)).toBe("added");
      });
    act(() => {
      expect(f.store.toggleComparisonId(IDS[4])).toBe("full");
    });
    expect(tray()).toEqual(IDS.slice(0, 4));
    act(() => {
      expect(f.store.toggleComparisonId(IDS[1].toUpperCase())).toBe("removed");
    });
    act(() => {
      expect(f.store.toggleComparisonId(IDS[4])).toBe("added");
    });
    expect(JSON.parse(localStorage.getItem(KEY)!)).toEqual([IDS[0], IDS[2], IDS[3], IDS[4]]);
    act(() => f.store.clearComparison());
    expect(tray()).toEqual([]);
    expect(localStorage.getItem(KEY)).toBe("[]");
  });

  it("does not admit blank, malformed, whitespace-padded or invalid-variant IDs", async () => {
    const f = await fixture();
    f.renderProbe();
    for (const id of ["", "not-uuid", ` ${IDS[0]}`, "aaaaaaaa-aaaa-4aaa-7aaa-aaaaaaaaaaa1"])
      act(() => {
        expect(f.store.toggleComparisonId(id)).toBe("invalid");
      });
    expect(tray()).toEqual([]);
  });

  it("updates all observers for add/remove and exposes an honest full-tray message", async () => {
    const f = await fixture(IDS.slice(0, 4));
    f.renderProbe();
    f.renderToggle(IDS[4], "Fifth");
    fireEvent.click(screen.getByRole("button", { name: "Add to comparison: Fifth" }));
    expect(screen.getByRole("status")).toHaveTextContent(
      "Compare up to 4 listings. Remove one first.",
    );
    act(() => {
      f.store.toggleComparisonId(IDS[0]);
    });
    fireEvent.click(screen.getByRole("button", { name: "Add to comparison: Fifth" }));
    expect(tray()).toEqual([IDS[1], IDS[2], IDS[3], IDS[4]]);
    expect(screen.getByRole("button", { name: "Remove from comparison: Fifth" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    fireEvent.click(screen.getByRole("button", { name: "Remove from comparison: Fifth" }));
    expect(tray()).toEqual([IDS[1], IDS[2], IDS[3]]);
  });

  it("reports an invalid toggle without adding it", async () => {
    const f = await fixture();
    f.renderToggle("bad-id", "Invalid");
    fireEvent.click(screen.getByRole("button", { name: "Add to comparison: Invalid" }));
    expect(screen.getByRole("status")).toHaveTextContent(
      "This listing cannot be added to comparison.",
    );
    expect(screen.queryByRole("link", { name: /View comparison/ })).not.toBeInTheDocument();
  });

  it("consumes matching cross-tab storage events, ignores unrelated events and handles clear", async () => {
    const f = await fixture([IDS[0]]);
    f.renderProbe();
    act(() =>
      window.dispatchEvent(
        new StorageEvent("storage", {
          key: "other",
          storageArea: localStorage,
          newValue: JSON.stringify([IDS[1]]),
        }),
      ),
    );
    act(() =>
      window.dispatchEvent(
        new StorageEvent("storage", {
          key: KEY,
          storageArea: sessionStorage,
          newValue: JSON.stringify([IDS[1]]),
        }),
      ),
    );
    expect(tray()).toEqual([IDS[0]]);
    act(() =>
      window.dispatchEvent(
        new StorageEvent("storage", {
          key: KEY,
          storageArea: localStorage,
          newValue: JSON.stringify([IDS[1].toUpperCase()]),
        }),
      ),
    );
    expect(tray()).toEqual([IDS[1]]);
    act(() =>
      window.dispatchEvent(
        new StorageEvent("storage", {
          key: KEY,
          storageArea: localStorage,
          newValue: JSON.stringify([IDS[1], IDS[1]]),
        }),
      ),
    );
    expect(tray()).toEqual([]);
    act(() => {
      f.store.toggleComparisonId(IDS[2]);
    });
    act(() =>
      window.dispatchEvent(new StorageEvent("storage", { key: null, storageArea: localStorage })),
    );
    expect(tray()).toEqual([]);
  });

  it("keeps a usable in-memory tray when storage reads and writes throw", async () => {
    const f = await fixture();
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked read");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked write");
    });
    f.renderProbe();
    act(() => {
      f.store.toggleComparisonId(IDS[0]);
    });
    expect(tray()).toEqual([IDS[0]]);
    act(() => {
      f.store.toggleComparisonId(IDS[1]);
    });
    expect(tray()).toEqual([IDS[0], IDS[1]]);
    act(() => {
      f.store.toggleComparisonId(IDS[0]);
    });
    expect(tray()).toEqual([IDS[1]]);
  });

  it("uses the empty SSR snapshot without reading browser storage", async () => {
    const f = await fixture([IDS[0]]);
    const read = vi.spyOn(Storage.prototype, "getItem");
    expect(renderToString(<f.Probe />)).toContain("[]");
    expect(read).not.toHaveBeenCalled();
    f.renderProbe();
    expect(tray()).toEqual([IDS[0]]);
  });
});

describe("actual public comparison page", () => {
  it("carries an actual toggle's public ID into the page read and back to an empty tray", async () => {
    const f = await fixture();
    f.renderToggle(IDS[0].toUpperCase(), "Alpha");
    f.renderPage();
    expect(
      screen.getByRole("heading", { name: "Your comparison tray is empty" }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Add to comparison: Alpha" }));
    await ready();
    expect(transport.listings).toHaveBeenCalledWith(
      expect.objectContaining({ data: { ids: [IDS[0]] } }),
    );
    expect(screen.getByRole("link", { name: "Alpha public car" })).toHaveAttribute(
      "href",
      `/listing/${IDS[0]}`,
    );
    expect(screen.getByRole("button", { name: "Remove from comparison: Alpha" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    fireEvent.click(screen.getByRole("button", { name: "Remove from comparison: Alpha" }));
    expect(
      screen.getByRole("heading", { name: "Your comparison tray is empty" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("renders the empty tray without server or geolocation dispatch", async () => {
    const geo = geolocation();
    const f = await fixture();
    f.renderPage();
    expect(
      screen.getByRole("heading", { name: "Your comparison tray is empty" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Browse listings" })).toHaveAttribute("href", "/");
    expect(transport.listings).not.toHaveBeenCalled();
    expect(transport.market).not.toHaveBeenCalled();
    expect(geo.getCurrentPosition).not.toHaveBeenCalled();
  });

  it("passes the current IDs and consumed AbortSignal while showing loading rather than rows", async () => {
    const pending = deferred<ComparisonListingsResult>();
    transport.listings.mockReturnValue(pending.promise);
    const f = await fixture([IDS[0], IDS[1]]);
    f.renderPage();
    expect(screen.getByRole("status")).toHaveTextContent("Loading public comparison");
    await waitFor(() => expect(transport.listings).toHaveBeenCalledTimes(1));
    const args = transport.listings.mock.calls[0][0];
    expect(args.data).toEqual({ ids: [IDS[0], IDS[1]] });
    expect(args.signal).toBeInstanceOf(AbortSignal);
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    await act(async () => pending.resolve({ listings: [listing()], unavailableIds: [IDS[1]] }));
    await ready();
    const query = f.client.getQueryCache().findAll({ queryKey: ["public-listing-comparison"] })[0];
    expect(query.options).toMatchObject({
      retry: false,
      gcTime: 0,
      staleTime: 0,
      refetchOnMount: "always",
    });
  });

  it("shows public columns, separate price kinds, specs, cities and explicitly unavailable trust/tier", async () => {
    const beta = {
      ...listing(IDS[1], "Beta public parts"),
      categorySlug: "parts",
      coverUrl: "https://example.test/public.webp",
    };
    beta.specs = {
      ...beta.specs,
      make: null,
      model: null,
      engine: null,
      partType: "Brake pads",
      partBrand: "Public Brand",
      oemAftermarket: "OEM",
    };
    transport.listings.mockResolvedValue({ listings: [listing(), beta], unavailableIds: [] });
    const f = await fixture([IDS[0], IDS[1]]);
    f.renderPage();
    await ready();
    expect(screen.getAllByRole("columnheader")).toHaveLength(3);
    expect(screen.getByRole("link", { name: "Alpha public car" })).toHaveAttribute(
      "href",
      `/listing/${IDS[0]}`,
    );
    expect(row("Asking price (PHP)")).toHaveTextContent("100,000");
    expect(row("Monthly (PHP)")).toHaveTextContent("1,000");
    expect(row("Down payment (PHP)")).toHaveTextContent("20,000");
    expect(row("make")).toHaveTextContent("Toyota");
    expect(row("make")).toHaveTextContent("Not provided");
    expect(row("part Type")).toHaveTextContent("Brake pads");
    expect(row("Location")).toHaveTextContent("Manila, Metro Manila");
    expect(row("Distance")).toHaveTextContent("Not available");
    expect(row("Seller verification")).toHaveTextContent(
      "Not available in this public comparison source",
    );
    expect(row("Seller tier")).toHaveTextContent("Not available in this public comparison source");
    expect(
      screen.getByText(/No seller contact, private documents or subscription records are loaded/),
    ).toBeInTheDocument();
    expect(transport.market).not.toHaveBeenCalled();
  });

  it("removes unavailable IDs through the actual tray without inventing public listing data", async () => {
    transport.listings.mockImplementation(({ data }: { data: { ids: string[] } }) =>
      Promise.resolve({
        listings: [listing()],
        unavailableIds: data.ids.includes(IDS[1]) ? [IDS[1]] : [],
      }),
    );
    const f = await fixture([IDS[0], IDS[1]]);
    f.renderPage();
    await ready();
    expect(
      screen.getByText("1 pinned listing(s) are unavailable to public comparison."),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Remove unavailable listing 1" }));
    await waitFor(() =>
      expect(transport.listings).toHaveBeenLastCalledWith(
        expect.objectContaining({ data: { ids: [IDS[0]] } }),
      ),
    );
    await ready();
    expect(screen.queryByText(/pinned listing\(s\) are unavailable/)).not.toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem(KEY)!)).toEqual([IDS[0]]);
  });

  it("shows a generic read failure and permits a successful explicit retry", async () => {
    transport.listings
      .mockRejectedValueOnce(new Error("PRIVATE_PROVIDER_DETAIL"))
      .mockResolvedValueOnce({ listings: [listing()], unavailableIds: [] });
    const f = await fixture([IDS[0]]);
    f.renderPage();
    expect(await screen.findByRole("alert")).toHaveTextContent("Comparison could not be loaded");
    expect(document.body).not.toHaveTextContent("PRIVATE_PROVIDER_DETAIL");
    fireEvent.click(screen.getByRole("button", { name: "Retry comparison" }));
    await ready();
    expect(screen.getByRole("link", { name: "Alpha public car" })).toBeInTheDocument();
  });

  it("does not revive an abort-ignoring old-ID response after selection changes", async () => {
    const old = deferred<ComparisonListingsResult>();
    const current = deferred<ComparisonListingsResult>();
    transport.listings.mockReturnValueOnce(old.promise).mockReturnValueOnce(current.promise);
    const f = await fixture([IDS[0]]);
    f.renderPage();
    await waitFor(() => expect(transport.listings).toHaveBeenCalledTimes(1));
    const oldSignal = transport.listings.mock.calls[0][0].signal as AbortSignal;
    act(() => {
      f.store.toggleComparisonId(IDS[1]);
    });
    await waitFor(() => expect(transport.listings).toHaveBeenCalledTimes(2));
    expect(oldSignal.aborted).toBe(true);
    await act(async () =>
      current.resolve({ listings: [listing(IDS[1], "Current Beta")], unavailableIds: [IDS[0]] }),
    );
    await ready();
    await act(async () =>
      old.resolve({ listings: [listing(IDS[0], "Retired Alpha")], unavailableIds: [] }),
    );
    expect(screen.getByRole("link", { name: "Current Beta" })).toBeInTheDocument();
    expect(screen.queryByText("Retired Alpha")).not.toBeInTheDocument();
  });

  it("masks existing rows throughout refetch and after refetch failure", async () => {
    const refresh = deferred<ComparisonListingsResult>();
    transport.listings
      .mockResolvedValueOnce({ listings: [listing()], unavailableIds: [] })
      .mockReturnValueOnce(refresh.promise);
    const f = await fixture([IDS[0]]);
    f.renderPage();
    await ready();
    act(() => {
      void f.client.invalidateQueries({ queryKey: ["public-listing-comparison"] });
    });
    await screen.findByText("Loading public comparison…");
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    await act(async () => refresh.reject(new Error("PRIVATE_REFRESH_DETAIL")));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "No cached listing information is shown",
    );
    expect(screen.queryByRole("link", { name: "Alpha public car" })).not.toBeInTheDocument();
    expect(document.body).not.toHaveTextContent("PRIVATE_REFRESH_DETAIL");
  });

  it("requests location only on explicit activation and clears it without sending or persisting it", async () => {
    const geo = geolocation();
    const f = await fixture([IDS[0]]);
    f.renderPage();
    await ready();
    expect(geo.getCurrentPosition).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Show distance from me" }));
    expect(geo.getCurrentPosition).toHaveBeenCalledWith(
      expect.any(Function),
      expect.any(Function),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 },
    );
    act(() => geo.successes[0](position(0, 0)));
    expect(row("Distance")).toHaveTextContent("111.2 km straight-line");
    expect(
      screen.getByText(/Your location stays in this page; it is not sent or saved/),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Show distance from me" }));
    fireEvent.click(screen.getByRole("button", { name: "Clear my location" }));
    act(() => geo.successes[1](position(10, 10)));
    expect(row("Distance")).toHaveTextContent("Not available");
    expect(screen.queryByRole("button", { name: "Clear my location" })).not.toBeInTheDocument();
    expect(transport.listings).toHaveBeenCalledTimes(1);
    expect(transport.market).not.toHaveBeenCalled();
    expect(JSON.parse(localStorage.getItem(KEY)!)).toEqual([IDS[0]]);
  });

  it("contains permission denial and retains listed cities", async () => {
    const geo = geolocation();
    const f = await fixture([IDS[0]]);
    f.renderPage();
    await ready();
    fireEvent.click(screen.getByRole("button", { name: "Show distance from me" }));
    act(() =>
      geo.errors[0]?.({
        code: 1,
        message: "denied",
        PERMISSION_DENIED: 1,
        POSITION_UNAVAILABLE: 2,
        TIMEOUT: 3,
      }),
    );
    expect(screen.getByText(/Location was not available/)).toBeInTheDocument();
    expect(row("Distance")).toHaveTextContent("Not available");
    expect(row("Location")).toHaveTextContent("Manila");
  });

  it("does not apply a retired geolocation callback to a later comparison instance", async () => {
    const geo = geolocation();
    transport.listings.mockImplementation(({ data }: { data: { ids: string[] } }) =>
      Promise.resolve({
        listings: [listing(data.ids[0], data.ids[0] === IDS[0] ? "Alpha" : "Beta")],
        unavailableIds: [],
      }),
    );
    const f = await fixture([IDS[0]]);
    f.renderPage();
    await ready();
    fireEvent.click(screen.getByRole("button", { name: "Show distance from me" }));
    act(() => f.store.clearComparison());
    expect(
      screen.getByRole("heading", { name: "Your comparison tray is empty" }),
    ).toBeInTheDocument();
    act(() => {
      f.store.toggleComparisonId(IDS[1]);
    });
    await ready();
    act(() => geo.successes[0](position(0, 0)));
    expect(row("Distance")).toHaveTextContent("Not available");
    expect(screen.queryByRole("button", { name: "Clear my location" })).not.toBeInTheDocument();
  });
});

describe("actual filtered public-price view", () => {
  it("loads only on opt-in, omits blank filters and displays the bounded sample contract", async () => {
    transport.market.mockResolvedValue(
      market(
        Array.from({ length: 200 }, (_, i) => i + 1),
        250,
      ),
    );
    const f = await fixture([IDS[0]]);
    f.renderPage();
    await ready();
    expect(transport.market).not.toHaveBeenCalled();
    await explore();
    await screen.findByText("Sample median");
    const args = transport.market.mock.calls[0][0];
    expect(args.data).toEqual({
      category: "car",
      priceKind: "asking",
      make: "Toyota",
      model: "Vios",
      year: "2020",
      region: "Metro Manila",
    });
    expect(args.signal).toBeInstanceOf(AbortSignal);
    const region = priceRegion();
    expect(region).toHaveTextContent("250 matching public listing(s); 200 prices sampled.");
    expect(region).toHaveTextContent(
      "Limited to the 200 most recently published matches; incomplete coverage.",
    );
    expect(region).toHaveTextContent("not completed sales or an appraisal");
    expect(region).toHaveTextContent("Coverage is 365 public listings only");
    expect(region).toHaveTextContent("Read at");
    expect(within(region).getByLabelText("year")).toHaveAttribute("maxlength", "16");
  });

  it("separates draft filters from applied filters and trims sparse payloads", async () => {
    const f = await fixture([IDS[0]]);
    f.renderPage();
    await ready();
    await explore();
    await screen.findByText("Sample median");
    const region = priceRegion();
    fireEvent.change(within(region).getByLabelText("category"), { target: { value: " parts " } });
    fireEvent.change(within(region).getByLabelText("make"), { target: { value: " Honda " } });
    fireEvent.change(within(region).getByLabelText("model"), { target: { value: " " } });
    fireEvent.change(within(region).getByLabelText("year"), { target: { value: " 2021 " } });
    fireEvent.change(within(region).getByLabelText("region"), { target: { value: " " } });
    fireEvent.change(within(region).getByLabelText("city"), { target: { value: " Cebu " } });
    fireEvent.change(within(region).getByRole("combobox", { name: "Price basis" }), {
      target: { value: "monthly" },
    });
    expect(transport.market).toHaveBeenCalledTimes(1);
    fireEvent.click(within(region).getByRole("button", { name: "Apply filters" }));
    await waitFor(() => expect(transport.market).toHaveBeenCalledTimes(2));
    expect(transport.market.mock.calls[1][0].data).toEqual({
      category: "parts",
      priceKind: "monthly",
      make: "Honda",
      year: "2021",
      city: "Cebu",
    });
    await screen.findByText("Sample median");
    expect(region).toHaveTextContent("Outside the applied filters — no comparison");
    fireEvent.click(within(region).getByRole("button", { name: "Broaden filters" }));
    await waitFor(() => expect(transport.market).toHaveBeenCalledTimes(3));
    expect(transport.market.mock.calls[2][0].data).toEqual({
      category: "parts",
      priceKind: "monthly",
    });
    for (const field of ["make", "model", "year", "region", "city"])
      expect(within(region).getByLabelText(field)).toHaveValue("");
  });

  it.each([
    ["asking", "9900.0% above"],
    ["monthly", "0.0% above"],
    ["down_payment", "1900.0% above"],
  ])("compares only the selected %s price basis", async (kind, expected) => {
    transport.market.mockResolvedValue(market([500, 1000, 1500]));
    const f = await fixture([IDS[0]]);
    f.renderPage();
    await ready();
    await explore();
    await screen.findByText("Sample median");
    const region = priceRegion();
    if (kind !== "asking") {
      fireEvent.change(within(region).getByRole("combobox", { name: "Price basis" }), {
        target: { value: kind },
      });
      fireEvent.click(within(region).getByRole("button", { name: "Apply filters" }));
      await waitFor(() =>
        expect(transport.market).toHaveBeenLastCalledWith(
          expect.objectContaining({ data: expect.objectContaining({ priceKind: kind }) }),
        ),
      );
      await screen.findByText("Sample median");
    }
    expect(within(region).getByRole("listitem")).toHaveTextContent(expected);
    expect(region).toHaveTextContent("Monthly payments and down payments are compared separately");
    expect(region).toHaveTextContent("Small sample (fewer than 5)");
  });

  it("never renders hidden numeric listing prices or calculates their relative price", async () => {
    const hidden = listing();
    hidden.pricing = {
      hidden: true,
      askingPhp: 999001,
      monthlyPhp: 999002,
      downPaymentPhp: 999003,
      negotiable: false,
    };
    transport.listings.mockResolvedValue({ listings: [hidden], unavailableIds: [] });
    const f = await fixture([IDS[0]]);
    f.renderPage();
    await ready();
    for (const label of ["Asking price (PHP)", "Monthly (PHP)", "Down payment (PHP)"])
      expect(row(label)).toHaveTextContent("Price hidden");
    await explore();
    await screen.findByText("Sample median");
    expect(within(priceRegion()).getByRole("listitem")).toHaveTextContent(
      "Price comparison unavailable",
    );
    for (const secret of ["999001", "999,001", "999002", "999,002", "999003", "999,003"])
      expect(document.body).not.toHaveTextContent(secret);
  });

  it("shows genuine no-sample information without inventing a zero median", async () => {
    transport.market.mockResolvedValue(market([]));
    const f = await fixture([IDS[0]]);
    f.renderPage();
    await ready();
    await explore();
    expect(
      await screen.findByText(
        "No visible positive prices match these filters. Try broader filters.",
      ),
    ).toBeInTheDocument();
    expect(priceRegion()).toHaveTextContent("0 matching public listing(s); 0 prices sampled.");
    expect(screen.queryByText("Sample median")).not.toBeInTheDocument();
  });

  it("does not render an infinite relative percentage for extreme finite prices", async () => {
    const extreme = listing();
    extreme.pricing.askingPhp = Number.MAX_VALUE;
    transport.listings.mockResolvedValue({ listings: [extreme], unavailableIds: [] });
    transport.market.mockResolvedValue(market([Number.MIN_VALUE]));
    const f = await fixture([IDS[0]]);
    f.renderPage();
    await ready();
    await explore();
    await screen.findByText("Sample median");
    expect(within(priceRegion()).getByRole("listitem")).toHaveTextContent(
      "Price comparison unavailable",
    );
    expect(priceRegion()).not.toHaveTextContent("Infinity");
    expect(priceRegion()).not.toHaveTextContent("NaN");
  });

  it("masks an old sample while new filters load and ignores an abort-ignoring superseded response", async () => {
    const old = deferred<ComparisonMarketResult>();
    const current = deferred<ComparisonMarketResult>();
    transport.market
      .mockResolvedValueOnce(market([100000]))
      .mockReturnValueOnce(old.promise)
      .mockReturnValueOnce(current.promise);
    const f = await fixture([IDS[0]]);
    f.renderPage();
    await ready();
    await explore();
    await screen.findByText("Sample median");
    const region = priceRegion();
    fireEvent.change(within(region).getByLabelText("model"), { target: { value: "Old model" } });
    fireEvent.click(within(region).getByRole("button", { name: "Apply filters" }));
    await waitFor(() => expect(transport.market).toHaveBeenCalledTimes(2));
    expect(screen.queryByText("Sample median")).not.toBeInTheDocument();
    const oldSignal = transport.market.mock.calls[1][0].signal as AbortSignal;
    fireEvent.change(within(region).getByLabelText("model"), {
      target: { value: "Current model" },
    });
    fireEvent.click(within(region).getByRole("button", { name: "Apply filters" }));
    await waitFor(() => expect(transport.market).toHaveBeenCalledTimes(3));
    expect(oldSignal.aborted).toBe(true);
    await act(async () => current.resolve(market([765432])));
    await screen.findByText("Sample median");
    expect(region).toHaveTextContent("765,432");
    await act(async () => old.resolve(market([123456])));
    expect(region).toHaveTextContent("765,432");
    expect(region).not.toHaveTextContent("123,456");
  });

  it("shows generic market errors without old sample information and supports explicit retry", async () => {
    transport.market
      .mockResolvedValueOnce(market([123456]))
      .mockRejectedValueOnce(new Error("PRIVATE_MARKET_DETAIL"))
      .mockResolvedValueOnce(market([654321]));
    const f = await fixture([IDS[0]]);
    f.renderPage();
    await ready();
    await explore();
    await screen.findByText("Sample median");
    const region = priceRegion();
    fireEvent.change(within(region).getByLabelText("city"), { target: { value: "Cebu" } });
    fireEvent.click(within(region).getByRole("button", { name: "Apply filters" }));
    expect(await within(region).findByRole("alert")).toHaveTextContent(
      "No previous sample is shown",
    );
    expect(region).not.toHaveTextContent("123,456");
    expect(region).not.toHaveTextContent("PRIVATE_MARKET_DETAIL");
    fireEvent.click(within(region).getByRole("button", { name: "Retry prices" }));
    await screen.findByText("Sample median");
    expect(region).toHaveTextContent("654,321");
  });
});

describe("actual pure comparison calculations", () => {
  it("summarizes odd, even and extreme finite samples without mutating the supplied sample", () => {
    const cases = [
      { prices: [3, 1, 2], expected: { count: 3, median: 2, min: 1, max: 3 } },
      { prices: [40, 10, 20, 30], expected: { count: 4, median: 25, min: 10, max: 40 } },
      {
        prices: [Number.MAX_VALUE, Number.MAX_VALUE],
        expected: {
          count: 2,
          median: Number.MAX_VALUE,
          min: Number.MAX_VALUE,
          max: Number.MAX_VALUE,
        },
      },
      {
        prices: [Number.MIN_VALUE, Number.MIN_VALUE],
        expected: {
          count: 2,
          median: Number.MIN_VALUE,
          min: Number.MIN_VALUE,
          max: Number.MIN_VALUE,
        },
      },
    ];
    for (const { prices, expected } of cases) {
      const frozen = Object.freeze([...prices]);
      expect(summarizeComparisonPrices(frozen)).toEqual(expected);
      expect(frozen).toEqual(prices);
    }
  });
  it("returns null for a genuine empty sample", () => {
    expect(summarizeComparisonPrices([])).toBeNull();
  });
  it("rejects any nonpositive or nonfinite price instead of filtering a malformed sample", () => {
    for (const price of [0, -1, NaN, Infinity, -Infinity])
      expect(() => summarizeComparisonPrices([1, price])).toThrow(
        "Invalid comparison price sample.",
      );
  });
  it("calculates zero, a one-degree great-circle arc and antipodal distance", () => {
    expect(comparisonDistanceKm({ lat: 0, lng: 0 }, { lat: 0, lng: 0 })).toBe(0);
    expect(comparisonDistanceKm({ lat: 0, lng: 0 }, { lat: 0, lng: 1 })).toBeCloseTo(111.1949, 3);
    expect(comparisonDistanceKm({ lat: 0, lng: 0 }, { lat: 0, lng: 180 })).toBeCloseTo(
      Math.PI * 6371,
      6,
    );
  });
  it("returns unavailable for invalid or missing coordinate inputs", () => {
    const cases = [
      [
        { lat: 91, lng: 0 },
        { lat: 0, lng: 0 },
      ],
      [
        { lat: 0, lng: 181 },
        { lat: 0, lng: 0 },
      ],
      [
        { lat: NaN, lng: 0 },
        { lat: 0, lng: 0 },
      ],
      [
        { lat: 0, lng: 0 },
        { lat: null, lng: 0 },
      ],
      [
        { lat: 0, lng: 0 },
        { lat: 0, lng: null },
      ],
      [
        { lat: 0, lng: 0 },
        { lat: Infinity, lng: 0 },
      ],
      [
        { lat: 0, lng: 0 },
        { lat: -91, lng: 0 },
      ],
      [
        { lat: 0, lng: 0 },
        { lat: 0, lng: -181 },
      ],
    ] as const;
    for (const [origin, destination] of cases)
      expect(comparisonDistanceKm(origin, destination)).toBeNull();
  });
});

const categoryDefinitions = [
  {
    category: "car",
    fields: [
      ["body_type", "Body type"],
      ["drivetrain", "Drivetrain"],
      ["mileage_km", "Mileage (km)"],
    ],
  },
  {
    category: "motorcycle",
    fields: [
      ["moto_type", "Motorcycle type"],
      ["engine_cc", "Engine displacement (cc)"],
      ["moto_condition", "Motorcycle condition"],
    ],
  },
  {
    category: "equipment",
    fields: [
      ["equipment_type", "Equipment type"],
      ["brand", "Equipment brand"],
      ["capacity_tonnes", "Capacity (tonnes)"],
      ["operating_hours", "Operating hours"],
      ["attachments", "Attachments"],
      ["hours", "Legacy capacity value (unit unconfirmed)"],
      ["operating_weight_tons", "Operating weight (tons)"],
      ["attachment_type", "Legacy attachment text (unconfirmed)"],
      ["rental_or_sale", "Rental or sale"],
      ["with_operator", "With operator"],
    ],
  },
  {
    category: "boat",
    fields: [
      ["boat_type", "Boat type"],
      ["hull_material", "Hull material"],
      ["boat_engine_type", "Boat engine type"],
      ["length_ft", "Boat length (ft)"],
      ["boat_usage", "Boat usage"],
      ["trailer_included", "Trailer included"],
    ],
  },
  {
    category: "airplane",
    fields: [
      ["airworthiness", "Airworthiness"],
      ["maintenance_logs", "Maintenance logs"],
      ["engine_hours", "Aircraft engine hours"],
      ["airport_code", "Home airport code"],
      ["aircraft_seller", "Aircraft seller type"],
      ["inspection_required", "Inspection required before sale"],
    ],
  },
] as const;

describe("public category technical specification registry", () => {
  it("admits exactly28 literal public keys/labels and unique JSON aliases, not identifiers or private/trust fields", () => {
    const expected = categoryDefinitions.flatMap<{
      key: ComparisonCategorySpecKey;
      label: string;
      categories: readonly ComparisonCategory[];
    }>(({ category, fields }) =>
      fields.map(([key, label]) => ({ key, label, categories: [category] })),
    );
    const keys = expected.map(({ key }) => key);
    expect(COMPARISON_CATEGORY_SPEC_KEYS).toEqual(keys);
    expect(keys).toHaveLength(28);
    expect(
      COMPARISON_CATEGORY_SPECS.map(({ key, label, categories }) => ({ key, label, categories })),
    ).toEqual(expected);
    expect(COMPARISON_CATEGORY_SPEC_PROJECTION.split(",")).toEqual(
      keys.map((key) =>
        key === "attachments"
          ? "attachments:attributes->attachments"
          : `${key}:attributes->>${key}`,
      ),
    );
    expect(
      new Set(COMPARISON_CATEGORY_SPEC_PROJECTION.split(",").map((value) => value.split(":")[0]))
        .size,
    ).toBe(28);
    for (const key of [
      "vin",
      "vin_chassis",
      "serial",
      "serial_no",
      "plate",
      "plate_no",
      "registration",
      "boat_reg_status",
      "owner_name",
      "contact",
      "email",
      "phone",
      "documents",
      "doc_url",
      "private_notes",
      "seller_tier",
      "seller_verification",
    ]) {
      expect(keys).not.toContain(key);
    }
    expect(COMPARISON_CATEGORY_SPEC_PROJECTION).not.toContain("*");
    expect(COMPARISON_CATEGORY_SPEC_PROJECTION.split(",")).not.toContain("attributes");
  });
  it.each(categoryDefinitions)(
    "maps only the exact $category category in stable registry order",
    ({ category, fields }) => {
      const selected = getComparisonCategorySpecs(category);
      expect(selected.map(({ key, label }) => [key, label])).toEqual(fields);
      expect(selected).toBe(getComparisonCategorySpecs(category));
      expect(Object.isFrozen(selected)).toBe(true);
      expect(
        selected.every(
          (entry) => entry.categories.length === 1 && entry.categories[0] === category,
        ),
      ).toBe(true);
    },
  );
  it("deep-freezes its keys, descriptors and category arrays using copied editor enum options", () => {
    expect(Object.isFrozen(COMPARISON_CATEGORY_SPEC_KEYS)).toBe(true);
    expect(Object.isFrozen(COMPARISON_CATEGORY_SPECS)).toBe(true);
    for (const entry of COMPARISON_CATEGORY_SPECS) {
      expect(Object.isFrozen(entry)).toBe(true);
      expect(Object.isFrozen(entry.categories)).toBe(true);
      expect(Object.isFrozen(entry.options)).toBe(true);
      for (const option of entry.options) expect(Object.isFrozen(option)).toBe(true);
    }
    const body = COMPARISON_CATEGORY_SPECS.find(({ key }) => key === "body_type")!;
    expect(body.options).toEqual(BODY_TYPES);
    expect(body.options).not.toBe(BODY_TYPES);
    expect(body.options[0]).not.toBe(BODY_TYPES[0]);
  });
  it("does not invent category aliases and returns a stable frozen empty definition for unknown categories", () => {
    const unknown = getComparisonCategorySpecs("unknown");
    expect(unknown).toEqual([]);
    expect(Object.isFrozen(unknown)).toBe(true);
    for (const category of ["truck", "Car", " car", "aircraft", "marine", ""])
      expect(getComparisonCategorySpecs(category)).toBe(unknown);
  });
  it("formats selected enum labels, all three boolean flags, zero and unknown strings without inventing units", () => {
    const cases: Array<[ComparisonCategorySpecKey, string, string]> = [
      ["body_type", "suv", "SUV / Crossover"],
      ["drivetrain", "awd", "AWD (all-wheel drive)"],
      ["moto_type", "big_bike", "Big bike"],
      ["moto_condition", "stock", "Stock / unmodified"],
      ["equipment_type", "excavator", "Excavator / backhoe"],
      ["rental_or_sale", "rental", "For rent"],
      ["boat_type", "banca", "Banca / outrigger"],
      ["hull_material", "wood", "Wood"],
      ["boat_engine_type", "sail", "Sail / no engine"],
      ["boat_usage", "commercial", "Commercial"],
      ["airworthiness", "in_process", "In process / renewing"],
      ["maintenance_logs", "complete", "Complete logs"],
      ["aircraft_seller", "broker", "Broker"],
      ["engine_cc", "0", "0"],
      ["engine_hours", "0", "0"],
      ["capacity_tonnes", "2.5", "2.5"],
      ["operating_hours", "0", "0"],
      ["attachments", "Bucket, Fork", "Bucket, Fork"],
      ["hours", "unknown capacity", "unknown capacity"],
      ["body_type", "  FUTURE_BODY  ", "  FUTURE_BODY  "],
    ];
    for (const [key, value, expected] of cases)
      expect(formatComparisonCategorySpec(key, value)).toBe(expected);
    for (const key of ["with_operator", "trailer_included", "inspection_required"] as const) {
      expect(formatComparisonCategorySpec(key, "false")).toBe("No");
      expect(formatComparisonCategorySpec(key, "true")).toBe("Yes");
      expect(formatComparisonCategorySpec(key, "FALSE")).toBe("FALSE");
    }
    for (const key of COMPARISON_CATEGORY_SPEC_KEYS)
      for (const value of [null, "", "   ", "\t\n"]) {
        expect(formatComparisonCategorySpec(key, value)).toBeNull();
      }
  });
});

const categoryExamples: Array<{
  category: ComparisonCategory;
  values: Partial<Record<ComparisonCategorySpecKey, string>>;
  expected: Array<[string, string]>;
}> = [
  {
    category: "car",
    values: { body_type: "suv", drivetrain: "awd", mileage_km: "0" },
    expected: [
      ["Body type", "SUV / Crossover"],
      ["Drivetrain", "AWD (all-wheel drive)"],
      ["Mileage (km)", "0"],
    ],
  },
  {
    category: "motorcycle",
    values: { moto_type: "big_bike", engine_cc: "0", moto_condition: "stock" },
    expected: [
      ["Motorcycle type", "Big bike"],
      ["Engine displacement (cc)", "0"],
      ["Motorcycle condition", "Stock / unmodified"],
    ],
  },
  {
    category: "equipment",
    values: {
      equipment_type: "excavator",
      brand: "Seller brand",
      capacity_tonnes: "2.5",
      operating_hours: "1200",
      attachments: "Bucket, Fork",
      hours: "0",
      operating_weight_tons: "2.5",
      attachment_type: "Unknown custom attachment",
      rental_or_sale: "rental",
      with_operator: "false",
    },
    expected: [
      ["Equipment type", "Excavator / backhoe"],
      ["Equipment brand", "Seller brand"],
      ["Capacity (tonnes)", "2.5"],
      ["Operating hours", "1200"],
      ["Attachments", "Bucket, Fork"],
      ["Legacy capacity value (unit unconfirmed)", "0"],
      ["Operating weight (tons)", "2.5"],
      ["Legacy attachment text (unconfirmed)", "Unknown custom attachment"],
      ["Rental or sale", "For rent"],
      ["With operator", "No"],
    ],
  },
  {
    category: "boat",
    values: {
      boat_type: "banca",
      hull_material: "wood",
      boat_engine_type: "sail",
      length_ft: "0",
      boat_usage: "commercial",
      trailer_included: "false",
    },
    expected: [
      ["Boat type", "Banca / outrigger"],
      ["Hull material", "Wood"],
      ["Boat engine type", "Sail / no engine"],
      ["Boat length (ft)", "0"],
      ["Boat usage", "Commercial"],
      ["Trailer included", "No"],
    ],
  },
  {
    category: "airplane",
    values: {
      airworthiness: "in_process",
      maintenance_logs: "complete",
      engine_hours: "0",
      airport_code: "ZZZZ",
      aircraft_seller: "broker",
      inspection_required: "false",
    },
    expected: [
      ["Airworthiness", "In process / renewing"],
      ["Maintenance logs", "Complete logs"],
      ["Aircraft engine hours", "0"],
      ["Home airport code", "ZZZZ"],
      ["Aircraft seller type", "Broker"],
      ["Inspection required before sale", "No"],
    ],
  },
];

function technicalListing(
  category: string,
  values: Partial<Record<ComparisonCategorySpecKey, string | null>> = {},
  id: string = IDS[0],
  title = "Technical listing",
) {
  const value = listing(id, title);
  value.categorySlug = category;
  value.categorySpecs = { ...value.categorySpecs, ...values };
  return value;
}
const technicalCells = (label: string) =>
  within(row(label))
    .getAllByRole("cell")
    .map((cell) => cell.textContent);
const capacityNote =
  "Capacity (tonnes) and Operating hours use separate fields. Legacy capacity and attachment text remain unreconciled; old values are not converted or split.";

describe("actual comparison category technical rows", () => {
  it.each(categoryExamples)(
    "renders only $category category technical fields with declared labels and units",
    async ({ category, values, expected }) => {
      transport.listings.mockResolvedValue({
        listings: [technicalListing(category, values)],
        unavailableIds: [],
      });
      const f = await fixture([IDS[0]]);
      f.renderPage();
      await ready();
      for (const [label, value] of expected) expect(technicalCells(label)).toEqual([value]);
      const own = new Set(getComparisonCategorySpecs(category).map(({ key }) => key));
      for (const field of COMPARISON_CATEGORY_SPECS)
        if (!own.has(field.key)) {
          expect(screen.queryByRole("rowheader", { name: field.label })).not.toBeInTheDocument();
        }
      expect(
        screen.getByText(/Category-specific technical details are seller-supplied claims/),
      ).toHaveTextContent(
        "They do not establish verified condition, airworthiness or the completeness or authenticity of maintenance logs.",
      );
      if (category === "equipment") expect(screen.getByText(capacityNote)).toBeInTheDocument();
      else expect(screen.queryByText(capacityNote)).not.toBeInTheDocument();
      expect(row("Seller verification")).toHaveTextContent(
        "Not available in this public comparison source",
      );
      expect(row("Seller tier")).toHaveTextContent(
        "Not available in this public comparison source",
      );
      expect(transport.market).not.toHaveBeenCalled();
    },
  );
  it("uses the selected-category union and distinguishes other-category from own-category missing values", async () => {
    const car = technicalListing(
      "car",
      { body_type: "sedan", mileage_km: "0", brand: "MUST NOT SHOW" },
      IDS[0],
      "Car",
    );
    const equipment = technicalListing(
      "equipment",
      { equipment_type: "forklift", with_operator: "false", body_type: "MUST NOT SHOW" },
      IDS[1],
      "Equipment",
    );
    transport.listings.mockResolvedValue({ listings: [car, equipment], unavailableIds: [] });
    const f = await fixture([IDS[0], IDS[1]]);
    f.renderPage();
    await ready();
    expect(technicalCells("Body type")).toEqual(["Sedan", "Not applicable"]);
    expect(technicalCells("Mileage (km)")).toEqual(["0", "Not applicable"]);
    expect(technicalCells("Equipment type")).toEqual(["Not applicable", "Forklift"]);
    expect(technicalCells("Equipment brand")).toEqual(["Not applicable", "Not provided"]);
    expect(technicalCells("With operator")).toEqual(["Not applicable", "No"]);
    expect(document.body).not.toHaveTextContent("MUST NOT SHOW");
    expect(screen.getByText(capacityNote)).toBeInTheDocument();
    expect(screen.queryByRole("rowheader", { name: "Boat type" })).not.toBeInTheDocument();
    expect(screen.queryByRole("rowheader", { name: "Motorcycle type" })).not.toBeInTheDocument();
  });
  it("shows missing and blank as not provided while preserving unknown strings and zero", async () => {
    const first = technicalListing(
      "car",
      { body_type: "UNRECOGNIZED_BODY", drivetrain: "", mileage_km: "0" },
      IDS[0],
      "First",
    );
    const second = technicalListing(
      "car",
      { body_type: null, drivetrain: "   ", mileage_km: null },
      IDS[1],
      "Second",
    );
    transport.listings.mockResolvedValue({ listings: [first, second], unavailableIds: [] });
    const f = await fixture([IDS[0], IDS[1]]);
    f.renderPage();
    await ready();
    expect(technicalCells("Body type")).toEqual(["UNRECOGNIZED_BODY", "Not provided"]);
    expect(technicalCells("Drivetrain")).toEqual(["Not provided", "Not provided"]);
    expect(technicalCells("Mileage (km)")).toEqual(["0", "Not provided"]);
  });
  it("keeps the existing nine basic spec rows but invents no technical fields for unknown categories", async () => {
    transport.listings.mockResolvedValue({
      listings: [technicalListing("unknown", { body_type: "MUST NOT SHOW" })],
      unavailableIds: [],
    });
    const f = await fixture([IDS[0]]);
    f.renderPage();
    await ready();
    for (const label of [
      "make",
      "model",
      "year",
      "engine",
      "transmission",
      "fuel",
      "part Type",
      "part Brand",
      "oem Aftermarket",
    ]) {
      expect(screen.getByRole("rowheader", { name: label })).toBeInTheDocument();
    }
    for (const field of COMPARISON_CATEGORY_SPECS)
      expect(screen.queryByRole("rowheader", { name: field.label })).not.toBeInTheDocument();
    expect(document.body).not.toHaveTextContent("MUST NOT SHOW");
    expect(screen.queryByText(capacityNote)).not.toBeInTheDocument();
  });
  it("displays canonical tonnes, operating hours and multiple attachment names separately from legacy values", async () => {
    transport.listings.mockResolvedValue({
      listings: [
        technicalListing("equipment", {
          capacity_tonnes: "2.5",
          operating_hours: "1200",
          attachments: "Bucket, Fork",
          hours: "UNCONFIRMED OLD VALUE",
          attachment_type: "bucket,fork|hammer",
        }),
      ],
      unavailableIds: [],
    });
    const f = await fixture([IDS[0]]);
    f.renderPage();
    await ready();
    expect(technicalCells("Capacity (tonnes)")).toEqual(["2.5"]);
    expect(technicalCells("Operating hours")).toEqual(["1200"]);
    expect(technicalCells("Attachments")).toEqual(["Bucket, Fork"]);
    expect(technicalCells("Legacy capacity value (unit unconfirmed)")).toEqual([
      "UNCONFIRMED OLD VALUE",
    ]);
    expect(technicalCells("Legacy attachment text (unconfirmed)")).toEqual(["bucket,fork|hammer"]);
    expect(screen.getByText(capacityNote)).toBeInTheDocument();
    expect(transport.market).not.toHaveBeenCalled();
  });
  it("does not relabel a legacy capacity value as tonnes/hours or split old attachment text into canonical names", async () => {
    transport.listings.mockResolvedValue({
      listings: [technicalListing("equipment", { hours: "1200", attachment_type: "Bucket,Fork" })],
      unavailableIds: [],
    });
    const f = await fixture([IDS[0]]);
    f.renderPage();
    await ready();
    for (const label of ["Capacity (tonnes)", "Operating hours", "Attachments"])
      expect(technicalCells(label)).toEqual(["Not provided"]);
    expect(technicalCells("Legacy capacity value (unit unconfirmed)")).toEqual(["1200"]);
    expect(technicalCells("Legacy attachment text (unconfirmed)")).toEqual(["Bucket,Fork"]);
  });
});
