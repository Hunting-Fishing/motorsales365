# Parts launch pack — supplier-readiness pilot

**Status:** `internal-test` / preview only. Not published. Not production. Production
ordering is **not** approved.
**Controlled by:** [`../365_PLATFORM_PROGRAM_INDEX.md`](../365_PLATFORM_PROGRAM_INDEX.md) and
[`../365_PARTS_PARTNER_NETWORK_PLAN.md`](../365_PARTS_PARTNER_NETWORK_PLAN.md).
**Prepared:** 2026-12-30.

## 1. Audited starting state (2026-12-30)

Counts supplied by the owner's direct database audit on 2026-12-30. They are a
baseline to preserve, not targets.

| Record | Count | Notes |
|---|---|---|
| `parts_catalog` | 10 | Generic records; no manufacturer, MPN or source |
| `business_inventory_items` | 20 | Private; never exposed by this pilot |
| Stock locations | 3 | |
| `network_stock` public offers | 0 | |
| `parts_suppliers` | 52 | **Lead records only** — not approved partners |
| Supplier applications | 0 | |
| Approved applications | 0 | |
| `parts_orders` | 1 | |

Read-only cross-check from the sandbox (public key, existing RLS, 2026-12-30):
`parts_catalog` returned 10 rows visible to the public role, matching the audit.
`parts_suppliers`, `parts_supplier_applications`, `business_inventory_items` and
`parts_orders` returned 0 rows to the public role (expected — RLS hides them).
`network_stock` returned **HTTP 401 / permission denied (42501)** to the public
role on the standalone project — see blocker B-01.

No database rows or schema were changed by this work. The eight reference
products are a code seed module (`src/data/parts-reference-products.ts`), not
database inserts. Demo offers (`src/data/parts-supplier-demo.ts`) never enter
any table.

## 2. Implemented vs blocked

| Capability | State | Where |
|---|---|---|
| Parts divisions (Automotive, Motorcycle, Truck & Heavy, Tools) with original sourcing guides | Implemented (preview) | `/parts`, `src/data/parts-division-guides.ts` |
| Brand / manufacturer-part-number search | Implemented (reference seed + network read) | `/parts` |
| 8 reference-only product cards (no price/stock/ETA, no cart) | Implemented | `src/components/parts/reference-product-card.tsx` |
| Reference card → parts request with product identity prefilled | Implemented (sign-in required to post; nothing saved until submit) | `/wanted-parts/new?ref=…&title=…&keywords=…` |
| Multi-location offer comparison on approved `network_stock` | Implemented (UI + pure logic); **live data blocked by B-01** | `src/lib/parts-offers.ts`, `offer-comparison.tsx` |
| Synthetic supplier demo (noindex, no orders) | Implemented | `/parts/supplier-demo` |
| Supplier CSV template, field dictionary, requirements | Implemented | `/downloads/365-supplier-*.{csv,md}` |
| Supplier CSV import **preview** (browser-only, no writes) | Implemented | `/admin/parts/supplier-import` (admin only) |
| CSV import that saves drafts | **Blocked** — no existing secure draft-import path; requires schema + review | — |
| Country-specific supplier checklists (PH vs CN/JP/TW/US/other) | Implemented | `/partners/parts`, `/partners/parts/onboarding` |
| Public supplier document upload | **Disabled in UI**; storage policy still permits anonymous insert — B-02 | `supplier-docs` bucket |
| Stock reservations, payments, delivered-cost quotes | Not implemented in pilot (by design) | — |
| Removal of unverified claims (footer, Parts trust strip, fitment text) | Implemented | see §4 |

## 3. Blockers and critical gates

| ID | Gate | Owner | Notes |
|---|---|---|---|
| B-01 | `network_stock` not readable by the public role on the standalone project | Platform | Needs a reviewed `GRANT SELECT` decision on the view (and confirmation that the view exposes no cost/PII). UI already shows "could not be loaded — not out of stock". |
| B-02 | `supplier-docs` storage policy allows anonymous uploads | Platform/Security | Replace with authenticated, per-application private upload after review. UI upload removed meanwhile. |
| G-01 | Approved supplier account and written catalogue/image/feed rights | Parts owner | No supplier is approved; 52 leads are not partners. |
| G-02 | Feed validation and import review workflow | Parts owner | Preview exists; saving does not. |
| G-03 | Private document review process | Compliance | |
| G-04 | Stock freshness SLA per supplier and reservation concurrency | Engineering | Reservations must be atomic and expire. |
| G-05 | Shipping quote integration | Ops | Until then shipping/arrival = "quote required". |
| G-06 | Seller-of-record, payment collection, refund and payout structure | Legal/Finance | |
| G-07 | Philippine legal, tax and import review; entity structure | Legal | Wyoming LLC registration alone does not establish lawful operation in the Philippines. |

## 4. Claims removed or reworded

- Footer: "Registered in the Philippines · Metro Manila · DPA-compliant" → brand statement without registration/compliance claims. "All prices in ₱ PHP" → "unless a seller states otherwise".
- Parts trust strip: COD, GCash & Maya, ships nationwide, 7-day returns, verified partners → seller-set payment, shipping quote required, seller's own return terms, stock shown after 365 review, pilot.
- Fitment bar: "Guaranteed fitment via YMM" → filters narrow listings; compatibility must be confirmed.
- `/partners/parts` and onboarding: review SLAs (2–3 / 3–5 days), "verified supplier", dropship "we handle the buyer" → inquiry wording, no SLA, direct shipping marked proposed.
- External affiliate product grid no longer shown as "Trending parts from our partners"; moved to a collapsed, labelled section.

Remaining copy elsewhere (e.g. support pages mentioning DPA compliance) was not in scope and should be reviewed by legal.

See also: [supplier application checklist](./supplier-application-checklist.md),
[permissions and roles](./permissions-and-roles.md),
[smoke tests](./smoke-test-checklist.md), [staged rollout](./staged-rollout.md).
