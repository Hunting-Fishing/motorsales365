import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";
import {
  COMPARISON_CATEGORY_SPEC_KEYS,
  COMPARISON_CATEGORY_SPEC_PROJECTION,
  getComparisonCategorySpecs,
  type ComparisonCategorySpecKey,
} from "@/lib/comparison-category-specs";

const PUBLIC_365_URL = "https://wjxaajgvddtrxxtocxen.supabase.co";
const SAMPLE_LIMIT = 200 as const;
const uuid = z.string().uuid();
const comparisonInput = z.object({
  ids: z
    .array(uuid)
    .min(1)
    .max(4)
    .refine(
      (ids) => new Set(ids.map((id) => id.toLowerCase())).size === ids.length,
      "Listing IDs must be distinct.",
    ),
});
const optionalFilter = z.string().trim().min(1).max(100).optional();
const marketInput = z.object({
  category: z.string().trim().min(1).max(40),
  region: optionalFilter,
  city: optionalFilter,
  make: optionalFilter,
  model: optionalFilter,
  year: z.string().trim().min(1).max(16).optional(),
  priceKind: z.enum(["asking", "monthly", "down_payment"]),
});

export type ComparisonPriceKind = "asking" | "monthly" | "down_payment";
export type ComparisonMarketInput = z.infer<typeof marketInput>;
export type ComparisonListingsInput = z.infer<typeof comparisonInput>;
export type PublicComparisonListing = {
  id: string;
  title: string;
  categorySlug: string;
  status: "active" | "pending_sale";
  pricing: {
    hidden: boolean;
    askingPhp: number | null;
    monthlyPhp: number | null;
    downPaymentPhp: number | null;
    negotiable: boolean;
  };
  location: {
    region: string | null;
    city: string | null;
    lat: number | null;
    lng: number | null;
  };
  specs: {
    make: string | null;
    model: string | null;
    year: string | null;
    engine: string | null;
    transmission: string | null;
    fuel: string | null;
    partType: string | null;
    partBrand: string | null;
    oemAftermarket: string | null;
  };
  categorySpecs: Record<ComparisonCategorySpecKey, string | null>;
  coverUrl: string | null;
  seller: {
    type: "private" | "business" | "staff";
    verification: "unavailable";
    tier: "unavailable";
  };
};
export type ComparisonListingsResult = {
  listings: PublicComparisonListing[];
  unavailableIds: string[];
};
export type ComparisonMarketResult = {
  samplePricesPhp: number[];
  matchCount: number;
  sampleLimit: typeof SAMPLE_LIMIT;
};

const SPEC_FIELDS = [
  "make",
  "model",
  "year",
  "engine",
  "transmission",
  "fuel",
  "part_type",
  "part_brand",
  "oem_aftermarket",
] as const;
const COMPARISON_FIELDS = [
  "id",
  "title",
  "category_slug",
  "status",
  "price_php",
  "monthly_php",
  "down_payment_php",
  "price_hidden",
  "negotiable",
  "region",
  "city",
  "lat",
  "lng",
  "seller_type",
  ...SPEC_FIELDS,
  ...COMPARISON_CATEGORY_SPEC_KEYS,
  "listing_media",
] as const;
const COMPARISON_SELECT =
  "id,title,category_slug,status,price_php,monthly_php,down_payment_php,price_hidden,negotiable,region,city,lat,lng,seller_type," +
  "make:attributes->>make,model:attributes->>model,year:attributes->>year,engine:attributes->>engine," +
  "transmission:attributes->>transmission,fuel:attributes->>fuel,part_type:attributes->>part_type," +
  "part_brand:attributes->>part_brand,oem_aftermarket:attributes->>oem_aftermarket," +
  COMPARISON_CATEGORY_SPEC_PROJECTION +
  ",listing_media(url,type,sort_order)";
const MARKET_FIELDS = [
  "id",
  "category_slug",
  "status",
  "price_hidden",
  "price_php",
  "monthly_php",
  "down_payment_php",
  "region",
  "city",
  "make",
  "model",
  "year",
] as const;
const MARKET_SELECT =
  "id,category_slug,status,price_hidden,price_php,monthly_php,down_payment_php,region,city," +
  "make:attributes->>make,model:attributes->>model,year:attributes->>year";
const PRICE_FIELDS = {
  asking: "price_php",
  monthly: "monthly_php",
  down_payment: "down_payment_php",
} as const;

// A fresh anonymous client: no browser session, bearer JWT, cookies or admin fallback.
function publicClient() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (
    url !== PUBLIC_365_URL ||
    typeof key !== "string" ||
    !/^sb_publishable_[A-Za-z0-9_-]+$/.test(key)
  ) {
    throw new Error("Public comparison configuration is unavailable.");
  }
  return createClient<Database>(url, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
  });
}

// Snapshot only admitted own fields once. No provider object is returned wholesale.
function fields(value: unknown, keys: readonly string[]): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Invalid row.");
  if (!keys.every((key) => Object.hasOwn(value, key))) throw new Error("Missing fields.");
  const row = value as Record<string, unknown>;
  return Object.fromEntries(keys.map((key) => [key, row[key]]));
}
function text(value: unknown): string {
  if (typeof value !== "string") throw new Error("Invalid text.");
  return value;
}
function nullableText(value: unknown): string | null {
  return value === null ? null : text(value);
}
function finiteNumber(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value)) throw new Error("Invalid number.");
  return value;
}
function nullableNumber(value: unknown): number | null {
  return value === null ? null : finiteNumber(value);
}
function identifier(value: unknown): string {
  const result = uuid.safeParse(value);
  if (!result.success) throw new Error("Invalid identifier.");
  return result.data;
}
function coordinate(value: unknown, bound: number): number | null {
  const number = nullableNumber(value);
  if (number !== null && Math.abs(number) > bound) throw new Error("Invalid coordinate.");
  return number;
}
function cover(value: unknown): string | null {
  if (!Array.isArray(value) || value.length > 1) throw new Error("Invalid cover container.");
  if (value.length === 0) return null;
  const media = fields(value[0], ["url", "type", "sort_order"]);
  if (media.type !== "photo") throw new Error("Invalid cover type.");
  finiteNumber(media.sort_order);
  const url = text(media.url);
  const parsed = new URL(url);
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:")
    throw new Error("Invalid cover URL.");
  return url;
}
function attachmentNames(value: unknown): string | null {
  if (value === null) return null;
  if (!Array.isArray(value) || value.length === 0 || value.length > 200)
    throw new Error("Invalid attachments.");
  const names = new Set<string>();
  return Array.from(value, (name, index) => {
    if (
      !Object.hasOwn(value, index) ||
      typeof name !== "string" ||
      name.length === 0 ||
      name.length > 100 ||
      name.trim() !== name ||
      names.has(name.toLowerCase())
    ) {
      throw new Error("Invalid attachment name.");
    }
    names.add(name.toLowerCase());
    return name;
  }).join(", ");
}
function categorySpecs(
  row: Record<string, unknown>,
  category: string,
): Record<ComparisonCategorySpecKey, string | null> {
  const allowed = new Set(getComparisonCategorySpecs(category).map((field) => field.key));
  return Object.fromEntries(
    COMPARISON_CATEGORY_SPEC_KEYS.map((key) => {
      // Validate every selected own alias before redacting other categories.
      const value = key === "attachments" ? attachmentNames(row[key]) : nullableText(row[key]);
      return [key, allowed.has(key) ? value : null];
    }),
  ) as Record<ComparisonCategorySpecKey, string | null>;
}
function listing(value: unknown): PublicComparisonListing {
  const row = fields(value, COMPARISON_FIELDS);
  const id = identifier(row.id);
  const title = text(row.title);
  const categorySlug = text(row.category_slug);
  const status = row.status;
  if (status !== "active" && status !== "pending_sale") throw new Error("Unavailable listing.");
  const hidden = row.price_hidden;
  const negotiable = row.negotiable;
  if (typeof hidden !== "boolean" || typeof negotiable !== "boolean")
    throw new Error("Invalid flags.");
  const asking = finiteNumber(row.price_php);
  const monthly = nullableNumber(row.monthly_php);
  const downPayment = nullableNumber(row.down_payment_php);
  const type = row.seller_type;
  if (type !== "private" && type !== "business" && type !== "staff")
    throw new Error("Invalid seller.");
  return {
    id,
    title,
    categorySlug,
    status,
    pricing: {
      hidden,
      askingPhp: hidden ? null : asking,
      monthlyPhp: hidden ? null : monthly,
      downPaymentPhp: hidden ? null : downPayment,
      negotiable,
    },
    location: {
      region: nullableText(row.region),
      city: nullableText(row.city),
      lat: coordinate(row.lat, 90),
      lng: coordinate(row.lng, 180),
    },
    specs: {
      make: nullableText(row.make),
      model: nullableText(row.model),
      year: nullableText(row.year),
      engine: nullableText(row.engine),
      transmission: nullableText(row.transmission),
      fuel: nullableText(row.fuel),
      partType: nullableText(row.part_type),
      partBrand: nullableText(row.part_brand),
      oemAftermarket: nullableText(row.oem_aftermarket),
    },
    categorySpecs: categorySpecs(row, categorySlug),
    coverUrl: cover(row.listing_media),
    seller: { type, verification: "unavailable", tier: "unavailable" },
  };
}

/** Public, explicitly selected rows only; absent IDs disclose no private existence reason. */
export const getComparisonListings = createServerFn({ method: "GET" })
  .inputValidator((input: unknown) => comparisonInput.parse(input))
  .handler(async ({ data }): Promise<ComparisonListingsResult> => {
    try {
      const client = publicClient();
      const { data: rows, error } = await client
        .from("listings")
        .select(COMPARISON_SELECT)
        .in("id", data.ids)
        .in("status", ["active", "pending_sale"])
        .eq("listing_media.type", "photo")
        .order("sort_order", { referencedTable: "listing_media", ascending: true })
        .limit(1, { referencedTable: "listing_media" })
        .limit(4);
      if (error || !Array.isArray(rows) || rows.length > data.ids.length)
        throw new Error("Invalid read.");
      const requested = new Set(data.ids.map((id) => id.toLowerCase()));
      const found = new Map<string, PublicComparisonListing>();
      for (const row of rows) {
        const item = listing(row);
        const key = item.id.toLowerCase();
        if (!requested.has(key) || found.has(key)) throw new Error("Unexpected listing.");
        found.set(key, item);
      }
      const listings: PublicComparisonListing[] = [];
      const unavailableIds: string[] = [];
      for (const id of data.ids) {
        const item = found.get(id.toLowerCase());
        if (item) listings.push(item);
        else unavailableIds.push(id);
      }
      return { listings, unavailableIds };
    } catch {
      throw new Error("Comparison listings could not be loaded.");
    }
  });

/** Bounded public asking-price information, not a valuation or transaction snapshot. */
export const getComparisonMarket = createServerFn({ method: "GET" })
  .inputValidator((input: unknown) => marketInput.parse(input))
  .handler(async ({ data }): Promise<ComparisonMarketResult> => {
    try {
      const client = publicClient();
      const priceField = PRICE_FIELDS[data.priceKind];
      let query = client
        .from("listings")
        .select(MARKET_SELECT, { count: "exact" })
        .eq("category_slug", data.category)
        .eq("status", "active")
        .eq("price_hidden", false)
        .gt(priceField, 0);
      if (data.region !== undefined) query = query.eq("region", data.region);
      if (data.city !== undefined) query = query.eq("city", data.city);
      if (data.make !== undefined) query = query.eq("attributes->>make", data.make);
      if (data.model !== undefined) query = query.eq("attributes->>model", data.model);
      if (data.year !== undefined) query = query.eq("attributes->>year", data.year);
      const {
        data: rows,
        error,
        count,
      } = await query
        .order("published_at", { ascending: false, nullsFirst: false })
        .order("id", { ascending: true })
        .limit(SAMPLE_LIMIT);
      if (
        error ||
        !Array.isArray(rows) ||
        rows.length > SAMPLE_LIMIT ||
        typeof count !== "number" ||
        !Number.isSafeInteger(count) ||
        count < rows.length
      ) {
        throw new Error("Invalid market response.");
      }
      const seen = new Set<string>();
      const samplePricesPhp: number[] = [];
      for (const source of rows) {
        const row = fields(source, MARKET_FIELDS);
        const id = identifier(row.id).toLowerCase();
        if (
          seen.has(id) ||
          row.category_slug !== data.category ||
          row.status !== "active" ||
          row.price_hidden !== false
        ) {
          throw new Error("Invalid market row.");
        }
        seen.add(id);
        for (const key of ["region", "city", "make", "model", "year"] as const) {
          const value = nullableText(row[key]);
          if (data[key] !== undefined && value !== data[key])
            throw new Error("Mismatching market filter.");
        }
        const price = finiteNumber(row[priceField]);
        if (price <= 0) throw new Error("Invalid market price.");
        samplePricesPhp.push(price);
      }
      return { samplePricesPhp, matchCount: count, sampleLimit: SAMPLE_LIMIT };
    } catch {
      throw new Error("Comparison market information could not be loaded.");
    }
  });
