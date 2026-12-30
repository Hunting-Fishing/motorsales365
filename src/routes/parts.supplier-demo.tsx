import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo } from "react";
import { FlaskConical, AlertTriangle } from "lucide-react";
import { SiteLayout } from "@/components/site-layout";
import { OfferComparison } from "@/components/parts/offer-comparison";
import { DEMO_BUYER, DEMO_IDENTITY, buildDemoOffers } from "@/data/parts-supplier-demo";

const TITLE = "Supplier demo: multi-location offer comparison (synthetic) — 365 MotorSales";
const DESCRIPTION =
  "A synthetic demonstration for prospective suppliers showing how 365 compares one product across warehouses by price, distance and delivery. Not real offers.";

export const Route = createFileRoute("/parts/supplier-demo")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { name: "robots", content: "noindex,nofollow" },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SupplierDemoPage,
});

function SupplierDemoPage() {
  const now = useMemo(() => new Date(), []);
  const offers = useMemo(() => buildDemoOffers(now), [now]);
  return (
    <SiteLayout>
      <div className="container mx-auto max-w-4xl space-y-5 px-4 py-8">
        <div role="note" className="rounded-xl border-2 border-fuchsia-500/60 bg-fuchsia-500/10 p-4">
          <p className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-fuchsia-800 dark:text-fuchsia-200">
            <AlertTriangle className="h-4 w-4" aria-hidden /> Synthetic demonstration — not real offers
          </p>
          <p className="mt-1 text-sm">
            Every supplier, warehouse, price, stock count, shipping amount and delivery time on this page is
            fictional and exists only to show how offer comparison works. These are not current quotes. Nothing
            here can be ordered or paid for, and none of this data is stored in 365 inventory.
          </p>
        </div>

        <header>
          <p className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wide text-primary">
            <FlaskConical className="h-3.5 w-3.5" aria-hidden /> Supplier demo
          </p>
          <h1 className="font-display text-2xl font-bold">{DEMO_IDENTITY.title}</h1>
          <p className="font-mono text-sm text-muted-foreground">
            {DEMO_IDENTITY.brand} · {DEMO_IDENTITY.mpn} · per {DEMO_IDENTITY.unit} · {DEMO_IDENTITY.condition}
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            Four fictional warehouses hold the same product identity. Each keeps its own price. Change the
            quantity or sort order to see the trade-offs: the cheapest item is not always the cheapest delivered,
            an offer with no shipping quote never ranks as free, a location without coordinates shows distance
            as unknown, and overseas stock in another currency is never converted or mixed into PHP rankings.
          </p>
          <p className="mt-1 text-xs text-muted-foreground">{DEMO_BUYER.label}</p>
        </header>

        <OfferComparison
          offers={offers}
          now={now}
          buyerCountry={DEMO_BUYER.country}
          origin={DEMO_BUYER.point}
          originLabel="the illustrative Makati location"
          synthetic
          preferredCurrency="PHP"
        />

        <div className="flex flex-wrap gap-2 text-sm">
          <Link to="/partners/parts" className="rounded-md bg-primary px-4 py-2 font-medium text-primary-foreground">Supplier requirements & inquiry</Link>
          <Link to="/parts" className="rounded-md border border-border px-4 py-2 font-medium">Back to Parts pilot</Link>
        </div>
      </div>
    </SiteLayout>
  );
}
