/**
 * Multi-location parts offer comparison — pure logic, no I/O.
 *
 * Rules (pilot):
 *  - Offers group only when the canonical identity is identical
 *    (catalog id + condition, or brand + MPN + unit + pack + condition).
 *  - Every seller/location keeps its own price. No currency conversion.
 *  - Unknown values stay unknown: distance, shipping, ETA and stock are never
 *    treated as zero. A read failure is not "out of stock".
 *  - Dispatch lead time is NOT a delivery ETA.
 *  - Nothing here creates orders, reservations or trusted prices.
 */
import { normalizePartNumber } from "@/data/parts-reference-products";

export type OfferIdentity = {
  catalogPartId?: string | null;
  brand?: string | null;
  mpn?: string | null;
  unit?: string | null;
  packQty?: number | null;
  condition?: string | null;
};

export type PartOffer = {
  offerId: string;
  sellerId: string;
  sellerName: string;
  locationId?: string | null;
  locationName?: string | null;
  title: string;
  identity: OfferIdentity;
  /** ISO 3166-1 alpha-2, or null when the source does not say. */
  dispatchCountry: string | null;
  dispatchCity: string | null;
  lat: number | null;
  lng: number | null;
  price: number | null;
  /** ISO 4217, or null when unknown. */
  currency: string | null;
  availableQty: number | null;
  /** When the seller last verified stock. Not the same as "row updated". */
  stockAsOf: string | null;
  pickupEligible: boolean | null;
  dispatchLeadTimeHours: number | null;
  /** Only set when a real shipping quote exists. */
  shippingCost?: number | null;
  shippingCurrency?: string | null;
  /** Only set when a carrier/seller has quoted delivery. */
  deliveryEtaDays?: { min: number; max: number } | null;
  synthetic?: boolean;
};

export type GeoPoint = { lat: number; lng: number };

export const DEFAULT_MAX_STOCK_AGE_HOURS = 72;

const clean = (v: string | null | undefined) => (v ?? "").trim();

/** Canonical identity key, or null when the identity is too weak to group. */
export function identityKey(id: OfferIdentity): string | null {
  const condition = clean(id.condition).toLowerCase() || "unknown";
  if (clean(id.catalogPartId)) return `cat:${clean(id.catalogPartId)}|${condition}`;
  const brand = clean(id.brand).toLowerCase();
  const mpn = normalizePartNumber(clean(id.mpn));
  if (!brand || !mpn) return null;
  const unit = clean(id.unit).toLowerCase() || "unknown";
  const pack = id.packQty && id.packQty > 0 ? id.packQty : 1;
  return `mpn:${brand}|${mpn}|${unit}|${pack}|${condition}`;
}

export type OfferGroup = { key: string; identity: OfferIdentity; title: string; offers: PartOffer[] };

/** Group offers by exact canonical identity. Ungroupable offers get their own group. */
export function groupOffers(offers: PartOffer[]): OfferGroup[] {
  const map = new Map<string, OfferGroup>();
  for (const o of offers) {
    const key = identityKey(o.identity) ?? `single:${o.offerId}`;
    const g = map.get(key);
    if (g) g.offers.push(o);
    else map.set(key, { key, identity: o.identity, title: o.title, offers: [o] });
  }
  return [...map.values()];
}

/** Straight-line (great-circle) distance in km, or null when either point is unknown. */
export function straightLineKm(origin: GeoPoint | null | undefined, o: Pick<PartOffer, "lat" | "lng">): number | null {
  if (!origin) return null;
  if (o.lat == null || o.lng == null || !Number.isFinite(o.lat) || !Number.isFinite(o.lng)) return null;
  const r = (d: number) => (d * Math.PI) / 180;
  const dLat = r(o.lat - origin.lat);
  const dLng = r(o.lng - origin.lng);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(r(origin.lat)) * Math.cos(r(o.lat)) * Math.sin(dLng / 2) ** 2;
  return Math.round(6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 10) / 10;
}

export type Freshness = "fresh" | "stale" | "unknown";

export function stockFreshness(stockAsOf: string | null | undefined, now: Date, maxAgeHours = DEFAULT_MAX_STOCK_AGE_HOURS): Freshness {
  if (!stockAsOf) return "unknown";
  const t = Date.parse(stockAsOf);
  if (!Number.isFinite(t)) return "unknown";
  // A timestamp in the future is not trustworthy.
  if (t - now.getTime() > 5 * 60 * 1000) return "unknown";
  return now.getTime() - t > maxAgeHours * 3600 * 1000 ? "stale" : "fresh";
}

export type Availability = "available" | "insufficient" | "out_of_stock" | "unknown" | "stale";

export function offerAvailability(o: PartOffer, qty: number, now: Date, maxAgeHours = DEFAULT_MAX_STOCK_AGE_HOURS): Availability {
  if (o.availableQty == null || !Number.isFinite(o.availableQty)) return "unknown";
  const f = stockFreshness(o.stockAsOf, now, maxAgeHours);
  if (f === "stale") return "stale";
  if (f === "unknown") return "unknown";
  if (o.availableQty <= 0) return "out_of_stock";
  if (o.availableQty < qty) return "insufficient";
  return "available";
}

export type MarketScope = "domestic" | "overseas" | "unknown";

export function marketScope(o: Pick<PartOffer, "dispatchCountry">, buyerCountry: string | null | undefined): MarketScope {
  if (!o.dispatchCountry || !buyerCountry) return "unknown";
  return o.dispatchCountry.toUpperCase() === buyerCountry.toUpperCase() ? "domestic" : "overseas";
}

/** Item subtotal in the offer currency, or null when price is unknown. Display only — never trusted for orders. */
export function itemSubtotal(o: PartOffer, qty: number): number | null {
  if (o.price == null || !Number.isFinite(o.price) || o.price < 0) return null;
  return Math.round(o.price * qty * 100) / 100;
}

/** Delivered cost only when item price and a real shipping quote exist in the same currency. */
export function deliveredCost(o: PartOffer, qty: number): number | null {
  const sub = itemSubtotal(o, qty);
  if (sub == null) return null;
  if (o.shippingCost == null || !Number.isFinite(o.shippingCost)) return null;
  if (!o.currency || !o.shippingCurrency || o.currency !== o.shippingCurrency) return null;
  return Math.round((sub + o.shippingCost) * 100) / 100;
}

export type SortMode = "price" | "nearest" | "delivered" | "eta";

export type SortContext = { qty: number; origin?: GeoPoint | null };

function nullsLast(a: number | null, b: number | null) {
  if (a == null && b == null) return 0;
  if (a == null) return 1;
  if (b == null) return -1;
  return a - b;
}

/**
 * Sort offers. Price and delivered-cost sorting never compare across currencies:
 * offers are ordered by currency first, then by amount. Unknown values always sort last.
 */
export function sortOffers(offers: PartOffer[], mode: SortMode, ctx: SortContext): PartOffer[] {
  const list = [...offers];
  const cur = (o: PartOffer) => o.currency ?? "\uffff";
  const tie = (a: PartOffer, b: PartOffer) => a.offerId.localeCompare(b.offerId);
  if (mode === "price" || mode === "delivered") {
    const amount = (o: PartOffer) => (mode === "price" ? o.price ?? null : deliveredCost(o, ctx.qty));
    return list.sort((a, b) => cur(a).localeCompare(cur(b)) || nullsLast(amount(a), amount(b)) || tie(a, b));
  }
  if (mode === "nearest") {
    return list.sort((a, b) => nullsLast(straightLineKm(ctx.origin, a), straightLineKm(ctx.origin, b)) || tie(a, b));
  }
  return list.sort((a, b) => nullsLast(a.deliveryEtaDays?.max ?? null, b.deliveryEtaDays?.max ?? null) || tie(a, b));
}

/** Split offers by currency so different currencies are never shown as comparable. */
export function partitionByCurrency(offers: PartOffer[]): Array<{ currency: string | null; offers: PartOffer[] }> {
  const map = new Map<string, PartOffer[]>();
  for (const o of offers) {
    const k = o.currency ?? "";
    map.set(k, [...(map.get(k) ?? []), o]);
  }
  return [...map.entries()].map(([k, v]) => ({ currency: k || null, offers: v }));
}

export function formatMoney(amount: number | null, currency: string | null): string {
  if (amount == null) return "Price unknown";
  if (!currency) return `${amount.toLocaleString("en-PH")} (currency unknown)`;
  try {
    return new Intl.NumberFormat("en-PH", { style: "currency", currency }).format(amount);
  } catch {
    return `${currency} ${amount.toLocaleString("en-PH")}`;
  }
}

export function formatDistance(km: number | null): string {
  if (km == null) return "Distance unknown";
  return `≈ ${km < 10 ? km.toFixed(1) : Math.round(km).toLocaleString("en-PH")} km straight-line`;
}

export function formatLeadTime(hours: number | null): string {
  if (hours == null) return "Dispatch lead time unknown";
  if (hours < 24) return `Dispatches in ~${hours} h (not delivery time)`;
  const d = Math.round((hours / 24) * 10) / 10;
  return `Dispatches in ~${d} day${d === 1 ? "" : "s"} (not delivery time)`;
}

/** Shape of a public network_stock row (subset) — kept local so this module stays client-safe. */
export type NetworkStockLike = {
  id: string;
  business_id: string;
  business_name: string;
  stock_location_id: string | null;
  stock_location_name: string | null;
  name: string;
  brand: string | null;
  manufacturer_part_number: string | null;
  catalog_part_id: string | null;
  unit: string | null;
  item_condition: string | null;
  city: string | null;
  lat: number | null;
  lng: number | null;
  price: number | null;
  available_qty: number | null;
  stock_verified_at?: string | null;
  fulfillment_methods: string[] | null;
  lead_time_hours: number | null;
};

/**
 * Adapter for the approved public `network_stock` projection.
 * The projection carries no country/currency columns; the existing network UI
 * presents it as Philippine stock priced in PHP, and this adapter follows that
 * convention explicitly. `updated_at` is NOT treated as stock verification.
 */
export function offerFromNetworkStock(row: NetworkStockLike): PartOffer {
  const methods = row.fulfillment_methods ?? [];
  return {
    offerId: row.id,
    sellerId: row.business_id,
    sellerName: row.business_name,
    locationId: row.stock_location_id,
    locationName: row.stock_location_name,
    title: row.name,
    identity: {
      catalogPartId: row.catalog_part_id,
      brand: row.brand,
      mpn: row.manufacturer_part_number,
      unit: row.unit,
      packQty: 1,
      condition: row.item_condition,
    },
    dispatchCountry: "PH",
    dispatchCity: row.city,
    lat: row.lat == null ? null : Number(row.lat),
    lng: row.lng == null ? null : Number(row.lng),
    price: row.price == null ? null : Number(row.price),
    currency: row.price == null ? null : "PHP",
    availableQty: row.available_qty == null ? null : Number(row.available_qty),
    stockAsOf: row.stock_verified_at ?? null,
    pickupEligible: methods.length === 0 ? null : methods.includes("pickup"),
    dispatchLeadTimeHours: row.lead_time_hours,
    shippingCost: null,
    deliveryEtaDays: null,
  };
}
