import { Link } from "@tanstack/react-router";
import { Zap, Filter, Drill, Wrench, ExternalLink, Info } from "lucide-react";
import type { ReferenceProduct } from "@/data/parts-reference-products";

const ICONS = { "spark-plug": Zap, filter: Filter, drill: Drill, toolset: Wrench } as const;

export const REFERENCE_ONLY_LABEL = "Reference only — no verified supplier offer";

export function referenceRequestSearch(p: ReferenceProduct) {
  return {
    ref: p.refId,
    title: `${p.brand} ${p.mpn} ${p.productType}`.slice(0, 140),
    keywords: `${p.brand}, ${p.mpn}`,
  };
}

/**
 * A reference product card. Deliberately NOT saleable: no price, no stock,
 * no ETA, no add-to-cart. The only action is a parts request.
 */
export function ReferenceProductCard({ product }: { product: ReferenceProduct }) {
  const Icon = ICONS[product.illustration];
  return (
    <article
      className="flex flex-col rounded-xl border border-border bg-card p-4"
      data-testid="reference-card"
      aria-label={`${product.brand} ${product.mpn}`}
    >
      <div className="flex items-start gap-3">
        <figure className="shrink-0 text-center">
          <div className="grid h-14 w-14 place-items-center rounded-lg bg-muted text-muted-foreground">
            <Icon className="h-7 w-7" aria-hidden />
          </div>
          <figcaption className="mt-1 text-[9px] uppercase tracking-wide text-muted-foreground">
            Illustration
          </figcaption>
        </figure>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {product.brand}
          </p>
          <h3 className="font-mono text-base font-bold text-foreground">{product.mpn}</h3>
          <p className="text-sm text-foreground/90">{product.productType}</p>
        </div>
      </div>

      <p className="mt-3 rounded-md border border-amber-500/40 bg-amber-500/10 px-2 py-1 text-xs font-semibold text-amber-800 dark:text-amber-200">
        {REFERENCE_ONLY_LABEL}
      </p>

      <p className="mt-2 text-xs text-muted-foreground">{product.summary}</p>

      <dl className="mt-3 grid grid-cols-3 gap-2 text-[11px]">
        {(["Price", "Stock", "ETA"] as const).map((k) => (
          <div key={k} className="rounded-md bg-muted/60 px-2 py-1">
            <dt className="text-muted-foreground">{k}</dt>
            <dd className="font-medium text-foreground">Unknown</dd>
          </div>
        ))}
      </dl>

      <p className="mt-2 flex gap-1 text-[11px] text-muted-foreground">
        <Info className="mt-0.5 h-3 w-3 shrink-0" aria-hidden />
        Category is not a fitment claim. Vehicle compatibility must be verified with the
        manufacturer or supplier.
      </p>

      <div className="mt-2 space-y-0.5 text-[11px]">
        {product.sourceUrls.map((u) => (
          <a
            key={u}
            href={u}
            target="_blank"
            rel="noopener noreferrer nofollow"
            className="flex items-center gap-1 text-primary hover:underline"
          >
            <ExternalLink className="h-3 w-3" aria-hidden /> Manufacturer source
          </a>
        ))}
        <p className="text-muted-foreground">Identity verified {product.verifiedOn}</p>
      </div>

      <div className="mt-auto pt-3">
        <Link
          to="/wanted-parts/new"
          search={referenceRequestSearch(product)}
          className="block rounded-md border border-primary bg-primary/5 px-3 py-2 text-center text-sm font-medium text-primary hover:bg-primary/10"
        >
          Request this part from suppliers
        </Link>
        <p className="mt-1 text-center text-[10px] text-muted-foreground">
          Opens a parts request. Sign-in required to post. Not an order.
        </p>
      </div>
    </article>
  );
}
