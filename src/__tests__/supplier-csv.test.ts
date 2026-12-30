import { describe, it, expect } from "vitest";
import {
  parseCsv, validateSupplierCsv, exportCell, buildTemplateCsv, SUPPLIER_HEADERS,
  buildPreviewReportCsv, CSV_MAX_ROWS,
} from "@/lib/supplier-csv";
import { readFileSync } from "node:fs";
import path from "node:path";

const NOW = new Date("2026-12-30T12:00:00Z");
const H = SUPPLIER_HEADERS.join(",");
const good: Record<string, string> = {
  brand: "NGK", manufacturer_part_number: "CR7HSA", product_name: "Spark plug", catalog_part_id: "",
  unit: "each", pack_qty: "1", condition: "new", supplier_ref: "SUP-1", location_ref: "MNL-01",
  supplier_sku: "SKU-1", price: "185.00", currency: "PHP", price_tax_basis: "incl_tax", available_qty: "24",
  moq: "1", stock_as_of: "2026-12-30T09:00:00+08:00", dispatch_country: "PH", dispatch_city: "Quezon City",
  lead_time_hours: "24", pickup_available: "yes", return_terms: "7 days, unused", warranty_terms: "manufacturer",
  product_url: "https://example.com/p", rights_status: "granted", online_resale_permission: "granted",
  permission_reference: "LTR-2026-01",
};
const q = (v: string) => (/[",\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
const row = (o: Partial<Record<string, string>> = {}) => SUPPLIER_HEADERS.map((h) => q(o[h] ?? good[h] ?? "")).join(",");
const run = (body: string[]) => validateSupplierCsv([H, ...body].join("\r\n"), { now: NOW });

describe("CSV parser", () => {
  it("handles BOM, CRLF, quoted commas, escaped quotes and embedded newlines", () => {
    const { records, errors } = parseCsv('\uFEFFa,b\r\n"x, y","say ""hi"""\r\n"multi\nline",z\r\n');
    expect(errors).toEqual([]);
    expect(records.map((r) => r.cells)).toEqual([["a", "b"], ["x, y", 'say "hi"'], ["multi\nline", "z"]]);
  });
  it("reports unterminated quotes and stray quotes as malformed", () => {
    expect(parseCsv('a,b\n"open,1\n').errors[0].message).toMatch(/Unterminated/);
    expect(parseCsv('a,b\nx"y,1\n').errors[0].message).toMatch(/Stray quote/);
  });
});

describe("supplier CSV validation (preview only)", () => {
  it("accepts a complete, permitted, fresh row and never saves", () => {
    const r = run([row()]);
    expect(r.fileErrors).toEqual([]);
    expect(r.rows[0].status).toBe("valid");
    expect(r.saved).toBe(false);
  });
  it("supports quoted commas inside values", () => {
    const r = run([row({ return_terms: "Unused, sealed, 7 days" })]);
    expect(r.rows[0].status).toBe("valid");
    expect(r.rows[0].values.return_terms).toBe("Unused, sealed, 7 days");
  });
  it("rejects negative / NaN prices and quantities", () => {
    for (const bad of [{ price: "-5" }, { price: "abc" }, { price: "NaN" }, { available_qty: "-1" }, { available_qty: "2.5" }]) {
      expect(run([row(bad)]).rows[0].status).toBe("rejected");
    }
  });
  it("rejects invalid ISO countries and currencies", () => {
    expect(run([row({ currency: "PESO" })]).rows[0].errors.join()).toMatch(/ISO 4217/);
    expect(run([row({ dispatch_country: "XX" })]).rows[0].errors.join()).toMatch(/3166/);
  });
  it("rejects duplicate supplier-location-SKU keys", () => {
    const r = run([row(), row({ supplier_sku: "sku-1" })]);
    expect(r.rows[1].status).toBe("rejected");
    expect(r.summary.duplicates).toBe(1);
  });
  it("rejects formula-leading text cells and escapes formulas on export", () => {
    const r = run([row({ product_name: "=HYPERLINK(\"x\")" })]);
    expect(r.rows[0].status).toBe("rejected");
    expect(exportCell("=1+1")).toBe("'=1+1");
    expect(exportCell("@cmd")).toBe("'@cmd");
    expect(buildPreviewReportCsv(r)).toContain("'=HYPERLINK");
  });
  it("rejects invalid or future timestamps", () => {
    expect(run([row({ stock_as_of: "30/12/2026" })]).rows[0].status).toBe("rejected");
    expect(run([row({ stock_as_of: "2026-12-30T09:00:00" })]).rows[0].status).toBe("rejected");
    expect(run([row({ stock_as_of: "2027-02-01T00:00:00Z" })]).rows[0].status).toBe("rejected");
  });
  it("rejects javascript: and non-https URLs", () => {
    expect(run([row({ product_url: "javascript:alert(1)" })]).rows[0].status).toBe("rejected");
    expect(run([row({ product_url: "http://example.com" })]).rows[0].status).toBe("rejected");
  });
  it("quarantines pending rights and stale stock instead of marking them saleable", () => {
    expect(run([row({ rights_status: "pending" })]).rows[0].status).toBe("quarantine");
    expect(run([row({ online_resale_permission: "unknown" })]).rows[0].status).toBe("quarantine");
    expect(run([row({ stock_as_of: "2026-12-20T00:00:00Z" })]).rows[0].status).toBe("quarantine");
    expect(run([row({ permission_reference: "" })]).rows[0].status).toBe("quarantine");
  });
  it("uses the injected clock for freshness", () => {
    const text = [H, row({ stock_as_of: "2026-12-30T09:00:00+08:00" })].join("\n");
    expect(validateSupplierCsv(text, { now: new Date("2026-12-30T12:00:00Z") }).rows[0].status).toBe("valid");
    expect(validateSupplierCsv(text, { now: new Date("2027-01-10T12:00:00Z") }).rows[0].status).toBe("quarantine");
  });
  it("rejects malformed rows with wrong cell counts and keeps them in the summary", () => {
    const r = run([row(), "only,three,cells", '"broken,row']);
    expect(r.summary.totalRows).toBe(3);
    expect(r.summary.rejected).toBe(2);
  });
  it("refuses internal cost / wholesale columns", () => {
    const r = validateSupplierCsv(`${H},wholesale_price\r\n${row()},10`, { now: NOW });
    expect(r.fileErrors.join()).toMatch(/wholesale/);
    expect(r.rows).toEqual([]);
  });
  it("enforces size and row limits", () => {
    expect(validateSupplierCsv(H, { now: NOW, byteLength: 3 * 1024 * 1024 }).fileErrors[0]).toMatch(/larger/);
    const many = Array.from({ length: CSV_MAX_ROWS + 1 }, (_, i) => row({ supplier_sku: `S${i}` }));
    expect(run(many).fileErrors.join()).toMatch(/Too many rows/);
  });
  it("static template download matches the validator's columns", () => {
    const file = readFileSync(path.resolve(__dirname, "../../public/downloads/365-supplier-offer-template.csv"), "utf8");
    expect(file).toBe(buildTemplateCsv());
  });
});
