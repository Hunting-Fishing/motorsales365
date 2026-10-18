import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useId, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { SiteLayout } from "@/components/site-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  clearComparison,
  toggleComparisonId,
  useListingComparison,
} from "@/hooks/use-listing-comparison";
import { getComparisonListings, getComparisonMarket } from "@/lib/listing-comparison.functions";
import { comparisonDistanceKm, summarizeComparisonPrices } from "@/lib/comparison-summary";
import {
  COMPARISON_CATEGORY_SPECS,
  formatComparisonCategorySpec,
} from "@/lib/comparison-category-specs";

export const Route = createFileRoute("/compare")({
  head: () => ({
    meta: [
      { title: "Compare listings — 365 MotorSales" },
      {
        name: "description",
        content:
          "Compare up to four public listings and explore filtered PHP asking-price information.",
      },
    ],
  }),
  component: ComparePage,
});

const money = (v: number | null) =>
  v === null
    ? "Not provided"
    : new Intl.NumberFormat("en-PH", {
        style: "currency",
        currency: "PHP",
        maximumFractionDigits: 2,
      }).format(v);

export function ComparePage() {
  const ids = useListingComparison();
  return (
    <SiteLayout>
      <div className="container max-w-7xl space-y-6 py-6">
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">Compare listings</h1>
            <p className="text-sm text-muted-foreground">
              Pin up to 4 listings from marketplace cards. Only public information is loaded.
            </p>
          </div>
          {ids.length > 0 && (
            <Button type="button" variant="outline" onClick={clearComparison}>
              Clear comparison
            </Button>
          )}
        </header>
        {ids.length === 0 ? (
          <section className="rounded-xl border bg-card p-6">
            <h2 className="font-semibold">Your comparison tray is empty</h2>
            <p className="my-3 text-sm">Use Compare on a listing card to start.</p>
            <Link to="/" className="text-primary underline">
              Browse listings
            </Link>
          </section>
        ) : (
          <ComparisonRead key={ids.join(",")} ids={ids} />
        )}
      </div>
    </SiteLayout>
  );
}

function ComparisonRead({ ids }: { ids: readonly string[] }) {
  const read = useServerFn(getComparisonListings);
  const reader = useId();
  const query = useQuery({
    queryKey: ["public-listing-comparison", reader, ids],
    queryFn: ({ signal }) => read({ data: { ids: [...ids] }, signal }),
    staleTime: 0,
    gcTime: 0,
    retry: false,
    refetchOnMount: "always",
  });
  const [origin, setOrigin] = useState<{ lat: number; lng: number } | null>(null);
  const [locationMessage, setLocationMessage] = useState("");
  const locationEpoch = useRef(0);
  useEffect(
    () => () => {
      locationEpoch.current++;
    },
    [],
  );
  const [market, setMarket] = useState(false);
  if (query.isPending || query.isFetching) return <p role="status">Loading public comparison…</p>;
  if (query.isError || !query.data)
    return (
      <section role="alert" className="rounded-xl border p-4">
        <p>Comparison could not be loaded. No cached listing information is shown.</p>
        <Button type="button" variant="outline" onClick={() => void query.refetch()}>
          Retry comparison
        </Button>
      </section>
    );
  const { listings, unavailableIds } = query.data;
  const categorySpecs = COMPARISON_CATEGORY_SPECS.filter((field) =>
    listings.some((listing) =>
      field.categories.some((category) => category === listing.categorySlug),
    ),
  );
  const remove = (id: string) => toggleComparisonId(id);
  const first = listings[0];
  return (
    <>
      {unavailableIds.length > 0 && (
        <section className="rounded-xl border bg-card p-4">
          <p>{unavailableIds.length} pinned listing(s) are unavailable to public comparison.</p>
          {unavailableIds.map((id, index) => (
            <Button
              key={id}
              type="button"
              variant="outline"
              className="m-1"
              onClick={() => remove(id)}
            >
              Remove unavailable listing {index + 1}
            </Button>
          ))}
        </section>
      )}
      {listings.length > 0 && (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                const epoch = ++locationEpoch.current;
                setLocationMessage("Requesting your location…");
                if (!navigator.geolocation) {
                  setLocationMessage("Location is unavailable on this device.");
                  return;
                }
                navigator.geolocation.getCurrentPosition(
                  (position) => {
                    if (epoch !== locationEpoch.current) return;
                    setOrigin({ lat: position.coords.latitude, lng: position.coords.longitude });
                    setLocationMessage(
                      "Approximate straight-line distance. Your location stays in this page; it is not sent or saved.",
                    );
                  },
                  () => {
                    if (epoch === locationEpoch.current)
                      setLocationMessage(
                        "Location was not available. You can still compare the listed cities.",
                      );
                  },
                  { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 },
                );
              }}
            >
              Show distance from me
            </Button>
            {origin && (
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  locationEpoch.current++;
                  setOrigin(null);
                  setLocationMessage("");
                }}
              >
                Clear my location
              </Button>
            )}
            <p role="status" className="text-xs text-muted-foreground">
              {locationMessage}
            </p>
          </div>
          {categorySpecs.length > 0 && (
            <div className="space-y-1 text-xs text-muted-foreground">
              <p>
                Category-specific technical details are seller-supplied claims. They do not
                establish verified condition, airworthiness or the completeness or authenticity of
                maintenance logs.
              </p>
              {listings.some((listing) => listing.categorySlug === "equipment") && (
                <p>
                  Capacity (tonnes) and Operating hours use separate fields. Legacy capacity and
                  attachment text remain unreconciled; old values are not converted or split.
                </p>
              )}
            </div>
          )}
          <div
            className="overflow-x-auto rounded-xl border bg-card"
            tabIndex={0}
            aria-label="Listing comparison table, scroll horizontally"
          >
            <table className="w-full min-w-[640px] text-left text-sm">
              <caption className="sr-only">
                Public listing specifications and prices, up to four columns
              </caption>
              <thead>
                <tr>
                  <th scope="col" className="p-3">
                    Listing
                  </th>
                  {listings.map((listing) => (
                    <th key={listing.id} scope="col" className="min-w-48 p-3 align-top">
                      {listing.coverUrl && (
                        <img
                          src={listing.coverUrl}
                          alt=""
                          className="mb-2 aspect-[4/3] w-48 rounded object-cover"
                          loading="lazy"
                        />
                      )}
                      <Link
                        to="/listing/$id"
                        params={{ id: listing.id }}
                        className="text-primary underline"
                      >
                        {listing.title}
                      </Link>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="mt-2 block"
                        aria-label={`Remove ${listing.title} from comparison`}
                        onClick={() => remove(listing.id)}
                      >
                        Remove
                      </Button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(
                  [
                    ["Category", (l) => l.categorySlug],
                    ["Status", (l) => l.status],
                    [
                      "Asking price (PHP)",
                      (l) => (l.pricing.hidden ? "Price hidden" : money(l.pricing.askingPhp)),
                    ],
                    [
                      "Monthly (PHP)",
                      (l) => (l.pricing.hidden ? "Price hidden" : money(l.pricing.monthlyPhp)),
                    ],
                    [
                      "Down payment (PHP)",
                      (l) => (l.pricing.hidden ? "Price hidden" : money(l.pricing.downPaymentPhp)),
                    ],
                    ["Negotiable", (l) => (l.pricing.negotiable ? "Yes" : "No / not stated")],
                    [
                      "Location",
                      (l) =>
                        [l.location.city, l.location.region].filter(Boolean).join(", ") ||
                        "Not provided",
                    ],
                    [
                      "Distance",
                      (l) => {
                        const km = origin && comparisonDistanceKm(origin, l.location);
                        return km === null ? "Not available" : `${km.toFixed(1)} km straight-line`;
                      },
                    ],
                    ...[
                      "make",
                      "model",
                      "year",
                      "engine",
                      "transmission",
                      "fuel",
                      "partType",
                      "partBrand",
                      "oemAftermarket",
                    ].map(
                      (key) =>
                        [
                          key.replace(/([A-Z])/g, " $1"),
                          (l: (typeof listings)[number]) =>
                            l.specs[key as keyof typeof l.specs] ?? "Not provided",
                        ] as const,
                    ),
                    ...categorySpecs.map(
                      (field) =>
                        [
                          field.label,
                          (l: (typeof listings)[number]) =>
                            field.categories.some((category) => category === l.categorySlug)
                              ? (formatComparisonCategorySpec(
                                  field.key,
                                  l.categorySpecs[field.key],
                                ) ?? "Not provided")
                              : "Not applicable",
                        ] as const,
                    ),
                    ["Seller type", (l) => l.seller.type],
                    ["Seller verification", () => "Not available in this public comparison source"],
                    ["Seller tier", () => "Not available in this public comparison source"],
                  ] satisfies Array<readonly [string, (l: (typeof listings)[number]) => string]>
                ).map(([label, value]) => (
                  <tr key={label} className="border-t">
                    <th scope="row" className="p-3 font-medium capitalize">
                      {label}
                    </th>
                    {listings.map((listing) => (
                      <td key={listing.id} className="p-3 align-top">
                        {value(listing)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-muted-foreground">
            Seller claims and asking prices are not independently verified by this comparison. No
            seller contact, private documents or subscription records are loaded.
          </p>
          {!market && (
            <Button type="button" onClick={() => setMarket(true)}>
              Explore price versus public asking prices
            </Button>
          )}
          {market && first && (
            <MarketComparison
              listings={listings}
              initial={{
                category: first.categorySlug,
                make: first.specs.make ?? "",
                model: first.specs.model ?? "",
                year: first.specs.year ?? "",
                region: first.location.region ?? "",
                city: "",
              }}
            />
          )}
        </>
      )}
    </>
  );
}

function MarketComparison({
  listings,
  initial,
}: {
  listings: Awaited<ReturnType<typeof getComparisonListings>>["listings"];
  initial: {
    category: string;
    make: string;
    model: string;
    year: string;
    region: string;
    city: string;
  };
}) {
  const id = useId();
  const read = useServerFn(getComparisonMarket);
  const [draft, setDraft] = useState({
    ...initial,
    priceKind: "asking" as "asking" | "monthly" | "down_payment",
  });
  const [filters, setFilters] = useState(draft);
  const query = useQuery({
    queryKey: ["public-comparison-market", id, filters],
    queryFn: ({ signal }) =>
      read({
        data: {
          category: filters.category.trim(),
          priceKind: filters.priceKind,
          ...Object.fromEntries(
            (["region", "city", "make", "model", "year"] as const)
              .filter((key) => filters[key].trim() !== "")
              .map((key) => [key, filters[key].trim()]),
          ),
        },
        signal,
      }),
    staleTime: 0,
    gcTime: 0,
    retry: false,
  });
  const result = !query.isFetching && !query.isError ? query.data : undefined;
  const summary = result ? summarizeComparisonPrices(result.samplePricesPhp) : null;
  return (
    <section className="space-y-4 rounded-xl border bg-card p-4" aria-labelledby={`${id}-heading`}>
      <h2 id={`${id}-heading`} className="text-lg font-semibold">
        Public asking-price information
      </h2>
      <p className="text-sm text-muted-foreground">
        PHP only. Choose comparable category, make, model, year and location. These are seller
        asking prices, not completed sales or an appraisal. Exact text filters; blank fields include
        all values.
      </p>
      <form
        className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
        onSubmit={(event) => {
          event.preventDefault();
          setFilters({ ...draft });
        }}
      >
        {(["category", "make", "model", "year", "region", "city"] as const).map((field) => (
          <label key={field} htmlFor={`${id}-${field}`} className="space-y-1 text-sm capitalize">
            {field}
            <Input
              id={`${id}-${field}`}
              value={draft[field]}
              maxLength={field === "category" ? 40 : field === "year" ? 16 : 100}
              required={field === "category"}
              onChange={(event) => setDraft({ ...draft, [field]: event.target.value })}
            />
          </label>
        ))}
        <label htmlFor={`${id}-kind`} className="space-y-1 text-sm">
          Price basis
          <select
            id={`${id}-kind`}
            className="h-9 w-full rounded border bg-background px-2"
            value={draft.priceKind}
            onChange={(event) =>
              setDraft({ ...draft, priceKind: event.target.value as typeof draft.priceKind })
            }
          >
            <option value="asking">Asking price</option>
            <option value="monthly">Monthly payment</option>
            <option value="down_payment">Down payment</option>
          </select>
        </label>
        <div className="flex items-end gap-2">
          <Button type="submit">Apply filters</Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              const next = { ...draft, make: "", model: "", year: "", region: "", city: "" };
              setDraft(next);
              setFilters(next);
            }}
          >
            Broaden filters
          </Button>
        </div>
      </form>
      {(query.isPending || query.isFetching) && (
        <p role="status">Loading matching public prices…</p>
      )}
      {query.isError && (
        <div role="alert">
          <p>Price information could not be loaded. No previous sample is shown.</p>
          <Button type="button" variant="outline" onClick={() => void query.refetch()}>
            Retry prices
          </Button>
        </div>
      )}
      {result && (
        <>
          <p className="text-xs text-muted-foreground">
            Read at {new Date(query.dataUpdatedAt).toLocaleString("en-PH")}.
          </p>
          <p className="text-sm">
            {result.matchCount} matching public listing(s); {result.samplePricesPhp.length} prices
            sampled.
            {result.matchCount > result.samplePricesPhp.length
              ? ` Limited to the ${result.sampleLimit} most recently published matches; incomplete coverage.`
              : " All returned matches at the time of this read."}
          </p>
          {!summary ? (
            <p>No visible positive prices match these filters. Try broader filters.</p>
          ) : (
            <>
              <dl className="grid gap-3 sm:grid-cols-3">
                {[
                  ["Sample median", money(summary.median)],
                  ["Sample low", money(summary.min)],
                  ["Sample high", money(summary.max)],
                ].map(([label, value]) => (
                  <div key={label} className="rounded border p-3">
                    <dt className="text-sm text-muted-foreground">{label}</dt>
                    <dd className="text-lg font-semibold">{value}</dd>
                  </div>
                ))}
              </dl>
              {summary.count < 5 && (
                <p role="status" className="text-sm">
                  Small sample (fewer than 5). Individual listings can strongly affect these
                  figures; this is not a confidence rating.
                </p>
              )}
              <ul className="space-y-1 text-sm">
                {listings.map((listing) => {
                  const price =
                    listing.pricing[
                      filters.priceKind === "asking"
                        ? "askingPhp"
                        : filters.priceKind === "monthly"
                          ? "monthlyPhp"
                          : "downPaymentPhp"
                    ];
                  const sameCohort =
                    listing.categorySlug === filters.category.trim() &&
                    (["make", "model", "year"] as const).every(
                      (key) => !filters[key].trim() || listing.specs[key] === filters[key].trim(),
                    ) &&
                    (["region", "city"] as const).every(
                      (key) =>
                        !filters[key].trim() || listing.location[key] === filters[key].trim(),
                    );
                  const rawDelta =
                    price !== null && price > 0 ? (price / summary.median - 1) * 100 : null;
                  const delta = rawDelta !== null && Number.isFinite(rawDelta) ? rawDelta : null;
                  return (
                    <li key={listing.id}>
                      {listing.title}:{" "}
                      {listing.pricing.hidden || delta === null
                        ? "Price comparison unavailable"
                        : !sameCohort
                          ? "Outside the applied filters — no comparison"
                          : `${Math.abs(delta).toFixed(1)}% ${delta >= 0 ? "above" : "below"} the sample median`}
                    </li>
                  );
                })}
              </ul>
            </>
          )}
          <p className="text-xs text-muted-foreground">
            Only active listings with an explicitly visible positive price enter the sample. Hidden,
            missing and zero prices are excluded. Pinned listings may be included. Monthly payments
            and down payments are compared separately, never combined with asking prices. Coverage
            is 365 public listings only; condition, mileage, terms and accuracy can differ.
          </p>
        </>
      )}
    </section>
  );
}
