/** Pure readiness logic. No network calls, writes, authorization grants or checkout. */
export const COUNTRY_CODES = "AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW".split(" ");
export const CONTINENTS = ["Africa", "Antarctica", "Asia", "Europe", "North America", "Oceania", "South America"] as const;
export const DOMAINS = ["automotive", "motorcycle", "truck", "tools"] as const;
export type PartDomain = typeof DOMAINS[number];
export const countryName = (code: string) => {
  try { return new Intl.DisplayNames(["en"], { type: "region" }).of(code) ?? code; }
  catch { return code; }
};
const currencySet = new Set(Intl.supportedValuesOf("currency"));
export const validCurrency = (value: string) => currencySet.has(value);
export const validCountry = (value: string) => COUNTRY_CODES.includes(value);
export function safeHttps(value: string): boolean {
  try { const u = new URL(value); return u.protocol === "https:" && !u.username && !u.password; }
  catch { return false; }
}
export function isoTime(value: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/.test(value)) return null;
  const stamp = Date.parse(value);
  const day = value.slice(0, 10), parsedDay = new Date(day + "T00:00:00Z");
  return Number.isFinite(stamp) && parsedDay.toISOString().slice(0, 10) === day ? stamp : null;
}
export type Coordinates = { lat: number; lng: number };
export function distanceKm(a: Coordinates | null, b: Coordinates | null): number | null {
  const valid = (p: Coordinates | null): p is Coordinates => !!p && Number.isFinite(p.lat) && Number.isFinite(p.lng) && Math.abs(p.lat) <= 90 && Math.abs(p.lng) <= 180;
  if (!valid(a) || !valid(b)) return null;
  const rad = (n: number) => n * Math.PI / 180;
  const h = Math.sin(rad(b.lat-a.lat)/2)**2 + Math.cos(rad(a.lat))*Math.cos(rad(b.lat))*Math.sin(rad(b.lng-a.lng)/2)**2;
  return Math.round(6371 * 2 * Math.asin(Math.sqrt(Math.min(1, Math.max(0, h)))) * 10) / 10;
}
export interface Offer {
  id: string; manufacturer: string; partNumber: string; unit: string | null; packQuantity: number | null;
  condition: string | null; seller: string; location: string; country: string | null; currency: string | null;
  unitPrice: number | null; available: number | null; minimumOrder: number | null; stockAsOf: string | null;
  coordinates: Coordinates | null; pickup: boolean; dispatchHours: number | null;
  shipping: number | null; taxesAndDuties: number | null; arrivalHours: number | null;
  quoteQuantity: number | null; quoteDestination: string | null; quoteExpiresAt: string | null;
  approved: boolean; demo: boolean;
}
const textKey = (s: string) => s.trim().normalize("NFKC").toUpperCase();
/** Never strip punctuation from MPNs, infer an interchange, or group incomplete identities. */
export function offerKey(o: Offer): string {
  if (!o.manufacturer.trim() || !o.partNumber.trim() || !o.unit || !o.condition || !Number.isInteger(o.packQuantity) || (o.packQuantity ?? 0) < 1) return `unresolved:${o.id}`;
  return JSON.stringify([textKey(o.manufacturer), textKey(o.partNumber), textKey(o.unit), o.packQuantity, textKey(o.condition)]);
}
export function groupOffers(offers: Offer[]): Map<string, Offer[]> {
  const groups = new Map<string, Offer[]>();
  for (const offer of offers) { const key = offerKey(offer); groups.set(key, [...(groups.get(key) ?? []), offer]); }
  return groups;
}
export function stockState(o: Offer, quantity: number, now: number, maxAgeHours = 24): string {
  if (!Number.isInteger(quantity) || quantity < 1) return "Invalid quantity";
  if (!o.approved && !o.demo) return "Supplier approval required";
  if (o.minimumOrder == null) return "Minimum order unconfirmed";
  if (quantity < o.minimumOrder) return "Below minimum order";
  if (o.available == null || !Number.isFinite(o.available) || o.available < 0) return "Stock unconfirmed";
  const stamp = o.stockAsOf ? isoTime(o.stockAsOf) : null;
  if (stamp == null || stamp > now + 5 * 60_000) return "Stock timestamp unconfirmed";
  if (now - stamp > maxAgeHours * 3_600_000) return "Stale stock — reconfirm";
  if (o.available < quantity) return "Insufficient stock";
  return "Reported stock available";
}
export function quoteValid(o: Offer, quantity: number, destination: string, now: number): boolean {
  const expiry = o.quoteExpiresAt ? isoTime(o.quoteExpiresAt) : null;
  return !!destination && o.quoteQuantity === quantity && o.quoteDestination === destination && expiry != null && expiry > now;
}
export function deliveredTotal(o: Offer, quantity: number, destination: string, now: number): number | null {
  const amounts = [o.unitPrice, o.shipping, o.taxesAndDuties];
  if (!o.currency || !validCurrency(o.currency) || !quoteValid(o, quantity, destination, now) || !Number.isInteger(quantity) || quantity < 1 || amounts.some(n => n == null || !Number.isFinite(n) || n < 0)) return null;
  return Math.round((o.unitPrice! * quantity + o.shipping! + o.taxesAndDuties!) * 100) / 100;
}
export type OfferSort = "price" | "distance" | "delivered" | "arrival";
export function sortOffers(offers: Offer[], mode: OfferSort, currency: string, quantity: number, destination: string, now: number, origin: Coordinates | null): Offer[] {
  const usableNumber = (n: number | null) => n != null && Number.isFinite(n) && n >= 0 ? n : null;
  const score = (o: Offer): number | null => {
    if (stockState(o, quantity, now) !== "Reported stock available") return null;
    if (mode === "distance") return distanceKm(origin, o.coordinates);
    if (mode === "arrival") return quoteValid(o, quantity, destination, now) ? usableNumber(o.arrivalHours) : null;
    if (o.currency !== currency) return null;
    return mode === "delivered" ? deliveredTotal(o, quantity, destination, now) : usableNumber(o.unitPrice);
  };
  return [...offers].sort((a, b) => {
    const x = score(a), y = score(b);
    return x == null && y == null ? a.id.localeCompare(b.id) : x == null ? 1 : y == null ? -1 : x-y || a.id.localeCompare(b.id);
  });
}
/** Use only rows returned by the existing public network_stock reader, never private inventory. */
export function publicRowToOffer(row: Record<string, unknown>): Offer {
  const str = (key: string) => typeof row[key] === "string" ? String(row[key]) : "";
  const num = (key: string): number | null => {
    const raw = row[key]; if (raw == null || raw === "" || typeof raw === "boolean") return null;
    const n = Number(raw); return Number.isFinite(n) && n >= 0 ? n : null;
  };
  const country = str("country_code"), currency = str("currency_code");
  const lat = row.lat == null ? NaN : Number(row.lat), lng = row.lng == null ? NaN : Number(row.lng);
  return {
    id: str("id"), manufacturer: str("catalog_manufacturer") || str("brand"),
    partNumber: str("catalog_part_number") || str("manufacturer_part_number"), unit: str("unit") || null,
    packQuantity: num("pack_quantity"), condition: str("item_condition") || null,
    seller: str("business_name"), location: [str("stock_location_name"), str("city"), str("province")].filter(Boolean).join(", ") || "Location unconfirmed",
    country: validCountry(country) ? country : null, currency: validCurrency(currency) ? currency : null,
    unitPrice: num("price"), available: num("available_qty"), minimumOrder: num("minimum_order_quantity"),
    stockAsOf: str("stock_verified_at") || null,
    coordinates: str("stock_location_id") && Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? {lat,lng} : null,
    pickup: Array.isArray(row.fulfillment_methods) && row.fulfillment_methods.includes("pickup"),
    dispatchHours: num("lead_time_hours"), shipping: null, taxesAndDuties: null, arrivalHours: null,
    quoteQuantity: null, quoteDestination: null, quoteExpiresAt: null, approved: true, demo: false,
  };
}
export const CSV_FIELDS = ["supplier_id","location_code","supplier_sku","manufacturer","manufacturer_part_number","title","domain","condition","unit","pack_quantity","ship_from_country","ships_to_countries","currency","unit_price","tax_basis","available_qty","stock_as_of","lead_time_hours","minimum_order_quantity","rights_status","online_resale_permission","permission_reference","product_source_url","image_url","image_permission_reference","latitude","longitude","warranty_terms","return_terms"] as const;
export const MAX_CSV_BYTES = 2 * 1024 * 1024;
export const MAX_CSV_ROWS = 5000;
export interface PreviewRow { line: number; values: Record<string,string>; errors: string[]; warnings: string[]; status: "invalid" | "quarantined" | "review_required" }
export interface CsvPreview { rows: PreviewRow[]; errors: string[]; valid: number; quarantined: number; invalid: number; saved: false }
/** Strict RFC4180-style parser. Blank records ignored; physical line numbers retained. */
export function parseCsv(text: string): {line: number; cells: string[]}[] {
  if (new TextEncoder().encode(text).length > MAX_CSV_BYTES) throw new Error("CSV exceeds 2 MiB limit");
  text = text.replace(/^\uFEFF/, "");
  const records: {line:number; cells:string[]}[] = [];
  let cell = "", cells: string[] = [], quoted = false, closed = false, line = 1, start = 1;
  const field = () => { cells.push(cell); cell = ""; closed = false; };
  const record = () => { field(); if (cells.some(c => c !== "")) records.push({line:start, cells}); cells = []; if (records.length > MAX_CSV_ROWS + 1) throw new Error("CSV exceeds 5000 data rows"); };
  for (let i=0; i<text.length; i++) {
    const c=text[i];
    if (quoted) {
      if (c === '"') { if (text[i+1] === '"') { cell += '"'; i++; } else { quoted=false; closed=true; } }
      else { cell += c; if(c === "\n") line++; }
    } else if (c === ",") field();
    else if (c === "\n" || c === "\r") { if(c === "\r" && text[i+1] === "\n") i++; record(); line++; start=line; }
    else if (closed) throw new Error(`Unexpected character after closing quote at line ${line}`);
    else if (c === '"') { if(cell) throw new Error(`Unexpected quote at line ${line}`); quoted=true; }
    else cell += c;
  }
  if (quoted) throw new Error(`Unclosed quote at line ${start}`);
  if (cell || cells.length || closed) record();
  return records;
}
const formula = (v: string) => /^[\s\uFEFF]*[=+@-]/u.test(v);
export function csvCell(value: string): string {
  // Prefix dangerous cells before RFC4180 escaping, including whitespace bypasses.
  const safe = formula(value) ? "'" + value : value;
  return '"' + safe.replace(/"/g, '""') + '"';
}
export function csvTemplate(): string { return CSV_FIELDS.join(",") + "\r\n"; }
export function previewCsv(text: string, now: number, maxAgeHours = 24): CsvPreview {
  const result: CsvPreview = {rows:[], errors:[], valid:0, quarantined:0, invalid:0, saved:false};
  if (!Number.isFinite(now)) { result.errors.push("A valid validation clock is required"); return result; }
  let records: ReturnType<typeof parseCsv>;
  try { records=parseCsv(text); } catch(e) { result.errors.push(e instanceof Error ? e.message : "Invalid CSV"); return result; }
  if (!records.length) { result.errors.push("CSV header is missing"); return result; }
  const header=records[0].cells.map(c=>c.trim());
  if(new Set(header).size !== header.length) result.errors.push("Duplicate column names");
  for(const name of CSV_FIELDS) if(!header.includes(name)) result.errors.push(`Missing column: ${name}`);
  for(const name of header) if(!CSV_FIELDS.includes(name as typeof CSV_FIELDS[number])) result.errors.push(`Unexpected column: ${name}`);
  if(result.errors.length) return result;
  const duplicates=new Map<string, PreviewRow[]>();
  for(const r of records.slice(1)) {
    const row:PreviewRow={line:r.line, values:{}, errors:[], warnings:[], status:"review_required"};
    if(r.cells.length !== header.length) row.errors.push("Column count does not match header");
    header.forEach((h,i)=>row.values[h]=(r.cells[i]??"").trim());
    const v=row.values;
    for(const [key,value] of Object.entries(v)) {
      if (value.length>2000) row.errors.push(`${key}: maximum 2000 characters`);
      if (/[\x00-\x08\x0B\x0C\x0E-\x1F]/.test(value)) row.errors.push(`${key}: control character`);
      if (!(["latitude","longitude"] as string[]).includes(key) && formula(value)) row.errors.push(`${key}: spreadsheet formula-like prefix`);
    }
    for(const key of ["supplier_id","location_code","supplier_sku","manufacturer","manufacturer_part_number","title","unit","warranty_terms","return_terms"]) if(!v[key]) row.errors.push(`${key}: required`);
    if(!DOMAINS.includes(v.domain as PartDomain)) row.errors.push("domain: automotive, motorcycle, truck or tools required");
    if(!["new","used","remanufactured"].includes(v.condition)) row.errors.push("condition: new, used or remanufactured required");
    if(!validCountry(v.ship_from_country)) row.errors.push("ship_from_country: ISO alpha-2 code required");
    const destinations=v.ships_to_countries.split(";");
    if(!v.ships_to_countries || destinations.some(c=>!validCountry(c))) row.errors.push("ships_to_countries: semicolon-separated ISO codes; no worldwide wildcard");
    if(!validCurrency(v.currency)) row.errors.push("currency: supported ISO currency code required");
    if(!["inclusive","exclusive","unknown"].includes(v.tax_basis)) row.errors.push("tax_basis: inclusive, exclusive or unknown required");
    if(v.tax_basis==="unknown") row.warnings.push("Tax basis requires confirmation");
    for(const key of ["unit_price","available_qty","pack_quantity","minimum_order_quantity","lead_time_hours"]) {
      const value=v[key], n=Number(value);
      if(!/^\d+(?:\.\d+)?$/.test(value) || !Number.isFinite(n) || n>1_000_000_000 || n<0) row.errors.push(`${key}: finite non-negative decimal required`);
      if(["pack_quantity","minimum_order_quantity","available_qty"].includes(key) && !Number.isInteger(n)) row.errors.push(`${key}: whole units required in this pilot`);
      if(["pack_quantity","minimum_order_quantity"].includes(key) && n<1) row.errors.push(`${key}: must be at least 1`);
    }
    const stock=isoTime(v.stock_as_of);
    if(stock==null) row.errors.push("stock_as_of: valid ISO timestamp with timezone required");
    else if(stock>now+300_000) row.errors.push("stock_as_of: future timestamp");
    else if(now-stock>maxAgeHours*3_600_000) row.warnings.push("Stock is stale; reconfirm before publication");
    if(!["pending","granted","denied"].includes(v.rights_status)) row.errors.push("rights_status: pending, granted or denied required");
    if(!["pending","yes","no"].includes(v.online_resale_permission)) row.errors.push("online_resale_permission: pending, yes or no required");
    if(v.rights_status!=="granted" || v.online_resale_permission!=="yes" || !v.permission_reference) row.warnings.push("Catalog and online-resale permission require review");
    for(const key of ["product_source_url","image_url"]) if(v[key] && !safeHttps(v[key])) row.errors.push(`${key}: credential-free HTTPS URL required`);
    if(!v.product_source_url) row.warnings.push("Product provenance link missing");
    if(v.image_url && !v.image_permission_reference) row.warnings.push("Image permission missing; do not publish image");
    if(v.latitude || v.longitude) {
      const coordinate=(value:string,max:number)=>/^-?\d+(?:\.\d+)?$/.test(value) && Number.isFinite(Number(value)) && Math.abs(Number(value))<=max;
      if(!coordinate(v.latitude,90)||!coordinate(v.longitude,180)) row.errors.push("latitude/longitude: valid coordinate pair required");
    }
    if(v.ship_from_country==="AQ" || destinations.includes("AQ")) row.warnings.push("Antarctica: specialist logistics and destination approval required; no standard checkout");
    const key=JSON.stringify([v.supplier_id,v.location_code,v.supplier_sku]);
    duplicates.set(key,[...(duplicates.get(key)??[]),row]); result.rows.push(row);
  }
  for(const group of duplicates.values()) if(group.length>1) for(const row of group) row.errors.push("Duplicate supplier/location/SKU within file");
  for(const row of result.rows) { row.status=row.errors.length ? "invalid" : row.warnings.length ? "quarantined" : "review_required"; if(row.status==="invalid") result.invalid++; else if(row.status==="quarantined") result.quarantined++; else result.valid++; }
  return result;
}
export function previewReportCsv(preview: CsvPreview): string {
  const rows=[["line","status","supplier_sku","errors","warnings"], ...preview.rows.map(r=>[String(r.line),r.status,r.values.supplier_sku,r.errors.join("; "),r.warnings.join("; ")])];
  return rows.map(row=>row.map(csvCell).join(",")).join("\r\n");
}
