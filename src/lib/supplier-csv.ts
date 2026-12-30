/**
 * Supplier offer CSV — template, field dictionary, parser and preview validator.
 *
 * PREVIEW ONLY: nothing in this module reads or writes the database, fetches URLs
 * or uploads files. Validation results are for on-screen review and download.
 * The clock is injected (`now`) so freshness rules are testable.
 */
import { ISO_COUNTRIES, ISO_CURRENCIES } from "@/lib/iso-codes";

export const CSV_MAX_BYTES = 2 * 1024 * 1024;
export const CSV_MAX_ROWS = 5000;
export const DEFAULT_STALE_AFTER_HOURS = 72;

export type FieldGroup = "canonical_identity" | "supplier_offer" | "dispatch" | "commercial_terms" | "rights";

export type FieldDef = {
  field: string;
  group: FieldGroup;
  required: boolean;
  description: string;
  example: string;
};

export const SUPPLIER_FIELDS: FieldDef[] = [
  // Canonical identity — describes WHAT the product is, independent of who sells it.
  { field: "brand", group: "canonical_identity", required: true, description: "Manufacturer brand as printed on the product/packaging.", example: "NGK" },
  { field: "manufacturer_part_number", group: "canonical_identity", required: true, description: "Manufacturer part/order number exactly as published.", example: "CR7HSA" },
  { field: "product_name", group: "canonical_identity", required: true, description: "Short factual product name written by you (no copied marketing text).", example: "Spark plug" },
  { field: "catalog_part_id", group: "canonical_identity", required: false, description: "365 catalog id if already mapped by 365. Leave blank otherwise.", example: "" },
  { field: "unit", group: "canonical_identity", required: true, description: "Selling unit: each, set, box, pair, litre, kit.", example: "each" },
  { field: "pack_qty", group: "canonical_identity", required: false, description: "Pieces per selling unit (whole number ≥ 1). Default 1.", example: "1" },
  { field: "condition", group: "canonical_identity", required: true, description: "new, used, remanufactured or refurbished.", example: "new" },
  // Supplier offer — WHO sells it, at which location, for how much, how many.
  { field: "supplier_ref", group: "supplier_offer", required: true, description: "Your supplier/account reference issued during onboarding.", example: "SUP-0001" },
  { field: "location_ref", group: "supplier_offer", required: true, description: "Your store/warehouse reference. One row per location.", example: "MNL-01" },
  { field: "supplier_sku", group: "supplier_offer", required: true, description: "Your own SKU. supplier_ref + location_ref + supplier_sku must be unique.", example: "NGK-CR7HSA-EA" },
  { field: "price", group: "supplier_offer", required: true, description: "Public selling price per unit. Digits and a dot only (e.g. 185.00). No thousands separators. Do not include internal cost or wholesale tiers.", example: "185.00" },
  { field: "currency", group: "supplier_offer", required: true, description: "ISO 4217 currency code of the price.", example: "PHP" },
  { field: "price_tax_basis", group: "supplier_offer", required: true, description: "incl_tax, excl_tax or unknown.", example: "incl_tax" },
  { field: "available_qty", group: "supplier_offer", required: true, description: "Units available for sale at this location (whole number ≥ 0).", example: "24" },
  { field: "moq", group: "supplier_offer", required: false, description: "Minimum order quantity (whole number ≥ 1).", example: "1" },
  { field: "stock_as_of", group: "supplier_offer", required: true, description: "When stock was last counted/verified. ISO 8601 with timezone.", example: "2026-12-30T09:00:00+08:00" },
  // Dispatch origin
  { field: "dispatch_country", group: "dispatch", required: true, description: "ISO 3166-1 alpha-2 country the item ships from.", example: "PH" },
  { field: "dispatch_city", group: "dispatch", required: false, description: "City the item ships from.", example: "Quezon City" },
  { field: "lead_time_hours", group: "dispatch", required: false, description: "Hours to hand the item to a carrier or make it ready for pickup. This is NOT a delivery ETA.", example: "24" },
  { field: "pickup_available", group: "dispatch", required: false, description: "yes, no or unknown.", example: "yes" },
  // Commercial terms
  { field: "return_terms", group: "commercial_terms", required: false, description: "Your own return terms in plain words.", example: "Unused, sealed, 7 days, buyer pays return shipping" },
  { field: "warranty_terms", group: "commercial_terms", required: false, description: "Your own warranty terms, or 'manufacturer' / 'none'.", example: "Manufacturer warranty via seller" },
  { field: "product_url", group: "commercial_terms", required: false, description: "Optional https link to your own product page. Not fetched by 365.", example: "https://example.com/p/cr7hsa" },
  // Rights / permissions
  { field: "rights_status", group: "rights", required: true, description: "Catalog/data/image usage rights: granted, pending, denied or unknown.", example: "pending" },
  { field: "online_resale_permission", group: "rights", required: true, description: "Brand/distributor permission to resell online: granted, pending, denied or unknown.", example: "pending" },
  { field: "permission_reference", group: "rights", required: false, description: "Reference to the written permission (document number/date). Do not paste confidential documents.", example: "" },
];

export const SUPPLIER_HEADERS = SUPPLIER_FIELDS.map((f) => f.field);

/** Column names that suggest private commercial data. Rejected outright. */
const FORBIDDEN_HEADER = /(cost|wholesale|dealer|margin|tier|landed|internal|net_price|buy_price)/i;

const FORMULA_LEAD = /^[=+\-@\t\r]/;

/** Escape a cell for CSV export, neutralising spreadsheet formulas. */
export function exportCell(v: unknown): string {
  let s = v == null ? "" : String(v);
  if (FORMULA_LEAD.test(s)) s = `'${s}`;
  if (/[",\r\n]/.test(s)) s = `"${s.replace(/"/g, '""')}"`;
  return s;
}

export function toCsv(rows: unknown[][]): string {
  return "\uFEFF" + rows.map((r) => r.map(exportCell).join(",")).join("\r\n") + "\r\n";
}

export function buildTemplateCsv(): string {
  return toCsv([SUPPLIER_HEADERS]);
}

export function buildFieldDictionaryCsv(): string {
  return toCsv([
    ["field", "group", "required", "description", "example"],
    ...SUPPLIER_FIELDS.map((f) => [f.field, f.group, f.required ? "yes" : "no", f.description, f.example]),
  ]);
}

export type CsvParseError = { line: number; message: string };
export type CsvRecord = { line: number; cells: string[] };

/** RFC 4180 parser: BOM, CRLF/LF, quoted commas/newlines and "" escapes. Malformed records are reported, not guessed. */
export function parseCsv(text: string): { records: CsvRecord[]; errors: CsvParseError[] } {
  const src = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
  const records: CsvRecord[] = [];
  const errors: CsvParseError[] = [];
  let line = 1;
  let i = 0;
  while (i < src.length) {
    const startLine = line;
    const cells: string[] = [];
    let cell = "";
    let bad: string | null = null;
    let endOfRecord = false;
    let quoted = false;
    let atCellStart = true;
    while (i < src.length && !endOfRecord) {
      const ch = src[i];
      if (quoted) {
        if (ch === '"') {
          if (src[i + 1] === '"') { cell += '"'; i += 2; continue; }
          quoted = false; i++;
          const next = src[i];
          if (next !== undefined && next !== "," && next !== "\r" && next !== "\n") {
            bad = bad ?? "Unexpected character after closing quote";
          }
          continue;
        }
        if (ch === "\n") line++;
        cell += ch; i++; continue;
      }
      if (ch === '"') {
        if (atCellStart) { quoted = true; atCellStart = false; i++; continue; }
        bad = bad ?? "Stray quote inside an unquoted field";
        cell += ch; i++; continue;
      }
      if (ch === ",") { cells.push(cell); cell = ""; atCellStart = true; i++; continue; }
      if (ch === "\r" || ch === "\n") {
        if (ch === "\r" && src[i + 1] === "\n") i++;
        i++; line++; endOfRecord = true; continue;
      }
      cell += ch; atCellStart = false; i++;
    }
    if (quoted) bad = "Unterminated quoted field";
    cells.push(cell);
    const blank = cells.length === 1 && cells[0].trim() === "";
    if (bad) errors.push({ line: startLine, message: bad });
    else if (!blank) records.push({ line: startLine, cells });
  }
  return { records, errors };
}

export type RowStatus = "valid" | "quarantine" | "rejected";

export type RowResult = {
  rowNumber: number;
  line: number;
  status: RowStatus;
  errors: string[];
  quarantineReasons: string[];
  values: Record<string, string>;
};

export type PreviewSummary = {
  totalRows: number;
  valid: number;
  quarantined: number;
  rejected: number;
  duplicates: number;
};

export type PreviewResult = {
  fileErrors: string[];
  warnings: string[];
  rows: RowResult[];
  summary: PreviewSummary;
  /** Always false: the preview never saves anything. */
  saved: false;
};

const ISO_TS = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,6})?)?(Z|[+-]\d{2}:\d{2})$/;
const DECIMAL = /^\d+(\.\d{1,4})?$/;
const INTEGER = /^\d+$/;
const CONDITIONS = new Set(["new", "used", "remanufactured", "refurbished"]);
const RIGHTS = new Set(["granted", "pending", "denied", "unknown"]);
const TAX_BASIS = new Set(["incl_tax", "excl_tax", "unknown"]);
const YES_NO = new Set(["yes", "no", "unknown", ""]);
const TEXT_FIELDS = new Set(["brand", "manufacturer_part_number", "product_name", "unit", "supplier_ref", "location_ref", "supplier_sku", "dispatch_city", "return_terms", "warranty_terms", "permission_reference", "catalog_part_id"]);

function emptySummary(): PreviewSummary {
  return { totalRows: 0, valid: 0, quarantined: 0, rejected: 0, duplicates: 0 };
}

export function validateSupplierCsv(
  text: string,
  opts: { now: Date; staleAfterHours?: number; byteLength?: number },
): PreviewResult {
  const staleAfter = opts.staleAfterHours ?? DEFAULT_STALE_AFTER_HOURS;
  const fileErrors: string[] = [];
  const warnings: string[] = [];
  const size = opts.byteLength ?? new TextEncoder().encode(text).length;
  if (size > CSV_MAX_BYTES) {
    return { fileErrors: [`File is larger than ${CSV_MAX_BYTES / 1024 / 1024} MB.`], warnings, rows: [], summary: emptySummary(), saved: false };
  }
  const { records, errors: parseErrors } = parseCsv(text);
  if (records.length === 0) {
    return { fileErrors: ["No header row found."], warnings, rows: [], summary: emptySummary(), saved: false };
  }
  const header = records[0].cells.map((h) => h.trim().toLowerCase());
  const forbidden = header.filter((h) => FORBIDDEN_HEADER.test(h));
  if (forbidden.length) fileErrors.push(`Internal cost / wholesale columns are not accepted: ${forbidden.join(", ")}. Remove them before upload.`);
  const missing = SUPPLIER_FIELDS.filter((f) => f.required && !header.includes(f.field)).map((f) => f.field);
  if (missing.length) fileErrors.push(`Missing required columns: ${missing.join(", ")}.`);
  const dupHeaders = header.filter((h, i) => header.indexOf(h) !== i);
  if (dupHeaders.length) fileErrors.push(`Duplicate column names: ${[...new Set(dupHeaders)].join(", ")}.`);
  const unknown = header.filter((h) => h && !SUPPLIER_HEADERS.includes(h) && !FORBIDDEN_HEADER.test(h));
  if (unknown.length) warnings.push(`Ignored unknown columns: ${unknown.join(", ")}.`);
  const dataRecords = records.slice(1);
  if (dataRecords.length > CSV_MAX_ROWS) fileErrors.push(`Too many rows: ${dataRecords.length}. Limit is ${CSV_MAX_ROWS}.`);
  if (fileErrors.length) return { fileErrors, warnings, rows: [], summary: emptySummary(), saved: false };

  const rows: RowResult[] = [];
  const seen = new Map<string, number>();
  let duplicates = 0;
  let rowNumber = 0;

  // Malformed records become rejected rows so the row count stays honest.
  const malformed = parseErrors.map((e) => ({ line: e.line, message: e.message }));
  const all: Array<{ line: number; cells: string[] | null; parseError?: string }> = [
    ...dataRecords.map((r) => ({ line: r.line, cells: r.cells })),
    ...malformed.map((m) => ({ line: m.line, cells: null, parseError: m.message })),
  ].sort((a, b) => a.line - b.line);

  for (const rec of all) {
    rowNumber++;
    const errs: string[] = [];
    const q: string[] = [];
    const values: Record<string, string> = {};
    if (!rec.cells) {
      rows.push({ rowNumber, line: rec.line, status: "rejected", errors: [`Malformed row: ${rec.parseError}`], quarantineReasons: [], values });
      continue;
    }
    if (rec.cells.length !== header.length) {
      errs.push(`Malformed row: expected ${header.length} cells, found ${rec.cells.length}.`);
    }
    header.forEach((h, idx) => { if (SUPPLIER_HEADERS.includes(h)) values[h] = (rec.cells![idx] ?? "").trim(); });

    for (const f of SUPPLIER_FIELDS) {
      if (f.required && !values[f.field]) errs.push(`${f.field} is required.`);
    }
    for (const [k, v] of Object.entries(values)) {
      if (TEXT_FIELDS.has(k) && v && FORMULA_LEAD.test(v)) errs.push(`${k} starts with a formula character (= + - @). Rejected for spreadsheet safety.`);
    }
    if (values.price && !DECIMAL.test(values.price)) errs.push("price must be a non-negative number like 185.00 (no currency symbols or separators).");
    if (values.available_qty && !INTEGER.test(values.available_qty)) errs.push("available_qty must be a whole number ≥ 0.");
    if (values.pack_qty && (!INTEGER.test(values.pack_qty) || Number(values.pack_qty) < 1)) errs.push("pack_qty must be a whole number ≥ 1.");
    if (values.moq && (!INTEGER.test(values.moq) || Number(values.moq) < 1)) errs.push("moq must be a whole number ≥ 1.");
    if (values.lead_time_hours && (!INTEGER.test(values.lead_time_hours) || Number(values.lead_time_hours) > 8760)) errs.push("lead_time_hours must be a whole number between 0 and 8760.");
    if (values.currency && !ISO_CURRENCIES.has(values.currency.toUpperCase())) errs.push(`currency "${values.currency}" is not an ISO 4217 code.`);
    if (values.currency && values.currency !== values.currency.toUpperCase()) errs.push("currency must be upper case (e.g. PHP).");
    if (values.dispatch_country && (!ISO_COUNTRIES.has(values.dispatch_country) )) errs.push(`dispatch_country "${values.dispatch_country}" is not an ISO 3166-1 alpha-2 code (upper case).`);
    if (values.condition && !CONDITIONS.has(values.condition.toLowerCase())) errs.push("condition must be new, used, remanufactured or refurbished.");
    if (values.price_tax_basis && !TAX_BASIS.has(values.price_tax_basis)) errs.push("price_tax_basis must be incl_tax, excl_tax or unknown.");
    if (values.rights_status && !RIGHTS.has(values.rights_status)) errs.push("rights_status must be granted, pending, denied or unknown.");
    if (values.online_resale_permission && !RIGHTS.has(values.online_resale_permission)) errs.push("online_resale_permission must be granted, pending, denied or unknown.");
    if (values.pickup_available !== undefined && !YES_NO.has(values.pickup_available)) errs.push("pickup_available must be yes, no or unknown.");
    if (values.product_url) {
      let ok = false;
      try { ok = new URL(values.product_url).protocol === "https:"; } catch { ok = false; }
      if (!ok) errs.push("product_url must be a valid https:// link (javascript:, data: and other schemes are rejected).");
    }
    let stockTime: number | null = null;
    if (values.stock_as_of) {
      const t = Date.parse(values.stock_as_of);
      if (!ISO_TS.test(values.stock_as_of) || !Number.isFinite(t)) errs.push("stock_as_of must be ISO 8601 with timezone, e.g. 2026-12-30T09:00:00+08:00.");
      else if (t - opts.now.getTime() > 5 * 60 * 1000) errs.push("stock_as_of is in the future.");
      else stockTime = t;
    }

    if (values.supplier_ref && values.location_ref && values.supplier_sku) {
      const key = `${values.supplier_ref}|${values.location_ref}|${values.supplier_sku}`.toLowerCase();
      const first = seen.get(key);
      if (first) { errs.push(`Duplicate supplier_ref + location_ref + supplier_sku (first seen on row ${first}).`); duplicates++; }
      else seen.set(key, rowNumber);
    }

    if (errs.length === 0) {
      if (values.rights_status !== "granted") q.push(`Catalog/data rights are "${values.rights_status}" — written permission required.`);
      if (values.online_resale_permission !== "granted") q.push(`Online resale permission is "${values.online_resale_permission}".`);
      if (values.rights_status === "granted" && !values.permission_reference) q.push("Rights marked granted but no permission_reference given.");
      if (stockTime != null && opts.now.getTime() - stockTime > staleAfter * 3600 * 1000) q.push(`Stock count is older than ${staleAfter} hours.`);
    }
    const status: RowStatus = errs.length ? "rejected" : q.length ? "quarantine" : "valid";
    rows.push({ rowNumber, line: rec.line, status, errors: errs, quarantineReasons: q, values });
  }

  const summary: PreviewSummary = {
    totalRows: rows.length,
    valid: rows.filter((r) => r.status === "valid").length,
    quarantined: rows.filter((r) => r.status === "quarantine").length,
    rejected: rows.filter((r) => r.status === "rejected").length,
    duplicates,
  };
  return { fileErrors, warnings, rows, summary, saved: false };
}

/** Downloadable validation report. Every cell is formula-escaped. */
export function buildPreviewReportCsv(result: PreviewResult): string {
  return toCsv([
    ["row", "line", "status", "errors", "quarantine_reasons", ...SUPPLIER_HEADERS],
    ...result.rows.map((r) => [
      r.rowNumber,
      r.line,
      r.status,
      r.errors.join(" | "),
      r.quarantineReasons.join(" | "),
      ...SUPPLIER_HEADERS.map((h) => r.values[h] ?? ""),
    ]),
  ]);
}
