import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Handshake, CheckCircle2, Globe2, Boxes, Zap, ShieldCheck, FileText } from "lucide-react";
import { SiteLayout } from "@/components/site-layout";
import { Button } from "@/components/ui/button";
import { submitPartnerApplication } from "@/lib/partner-applications.functions";

const TITLE = "365 Associate Network for Parts Suppliers — Sell on 365 MotorSales";
const DESCRIPTION =
  "Parts stores, distributors, wholesalers, salvage yards, and online suppliers: connect inventory and supply repair shops through the 365 MotorSales Associate Network.";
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
      "Publish a verified storefront and place opted-in inventory in front of shops and buyers. Outbound sales can use tracked affiliate links.",
  },
  {
    key: "api",
    icon: Zap,
    title: "Inventory and catalog connection",
    blurb:
      "Start with Shop Manager, a catalog feed, or an API. Approved stock can show real availability and listed pricing by location.",
  },
  {
    key: "wholesale",
    icon: Boxes,
    title: "Wholesale network supply",
    blurb:
      "Become a source for independent repair shops and future 365 outlets, including OEM and hard-to-find parts requests.",
  },
  {
    key: "dropship",
    icon: ShieldCheck,
    title: "Dropship fulfilment",
    blurb:
      "Apply to fulfill orders directly from your store or warehouse. Commercial terms, shipping and returns are agreed before activation.",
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
                Connect your store, warehouse, or catalog to repair shops and buyers across the
                Philippines. Start with network inventory, a verified storefront, parts-wanted
                requests, affiliate traffic, wholesale supply, or dropship fulfilment.
              </p>
            </div>
          </div>
        </div>

        {/* Onboarding CTA */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/30 bg-primary/5 p-4">
          <div className="flex items-start gap-2">
            <FileText className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
            <div>
              <p className="text-sm font-semibold">Ready to be a verified Associate supplier?</p>
              <p className="text-xs text-muted-foreground">
                Philippine businesses can proceed to full onboarding. International suppliers should register interest below for country-specific document review.
              </p>
            </div>
          </div>
          <Link
            to="/partners/parts/onboarding"
            className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            Start onboarding →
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

        <section className="mb-6 rounded-xl border border-border bg-card p-5 space-y-3">
          <h2 className="text-lg font-semibold">National and international supplier program</h2>
          <p className="text-sm text-muted-foreground">We welcome automotive, motorcycle, commercial truck, tools and workshop equipment suppliers in the Philippines, China, Japan and Taiwan. Applications are subject to verification and commercial approval.</p>
          <h3 className="text-sm font-semibold">How the proposed network works</h3>
          <p className="text-sm">One catalog product can have multiple independent supplier offers. Buyers will be able to compare eligible offers by price, available stock, dispatch location, delivery cost and estimated arrival. Suppliers retain control of their own inventory and pricing. CRM inventory, CSV feeds and API connections are subject to integration review.</p>
          <h3 className="text-sm font-semibold">Prepare for partnership review</h3>
          <ul className="list-disc pl-5 text-sm space-y-1">
            <li>Company registration, tax details and authorized business representative.</li>
            <li>Warehouse and branch addresses, product categories, brands and distribution rights.</li>
            <li>Sample catalog with manufacturer part numbers, fitment, stock, prices and currency.</li>
            <li>Online resale and catalog-content permissions, minimum orders, dispatch and return terms.</li>
            <li>For international suppliers: export capability, shipping terms, origin and customs documentation.</li>
          </ul>
          <p className="text-xs text-muted-foreground">Registration is an expression of interest, not an approved seller account. Live ordering, delivery estimates and cross-border fulfillment depend on verified integrations and approved agreements. Do not submit confidential documents in the notes field.</p>
        </section>

        {/* Form */}
        {done ? (
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-6 text-center">
            <CheckCircle2 className="mx-auto mb-2 h-10 w-10 text-emerald-600" />
            <h2 className="text-lg font-semibold">Application received</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Thanks for your interest. Our team will review your application
              and contact you at <span className="font-medium">{form.email}</span>.
            </p>
          </div>
        ) : (
          <form
            onSubmit={onSubmit}
            className="rounded-xl border border-border bg-card p-5 space-y-3"
          >
            <h2 className="text-base font-semibold">Register your interest</h2>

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
                  {["PH", "JP", "US", "SG", "MY", "TH", "ID", "VN", "AU", "CN", "TW", "Other"].map((c) => (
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

            <Field label="Notes (product categories, warehouse cities, catalog feed, shipping and resale terms)">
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
                {submitting ? "Submitting…" : "Submit application"}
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
