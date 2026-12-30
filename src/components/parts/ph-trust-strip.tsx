import { Banknote, Truck, RotateCcw, ShieldCheck, Info } from "lucide-react";

// Pilot wording: no blanket payment, shipping, return or verification promises.
const ITEMS = [
  { icon: Banknote, label: "Payment", sub: "Set by each seller" },
  { icon: Truck, label: "Shipping", sub: "Quote required" },
  { icon: RotateCcw, label: "Returns", sub: "Seller's own terms" },
  { icon: ShieldCheck, label: "Network stock", sub: "Shown after 365 review" },
  { icon: Info, label: "Pilot", sub: "Limited sellers & products" },
];

/**
 * Honest pilot notes shown on the Parts hub.
 * Wording-only — no backend behavior tied to these badges.
 */
export function PhTrustStrip() {
  return (
    <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border/60 sm:grid-cols-3 md:grid-cols-5">
      {ITEMS.map(({ icon: Icon, label, sub }) => (
        <div key={label} className="flex items-center gap-2.5 bg-card px-3 py-2.5">
          <div className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-primary/10 text-primary">
            <Icon className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-[11px] font-semibold uppercase tracking-wide text-foreground">
              {label}
            </p>
            <p className="truncate text-[10px] text-muted-foreground">{sub}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
