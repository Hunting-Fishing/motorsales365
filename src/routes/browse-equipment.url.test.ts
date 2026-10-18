// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { defaultParseSearch, defaultStringifySearch } from "@tanstack/router-core";
import "./browse.$category";

type Options = {
  validateSearch: { parse: (value: unknown) => Record<string, unknown> };
  loaderDeps: (options: { search: Record<string, unknown> }) => Record<string, unknown>;
  loader: (options: {
    params: { category: string };
    deps: Record<string, unknown>;
  }) => Promise<unknown>;
};
const state = vi.hoisted(() => ({
  path: "",
  options: null as Options | null,
  browse: vi.fn(),
  forbidden: vi.fn(() => {
    throw new Error("URL-only test must not render UI or dispatch SDK/Auth/provider/write I/O.");
  }),
}));
vi.mock("@tanstack/react-router", () => ({
  createFileRoute: (path: string) => (options: Options) => {
    state.path = path;
    state.options = options;
    return options;
  },
  Link: "a",
  Navigate: "div",
}));
vi.mock("@/lib/browse-listings.functions", () => ({ getBrowseListings: state.browse }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { from: state.forbidden, auth: new Proxy({}, { get: () => state.forbidden() }) },
}));
vi.mock("@/lib/seller-status.functions", () => ({ getActiveDealerStatus: state.forbidden }));
vi.mock("@/lib/year-counts.functions", () => ({ getYearCountsForCategory: state.forbidden }));
vi.mock("@/hooks/use-auth", () => ({ useAuth: state.forbidden }));
vi.mock("@/hooks/use-blocked-users", () => ({ useBlockedUserIds: state.forbidden }));
vi.mock("@/hooks/use-grid-density", () => ({
  useGridDensity: state.forbidden,
  densityGridClass: state.forbidden,
}));
vi.mock("@/components/site-layout", () => ({ SiteLayout: state.forbidden }));
vi.mock("@/components/listing-card", () => ({ ListingCard: state.forbidden }));
vi.mock("@/components/ads/ad-carousel", () => ({ AdCarousel: state.forbidden }));
vi.mock("@/components/ads/sponsored-category-slot", () => ({
  SponsoredCategorySlot: state.forbidden,
}));
vi.mock("@/components/marketplace/marketplace-toolbar", () => ({
  MarketplaceToolbar: state.forbidden,
}));
vi.mock("@/components/marketplace/listing-card-skeleton", () => ({
  ListingCardSkeletonGrid: state.forbidden,
}));
vi.mock("@/components/marketplace/listings-map-view.lazy", () => ({
  ListingsMapView: state.forbidden,
}));
vi.mock("@/components/location-picker", () => ({ LocationPicker: state.forbidden }));
vi.mock("@/components/vehicle-picker", () => ({ VehiclePicker: state.forbidden }));
vi.mock("@/components/browse/category-filters", () => ({
  CategoryFilters: state.forbidden,
  categoryHasDetails: state.forbidden,
  categoryHasExtras: state.forbidden,
}));
vi.mock("sonner", () => ({ toast: { success: state.forbidden, error: state.forbidden } }));
const parse = (value: unknown) => state.options!.validateSearch.parse(value);
beforeEach(() => {
  vi.clearAllMocks();
  state.browse.mockResolvedValue({ items: [], userIds: [] });
  vi.stubGlobal("fetch", state.forbidden);
});
afterEach(() => {
  expect(state.forbidden).not.toHaveBeenCalled();
  vi.unstubAllGlobals();
});

describe("actual public browse equipment URL schema and loader, no UI rendering", () => {
  it("keeps the actual browse route and round-trips canonical arrays/zero alongside legacy URL keys", () => {
    expect(state.path).toBe("/browse/$category");
    const input = {
      capacity_tonnes_max: 0,
      operating_hours_max: 1200.5,
      equipment_brand: "Caterpillar",
      attachments: ["Bucket", "Fork & clamp"],
      fuel: "diesel",
      hours_min: 4,
      hours_max: 9,
      brand: "CAT",
      attachment_type: "bucket,fork",
      with_operator: true,
    };
    const encoded = defaultStringifySearch(input);
    expect(parse(defaultParseSearch(encoded))).toEqual(input);
    expect((defaultParseSearch(encoded) as Record<string, unknown>).attachments).toEqual([
      "Bucket",
      "Fork & clamp",
    ]);
  });

  it("forwards validated canonical values and exact names through actual loaderDeps/loader", async () => {
    const parsed = parse({
      capacity_tonnes_max: " 2.5 ",
      operating_hours_max: "0",
      equipment_brand: "JCB",
      attachments: ["Hammer"],
    });
    const deps = state.options!.loaderDeps({ search: parsed });
    expect(deps).toBe(parsed);
    expect(await state.options!.loader({ params: { category: "equipment" }, deps })).toEqual({
      items: [],
      userIds: [],
    });
    expect(state.browse).toHaveBeenCalledTimes(1);
    expect(state.browse).toHaveBeenCalledWith({
      data: {
        category: "equipment",
        capacity_tonnes_max: 2.5,
        operating_hours_max: 0,
        equipment_brand: "JCB",
        attachments: ["Hammer"],
      },
    });
  });

  it("leaves legacy hours/brand/single-text attachment URL meanings unchanged", async () => {
    const parsed = parse(
      defaultParseSearch("?hours_min=5&hours_max=20&brand=CAT&attachment_type=bucket%2Cfork"),
    );
    expect(parsed).toEqual({
      hours_min: 5,
      hours_max: 20,
      brand: "CAT",
      attachment_type: "bucket,fork",
    });
    await state.options!.loader({ params: { category: "equipment" }, deps: parsed });
    expect(state.browse).toHaveBeenCalledWith({ data: { category: "equipment", ...parsed } });
    for (const field of [
      "capacity_tonnes_max",
      "operating_hours_max",
      "equipment_brand",
      "attachments",
    ])
      expect(Object.hasOwn(parsed, field)).toBe(false);
  });

  it("omits blank new numbers/brand and empty arrays from serialized search while retaining zero", () => {
    const blank = parse({
      capacity_tonnes_max: " ",
      operating_hours_max: "",
      equipment_brand: " ",
      attachments: [],
    });
    expect(defaultStringifySearch(blank)).toBe("");
    expect(
      parse(
        defaultParseSearch(
          defaultStringifySearch({ capacity_tonnes_max: 0, operating_hours_max: 0 }),
        ),
      ),
    ).toEqual({ capacity_tonnes_max: 0, operating_hours_max: 0 });
  });

  it("rejects invalid/nonfinite/negative canonical numbers rather than coercing booleans or arrays", () => {
    for (const field of ["capacity_tonnes_max", "operating_hours_max"])
      for (const value of [-1, null, true, [], NaN, Infinity, "-2", "0x10", "1e9999", "bad"])
        expect(() => parse({ [field]: value })).toThrow();
    expect(state.browse).not.toHaveBeenCalled();
  });

  it("preserves selected names and validates nonblank distinct arrays without splitting legacy strings", () => {
    const source = Object.freeze({
      attachments: Object.freeze(["Bucket", "Fork"]),
      equipment_brand: "Komatsu",
    });
    const parsed = parse(source);
    expect(parsed).toEqual(source);
    expect(parsed.attachments).not.toBe(source.attachments);
    for (const attachments of [
      "Bucket,Fork",
      ["Bucket", "bucket"],
      [""],
      [" Fork"],
      [1],
      Array.from({ length: 201 }, (_, i) => `Attachment ${i}`),
    ])
      expect(() => parse({ attachments })).toThrow();
    expect(parse({ attachments: ["Bucket"] })).toEqual({ attachments: ["Bucket"] });
    expect(() => parse({ equipment_brand: " Komatsu" })).toThrow();
  });

  it("preserves the towing loader bypass instead of dispatching a listing or catalog read", async () => {
    expect(
      await state.options!.loader({ params: { category: "towing" }, deps: parse({ q: "test" }) }),
    ).toEqual({ items: [], userIds: [] });
    expect(state.browse).not.toHaveBeenCalled();
  });

  it("retains ordinary non-equipment parsed fields, booleans and existing default omission", async () => {
    const parsed = parse({
      q: "car",
      make: "Toyota",
      fuel: "gasoline",
      year: "2020",
      financing_available: "1",
      sort: "price_asc",
    });
    expect(parsed).toEqual({
      q: "car",
      make: "Toyota",
      fuel: "gasoline",
      year: 2020,
      financing_available: true,
      sort: "price_asc",
    });
    await state.options!.loader({ params: { category: "car" }, deps: parsed });
    expect(state.browse).toHaveBeenCalledWith({ data: { category: "car", ...parsed } });
    expect(parse({})).toEqual({});
  });
});
