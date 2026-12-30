/**
 * Auditable seed module — reference-only product identities for the Parts pilot.
 *
 * NOT live inventory. NOT database rows. NOT a supply agreement.
 * Brand names and part numbers identify publicly listed manufacturer products only.
 * No image, logo, marketing text, feed or resale rights have been granted.
 * Price, stock, ETA and vehicle compatibility are unknown and must come from a
 * verified supplier offer and manufacturer/supplier fitment verification.
 *
 * Product identities externally reviewed: 2026-12-30.
 */

export type PartsDivision = "automotive" | "motorcycle" | "truck" | "tools";

export type ReferenceProduct = {
  /** Stable reference id (not a database id). */
  refId: string;
  division: PartsDivision;
  brand: string;
  /** Manufacturer part / order number exactly as published by the manufacturer. */
  mpn: string;
  /** Minimal factual product type, written by 365 — not copied marketing text. */
  productType: string;
  /** Original brief description written by 365. */
  summary: string;
  /** Manufacturer (or manufacturer-operated) source pages used to verify the identity. */
  sourceUrls: string[];
  /** ISO date the identity was checked against the source. */
  verifiedOn: string;
  /** Icon key used for an illustration — never a product photo. */
  illustration: "spark-plug" | "filter" | "drill" | "toolset";
};

export const REFERENCE_DATA_REVIEWED_ON = "2026-12-30";

export const REFERENCE_RIGHTS_NOTICE =
  "Names and part numbers identify manufacturer products only. 365 MotorSales has no supply agreement with these manufacturers, and no image, marketing, feed or resale rights have been granted.";

export const REFERENCE_PRODUCTS: ReferenceProduct[] = [
  {
    refId: "ref-denso-k16r-u11",
    division: "automotive",
    brand: "DENSO",
    mpn: "K16R-U11",
    productType: "Spark plug",
    summary:
      "A conventional spark plug listed in the manufacturer's passenger-car range. Heat range, gap and thread must be matched to the engine using the manufacturer's application data.",
    sourceUrls: ["https://am.denso.com/plug-global/products/lineup-car/"],
    verifiedOn: REFERENCE_DATA_REVIEWED_ON,
    illustration: "spark-plug",
  },
  {
    refId: "ref-bosch-0242235914",
    division: "automotive",
    brand: "Bosch",
    mpn: "0242235914",
    productType: "Nickel spark plug set",
    summary:
      "A nickel-electrode spark plug set listed in the manufacturer's Philippine aftermarket catalogue. Pack quantity and engine application must be confirmed with the catalogue or supplier.",
    sourceUrls: ["https://ap-ecat.boschaftermarket.com/PH/en_PH/products/0242235914"],
    verifiedOn: REFERENCE_DATA_REVIEWED_ON,
    illustration: "spark-plug",
  },
  {
    refId: "ref-ngk-cr7hsa",
    division: "motorcycle",
    brand: "NGK",
    mpn: "CR7HSA",
    productType: "Spark plug",
    summary:
      "A standard spark plug number listed in the manufacturer's standard plug range, commonly sourced for small engines. Confirm the engine application with the manufacturer before ordering.",
    sourceUrls: [
      "https://www.ngk-sparkplugs.jp/ngk/sparkplugs/search/number_list/standard.html",
      "https://www.ngk-sparkplugs.jp/ngk/sparkplugs/search/price/result?plug=cr7hsa",
    ],
    verifiedOn: REFERENCE_DATA_REVIEWED_ON,
    illustration: "spark-plug",
  },
  {
    refId: "ref-ngk-cr8e",
    division: "motorcycle",
    brand: "NGK",
    mpn: "CR8E",
    productType: "Spark plug",
    summary:
      "A standard spark plug number listed in the manufacturer's standard plug range. Heat range differs from neighbouring numbers, so it is not interchangeable without verification.",
    sourceUrls: ["https://www.ngk-sparkplugs.jp/ngk/sparkplugs/search/number_list/standard.html"],
    verifiedOn: REFERENCE_DATA_REVIEWED_ON,
    illustration: "spark-plug",
  },
  {
    refId: "ref-donaldson-p550008",
    division: "truck",
    brand: "Donaldson",
    mpn: "P550008",
    productType: "Lube filter",
    summary:
      "A spin-on lubrication filter listed in the manufacturer's online store. Shown as a filtration sourcing reference only — no truck or engine fitment is claimed.",
    sourceUrls: ["https://shop.donaldson.com/store/fr-us/product/P550008/20017"],
    verifiedOn: REFERENCE_DATA_REVIEWED_ON,
    illustration: "filter",
  },
  {
    refId: "ref-donaldson-p550588",
    division: "truck",
    brand: "Donaldson",
    mpn: "P550588",
    productType: "Fuel / water separator filter",
    summary:
      "A fuel filter with water separation listed in the manufacturer's online store. Shown as a filtration sourcing reference only — no truck or engine fitment is claimed.",
    sourceUrls: ["https://shop.donaldson.com/store/fr-us/product/P550588/20456"],
    verifiedOn: REFERENCE_DATA_REVIEWED_ON,
    illustration: "filter",
  },
  {
    refId: "ref-bosch-gsb13re-06012271k2",
    division: "tools",
    brand: "Bosch Professional",
    mpn: "06012271K2",
    productType: "Impact drill (GSB 13 RE)",
    summary:
      "A corded impact drill identified by the manufacturer's Philippine order number. Voltage, plug type and included accessories must be confirmed with the selling supplier.",
    sourceUrls: ["https://www.bosch-pt.com.ph/ph/en/products/gsb-13-re-06012271K2"],
    verifiedOn: REFERENCE_DATA_REVIEWED_ON,
    illustration: "drill",
  },
  {
    refId: "ref-stanley-stmt71648",
    division: "tools",
    brand: "STANLEY",
    mpn: "STMT71648",
    productType: "40-piece mechanic tool set (1/4 in and 3/8 in drive)",
    summary:
      "A mechanic socket and ratchet set listed by the manufacturer. Regional pack contents can differ, so confirm the exact contents with the selling supplier.",
    sourceUrls: ["https://www.stanleytools.ca/product/stmt71648/14-38-drive-mechanic-tool-set-40-pc"],
    verifiedOn: REFERENCE_DATA_REVIEWED_ON,
    illustration: "toolset",
  },
];

/** Normalise a part number for matching: case-insensitive, ignores spaces, dashes, dots and slashes. */
export function normalizePartNumber(v: string): string {
  return v.toUpperCase().replace(/[\s\-./]/g, "");
}

export function searchReferenceProducts(
  query: string,
  division?: PartsDivision | "all",
): ReferenceProduct[] {
  const q = query.trim();
  const inDivision = REFERENCE_PRODUCTS.filter(
    (p) => !division || division === "all" || p.division === division,
  );
  if (!q) return inDivision;
  const qNorm = normalizePartNumber(q);
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  return inDivision.filter((p) => {
    if (qNorm && normalizePartNumber(p.mpn).includes(qNorm)) return true;
    const hay = `${p.brand} ${p.mpn} ${p.productType}`.toLowerCase();
    return words.every((w) => hay.includes(w) || normalizePartNumber(hay).includes(normalizePartNumber(w)));
  });
}
