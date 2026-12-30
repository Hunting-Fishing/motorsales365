import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { ShieldCheck, CheckCircle2, FileText, Building2 } from "lucide-react";
import { SiteLayout } from "@/components/site-layout";
import { Button } from "@/components/ui/button";
import { submitPartnerApplication } from "@/lib/partner-applications.functions";
import { SupplierChecklist } from "@/components/parts/supplier-checklist";

const TITLE = "Detailed Parts Supplier Inquiry — 365 MotorSales";
const DESCRIPTION =
  "Tell 365 MotorSales about your parts business, locations and catalogue. No confidential documents are collected on this page.";
const URL = "https://www.365motorsales.com/partners/parts/onboarding";

export const Route = createFileRoute("/partners/parts/onboarding")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:url", content: URL },
      { property: "og:type", content: "website" },
    ],
    links: [{ rel: "canonical", href: URL }],
  }),
  component: OnboardingPage,
});

function OnboardingPage() {
  const submit = useServerFn(submitPartnerApplication);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  const [form, setForm] = useState({
    company_name: "",
    legal_business_name: "",
    contact_name: "",
    email: "",
    phone: "",
    website: "",
    country: "PH",
    business_kind: "Retailer",
    partnership_type: "wholesale" as const,
    tax_id: "",
    business_address: "",
    city: "",
    province_state: "",
    postal_code: "",
    years_in_business: "",
    warehouse_locations: "",
    ships_nationwide: false,
    payment_terms: "",
    monthly_volume: "",
    brands_carried: "",
    catalog_feed_url: "",
    catalog_feed_format: "",
    notes: "",
    agreed_terms: false,
  });

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.agreed_terms) return toast.error("Please confirm the information is accurate");
    setSubmitting(true);
    try {
      await submit({
        data: {
          ...form,
          years_in_business: form.years_in_business ? parseInt(form.years_in_business, 10) : null,
          // Public document upload is disabled; documents are requested privately after review.
          documents: [],
        },
      });
      setDone(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
      toast.success("Inquiry submitted");
    } catch (err: any) {
      toast.error(err?.message ?? "Could not submit");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <SiteLayout>
      <div className="container mx-auto max-w-4xl px-4 py-8 md:py-12">
        <div className="mb-6 rounded-2xl border border-border bg-gradient-to-br from-primary/10 via-card to-card p-6">
          <div className="flex items-start gap-3">
            <ShieldCheck className="h-7 w-7 shrink-0 text-primary" />
            <div>
              <h1 className="font-display text-2xl font-bold sm:text-3xl">
                Detailed parts supplier inquiry
              </h1>
              <p className="mt-1 max-w-2xl text-sm text-muted-foreground sm:text-base">
                For wholesale, retail, salvage, distributor and manufacturer suppliers in the
                Philippines and overseas. Tell us about your business. No confidential documents are
                collected here; submitting is not approval.
              </p>
              <p className="mt-2 text-xs text-muted-foreground">
                Just exploring partnership options?{" "}
                <Link to="/partners/parts" className="text-primary hover:underline">
                  Use the short interest form instead →
                </Link>
              </p>
            </div>
          </div>
        </div>

        {done ? (
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-6 text-center">
            <CheckCircle2 className="mx-auto mb-2 h-10 w-10 text-emerald-600" />
            <h2 className="text-lg font-semibold">Inquiry received</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              We will review it and may contact <span className="font-medium">{form.email}</span>.
              Submitting is not approval, and response times are not guaranteed during the pilot.
            </p>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="space-y-6">
            {/* Company */}
            <Section icon={Building2} title="Business details">
              <Grid>
                <Field label="Trading / brand name *">
                  <input required value={form.company_name} onChange={(e) => setForm({ ...form, company_name: e.target.value })} className={input} />
                </Field>
                <Field label="Legal registered name *">
                  <input required value={form.legal_business_name} onChange={(e) => setForm({ ...form, legal_business_name: e.target.value })} className={input} />
                </Field>
                <Field label="Tax ID (optional at this stage)">
                  <input value={form.tax_id} onChange={(e) => setForm({ ...form, tax_id: e.target.value })} className={input} />
                </Field>
                <Field label="Years in business">
                  <input type="number" min={0} value={form.years_in_business} onChange={(e) => setForm({ ...form, years_in_business: e.target.value })} className={input} />
                </Field>
                <Field label="Business type">
                  <select value={form.business_kind} onChange={(e) => setForm({ ...form, business_kind: e.target.value })} className={input}>
                    {[
                      "Retailer",
                      "Wholesaler / Distributor",
                      "Salvage yard / Parter-out",
                      "OEM dealer",
                      "Manufacturer",
                      "Online marketplace",
                      "Other",
                    ].map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </Field>
                <Field label="Website">
                  <input placeholder="https://" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} className={input} />
                </Field>
              </Grid>
            </Section>

            {/* Address */}
            <Section icon={Building2} title="Address & coverage">
              <Grid>
                <Field label="Street address *">
                  <input required value={form.business_address} onChange={(e) => setForm({ ...form, business_address: e.target.value })} className={input} />
                </Field>
                <Field label="City / Municipality *">
                  <input required value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className={input} />
                </Field>
                <Field label="Province / State *">
                  <input required value={form.province_state} onChange={(e) => setForm({ ...form, province_state: e.target.value })} className={input} />
                </Field>
                <Field label="Postal code">
                  <input value={form.postal_code} onChange={(e) => setForm({ ...form, postal_code: e.target.value })} className={input} />
                </Field>
                <Field label="Country">
                  <select value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} className={input}>
                    {["PH", "CN", "JP", "TW", "US", "SG", "MY", "TH", "ID", "VN", "KR", "AU", "Other"].map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </Field>
                <Field label="Warehouse / branch locations">
                  <input placeholder="Banawe, Cebu, Davao" value={form.warehouse_locations} onChange={(e) => setForm({ ...form, warehouse_locations: e.target.value })} className={input} />
                </Field>
              </Grid>
              <label className="mt-2 flex items-center gap-2 text-xs">
                <input type="checkbox" checked={form.ships_nationwide} onChange={(e) => setForm({ ...form, ships_nationwide: e.target.checked })} />
                We can arrange shipping to buyers in other provinces (terms to be confirmed)
              </label>
            </Section>

            {/* Contact */}
            <Section icon={Building2} title="Contact & partnership">
              <Grid>
                <Field label="Contact name *">
                  <input required value={form.contact_name} onChange={(e) => setForm({ ...form, contact_name: e.target.value })} className={input} />
                </Field>
                <Field label="Email *">
                  <input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={input} />
                </Field>
                <Field label="Phone *">
                  <input required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={input} />
                </Field>
                <Field label="Partnership interest *">
                  <select value={form.partnership_type} onChange={(e) => setForm({ ...form, partnership_type: e.target.value as any })} className={input}>
                    <option value="wholesale">Wholesale supply</option>
                    <option value="dropship">Dropship</option>
                    <option value="api">Catalog API</option>
                    <option value="affiliate">Affiliate placement</option>
                    <option value="sponsored">Sponsored placement / ads</option>
                    <option value="other">Other</option>
                  </select>
                </Field>
                <Field label="Payment terms offered">
                  <input placeholder="COD · 7 days · 30 days" value={form.payment_terms} onChange={(e) => setForm({ ...form, payment_terms: e.target.value })} className={input} />
                </Field>
                <Field label="Monthly parts volume">
                  <input placeholder="₱1M GMV / 500 SKUs" value={form.monthly_volume} onChange={(e) => setForm({ ...form, monthly_volume: e.target.value })} className={input} />
                </Field>
                <Field label="Brands carried">
                  <input placeholder="Toyota, Honda, Nissan…" value={form.brands_carried} onChange={(e) => setForm({ ...form, brands_carried: e.target.value })} className={input} />
                </Field>
                <Field label="Catalog feed URL (if any)">
                  <input placeholder="https://…" value={form.catalog_feed_url} onChange={(e) => setForm({ ...form, catalog_feed_url: e.target.value })} className={input} />
                </Field>
                <Field label="Catalog format">
                  <select value={form.catalog_feed_format} onChange={(e) => setForm({ ...form, catalog_feed_format: e.target.value })} className={input}>
                    <option value="">—</option>
                    {["CSV", "XLSX", "JSON", "XML", "API", "Other"].map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </Field>
              </Grid>
              <Field label="Notes for our team">
                <textarea rows={3} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className={input} />
              </Field>
            </Section>

            {/* Documents: public upload disabled */}
            <Section icon={FileText} title="Documents">
              <p className="rounded-md border border-amber-500/40 bg-amber-500/10 p-3 text-xs">
                Document upload is turned off on this public page. Please do not send IDs, permits or
                tax certificates here or by email. If your inquiry proceeds, 365 will request the
                documents below through a private channel.
              </p>
              <SupplierChecklist
                country={["PH", "CN", "JP", "TW", "US"].includes(form.country) ? form.country : "OTHER"}
                onCountryChange={(c) => setForm({ ...form, country: c === "OTHER" ? "Other" : c })}
              />
            </Section>

            {/* Terms + submit */}
            <div className="rounded-xl border border-border bg-card p-5">
              <label className="flex items-start gap-2 text-sm">
                <input
                  type="checkbox"
                  className="mt-1"
                  checked={form.agreed_terms}
                  onChange={(e) => setForm({ ...form, agreed_terms: e.target.checked })}
                />
                <span>
                  I confirm the information above is accurate and that I may be contacted about this
                  inquiry. I understand this is not an application approval or a supply agreement,
                  and any terms would be agreed separately in writing. Site{" "}
                  <Link to="/terms" className="text-primary hover:underline">
                    terms
                  </Link>{" "}
                  apply to use of this website.
                </span>
              </label>
              <div className="mt-3 flex items-center justify-end gap-2">
                <Button type="submit" disabled={submitting}>
                  {submitting ? "Submitting…" : "Submit inquiry"}
                </Button>
              </div>
            </div>
          </form>
        )}
      </div>
    </SiteLayout>
  );
}

const input =
  "w-full rounded-md border border-border bg-background px-2 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-primary";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-foreground/80">{label}</span>
      {children}
    </label>
  );
}

function Grid({ children }: { children: React.ReactNode }) {
  return <div className="grid gap-3 sm:grid-cols-2">{children}</div>;
}

function Section({
  icon: Icon,
  title,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <h2 className="mb-3 flex items-center gap-2 text-base font-semibold">
        <Icon className="h-4 w-4 text-primary" />
        {title}
      </h2>
      <div className="space-y-3">{children}</div>
    </div>
  );
}
