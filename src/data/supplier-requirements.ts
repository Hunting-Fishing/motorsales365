/**
 * Supplier checklist content for the Parts pilot. Informational only:
 * no approval, sales volume, response time or commission is promised.
 * Documents are requested privately after initial review — never via public upload.
 */
export const SUPPLIER_COUNTRIES = [
  { code: "PH", label: "Philippines" },
  { code: "CN", label: "China (mainland)" },
  { code: "JP", label: "Japan" },
  { code: "TW", label: "Taiwan" },
  { code: "US", label: "United States" },
  { code: "OTHER", label: "Other country" },
] as const;

export type SupplierCountry = (typeof SUPPLIER_COUNTRIES)[number]["code"];

export const PH_ENTITY_CHECKLIST = [
  "DTI (sole proprietor), SEC (corporation/partnership) or CDA (cooperative) registration",
  "BIR Certificate of Registration (Form 2303)",
  "Current Mayor's / business permit for each store or warehouse location",
  "Government ID of the owner or authorised signatory, and proof of authority for representatives",
];

export const INTERNATIONAL_CHECKLIST = [
  "Business registration in your home country (company or business licence number and registered name)",
  "Tax registration in your home country",
  "Named authorised representative and proof of their authority to sign for the business",
  "Written authorisation from brand owners or distributors to resell their products online and, where relevant, to sell into the Philippines",
  "Export capability: who acts as exporter, and whether a Philippine importer of record, customs broker or local distributor is involved",
];

export const COMMON_CHECKLIST = [
  "Written permission for any catalogue data, product images, descriptions or feeds you want 365 to display",
  "Your own return, warranty and dispute terms",
  "Store/warehouse locations with the city each item ships from",
  "How often stock counts are verified, and the dispatch lead time (not delivery time)",
];

export function checklistFor(country: string): { local: string[]; localTitle: string; common: string[] } {
  if (country === "PH") return { local: PH_ENTITY_CHECKLIST, localTitle: "Philippine entity documents", common: COMMON_CHECKLIST };
  return { local: INTERNATIONAL_CHECKLIST, localTitle: "International supplier requirements", common: COMMON_CHECKLIST };
}

export const SUPPLIER_DISCLAIMERS = [
  "Submitting an inquiry is not approval, a supply agreement, or a promise of sales volume, response time or commissions.",
  "Do not send confidential documents through this page. If your inquiry proceeds, 365 will request documents through a private channel.",
  "Store/warehouse stock and orders from your CRM or own website share inventory with 365 only once an integration has been approved and tested.",
  "365 MotorSales is a brand serving Philippine buyers. Its legal operating entity and permissions for each transaction type are being verified before any transactions.",
];
