import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ClipboardCheck, Download, FlaskConical } from "lucide-react";
import { SUPPLIER_COUNTRIES, SUPPLIER_DISCLAIMERS, checklistFor } from "@/data/supplier-requirements";

export function SupplierChecklist({ country: controlled, onCountryChange }: { country?: string; onCountryChange?: (c: string) => void }) {
  const [local, setLocal] = useState("PH");
  const country = controlled ?? local;
  const list = checklistFor(country);
  return (
    <section className="rounded-xl border border-border bg-card p-5" aria-label="Supplier requirements">
      <h2 className="flex items-center gap-2 text-base font-semibold"><ClipboardCheck className="h-4 w-4 text-primary" aria-hidden />Supplier requirements checklist</h2>
      <label className="mt-2 block text-xs font-medium">
        Where is your business registered?
        <select
          value={country}
          onChange={(e) => (onCountryChange ? onCountryChange(e.target.value) : setLocal(e.target.value))}
          className="ml-2 rounded-md border border-border bg-background px-2 py-1 text-sm"
          aria-label="Business registration country"
        >
          {SUPPLIER_COUNTRIES.map((c) => <option key={c.code} value={c.code}>{c.label}</option>)}
        </select>
      </label>
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <div>
          <h3 className="text-sm font-semibold" data-testid="local-checklist-title">{list.localTitle}</h3>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-muted-foreground">{list.local.map((i) => <li key={i}>{i}</li>)}</ul>
        </div>
        <div>
          <h3 className="text-sm font-semibold">All suppliers</h3>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-muted-foreground">{list.common.map((i) => <li key={i}>{i}</li>)}</ul>
        </div>
      </div>
      <ul className="mt-3 space-y-1 rounded-md bg-muted/50 p-3 text-xs text-muted-foreground">
        {SUPPLIER_DISCLAIMERS.map((d) => <li key={d}>• {d}</li>)}
      </ul>
      <div className="mt-3 flex flex-wrap gap-2 text-xs">
        <a href="/downloads/365-supplier-requirements.md" download className="inline-flex items-center gap-1 rounded-md border border-border px-3 py-1.5 font-medium hover:bg-secondary"><Download className="h-3.5 w-3.5" aria-hidden />Supplier requirements</a>
        <a href="/downloads/365-supplier-offer-template.csv" download className="inline-flex items-center gap-1 rounded-md border border-border px-3 py-1.5 font-medium hover:bg-secondary"><Download className="h-3.5 w-3.5" aria-hidden />CSV template</a>
        <a href="/downloads/365-supplier-field-dictionary.csv" download className="inline-flex items-center gap-1 rounded-md border border-border px-3 py-1.5 font-medium hover:bg-secondary"><Download className="h-3.5 w-3.5" aria-hidden />CSV field dictionary</a>
        <Link to="/parts/supplier-demo" className="inline-flex items-center gap-1 rounded-md border border-border px-3 py-1.5 font-medium hover:bg-secondary"><FlaskConical className="h-3.5 w-3.5" aria-hidden />View supplier demo</Link>
      </div>
    </section>
  );
}
