/**
 * SYNTHETIC DEMONSTRATION DATA — NOT REAL SUPPLIERS, PRICES OR STOCK.
 *
 * Used only by /parts/supplier-demo to illustrate how offer comparison works.
 * Must never be written to inventory tables, counted in production metrics,
 * or emitted as structured Product/Offer data.
 */
import type { GeoPoint, PartOffer } from "@/lib/parts-offers";

export const DEMO_IDENTITY = {
  brand: "DEMO BRAND",
  mpn: "DEMO-BP-0001",
  title: "DEMO front brake pad set (fictional product)",
  unit: "set",
  packQty: 1,
  condition: "new",
} as const;

export const DEMO_BUYER: { label: string; country: string; point: GeoPoint } = {
  label: "Illustrative buyer location: Makati City, Metro Manila",
  country: "PH",
  point: { lat: 14.5547, lng: 121.0244 },
};

const identity = {
  brand: DEMO_IDENTITY.brand,
  mpn: DEMO_IDENTITY.mpn,
  unit: DEMO_IDENTITY.unit,
  packQty: DEMO_IDENTITY.packQty,
  condition: DEMO_IDENTITY.condition,
};

/** Build demo offers relative to `now` so freshness labels stay meaningful. */
export function buildDemoOffers(now: Date): PartOffer[] {
  const hoursAgo = (h: number) => new Date(now.getTime() - h * 3600_000).toISOString();
  return [
    {
      offerId: "demo-a", sellerId: "demo-seller-a", sellerName: "Demo Warehouse A (fictional)",
      locationName: "Quezon City depot", title: DEMO_IDENTITY.title, identity,
      dispatchCountry: "PH", dispatchCity: "Quezon City", lat: 14.676, lng: 121.0437,
      price: 1850, currency: "PHP", availableQty: 12, stockAsOf: hoursAgo(2),
      pickupEligible: true, dispatchLeadTimeHours: 4,
      shippingCost: 150, shippingCurrency: "PHP", deliveryEtaDays: { min: 1, max: 2 }, synthetic: true,
    },
    {
      offerId: "demo-b", sellerId: "demo-seller-b", sellerName: "Demo Warehouse B (fictional)",
      locationName: "Cebu City warehouse", title: DEMO_IDENTITY.title, identity,
      dispatchCountry: "PH", dispatchCity: "Cebu City", lat: 10.3157, lng: 123.8854,
      price: 1620, currency: "PHP", availableQty: 40, stockAsOf: hoursAgo(20),
      pickupEligible: false, dispatchLeadTimeHours: 24,
      shippingCost: 380, shippingCurrency: "PHP", deliveryEtaDays: { min: 3, max: 5 }, synthetic: true,
    },
    {
      offerId: "demo-c", sellerId: "demo-seller-c", sellerName: "Demo Warehouse C (fictional)",
      locationName: "Ilocos Norte branch (coordinates not shared)", title: DEMO_IDENTITY.title, identity,
      dispatchCountry: "PH", dispatchCity: "Laoag City", lat: null, lng: null,
      price: 1590, currency: "PHP", availableQty: 3, stockAsOf: hoursAgo(120),
      pickupEligible: true, dispatchLeadTimeHours: 48,
      shippingCost: null, shippingCurrency: null, deliveryEtaDays: null, synthetic: true,
    },
    {
      offerId: "demo-d", sellerId: "demo-seller-d", sellerName: "Demo Overseas Warehouse D (fictional)",
      locationName: "Osaka export warehouse", title: DEMO_IDENTITY.title, identity,
      dispatchCountry: "JP", dispatchCity: "Osaka", lat: 34.6937, lng: 135.5023,
      price: 7200, currency: "JPY", availableQty: 100, stockAsOf: hoursAgo(6),
      pickupEligible: false, dispatchLeadTimeHours: 72,
      shippingCost: null, shippingCurrency: null, deliveryEtaDays: null, synthetic: true,
    },
  ];
}
