import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Car, Bike, Truck, Wrench, Search, LocateFixed, FlaskConical, BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  REFERENCE_RIGHTS_NOTICE, REFERENCE_DATA_REVIEWED_ON, searchReferenceProducts, type PartsDivision,
} from "@/data/parts-reference-products";
import { DIVISION_GUIDES } from "@/data/parts-division-guides";
import { ReferenceProductCard } from "@/components/parts/reference-product-card";
import { OfferComparison } from "@/components/parts/offer-comparison";
import { groupOffers, offerFromNetworkStock, type GeoPoint } from "@/lib/parts-offers";
import { searchNetworkStock } from "@/lib/network-stock.functions";

const DIVISION_ICONS: Record<PartsDivision, typeof Car> = { automotive: Car, motorcycle: Bike, truck: Truck, tools: Wrench };

export function PartsPilotHub() {
  const [division, setDivision] = useState<PartsDivision>("automotive");
  const [input, setInput] = useState("");
  const [query, setQuery] = useState("");
  const [origin, setOrigin] = useState<GeoPoint | null>(null);
  const [geoMsg, setGeoMsg] = useState<string | null>(null);
  const guide = DIVISION_GUIDES.find((g) => g.division === division)!;
  const refs = useMemo(() => searchReferenceProducts(query, query ? "all" : division), [query, division]);

  const runSearch = useServerFn(searchNetworkStock);
  const live = useQuery({
    queryKey: ["parts-pilot-network", query],
    queryFn: () => runSearch({ data: { query, limit: 50, inStockOnly: false } }),
    enabled: query.length >= 2,
    retry: false,
    staleTime: 60_000,
  });
  const groups = useMemo(
    () => (live.data ? groupOffers(live.data.rows.map((r) => offerFromNetworkStock(r as never))) : []),
    [live.data],
  );

  function requestLocation() {
    if (!("geolocation" in navigator)) { setGeoMsg("Location is not available in this browser."); return; }
    setGeoMsg("Waiting for your permission…");
    navigator.geolocation.getCurrentPosition(
      (p) => { setOrigin({ lat: p.coords.latitude, lng: p.coords.longitude }); setGeoMsg("Using your shared location (kept on this device only)."); },
      () => { setOrigin(null); setGeoMsg("Location not shared — distances will show as unknown."); },
      { timeout: 10000, maximumAge: 600000 },
    );
  }

  return (
    <section className="space-y-5" aria-labelledby="parts-pilot-heading">
      <div className="rounded-2xl border border-border bg-card p-5">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-primary">Parts sourcing pilot</p>
        <h1 id="parts-pilot-heading" className="font-display text-2xl font-bold sm:text-3xl">Find parts by brand and part number</h1>
        <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
          365 MotorSales is building a parts sourcing network for buyers in the Philippines. During this pilot,
          product cards are references only. Live offers appear only when an approved seller publishes stock, and every
          seller sets its own price and terms.
        </p>
        <form
          className="mt-4 flex flex-col gap-2 sm:flex-row"
          onSubmit={(e) => { e.preventDefault(); setQuery(input.trim()); }}
          role="search"
        >
          <label className="sr-only" htmlFor="parts-pilot-q">Brand or manufacturer part number</label>
          <input
            id="parts-pilot-q"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Brand or manufacturer part number, e.g. NGK CR7HSA or P550008"
            className="flex-1 rounded-md border border-border bg-background px-3 py-2 text-sm"
          />
          <Button type="submit"><Search className="mr-1 h-4 w-4" />Search</Button>
          {query && <Button type="button" variant="ghost" onClick={() => { setInput(""); setQuery(""); }}>Clear</Button>}
        </form>
        <div className="mt-3 flex flex-wrap gap-2" role="tablist" aria-label="Parts divisions">
          {DIVISION_GUIDES.map((g) => {
            const Icon = DIVISION_ICONS[g.division];
            const active = g.division === division && !query;
            return (
              <button
                key={g.division}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => { setDivision(g.division); setQuery(""); setInput(""); }}
                className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-left text-sm transition ${active ? "border-primary bg-primary/10 text-foreground" : "border-border bg-background text-muted-foreground hover:text-foreground"}`}
              >
                <Icon className="h-4 w-4" aria-hidden />
                <span><span className="block font-semibold">{g.label}</span><span className="block text-[11px]">{g.tagline}</span></span>
              </button>
            );
          })}
        </div>
      </div>

      {!query && (
        <article className="rounded-xl border border-border bg-card p-5" aria-label={`${guide.label} sourcing guide`}>
          <h2 className="flex items-center gap-2 text-lg font-semibold"><BookOpen className="h-5 w-5 text-primary" aria-hidden />{guide.label} sourcing guide</h2>
          <p className="mt-1 text-sm text-muted-foreground">{guide.intro}</p>
          <div className="mt-3 grid gap-4 md:grid-cols-2">
            {guide.sections.map((s) => (
              <div key={s.heading}>
                <h3 className="text-sm font-semibold">{s.heading}</h3>
                <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
                  {s.points.map((p) => <li key={p}>{p}</li>)}
                </ul>
              </div>
            ))}
          </div>
          <p className="mt-3 text-[11px] text-muted-foreground">Guidance written by 365 MotorSales. It is general information, not fitment advice.</p>
        </article>
      )}

      <div>
        <div className="mb-2 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold">{query ? `Reference products matching “${query}”` : `${guide.label} reference products`}</h2>
            <p className="max-w-3xl text-xs text-muted-foreground">{REFERENCE_RIGHTS_NOTICE} Reviewed {REFERENCE_DATA_REVIEWED_ON}.</p>
          </div>
          <Link to="/parts/supplier-demo" className="inline-flex items-center gap-1 rounded-md border border-border px-3 py-1.5 text-xs font-medium hover:bg-secondary">
            <FlaskConical className="h-3.5 w-3.5" aria-hidden /> View supplier demo
          </Link>
        </div>
        {refs.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
            No reference product matches that brand or part number. You can still{" "}
            <Link to="/wanted-parts/new" search={{ title: query.slice(0, 140) }} className="text-primary hover:underline">post a parts request</Link>.
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {refs.map((p) => <ReferenceProductCard key={p.refId} product={p} />)}
          </div>
        )}
      </div>

      {query.length >= 2 && (
        <section className="rounded-xl border border-border bg-card p-5" aria-label="Approved network offers">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-lg font-semibold">Approved network offers</h2>
              <p className="text-xs text-muted-foreground">From sellers whose stock sharing was approved by 365. Identical products are grouped; each seller and location keeps its own price.</p>
            </div>
            <div className="text-right">
              <Button type="button" variant="outline" size="sm" onClick={requestLocation}><LocateFixed className="mr-1 h-4 w-4" />Use my location</Button>
              {geoMsg && <p className="mt-1 text-[11px] text-muted-foreground">{geoMsg}</p>}
            </div>
          </div>
          <div className="mt-3">
            {live.isPending ? (
              <p className="text-sm text-muted-foreground" role="status">Checking approved network offers…</p>
            ) : live.isError ? (
              <div role="alert" className="rounded-lg border border-destructive/30 p-4 text-sm">
                Network offers could not be loaded. This does not mean the part is out of stock.
                <Button type="button" size="sm" variant="outline" className="ml-2" onClick={() => void live.refetch()}>Retry</Button>
              </div>
            ) : groups.length === 0 ? (
              <p className="rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">
                No approved seller has published an offer for this search yet. Post a parts request so sellers can respond.
              </p>
            ) : (
              <div className="space-y-6">
                {groups.map((g) => (
                  <div key={g.key}>
                    <h3 className="mb-2 text-sm font-semibold">{g.title} {g.identity.brand && g.identity.mpn ? <span className="font-mono text-xs text-muted-foreground">({g.identity.brand} {g.identity.mpn})</span> : null}</h3>
                    <OfferComparison offers={g.offers} now={new Date()} buyerCountry="PH" origin={origin} originLabel="your shared location" allowDeliveredSort={false} preferredCurrency="PHP" />
                    <Link to="/parts/network" search={{ q: query } as never} className="mt-2 inline-block text-xs text-primary hover:underline">Open in network stock to send an inquiry →</Link>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}
    </section>
  );
}
