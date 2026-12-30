import { describe, it, expect } from "vitest";
import {
  groupOffers, identityKey, sortOffers, straightLineKm, stockFreshness, offerAvailability,
  deliveredCost, marketScope, partitionByCurrency, offerFromNetworkStock, formatDistance, type PartOffer,
} from "@/lib/parts-offers";

const NOW = new Date("2026-12-30T12:00:00Z");
const base = (o: Partial<PartOffer>): PartOffer => ({
  offerId: "o1", sellerId: "s1", sellerName: "Seller", title: "Brake pad",
  identity: { brand: "Acme", mpn: "BP-100", unit: "set", packQty: 1, condition: "new" },
  dispatchCountry: "PH", dispatchCity: "Manila", lat: null, lng: null,
  price: 100, currency: "PHP", availableQty: 5, stockAsOf: "2026-12-30T08:00:00Z",
  pickupEligible: null, dispatchLeadTimeHours: null, ...o,
});

describe("identity grouping", () => {
  it("groups the same brand + MPN + unit + pack + condition across sellers and locations", () => {
    const g = groupOffers([
      base({ offerId: "a", sellerId: "s1", locationId: "L1", price: 100 }),
      base({ offerId: "b", sellerId: "s2", locationId: "L9", price: 140, identity: { brand: "ACME", mpn: "bp 100", unit: "SET", packQty: 1, condition: "NEW" } }),
    ]);
    expect(g).toHaveLength(1);
    expect(g[0].offers.map((o) => o.price)).toEqual([100, 140]);
  });
  it("does not group different pack sizes, conditions or MPNs", () => {
    const g = groupOffers([
      base({ offerId: "a" }),
      base({ offerId: "b", identity: { brand: "Acme", mpn: "BP-100", unit: "set", packQty: 2, condition: "new" } }),
      base({ offerId: "c", identity: { brand: "Acme", mpn: "BP-100", unit: "set", packQty: 1, condition: "used" } }),
      base({ offerId: "d", identity: { brand: "Acme", mpn: "BP-101", unit: "set", packQty: 1, condition: "new" } }),
    ]);
    expect(g).toHaveLength(4);
  });
  it("never groups offers missing brand or MPN", () => {
    expect(identityKey({ brand: "", mpn: "X1" })).toBeNull();
    const g = groupOffers([base({ offerId: "a", identity: { mpn: "X1" } }), base({ offerId: "b", identity: { mpn: "X1" } })]);
    expect(g).toHaveLength(2);
  });
  it("groups by catalog id when present", () => {
    expect(identityKey({ catalogPartId: "cat-1", condition: "new" })).toBe("cat:cat-1|new");
  });
});

describe("unknown distance, shipping and ETA", () => {
  it("returns null distance (never 0) when coordinates or origin are missing", () => {
    expect(straightLineKm({ lat: 14.6, lng: 121 }, { lat: null, lng: null })).toBeNull();
    expect(straightLineKm(null, { lat: 14.6, lng: 121 })).toBeNull();
    expect(formatDistance(null)).toBe("Distance unknown");
  });
  it("nearest sort puts known distances first, unknown last", () => {
    const origin = { lat: 14.5995, lng: 120.9842 };
    const s = sortOffers([
      base({ offerId: "unknown" }),
      base({ offerId: "far", lat: 10.3157, lng: 123.8854 }),
      base({ offerId: "near", lat: 14.676, lng: 121.0437 }),
    ], "nearest", { qty: 1, origin });
    expect(s.map((o) => o.offerId)).toEqual(["near", "far", "unknown"]);
  });
  it("unknown shipping does not rank as zero in delivered-cost sort", () => {
    const s = sortOffers([
      base({ offerId: "no-quote", price: 50, shippingCost: null }),
      base({ offerId: "quoted", price: 100, shippingCost: 80, shippingCurrency: "PHP" }),
    ], "delivered", { qty: 1 });
    expect(s.map((o) => o.offerId)).toEqual(["quoted", "no-quote"]);
    expect(deliveredCost(base({ price: 50, shippingCost: null }), 1)).toBeNull();
  });
  it("delivered cost is unknown when shipping is quoted in a different currency", () => {
    expect(deliveredCost(base({ price: 50, shippingCost: 10, shippingCurrency: "USD" }), 1)).toBeNull();
  });
  it("unknown ETA sorts last", () => {
    const s = sortOffers([base({ offerId: "x" }), base({ offerId: "y", deliveryEtaDays: { min: 2, max: 4 } })], "eta", { qty: 1 });
    expect(s.map((o) => o.offerId)).toEqual(["y", "x"]);
  });
});

describe("currency separation", () => {
  it("never interleaves currencies when sorting by price and does not convert", () => {
    const s = sortOffers([
      base({ offerId: "usd-cheap", price: 5, currency: "USD" }),
      base({ offerId: "php-mid", price: 300, currency: "PHP" }),
      base({ offerId: "php-low", price: 200, currency: "PHP" }),
    ], "price", { qty: 1 });
    expect(s.map((o) => o.offerId)).toEqual(["php-low", "php-mid", "usd-cheap"]);
    const parts = partitionByCurrency(s);
    expect(parts.map((p) => p.currency)).toEqual(["PHP", "USD"]);
    expect(parts[1].offers[0].price).toBe(5);
  });
});

describe("domestic vs overseas", () => {
  it("labels dispatch scope relative to buyer country", () => {
    expect(marketScope({ dispatchCountry: "PH" }, "PH")).toBe("domestic");
    expect(marketScope({ dispatchCountry: "JP" }, "PH")).toBe("overseas");
    expect(marketScope({ dispatchCountry: null }, "PH")).toBe("unknown");
  });
});

describe("stock freshness and availability", () => {
  it("flags stale, unknown and future timestamps", () => {
    expect(stockFreshness("2026-12-25T00:00:00Z", NOW)).toBe("stale");
    expect(stockFreshness(null, NOW)).toBe("unknown");
    expect(stockFreshness("2027-01-05T00:00:00Z", NOW)).toBe("unknown");
    expect(stockFreshness("2026-12-30T10:00:00Z", NOW)).toBe("fresh");
  });
  it("reports insufficient, out of stock, stale and unknown honestly", () => {
    expect(offerAvailability(base({ availableQty: 2 }), 3, NOW)).toBe("insufficient");
    expect(offerAvailability(base({ availableQty: 0 }), 1, NOW)).toBe("out_of_stock");
    expect(offerAvailability(base({ stockAsOf: "2026-12-01T00:00:00Z" }), 1, NOW)).toBe("stale");
    expect(offerAvailability(base({ availableQty: null }), 1, NOW)).toBe("unknown");
    expect(offerAvailability(base({}), 1, NOW)).toBe("available");
  });
});

describe("network_stock adapter", () => {
  it("does not treat updated_at as stock verification and keeps unknown shipping", () => {
    const o = offerFromNetworkStock({
      id: "r1", business_id: "b1", business_name: "Shop", stock_location_id: null, stock_location_name: null,
      name: "Pad", brand: "Acme", manufacturer_part_number: "BP-100", catalog_part_id: null, unit: "set",
      item_condition: "new", city: "Laoag", lat: null, lng: null, price: 900, available_qty: 3,
      fulfillment_methods: [], lead_time_hours: null,
    });
    expect(o.stockAsOf).toBeNull();
    expect(o.shippingCost).toBeNull();
    expect(o.pickupEligible).toBeNull();
    expect(o.currency).toBe("PHP");
  });
});
