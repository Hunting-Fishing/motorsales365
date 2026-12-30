import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft, FileSpreadsheet, Download, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import {
  validateSupplierCsv, buildPreviewReportCsv, buildTemplateCsv, buildFieldDictionaryCsv,
  CSV_MAX_BYTES, CSV_MAX_ROWS, DEFAULT_STALE_AFTER_HOURS, type PreviewResult,
} from "@/lib/supplier-csv";
import { downloadText } from "@/lib/download-text";

export const Route = createFileRoute("/admin/parts/supplier-import")({
  component: SupplierImportPreviewPage,
  head: () => ({ meta: [{ title: "Supplier CSV import preview — Admin" }, { name: "robots", content: "noindex,nofollow" }] }),
});

const STATUS_CLS = {
  valid: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  quarantine: "bg-amber-500/15 text-amber-800 dark:text-amber-200",
  rejected: "bg-destructive/10 text-destructive",
} as const;

function SupplierImportPreviewPage() {
  const { isAdmin } = useAuth();
  const [fileName, setFileName] = useState<string | null>(null);
  const [result, setResult] = useState<PreviewResult | null>(null);
  const [readError, setReadError] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | "valid" | "quarantine" | "rejected">("all");

  if (!isAdmin) {
    return <p className="p-6 text-sm text-muted-foreground">Admin access required.</p>;
  }

  async function onFile(file: File) {
    setReadError(null);
    setResult(null);
    setFileName(file.name);
    if (file.size > CSV_MAX_BYTES) { setReadError(`File is larger than ${CSV_MAX_BYTES / 1024 / 1024} MB.`); return; }
    if (!/\.csv$/i.test(file.name)) { setReadError("Only .csv files are accepted."); return; }
    try {
      const buf = await file.arrayBuffer();
      const text = new TextDecoder("utf-8", { fatal: true }).decode(buf);
      setResult(validateSupplierCsv(text, { now: new Date(), byteLength: buf.byteLength }));
    } catch {
      setReadError("File is not valid UTF-8 text. Export the sheet as “CSV UTF-8”.");
    }
  }

  const rows = result?.rows.filter((r) => filter === "all" || r.status === filter) ?? [];

  return (
    <div className="space-y-4">
      <div>
        <Link to="/admin/parts/feeds" className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-primary">
          <ArrowLeft className="h-3 w-3" /> Back to Product Feeds
        </Link>
        <h1 className="flex items-center gap-2 font-display text-2xl font-bold"><FileSpreadsheet className="h-6 w-6 text-primary" />Supplier CSV import preview</h1>
        <p className="max-w-3xl text-sm text-muted-foreground">
          Check a supplier offer file before any import exists. The file is read in this browser only — it is not
          uploaded, nothing is saved to the database, and no links in the file are fetched.
        </p>
      </div>

      <div className="flex gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-xs">
        <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden />
        <p>
          Preview only. Rows marked “valid” are not live and not saleable. Pending/unknown rights, missing resale
          permission and stock older than {DEFAULT_STALE_AFTER_HOURS} hours are quarantined. Limits: {CSV_MAX_BYTES / 1024 / 1024} MB, {CSV_MAX_ROWS.toLocaleString()} rows.
          Do not upload confidential documents here.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">
          Choose CSV file
          <input
            type="file"
            accept=".csv,text/csv"
            className="sr-only"
            aria-label="Supplier CSV file"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) void onFile(f); e.currentTarget.value = ""; }}
          />
        </label>
        <Button type="button" variant="outline" size="sm" onClick={() => downloadText(buildTemplateCsv(), "365-supplier-offer-template.csv")}><Download className="mr-1 h-4 w-4" />Template</Button>
        <Button type="button" variant="outline" size="sm" onClick={() => downloadText(buildFieldDictionaryCsv(), "365-supplier-field-dictionary.csv")}><Download className="mr-1 h-4 w-4" />Field dictionary</Button>
      </div>

      {readError && <p role="alert" className="rounded-md border border-destructive/40 p-3 text-sm text-destructive">{fileName}: {readError}</p>}

      {result && (
        <div className="space-y-3" data-testid="import-preview">
          <p className="text-sm font-semibold">
            {fileName} — <span data-testid="saved-state">Nothing was saved.</span>
          </p>
          {result.fileErrors.length > 0 && (
            <ul role="alert" className="list-disc rounded-md border border-destructive/40 p-3 pl-6 text-sm text-destructive">
              {result.fileErrors.map((e) => <li key={e}>{e}</li>)}
            </ul>
          )}
          {result.warnings.map((w) => <p key={w} className="text-xs text-muted-foreground">{w}</p>)}
          {result.fileErrors.length === 0 && (
            <>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-5" data-testid="import-summary">
                {([
                  ["Rows", result.summary.totalRows],
                  ["Valid (not saved)", result.summary.valid],
                  ["Quarantined", result.summary.quarantined],
                  ["Rejected", result.summary.rejected],
                  ["Duplicates", result.summary.duplicates],
                ] as const).map(([k, v]) => (
                  <div key={k} className="rounded-lg border border-border bg-card p-3">
                    <p className="text-xs text-muted-foreground">{k}</p>
                    <p className="text-xl font-bold">{v}</p>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select aria-label="Filter rows" value={filter} onChange={(e) => setFilter(e.target.value as typeof filter)} className="rounded-md border border-border bg-background px-2 py-1 text-sm">
                  <option value="all">All rows</option>
                  <option value="valid">Valid</option>
                  <option value="quarantine">Quarantined</option>
                  <option value="rejected">Rejected</option>
                </select>
                <Button type="button" size="sm" variant="outline" onClick={() => downloadText(buildPreviewReportCsv(result), "365-supplier-preview-report.csv")}>
                  <Download className="mr-1 h-4 w-4" />Download validation report
                </Button>
              </div>
              <div className="overflow-x-auto rounded-lg border border-border">
                <table className="w-full text-left text-xs">
                  <thead className="bg-muted/60">
                    <tr><th className="px-2 py-1">Row</th><th className="px-2 py-1">Status</th><th className="px-2 py-1">Product</th><th className="px-2 py-1">Supplier / location / SKU</th><th className="px-2 py-1">Price</th><th className="px-2 py-1">Qty</th><th className="px-2 py-1">Issues</th></tr>
                  </thead>
                  <tbody>
                    {rows.slice(0, 500).map((r) => (
                      <tr key={r.rowNumber} className="border-t border-border align-top">
                        <td className="px-2 py-1">{r.rowNumber}<span className="block text-muted-foreground">line {r.line}</span></td>
                        <td className="px-2 py-1"><span className={`rounded px-1.5 py-0.5 font-semibold ${STATUS_CLS[r.status]}`}>{r.status}</span></td>
                        <td className="px-2 py-1">{r.values.brand} <span className="font-mono">{r.values.manufacturer_part_number}</span><span className="block text-muted-foreground">{r.values.product_name}</span></td>
                        <td className="px-2 py-1">{[r.values.supplier_ref, r.values.location_ref, r.values.supplier_sku].filter(Boolean).join(" / ")}</td>
                        <td className="px-2 py-1">{r.values.price} {r.values.currency}</td>
                        <td className="px-2 py-1">{r.values.available_qty}</td>
                        <td className="px-2 py-1">
                          <ul className="space-y-0.5">
                            {r.errors.map((e) => <li key={e} className="text-destructive">{e}</li>)}
                            {r.quarantineReasons.map((e) => <li key={e} className="text-amber-800 dark:text-amber-200">{e}</li>)}
                          </ul>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {rows.length > 500 && <p className="p-2 text-xs text-muted-foreground">Showing first 500 rows. Download the report for all rows.</p>}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
