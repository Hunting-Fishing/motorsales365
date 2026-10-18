import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { NetworkStockPage } from "@/lib/network-stock.functions";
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
type Facets = { categories: string[]; brands: string[]; provinces: string[]; makes: string[] };
type StockRequest = { data: Record<string, unknown> & { limit: number; offset: number } };
type Navigation = { search: Search | ((previous: Search) => Search) };
const state = vi.hoisted(() => ({
  search: {} as Search,
  stock: vi.fn<(request: StockRequest) => Promise<NetworkStockPage>>(),
  facets: vi.fn<() => Promise<Facets>>(),
  catalog: vi.fn<() => Promise<unknown[]>>(),
  vin: vi.fn(),
  navigate: vi.fn<(options: Navigation) => Promise<void>>(),
  geo: vi.fn<
    (
      success: PositionCallback,
      error?: PositionErrorCallback | null,
      options?: PositionOptions,
    ) => void
  >(),
  removeChannel: vi.fn(),
  success: vi.fn(),
  error: vi.fn(),
}));
vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: unknown) => ({ options, useSearch: () => state.search }),
  useNavigate: () => state.navigate,
  Link: ({ to, children }: React.PropsWithChildren<{ to: string }>) => <a href={to}>{children}</a>,
}));
vi.mock("@/components/site-layout", () => ({
  SiteLayout: ({ children }: React.PropsWithChildren) => (
    <main data-testid="network-page">{children}</main>
  ),
}));
vi.mock("@/hooks/use-auth", () => ({ useAuth: () => ({ user: null, loading: false }) }));
vi.mock("@/lib/network-stock.functions", () => ({
  searchNetworkStock: state.stock,
  getNetworkStockFacets: state.facets,
}));
vi.mock("@/lib/parts-network-operations.functions", () => ({
  getCanonicalCatalogMatches: state.catalog,
}));
vi.mock("@/lib/vin-decode.functions", () => ({ decodeVin: state.vin }));
vi.mock("@/components/parts/network-part-inquiry-dialog", () => ({
  NetworkPartInquiryDialog: () => null,
}));
vi.mock("@/components/parts/network-part-order-dialog", () => ({
  NetworkPartOrderDialog: () => null,
}));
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

const Page = Route.options.component as React.ComponentType;
const clients: QueryClient[] = [];
const names = ["Category", "Brand", "Province", "Make"] as const;
const facetValues: Facets = {
  categories: ["Brakes", "Filters"],
  brands: ["Denso", "Bosch"],
  provinces: ["Metro Manila", "Cebu"],
  makes: ["Toyota", "Honda"],
};
const scrollDescriptor = Object.getOwnPropertyDescriptor(Element.prototype, "scrollIntoView");
const geoDescriptor = Object.getOwnPropertyDescriptor(navigator, "geolocation");

function initialSearch(): Search {
  return {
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
}
function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((yes) => {
    resolve = yes;
  });
  return { promise, resolve };
}
function show(search: Partial<Search> = {}, copies = 1) {
  state.search = { ...state.search, ...search };
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } },
  });
  clients.push(client);
  const ui = () => (
    <QueryClientProvider client={client}>
      {Array.from({ length: copies }, (_, index) => (
        <Page key={index} />
      ))}
    </QueryClientProvider>
  );
  const view = render(ui());
  return {
    ...view,
    client,
    rerenderPage: (patch: Partial<Search> = {}) => {
      state.search = { ...state.search, ...patch };
      view.rerender(ui());
    },
  };
}
function control(name: string, container?: HTMLElement) {
  const scope = container ? within(container) : screen;
  const trigger = scope.getByRole("combobox", { name });
  const label = scope.getByText(name, { selector: "label" });
  expect(trigger).toBeInstanceOf(HTMLButtonElement);
  expect(label).toBeInstanceOf(HTMLLabelElement);
  expect(trigger.id).not.toBe("");
  expect((label as HTMLLabelElement).htmlFor).toBe(trigger.id);
  expect((label as HTMLLabelElement).control).toBe(trigger);
  expect(document.getElementById(trigger.id)).toBe(trigger);
  expect(scope.getByLabelText(name)).toBe(trigger);
  expect(Array.from((trigger as HTMLButtonElement).labels ?? [])).toContain(label);
  expect(trigger).toHaveAccessibleName(name);
  return trigger;
}
function ids(container?: HTMLElement) {
  return names.map((name) => control(name, container).id);
}
async function ready() {
  await waitFor(() => {
    for (const name of names) expect(control(name)).toBeEnabled();
  });
}
async function choose(name: string, optionName: string) {
  const trigger = control(name);
  fireEvent.keyDown(trigger, { key: "ArrowDown" });
  const option = await screen.findByRole("option", { name: optionName });
  fireEvent.keyDown(option, { key: "Enter" });
  await waitFor(() => expect(screen.queryByRole("listbox")).not.toBeInTheDocument());
}
function syntheticPosition(): GeolocationPosition {
  return {
    coords: {
      latitude: 14.6,
      longitude: 121.0,
      accuracy: 10,
      altitude: null,
      altitudeAccuracy: null,
      heading: null,
      speed: null,
    },
    timestamp: 1,
  } as GeolocationPosition;
}

beforeEach(() => {
  state.search = initialSearch();
  state.stock.mockReset().mockResolvedValue({ rows: [], total: 0, nextOffset: null });
  state.facets.mockReset().mockResolvedValue(facetValues);
  state.catalog.mockReset().mockResolvedValue([]);
  state.vin.mockReset().mockImplementation(() => {
    throw new Error("Unexpected synthetic VIN call");
  });
  state.navigate.mockReset().mockImplementation(async ({ search }) => {
    state.search = typeof search === "function" ? search(state.search) : search;
  });
  state.geo.mockReset().mockImplementation((success) => success(syntheticPosition()));
  state.removeChannel.mockClear();
  state.success.mockClear();
  state.error.mockClear();
  Object.defineProperty(navigator, "geolocation", {
    configurable: true,
    value: { getCurrentPosition: state.geo },
  });
  // Existing OAuth fixtures use these restored, inert DOM shims. They support
  // Radix's installed focus/size code, not browser geometry or AT simulation.
  Object.defineProperty(Element.prototype, "scrollIntoView", {
    configurable: true,
    value: vi.fn(),
  });
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
});
afterEach(() => {
  cleanup();
  for (const client of clients.splice(0)) client.clear();
  vi.unstubAllGlobals();
  if (scrollDescriptor)
    Object.defineProperty(Element.prototype, "scrollIntoView", scrollDescriptor);
  else Reflect.deleteProperty(Element.prototype, "scrollIntoView");
  if (geoDescriptor) Object.defineProperty(navigator, "geolocation", geoDescriptor);
  else Reflect.deleteProperty(navigator, "geolocation");
  expect(state.vin).not.toHaveBeenCalled();
  vi.restoreAllMocks();
});

// Real Label, Select, Trigger, Item and installed Radix are intentionally NOT
// mocked. Only routing/data/Auth/layout/dialog/Geo boundaries are synthetic.
// These DOM semantics do not claim browser/assistive-tech/live API acceptance.
describe("network selector label associations", () => {
  it("names all four real facet comboboxes through their visible native labels and unique IDs", async () => {
    show();
    await ready();
    expect(screen.getAllByRole("combobox")).toHaveLength(4);
    expect(new Set(ids()).size).toBe(4);
    expect(state.geo).not.toHaveBeenCalled();
  });

  it.each([
    ["Category", "category", "Brakes"],
    ["Brand", "brand", "Denso"],
    ["Province", "province", "Metro Manila"],
    ["Make", "make", "Toyota"],
  ] as const)(
    "keeps %s as the accessible name rather than its selected value",
    async (name, field, value) => {
      show({ [field]: value });
      await ready();
      await waitFor(() => expect(control(name)).toHaveTextContent(value));
      expect(screen.queryByRole("combobox", { name: value })).not.toBeInTheDocument();
      expect(control(name)).toHaveAccessibleName(name);
    },
  );

  it("retains each facet association and ID across URL-value and ordinary component rerenders", async () => {
    const view = show();
    await ready();
    const original = ids();
    view.rerenderPage({ category: "Filters", brand: "Bosch", province: "Cebu", make: "Honda" });
    await waitFor(() => expect(control("Make")).toHaveTextContent("Honda"));
    expect(ids()).toEqual(original);
    view.rerenderPage({ q: "synthetic filter", model: "Civic", year: 2020 });
    expect(ids()).toEqual(original);
    for (const name of names) expect(control(name)).toHaveAccessibleName(name);
  });

  it("keeps named disabled controls and the same IDs while facets become ready", async () => {
    const pending = deferred<Facets>();
    state.facets.mockReturnValueOnce(pending.promise);
    show();
    await screen.findByText("Loading filter options…");
    const original = ids();
    for (const name of names) expect(control(name)).toBeDisabled();
    await act(async () => {
      pending.resolve(facetValues);
    });
    await ready();
    expect(ids()).toEqual(original);
  });

  it("preserves label and ID bindings through an observed facets error and successful retry", async () => {
    const view = show();
    await ready();
    const original = ids();
    state.facets.mockRejectedValueOnce(new Error("Synthetic facet failure"));
    await act(async () => {
      await view.client.refetchQueries({ queryKey: ["network-stock-facets"] });
    });
    await screen.findByText("Filter options could not be loaded.");
    for (const name of names) expect(control(name)).toBeDisabled();
    expect(ids()).toEqual(original);
    fireEvent.click(screen.getByRole("button", { name: "Retry filters" }));
    await ready();
    expect(ids()).toEqual(original);
  });

  it("retains all four named enabled selectors for genuine empty facet options", async () => {
    state.facets.mockResolvedValue({ categories: [], brands: [], provinces: [], makes: [] });
    show();
    await ready();
    for (const name of names) {
      expect(control(name)).toHaveTextContent(`All ${name.toLowerCase()}`);
      expect(control(name)).toHaveAccessibleName(name);
    }
  });

  it("does not collide facet or radius IDs and native label targets across two mounted page instances", async () => {
    show({}, 2);
    const pages = screen.getAllByTestId("network-page");
    expect(pages).toHaveLength(2);
    await waitFor(() => {
      for (const page of pages) {
        for (const name of names) expect(control(name, page)).toBeEnabled();
      }
    });
    const allIds = pages.flatMap((page) => ids(page));
    expect(allIds).toHaveLength(8);
    expect(new Set(allIds).size).toBe(8);
    for (const page of pages) {
      fireEvent.click(within(page).getByRole("button", { name: "Use my current location" }));
    }
    await waitFor(() => {
      for (const page of pages) expect(control("Within", page)).toHaveTextContent("50 km");
    });
    const withRadius = pages.flatMap((page) => [...ids(page), control("Within", page).id]);
    expect(withRadius).toHaveLength(10);
    expect(new Set(withRadius).size).toBe(10);
  });

  it("adds a separately named Within selector only after the synthetic location callback", async () => {
    show();
    await ready();
    const original = ids();
    expect(screen.queryByRole("combobox", { name: "Within" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Use my current location" }));
    const radius = await screen.findByRole("combobox", { name: "Within" });
    expect(control("Within")).toBe(radius);
    await waitFor(() => expect(radius).toHaveTextContent("50 km"));
    expect(new Set([...ids(), radius.id]).size).toBe(5);
    expect(ids()).toEqual(original);
    expect(state.geo).toHaveBeenCalledTimes(1);
    expect(state.geo.mock.calls[0][2]).toEqual({
      enableHighAccuracy: false,
      timeout: 10_000,
      maximumAge: 300_000,
    });
    await waitFor(() =>
      expect(state.stock).toHaveBeenCalledWith({
        data: expect.objectContaining({
          originLat: 14.6,
          originLng: 121,
          radiusKm: 50,
          limit: 20,
          offset: 0,
        }),
      }),
    );
  });

  it("preserves real radius options, numeric conversion and a stable label when selecting a radius", async () => {
    show();
    await ready();
    fireEvent.click(screen.getByRole("button", { name: "Use my current location" }));
    const radius = await screen.findByRole("combobox", { name: "Within" });
    const originalId = radius.id;
    const originalFacets = ids();
    fireEvent.keyDown(radius, { key: "ArrowDown" });
    await screen.findByRole("listbox");
    expect(screen.getAllByRole("option").map((option) => option.textContent)).toEqual([
      "10 km",
      "25 km",
      "50 km",
      "100 km",
      "250 km",
      "500 km",
    ]);
    fireEvent.keyDown(screen.getByRole("option", { name: "100 km" }), { key: "Enter" });
    await waitFor(() => expect(control("Within")).toHaveTextContent("100 km"));
    expect(control("Within").id).toBe(originalId);
    expect(control("Within")).toHaveAccessibleName("Within");
    expect(ids()).toEqual(originalFacets);
    await waitFor(() =>
      expect(state.stock).toHaveBeenCalledWith({
        data: expect.objectContaining({ originLat: 14.6, originLng: 121, radiusKm: 100 }),
      }),
    );
  });

  it("reuses the unconditional radius ID after clear and location reentry without disturbing facet IDs", async () => {
    const view = show();
    await ready();
    const originalFacets = ids();
    fireEvent.click(screen.getByRole("button", { name: "Use my current location" }));
    await screen.findByRole("combobox", { name: "Within" });
    const radiusId = control("Within").id;
    await choose("Within", "250 km");
    await waitFor(() => expect(control("Within")).toHaveTextContent("250 km"));
    view.rerenderPage({ brand: "Bosch" });
    expect(control("Within").id).toBe(radiusId);
    fireEvent.click(screen.getByRole("button", { name: "Clear current location" }));
    expect(screen.queryByRole("combobox", { name: "Within" })).not.toBeInTheDocument();
    expect(ids()).toEqual(originalFacets);
    fireEvent.click(screen.getByRole("button", { name: "Use my current location" }));
    await screen.findByRole("combobox", { name: "Within" });
    expect(control("Within").id).toBe(radiusId);
    await waitFor(() => expect(control("Within")).toHaveTextContent("250 km"));
    expect(ids()).toEqual(originalFacets);
    expect(state.geo).toHaveBeenCalledTimes(2);
  });

  it("retains Make-clears-Model and ALL behavior through actual labelled Radix options", async () => {
    const view = show({
      make: "Toyota",
      model: "Corolla",
      brand: "Denso",
      province: "Cebu",
      workOrderId: "synthetic-work-order",
    });
    await ready();
    const originalId = control("Make").id;
    await choose("Make", "Honda");
    expect(state.search).toMatchObject({
      make: "Honda",
      model: "",
      brand: "Denso",
      province: "Cebu",
      workOrderId: "synthetic-work-order",
    });
    view.rerenderPage();
    await waitFor(() => expect(control("Make")).toHaveTextContent("Honda"));
    await choose("Make", "All make");
    expect(state.search).toMatchObject({
      make: "",
      model: "",
      brand: "Denso",
      province: "Cebu",
      workOrderId: "synthetic-work-order",
    });
    view.rerenderPage();
    await waitFor(() => expect(control("Make")).toHaveTextContent("All make"));
    expect(control("Make").id).toBe(originalId);
  });

  it.each([
    ["Category", "category", "Filters", "All category"],
    ["Brand", "brand", "Bosch", "All brand"],
    ["Province", "province", "Cebu", "All province"],
  ] as const)(
    "preserves %s selection and ALL clearing without replacing its field name",
    async (name, field, value, all) => {
      const view = show({
        make: "Toyota",
        model: "Corolla",
        year: 2020,
        workOrderId: "synthetic-work-order",
      });
      await ready();
      const originalId = control(name).id;
      await choose(name, value);
      expect(state.search[field]).toBe(value);
      expect(state.search).toMatchObject({
        make: "Toyota",
        model: "Corolla",
        year: 2020,
        workOrderId: "synthetic-work-order",
      });
      view.rerenderPage();
      await waitFor(() => expect(control(name)).toHaveTextContent(value));
      await choose(name, all);
      expect(state.search[field]).toBe("");
      view.rerenderPage();
      await waitFor(() => expect(control(name)).toHaveTextContent(all));
      expect(control(name).id).toBe(originalId);
      expect(control(name)).toHaveAccessibleName(name);
    },
  );

  it("keeps pending facet controls named and prevents disabled keyboard or click selection", async () => {
    const pending = deferred<Facets>();
    state.facets.mockReturnValueOnce(pending.promise);
    show();
    await screen.findByText("Loading filter options…");
    for (const name of names) {
      const trigger = control(name);
      expect(trigger).toBeDisabled();
      fireEvent.keyDown(trigger, { key: "ArrowDown" });
      fireEvent.click(trigger);
    }
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(state.navigate).not.toHaveBeenCalled();
    await act(async () => {
      pending.resolve(facetValues);
    });
    await ready();
    await choose("Category", "Brakes");
    expect(state.search.category).toBe("Brakes");
  });
});
