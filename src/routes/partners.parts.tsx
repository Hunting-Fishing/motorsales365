import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Handshake, CheckCircle2, Globe2, Boxes, Zap, ShieldCheck, FileText } from "lucide-react";
import { SiteLayout } from "@/components/site-layout";
import { Button } from "@/components/ui/button";
import { submitPartnerApplication } from "@/lib/partner-applications.functions";
import { SupplierChecklist } from "@/components/parts/supplier-checklist";

const TITLE = "365 Associate Network for Parts Suppliers — Sell on 365 MotorSales";
const DESCRIPTION =
  "Parts stores, distributors and manufacturers in the Philippines, China, Japan, Taiwan, the US and elsewhere: register interest in the 365 MotorSales parts sourcing pilot.";
const URL = "https://www.365motorsales.com/partners/parts";

export const Route = createFileRoute("/partners/parts")({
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
  component: PartnersPartsPage,
});

const PARTNERSHIPS = [
  {
    key: "affiliate",
    icon: Globe2,
    title: "Network + affiliate placement",
    blurb:
      "After review, a storefront and opted-in inventory can be shown to shops and buyers. Outbound sales can use tracked affiliate links where agreed.",
  },
  {
    key: "api",
    icon: Zap,
    title: "Inventory and catalog connection",
    blurb:
      "Start with Shop Manager, a CSV file or a feed. Stock appears only after the feed is validated and sharing is approved, with each location's own price.",
  },
  {
    key: "wholesale",
    icon: Boxes,
    title: "Wholesale network supply",
    blurb:
      "Respond to parts requests from independent repair shops, including OEM and hard-to-find parts.",
  },
  {
    key: "dropship",
    icon: ShieldCheck,
    title: "Direct shipping (proposed)",
    blurb:
      "Proposed model only. Seller, importer, payment, shipping and returns roles must be agreed in writing before any direct-ship sales.",
  },
];

function PartnersPartsPage() {
  const submit = useServerFn(submitPartnerApplication);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [form, setForm] = useState({
    company_name: "",
    contact_name: "",
    email: "",
    phone: "",
    website: "",
    country: "PH",
    business_kind: "Retailer",
    partnership_type: "affiliate" as "affiliate" | "api" | "wholesale" | "dropship" | "sponsored" | "other",
    monthly_volume: "",
    brands_carried: "",
    notes: "",
  });

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.company_name.trim() || !form.contact_name.trim() || !form.email.trim()) {
      toast.error("Company, contact, and email are required");
      return;
    }
    setSubmitting(true);
    try {
      await submit({ data: form });
      setDone(true);
      toast.success("Application received — we'll be in touch shortly.");
    } catch (err: any) {
      toast.error(err?.message ?? "Could not submit");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <SiteLayout>
      <div className="container mx-auto max-w-5xl px-4 py-8 md:py-12">
        {/* Hero */}
        <div className="mb-6 rounded-2xl border border-border bg-gradient-to-br from-primary/10 via-card to-card p-6 md:p-8">
          <div className="flex items-start gap-3">
            <Handshake className="h-7 w-7 shrink-0 text-primary" />
            <div>
              <h1 className="font-display text-2xl font-bold sm:text-3xl">
                Supply the 365 Associate Network
              </h1>
              <p className="mt-1 max-w-2xl text-sm text-muted-foreground sm:text-base">
                Register interest in the parts sourcing pilot for buyers in the Philippines. Suppliers
                in the Philippines, China, Japan, Taiwan, the United States and elsewhere are welcome
                to inquire. Approval is not automatic and is reviewed case by case.
              </p>
            </div>
          </div>
        </div>

        {/* Onboarding CTA */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/30 bg-primary/5 p-4">
          <div className="flex items-start gap-2">
            <FileText className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
            <div>
              <p className="text-sm font-semibold">Want to give more detail?</p>
              <p className="text-xs text-muted-foreground">
                The detailed supplier inquiry collects locations, catalogue format and terms. It does
                not ask for confidential documents — those are requested privately after review.
              </p>
            </div>
          </div>
          <Link
            to="/partners/parts/onboarding"
            className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            Detailed inquiry →
          </Link>
        </div>

        {/* Partnership types */}
        <div className="mb-6 grid gap-3 sm:grid-cols-2">
          {PARTNERSHIPS.map((p) => (
            <div key={p.key} className="rounded-xl border border-border bg-card p-4">
              <div className="mb-1 flex items-center gap-2">
                <p.icon className="h-4 w-4 text-primary" />
                <h2 className="text-sm font-semibold">{p.title}</h2>
              </div>
              <p className="text-xs text-muted-foreground">{p.blurb}</p>
            </div>
          ))}
        </div>

        <div className="mb-6">
          <SupplierChecklist />
        </div>

        {/* Form */}
        {done ? (
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-6 text-center">
            <CheckCircle2 className="mx-auto mb-2 h-10 w-10 text-emerald-600" />
            <h2 className="text-lg font-semibold">Inquiry received</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Thanks for your interest. We will review your inquiry and may contact you at{" "}
              <span className="font-medium">{form.email}</span>. Submitting is not approval, and
              response times are not guaranteed during the pilot.
            </p>
          </div>
        ) : (
          <form
            onSubmit={onSubmit}
            className="rounded-xl border border-border bg-card p-5 space-y-3"
          >
            <h2 className="text-base font-semibold">Register your interest</h2>
            <p className="text-xs text-muted-foreground">No documents needed at this step.</p>

            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Company name *">
                <input
                  required
                  value={form.company_name}
                  onChange={(e) => setForm({ ...form, company_name: e.target.value })}
                  className={input}
                />
              </Field>
              <Field label="Contact name *">
                <input
                  required
                  value={form.contact_name}
                  onChange={(e) => setForm({ ...form, contact_name: e.target.value })}
                  className={input}
                />
              </Field>
              <Field label="Email *">
                <input
                  required
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className={input}
                />
              </Field>
              <Field label="Phone">
                <input
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className={input}
                />
              </Field>
              <Field label="Website">
                <input
                  placeholder="https://"
                  value={form.website}
                  onChange={(e) => setForm({ ...form, website: e.target.value })}
                  className={input}
                />
              </Field>
              <Field label="Country">
                <select
                  value={form.country}
                  onChange={(e) => setForm({ ...form, country: e.target.value })}
                  className={input}
                >
                  {["PH", "CN", "JP", "TW", "US", "SG", "MY", "TH", "ID", "VN", "KR", "AU", "Other"].map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </Field>
              <Field label="Business type">
                <select
                  value={form.business_kind}
                  onChange={(e) => setForm({ ...form, business_kind: e.target.value })}
                  className={input}
                >
                  {[
                    "Retailer",
                    "Wholesaler / Distributor",
                    "Salvage yard / Parts-out",
                    "OEM dealer",
                    "Manufacturer",
                    "Online marketplace",
                    "Other",
                  ].map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </Field>
              <Field label="Partnership interest">
                <select
                  value={form.partnership_type}
                  onChange={(e) => setForm({ ...form, partnership_type: e.target.value as any })}
                  className={input}
                >
                  <option value="affiliate">Affiliate placement</option>
                  <option value="api">Catalog API</option>
                  <option value="wholesale">Wholesale supply</option>
                  <option value="dropship">Dropship</option>
                  <option value="sponsored">Sponsored placement / ads</option>
                  <option value="other">Other</option>
                </select>
              </Field>
              <Field label="Monthly parts volume (approx.)">
                <input
                  placeholder="e.g. 500 SKUs / ₱1M GMV"
                  value={form.monthly_volume}
                  onChange={(e) => setForm({ ...form, monthly_volume: e.target.value })}
                  className={input}
                />
              </Field>
              <Field label="Brands carried">
                <input
                  placeholder="Toyota, Honda, Nissan…"
                  value={form.brands_carried}
                  onChange={(e) => setForm({ ...form, brands_carried: e.target.value })}
                  className={input}
                />
              </Field>
            </div>

            <Field label="Notes (catalog feed format, regions served, anything else)">
              <textarea
                rows={3}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                className={input}
              />
            </Field>

            <div className="flex items-center justify-between gap-2 pt-1">
              <p className="text-xs text-muted-foreground">
                By applying, you agree to be contacted about your application.
              </p>
              <Button type="submit" disabled={submitting}>
                {submitting ? "Submitting…" : "Submit inquiry"}
              </Button>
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
