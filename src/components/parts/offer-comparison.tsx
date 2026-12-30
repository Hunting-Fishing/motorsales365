import { useMemo, useState } from "react";
import { MapPin, Clock, Package, Truck, Globe2, AlertTriangle, Store } from "lucide-react";
import {
  sortOffers, straightLineKm, offerAvailability, stockFreshness, marketScope, itemSubtotal,
  deliveredCost, partitionByCurrency, formatMoney, formatDistance, formatLeadTime,
  type PartOffer, type GeoPoint, type SortMode, type Availability,
} from "@/lib/parts-offers";

const AVAIL_LABEL: Record<Availability, { text: string; cls: string }> = {
  available: { text: "In stock for this quantity", cls: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" },
  insufficient: { text: "Not enough stock for this quantity", cls: "bg-amber-500/15 text-amber-800 dark:text-amber-200" },
  out_of_stock: { text: "Out of stock", cls: "bg-muted text-muted-foreground" },
  stale: { text: "Stock count is stale — confirm with seller", cls: "bg-amber-500/15 text-amber-800 dark:text-amber-200" },
  unknown: { text: "Stock not verified", cls: "bg-muted text-muted-foreground" },
};

const SCOPE_LABEL = { domestic: "Domestic stock", overseas: "Overseas stock", unknown: "Dispatch country unknown" } as const;

export type OfferComparisonProps = {
  offers: PartOffer[];
  now: Date;
  buyerCountry: string | null;
  origin: GeoPoint | null;
  originLabel?: string;
  initialQty?: number;
  /** When true, every row is marked as synthetic demo data. */
  synthetic?: boolean;
  /** Hide delivered/ETA sorting when no offer can have them. */
  allowDeliveredSort?: boolean;
  /** Currency section shown first (e.g. the buyer's local currency). Never converts amounts. */
  preferredCurrency?: string | null;
};

export function OfferComparison({
  offers, now, buyerCountry, origin, originLabel, initialQty = 1, synthetic = false, allowDeliveredSort = true, preferredCurrency = null,
}: OfferComparisonProps) {
  const [qty, setQty] = useState(initialQty);
  const [mode, setMode] = useState<SortMode>("price");
  const sorted = useMemo(() => sortOffers(offers, mode, { qty, origin }), [offers, mode, qty, origin]);
  const sections = useMemo(() => {
    if (mode === "price" || mode === "delivered") {
      const parts = partitionByCurrency(sorted);
      return preferredCurrency
        ? [...parts.filter((p) => p.currency === preferredCurrency), ...parts.filter((p) => p.currency !== preferredCurrency)]
        : parts;
    }
    const dom = sorted.filter((o) => marketScope(o, buyerCountry) === "domestic");
    const rest = sorted.filter((o) => marketScope(o, buyerCountry) !== "domestic");
    return [{ currency: null, offers: dom }, { currency: null, offers: rest }].filter((s) => s.offers.length);
  }, [sorted, mode, buyerCountry, preferredCurrency]);

  return (
    <div className="space-y-3" data-testid="offer-comparison">
      <div className="flex flex-wrap items-end gap-3 rounded-lg border border-border bg-card p-3 text-sm">
        <label className="flex flex-col text-xs">
          <span className="mb-1 font-medium">Quantity</span>
          <input
            type="number"
            min={1}
            max={9999}
            value={qty}
            aria-label="Quantity"
            onChange={(e) => {
              const n = Math.floor(Number(e.target.value));
              setQty(Number.isFinite(n) && n >= 1 ? Math.min(n, 9999) : 1);
            }}
            className="w-24 rounded-md border border-border bg-background px-2 py-1"
          />
        </label>
        <label className="flex flex-col text-xs">
          <span className="mb-1 font-medium">Sort by</span>
          <select
            value={mode}
            aria-label="Sort offers"
            onChange={(e) => setMode(e.target.value as SortMode)}
            className="rounded-md border border-border bg-background px-2 py-1"
          >
            <option value="price">Item price (within each currency)</option>
            <option value="nearest">Nearest (known distance first)</option>
            {allowDeliveredSort && <option value="delivered">Delivered cost (quoted only)</option>}
            {allowDeliveredSort && <option value="eta">Delivery ETA (quoted only)</option>}
          </select>
        </label>
        <p className="text-xs text-muted-foreground">
          {origin
            ? `Distances are straight-line from ${originLabel ?? "your location"}, not road distance.`
            : "Distance unknown — share your location to see straight-line distance."}
        </p>
      </div>

      {sections.map((s, idx) => (
        <section key={`${s.currency ?? "scope"}-${idx}`} className="space-y-2">
          <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {mode === "price" || mode === "delivered"
              ? s.currency
                ? `Prices in ${s.currency} — not converted or compared with other currencies`
                : "Currency unknown"
              : idx === 0 && marketScope(s.offers[0], buyerCountry) === "domestic"
                ? "Domestic stock"
                : "Overseas / unknown origin stock"}
          </h4>
          <ul className="space-y-2">
            {s.offers.map((o) => (
              <OfferRow key={o.offerId} offer={o} qty={qty} now={now} origin={origin} buyerCountry={buyerCountry} synthetic={synthetic || !!o.synthetic} />
            ))}
          </ul>
        </section>
      ))}
      <p className="text-[11px] text-muted-foreground">
        Prices are set by each seller and location. Taxes, duties and import charges: quote required.
        Prices shown are not order totals and are re-confirmed by the seller before any purchase.
      </p>
    </div>
  );
}

function OfferRow({ offer: o, qty, now, origin, buyerCountry, synthetic }: {
  offer: PartOffer; qty: number; now: Date; origin: GeoPoint | null; buyerCountry: string | null; synthetic: boolean;
}) {
  const km = straightLineKm(origin, o);
  const avail = offerAvailability(o, qty, now);
  const fresh = stockFreshness(o.stockAsOf, now);
  const scope = marketScope(o, buyerCountry);
  const sub = itemSubtotal(o, qty);
  const delivered = deliveredCost(o, qty);
  return (
    <li className="rounded-lg border border-border bg-card p-3 text-sm" data-testid="offer-row" data-offer-id={o.offerId}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="flex items-center gap-1 font-semibold">
            <Store className="h-3.5 w-3.5 text-primary" aria-hidden /> {o.sellerName}
            {synthetic && <span className="ml-1 rounded bg-fuchsia-500/15 px-1.5 text-[10px] font-bold uppercase text-fuchsia-700 dark:text-fuchsia-300">Synthetic</span>}
          </p>
          <p className="text-xs text-muted-foreground">
            {o.locationName ?? "Location name not provided"} · {o.dispatchCity ?? "City unknown"}, {o.dispatchCountry ?? "country unknown"}
          </p>
        </div>
        <div className="text-right">
          <p className="font-bold" data-testid="offer-price">{formatMoney(o.price, o.currency)}<span className="text-xs font-normal text-muted-foreground"> / {o.identity.unit ?? "unit"}</span></p>
          <p className="text-xs text-muted-foreground">Items × {qty}: {formatMoney(sub, o.currency)}</p>
        </div>
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5 text-[11px]">
        <span className={`rounded-full px-2 py-0.5 ${scope === "overseas" ? "bg-sky-500/15 text-sky-800 dark:text-sky-200" : "bg-muted text-foreground"}`}>
          <Globe2 className="mr-1 inline h-3 w-3" aria-hidden />{SCOPE_LABEL[scope]}
        </span>
        <span className={`rounded-full px-2 py-0.5 ${AVAIL_LABEL[avail].cls}`}>
          <Package className="mr-1 inline h-3 w-3" aria-hidden />
          {AVAIL_LABEL[avail].text}{o.availableQty != null ? ` (${o.availableQty} listed)` : ""}
        </span>
        <span className="rounded-full bg-muted px-2 py-0.5">
          <MapPin className="mr-1 inline h-3 w-3" aria-hidden />{formatDistance(km)}
        </span>
        <span className="rounded-full bg-muted px-2 py-0.5">
          <Clock className="mr-1 inline h-3 w-3" aria-hidden />{formatLeadTime(o.dispatchLeadTimeHours)}
        </span>
        <span className="rounded-full bg-muted px-2 py-0.5">
          Pickup: {o.pickupEligible == null ? "unknown" : o.pickupEligible ? "eligible" : "not offered"}
        </span>
      </div>
      <dl className="mt-2 grid gap-1 text-[11px] text-muted-foreground sm:grid-cols-3">
        <div><dt className="inline">Stock verified: </dt><dd className="inline text-foreground">
          {o.stockAsOf && fresh !== "unknown" ? `${new Date(o.stockAsOf).toLocaleString("en-PH")}${fresh === "stale" ? " (stale)" : ""}` : "unknown"}
        </dd></div>
        <div><dt className="inline"><Truck className="mr-1 inline h-3 w-3" aria-hidden />Shipping: </dt><dd className="inline text-foreground">
          {o.shippingCost != null ? `${formatMoney(o.shippingCost, o.shippingCurrency ?? null)}${synthetic ? " (synthetic)" : ""}` : "quote required"}
        </dd></div>
        <div><dt className="inline">Delivered cost / arrival: </dt><dd className="inline text-foreground">
          {delivered != null ? formatMoney(delivered, o.currency) : "quote required"}
          {" · "}
          {o.deliveryEtaDays ? `${o.deliveryEtaDays.min}–${o.deliveryEtaDays.max} days${synthetic ? " (synthetic)" : ""}` : "arrival: quote required"}
        </dd></div>
      </dl>
      {scope === "overseas" && (
        <p className="mt-2 flex gap-1 text-[11px] text-amber-800 dark:text-amber-200">
          <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" aria-hidden /> Overseas dispatch: import duties, taxes and customs handling are not included and require a quote.
        </p>
      )}
    </li>
  );
}
