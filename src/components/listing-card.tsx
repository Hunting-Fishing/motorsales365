import { Link } from "@tanstack/react-router";
import {
  MapPin,
  Camera,
  Video,
  Star,
  Droplets,
  Wrench,
  Send,
  SprayCan,
  Recycle,
  Eye,
  Heart,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { DealerSubscriptionBadge } from "@/components/dealer-subscription-badge";
import { ListingPrice } from "@/components/listing-price";
import placeholderCar from "@/assets/placeholder-car.webp";
import { ImageWithSkeleton } from "@/components/image-with-skeleton";
import { ServiceStrip } from "@/components/service-strip";
import { TrustBadges } from "@/components/listings/trust-badges";
import { ListingActionsMenu } from "@/components/listings/listing-actions-menu";
import { ListingQuickActions } from "@/components/listings/listing-quick-actions";
import { ListingBadges, pickHeadlinePrice } from "@/components/listings/listing-badges";
import { ListingReportBadge } from "@/components/listings/listing-report-badge";
import { PricingWidget } from "@/components/listings/pricing-widget";
import { NewBadge } from "@/components/listings/new-badge";
import { RenewedBadge } from "@/components/listings/renewed-badge";
import { RelistedBadge, isRelistedAfterExpiry } from "@/components/listings/relisted-badge";
import { PromoBadge, type ListingPromo } from "@/components/listings/promo-badge";
import { PriceTrendBadge, type PriceTrend } from "@/components/listings/price-trend-badge";
import { useListingReportSummary } from "@/hooks/use-listing-report-summary";
import { useListingPriceTrend } from "@/hooks/use-listing-price-trend";
import { useListingPromo } from "@/hooks/use-listing-promo";
import { deriveTrustSignals } from "@/lib/trust-signals";
import { getSellerTier } from "@/lib/listing-tier";
import { CompareToggle } from "@/components/listings/compare-toggle";
import { cn } from "@/lib/utils";

export interface ListingCardData {
  id: string;
  title: string;
  price_php: number;
  region: string | null;
  city: string | null;
  lat?: number | null;
  lng?: number | null;
  seller_type: "private" | "business";
  boost_until: string | null;
  cover_url?: string | null;
  photo_count?: number;
  has_video?: boolean;
  category_slug: string;
  seller_verified?: boolean;
  seller_phone_verified?: boolean;
  seller_user_id?: string | null;
  seller_name?: string | null;
  seller_dealer_plan?: string | null;
  seller_dealer_period_end?: string | null;
  seller_dealer_cancel_at_period_end?: boolean | null;
  status?: string;
  attributes?: Record<string, any> | null;
  view_count?: number;
  like_count?: number;
  passport_published?: boolean;
  passport_documents_checked?: boolean;
  monthly_php?: number | string | null;
  down_payment_php?: number | string | null;
  negotiable?: boolean | null;
  price_hidden?: boolean | null;
  registration_status?: "registered" | "unregistered" | "for_transfer" | "unknown" | null;
  published_at?: string | null;
  updated_at?: string | null;
  price_trend?: PriceTrend | null;
  promotion?: ListingPromo | null;
}

const CATEGORY_META: Record<string, { label: string; Icon: typeof Droplets }> = {
  carwash: { label: "Car Wash", Icon: Droplets },
  parts: { label: "Parts", Icon: Wrench },
  drone: { label: "Drones", Icon: Send },
  repair: { label: "Repair Shop", Icon: Wrench },
  bodyshop: { label: "Body Shop", Icon: SprayCan },
  salvage: { label: "Salvage", Icon: Recycle },
};

/** Vehicle categories that show service chips */
const VEHICLE_CATEGORIES = new Set(["car", "motorcycle", "boat", "airplane", "equipment"]);

function summarizeAttributes(slug: string, attrs?: Record<string, any> | null): string | null {
  if (!attrs) return null;
  const list = (v: any): string | null => {
    if (!Array.isArray(v) || v.length === 0) return null;
    const head = v.slice(0, 2).join(", ");
    return v.length > 2 ? `${head} +${v.length - 2}` : head;
  };
  // Prefer unified tag list when present (service-type listings).
  if (Array.isArray(attrs.tags) && attrs.tags.length > 0) {
    return list(attrs.tags);
  }
  if (slug === "carwash") {
    const parts = [list(attrs.services), attrs.pricing_tier].filter(Boolean);
    return parts.join(" • ") || null;
  }
  if (slug === "parts") {
    const parts = [attrs.part_type, attrs.part_brand, attrs.oem_aftermarket].filter(Boolean);
    return parts.join(" • ") || null;
  }
  if (slug === "drone") {
    const parts = [list(attrs.droneServices), attrs.business_type].filter(Boolean);
    return parts.join(" • ") || null;
  }
  // Vehicle listings (car/motorcycle/truck/etc.): show a short spec line
  // ending with the engine variant when the seller picked one.
  if (attrs.engine || attrs.transmission || attrs.fuel) {
    const parts = [attrs.transmission, attrs.fuel, attrs.engine].filter(Boolean);
    return parts.join(" • ") || null;
  }
  return null;
}

export type ListingCardBadge = { label: string; tone: "exact" | "good" | "loose" };

function pickCardAccent(args: {
  openReports: number;
  status?: string;
  trend: PriceTrend | null;
  promo: ListingPromo | null;
  boosted: boolean;
  publishedAt?: string | null;
  updatedAt?: string | null;
  relisted: boolean;
}): { ring: string; glow: string } | null {
  const { openReports, status, trend, promo, boosted, publishedAt, updatedAt, relisted } = args;
  if (openReports > 0)
    return {
      ring: "ring-2 ring-red-600/80 ring-offset-1 ring-offset-background",
      glow: "shadow-[0_0_0_1px_rgba(220,38,38,0.3),0_10px_30px_-12px_rgba(220,38,38,0.65)]",
    };
  if (status === "pending_sale")
    return {
      ring: "ring-2 ring-orange-500/80 ring-offset-1 ring-offset-background",
      glow: "shadow-[0_0_0_1px_rgba(249,115,22,0.25),0_10px_30px_-12px_rgba(249,115,22,0.55)]",
    };
  if (relisted)
    return {
      ring: "ring-2 ring-fuchsia-500/80 ring-offset-1 ring-offset-background",
      glow: "shadow-[0_0_0_1px_rgba(217,70,239,0.25),0_10px_30px_-12px_rgba(217,70,239,0.55)]",
    };
  if (publishedAt) {
    const age = Date.now() - new Date(publishedAt).getTime();
    if (age >= 0 && age <= 72 * 60 * 60 * 1000)
      return {
        ring: "ring-2 ring-blue-600/80 ring-offset-1 ring-offset-background",
        glow: "shadow-[0_0_0_1px_rgba(37,99,235,0.25),0_10px_30px_-12px_rgba(37,99,235,0.55)]",
      };
  }
  if (trend?.direction === "down")
    return {
      ring: "ring-2 ring-emerald-500/80 ring-offset-1 ring-offset-background",
      glow: "shadow-[0_0_0_1px_rgba(16,185,129,0.2),0_10px_30px_-12px_rgba(16,185,129,0.5)]",
    };
  if (trend?.direction === "up")
    return {
      ring: "ring-2 ring-rose-500/80 ring-offset-1 ring-offset-background",
      glow: "shadow-[0_0_0_1px_rgba(244,63,94,0.2),0_10px_30px_-12px_rgba(244,63,94,0.5)]",
    };
  if (promo)
    return {
      ring: "ring-2 ring-yellow-400/90 ring-offset-1 ring-offset-background",
      glow: "shadow-[0_0_0_1px_rgba(250,204,21,0.35),0_10px_30px_-10px_rgba(250,204,21,0.65)]",
    };
  if (boosted)
    return {
      ring: "ring-2 ring-violet-500/80 ring-offset-1 ring-offset-background",
      glow: "shadow-[0_0_0_1px_rgba(139,92,246,0.3),0_0_24px_rgba(217,70,239,0.35),0_10px_30px_-10px_rgba(139,92,246,0.6)]",
    };
  if (updatedAt) {
    const age = Date.now() - new Date(updatedAt).getTime();
    if (age >= 0 && age <= 24 * 60 * 60 * 1000)
      return {
        ring: "ring-2 ring-teal-400/80 ring-offset-1 ring-offset-background",
        glow: "",
      };
  }
  return null;
}

export function ListingCard({
  listing,
  matchBadge,
  compact = false,
}: {
  listing: ListingCardData;
  matchBadge?: ListingCardBadge | null;
  /** FB-Marketplace style: image-forward, minimal chrome (price + 1-line title + city). */
  compact?: boolean;
}) {
  const boosted = listing.boost_until && new Date(listing.boost_until) > new Date();
  const catMeta = CATEGORY_META[listing.category_slug];
  const summary = summarizeAttributes(listing.category_slug, listing.attributes);
  const showServices = VEHICLE_CATEGORIES.has(listing.category_slug) && !compact;
  const trust = deriveTrustSignals(listing);
  const tier = getSellerTier(listing);
  const { data: reportSummary } = useListingReportSummary(listing.id);
  const { data: priceTrend } = useListingPriceTrend(listing.id);
  const { data: promo } = useListingPromo(listing.id);
  const openReports = reportSummary?.open_count ?? 0;
  const effectivePromo = listing.promotion ?? promo ?? null;
  const effectiveTrend = listing.price_trend ?? priceTrend ?? null;
  const relisted = isRelistedAfterExpiry({
    status: listing.status,
    publishedAt: listing.published_at,
    updatedAt: listing.updated_at,
  });
  const accent = pickCardAccent({
    openReports,
    status: listing.status,
    trend: effectiveTrend,
    promo: effectivePromo,
    boosted: !!boosted,
    publishedAt: listing.published_at,
    updatedAt: listing.updated_at,
    relisted,
  });
  // Doubled outline when a card is both freshly published (<72h) AND
  // has been meaningfully updated since (updated_at at least ~5min after
  // published_at and within the last 24h). Signals "new + recently touched".
  const doubled = (() => {
    if (!listing.published_at || !listing.updated_at) return false;
    const pubMs = new Date(listing.published_at).getTime();
    const updMs = new Date(listing.updated_at).getTime();
    const now = Date.now();
    const isNew = now - pubMs <= 72 * 60 * 60 * 1000;
    const wasUpdated = updMs - pubMs > 5 * 60 * 1000 && now - updMs <= 24 * 60 * 60 * 1000;
    return isNew && wasUpdated;
  })();
  return (
    <div
      className={cn(
        "group relative flex flex-col overflow-hidden border border-border bg-card transition-all hover:-translate-y-0.5",
        compact
          ? "rounded-lg shadow-sm hover:shadow-md"
          : "rounded-xl shadow-[var(--shadow-card)] hover:shadow-[var(--shadow-elegant)]",
        accent ? accent.ring : tier.ringClass,
        accent ? accent.glow : tier.glowClass,
        doubled &&
          "outline outline-2 outline-offset-[5px] outline-sky-400/80",
      )}
    >

      <div className="absolute right-2 top-2 z-10">
        <ListingActionsMenu
          listingId={listing.id}
          sellerUserId={listing.seller_user_id ?? null}
          sellerName={listing.seller_name ?? null}
          variant="overlay"
        />
      </div>
      <Link to="/listing/$id" params={{ id: listing.id }} className="flex flex-1 flex-col">
        <div className="relative aspect-[4/3] overflow-hidden bg-secondary">
          <ImageWithSkeleton
            src={listing.cover_url || placeholderCar}
            alt={listing.cover_url ? listing.title : "Vehicle photo coming soon"}
            className="transition-transform duration-300 group-hover:scale-105"
            loading="lazy"
          />
          <ListingQuickActions listingId={listing.id} title={listing.title} />
          {/*
            Badge stack — consistent stacking rules so multiple states never
            overlap or get clipped:
             - Constrained to ~70% of card width so the actions menu (top-right)
               is never covered, even at the smallest card size.
             - Uses `flex flex-wrap` with a uniform `gap-1.5` so rows/columns
               align cleanly when 2+ badges are shown.
             - Each child pill is rendered in a `shrink-0` wrapper so long
               labels wrap onto a new row instead of getting truncated.
             - Rendered in strict priority order (most important first) so the
               top-left badge is always the most urgent signal.
          */}
          <div
            className={cn(
              "pointer-events-none absolute left-2 top-2 z-[1] flex max-w-[calc(100%-3rem)] flex-wrap items-start gap-1.5",
              // Cap total height so an unusually chatty listing never eats the
              // whole photo; overflow badges are hidden rather than clipped
              // mid-pill.
              "max-h-[60%] overflow-hidden",
            )}
          >
            {(() => {
              const items: React.ReactNode[] = [];
              if (openReports > 0)
                items.push(<ListingReportBadge listingId={listing.id} openCount={openReports} />);
              if (listing.status === "pending_sale")
                items.push(
                  <Badge className="bg-warning text-warning-foreground">Pending Sale</Badge>,
                );
              if (relisted)
                items.push(
                  <RelistedBadge
                    status={listing.status}
                    publishedAt={listing.published_at}
                    updatedAt={listing.updated_at}
                  />,
                );
              if (boosted)
                items.push(
                  <Badge className="bg-accent text-accent-foreground">
                    <Star className="mr-1 h-3 w-3" />
                    Featured
                  </Badge>,
                );
              if (!boosted && !relisted) items.push(<NewBadge publishedAt={listing.published_at} />);
              if (!compact && !boosted && !relisted && doubled)
                items.push(
                  <Badge className="bg-sky-500 text-white hover:bg-sky-500">
                    <Star className="mr-1 h-3 w-3" />
                    Renewed
                  </Badge>,
                );
              if (!compact && !boosted && !relisted && !doubled)
                items.push(
                  <RenewedBadge
                    updatedAt={listing.updated_at}
                    publishedAt={listing.published_at}
                  />,
                );
              items.push(<PromoBadge promo={effectivePromo} />);
              items.push(<PriceTrendBadge trend={effectiveTrend} />);
              if (matchBadge)
                items.push(
                  <Badge
                    className={cn(
                      matchBadge.tone === "exact" && "bg-emerald-600 text-white",
                      matchBadge.tone === "good" && "bg-primary text-primary-foreground",
                      matchBadge.tone === "loose" && "bg-muted text-foreground",
                    )}
                  >
                    {matchBadge.label}
                  </Badge>,
                );
              if (!compact && catMeta)
                items.push(
                  <Badge className="bg-primary text-primary-foreground">
                    <catMeta.Icon className="mr-1 h-3 w-3" />
                    {catMeta.label}
                  </Badge>,
                );
              if (!compact && listing.seller_type === "business" && listing.seller_dealer_plan)
                items.push(
                  <DealerSubscriptionBadge
                    planName={listing.seller_dealer_plan}
                    currentPeriodEnd={listing.seller_dealer_period_end ?? null}
                    cancelAtPeriodEnd={Boolean(listing.seller_dealer_cancel_at_period_end)}
                    size="sm"
                    showRenewal
                  />,
                );
              return items
                .filter((n): n is React.ReactElement => !!n)
                .map((node, i) => (
                  <span key={i} className="pointer-events-auto inline-flex shrink-0">
                    {node}
                  </span>
                ));
            })()}
          </div>
          <div className="absolute bottom-2 right-2 flex items-center gap-2 rounded-md bg-black/55 px-2 py-1 text-[11px] font-medium text-white">
            <span className="flex items-center gap-1">
              <Camera className="h-3 w-3" />
              {listing.photo_count ?? 0}
            </span>
            {listing.has_video && (
              <span className="flex items-center gap-1">
                <Video className="h-3 w-3" />1
              </span>
            )}
          </div>
        </div>
        <div className={cn("flex flex-1 flex-col", compact ? "p-2.5" : "p-4")}>
          {compact ? (
            <>
              {(() => {
                const headline = pickHeadlinePrice(listing);
                return (
                  <ListingPrice
                    pricePhp={headline.amount}
                    size="sm"
                    headlineKind={headline.kind === "hidden" ? "asking" : headline.kind}
                    negotiable={!!listing.negotiable}
                    priceHidden={!!listing.price_hidden || headline.kind === "hidden"}
                  />
                );
              })()}
              <h3 className="mt-0.5 line-clamp-1 text-sm font-medium leading-snug text-foreground">
                {listing.title}
              </h3>
              <div className="mt-1 flex min-w-0 items-center gap-1 text-xs text-muted-foreground">
                <MapPin className="h-3 w-3 shrink-0" />
                <span className="truncate">
                  {[listing.city, listing.region].filter(Boolean).join(", ") || "Philippines"}
                </span>
              </div>
            </>
          ) : (
            <>
              <h3 className="line-clamp-2 font-semibold leading-snug">{listing.title}</h3>
              {summary && (
                <p className="mt-1 line-clamp-1 text-xs text-muted-foreground">{summary}</p>
              )}
              {(() => {
                const headline = pickHeadlinePrice(listing);
                return (
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <ListingPrice
                      pricePhp={headline.amount}
                      size="md"
                      headlineKind={headline.kind === "hidden" ? "asking" : headline.kind}
                      negotiable={!!listing.negotiable}
                      priceHidden={!!listing.price_hidden || headline.kind === "hidden"}
                    />
                    <PriceTrendBadge trend={effectiveTrend} />
                  </div>
                );
              })()}
              <PricingWidget listing={listing} className="mt-2" />
              <ListingBadges
                listing={{
                  ...listing,
                  headlineKind:
                    pickHeadlinePrice(listing).kind === "hidden"
                      ? null
                      : (pickHeadlinePrice(listing).kind as "asking" | "monthly" | "down_payment"),
                }}
                className="mt-2"
              />
              <TrustBadges signals={trust} size="sm" className="mt-2" />
              <div className="mt-auto flex items-center justify-between gap-2 pt-3 text-xs text-muted-foreground">
                <span className="flex min-w-0 items-center gap-1">
                  <MapPin className="h-3 w-3" />
                  <span className="truncate">
                    {[listing.city, listing.region].filter(Boolean).join(", ") || "Philippines"}
                  </span>
                </span>
                <span className="flex shrink-0 items-center gap-2">
                  <span className="inline-flex items-center gap-0.5">
                    <Eye className="h-3 w-3" />
                    {(listing.view_count ?? 0).toLocaleString()}
                  </span>
                  <span className="inline-flex items-center gap-0.5">
                    <Heart className="h-3 w-3" />
                    {(listing.like_count ?? 0).toLocaleString()}
                  </span>
                </span>
              </div>
            </>
          )}
        </div>
      </Link>
      <CompareToggle id={listing.id} title={listing.title} />
      {showServices && (
        <div className="border-t border-border px-4 pb-4 pt-2">
          <ServiceStrip listingId={listing.id} vehicleSummary={listing.title} compact />
        </div>
      )}
    </div>
  );
}
