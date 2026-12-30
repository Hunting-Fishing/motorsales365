# Global parts supplier pilot — implementation and release record
Prepared 2026-12-30 for Hunting-Fishing/motorsales365, PR #81.

## Scope and status
This is a source-code pilot, not a production-commerce approval. GitHub is the source of truth; development and release use ChatGPT and the owner's Antigravity environment. Do not use the former app-builder connection for builds, previews, edits or deployment.

The work extends `feature/parts-distributor-readiness` from `6bea1a52b836b9d829a3ba97542b2220aa900d3e`. The inspected main baseline is `bf5928910df09a6158a6b9386b7bccd84190a5c9`. Existing platform/Parts program controls remain applicable. A branch commit, source test or country option does not authorize transactions.

## What is implemented
| Area | Implemented behavior | Boundary |
|---|---|---|
| Parts hub | Automotive, motorcycle, truck and tools; search eight researched manufacturer/part-number references; original sourcing guides | References are not stock, supplier partnerships or fitment claims. No photos or bulk catalog were copied. |
| Product request | Copy a product/destination request brief; link to existing vehicle-wanted or contact form | No new automatic request submission; no claim that the brief was saved. |
| Supplier candidates | Read the existing public `network_stock` service; exact manufacturer and MPN matching; group only confirmed unit/pack/condition identities | First 100 search candidates only. Not a global lowest-price query. No private inventory table access. |
| Comparison | Currency-separated item price, approximate consented-location distance, quote-scoped delivered total and arrival sorting | Unknown metadata stays unknown. Dispatch is not arrival; no currency conversion, booking or checkout. |
| Demonstration | Four fictional warehouses for one DEMO part; quantity and sorting controls | Collapsed by default; all values synthetic; no supplier records, inventory writes or purchase actions. |
| CSV preflight | Browser-only parsing, 29-column template, row-level validation/quarantine and safe report download | No database import or activation. File is not uploaded. Server duplicate detection and import approval remain unimplemented. |
| Supplier inquiry | Shared international form, registration country distinct from dispatch locations and destinations; existing submission service | No commercial agreement accepted; no confidential documents uploaded. Submission service/RLS/abuse controls still need staging validation. |
| Recruitment | Global supplier copy and downloadable sample/rights checklist | No commission, exclusivity, sales-volume or delivery commitments. |
| Claims cleanup | Removed blanket Philippines-registration, all-PHP, guaranteed-service claims from changed footer/trust strip/hub surfaces | Other website/legal pages were not comprehensively audited. No compliance certification is implied. |

Routes: `/parts`, `/parts#supplier-demo`, `/parts#supplier-csv`, `/partners/parts`, `/partners/parts/onboarding`. Existing category, external-retailer, guided-finder, used-parts, network-stock and wanted links remain. No new generated route-tree entry is required. The nested supplier route now renders an Outlet for onboarding.

## Last database audit, not a new count from this release
The previous connected read-only audit recorded: 10 active generic catalog entries, 20 inventory rows, 3 inventory locations, 0 publicly visible network offers, 52 supplier lead records, 0 supplier applications, 0 approved applications and 1 parts-order record. The identity and business meaning of that order were not established. None of these rows is changed by this release. Leads must never be described as signed suppliers. The eight reference cards are static frontend source data and are not added to these counts.

## Evidence from local checks
Executed with Node 22.16.0 and available TypeScript:
- `bash scripts/test-parts-readiness.sh`: strict compilation of the pure logic/data modules followed by 28 native Node tests; 28 passed, 0 failed.
- `node scripts/check-parts-syntax.cjs`: eight changed TSX files transpiled with zero syntax diagnostics.

The tests cover identity grouping, separate locations/currencies, missing currency/origin/MOQ/pack, unknown versus zero distances/fees, antimeridian/hemisphere distance, quote expiry/quantity/destination, stock freshness, CSV quoting/BOM/limits/duplicates, invalid values/URLs, spreadsheet formula injection, rights quarantine and Antarctica review.

A scoped GitHub Actions workflow also runs these focused checks on relevant pull-request changes. It installs only TypeScript 5.8.3 in a temporary directory; it does not install the complete application or use production secrets. Its result must be inspected separately from local results.

NOT executed: full repository dependency install, whole-application TypeScript check, production build, React/browser interaction tests, authenticated end-to-end submission, carrier API booking, database authorization/concurrency tests, payment/refund tests, deployment or post-deployment smoke tests. The local environment could not fetch the complete repository/dependencies. A successful transpile is not a full application type check. This release must remain under review until these checks pass in the approved environment.

## International data and trade-route model
All 249 ISO country/territory codes can express sourcing interest; the UI names all seven continents. Africa, Asia, Europe, North America, South America and Oceania are expansion scope, not active shipping promises. Antarctica is specialist quotation-only scope. `APPROVED_TRADE_LANES` is intentionally empty. This array is a future integration contract, not a replacement for backend checkout enforcement.

Keep these separate: platform brand; contracting legal entity; supplier legal entity; inventory owner; dispatch warehouse; seller of record; consignee; exporter/importer; manufacturer country of origin; destination; buyer type (B2B/B2C). A Wyoming LLC address is not presumed to be a warehouse. A website country selector does not settle operating, tax or import obligations.

A future activation record must bind exact origin/destination, categories, condition/hazmat constraints, seller entity, supplier/resale/data rights, supported settlement currency, tax/customs and restricted-party review, carrier service, payment/refund responsibility, returns destination and approval expiry. Enforce it server-side for search offers, quote generation and order acceptance. No default worldwide allowlist; denied/expired/unknown routes fail closed. Antarctic shipping additionally needs specialist operator/destination authorization.

## Material engineering blockers
1. **Public offer projection:** the inspected `network_stock` contract lacks dependable currency, dispatch country, pack quantity and minimum order fields. The new adapter leaves them unconfirmed; it must not assume PHP, PH, pack 1 or MOQ 1. Add reviewed tenant-safe projection/schema changes, migrations and tests before comparable live offers are published. `stock_verified_at`, not row `updated_at`, must govern freshness. Server-side exact-product query and pagination are needed for large catalogs.
2. **Catalog import:** create an authenticated draft batch, canonical-identity mapping, evidence references, duplicate checks and quarantine/review workflow. Validate on the server, enforce organization/location ownership and private wholesale tiers. Never trust client supplier IDs, prices or rights declarations. No arbitrary feed-URL fetching; SSRF protections are required for future connectors. Preview is not approval.
3. **Inventory and own websites:** implement shared atomic reservations, idempotent channel orders/webhooks, expiry/cancellation/reconciliation and stock-conflict tests. No separate editable copy of inventory for each seller website. Existing CRM screens alone do not prove synchronization.
4. **Fulfillment and payments:** quote per seller/location and cart quantity, include currency/tax/duties/fees, split shipments, expiry and serviceability. Handle failed pickup, tracking/POD, cancellation, return, refund and settlement. Confirm seller/importer roles before collecting money. No carrier/account credentials are included here.
5. **Authorization and privacy:** independently verify RLS, supplier application anti-abuse/rate limiting, input sanitation and authenticated admin access. Confidential document intake remains disabled in the changed UI until private storage, access grants, retention and review are tested. Existing backend upload endpoints/storage policies are not certified by this frontend change.
6. **Global experience:** current new text is English. Full localization, address/postal formats, duty/VAT/sales-tax calculations, region-specific consumer rules and regional catalog/fitment licensing are not implemented by this pilot. Country-code validation is not legal or sanctions clearance.

## Antigravity release checklist
Use the existing repository and approved build/deployment pipeline; do not create a replacement website.

```sh
git fetch origin
git switch feature/parts-distributor-readiness
git pull --ff-only origin feature/parts-distributor-readiness
bash scripts/test-parts-readiness.sh
node scripts/check-parts-syntax.cjs
# Then run the repository's lockfile-consistent dependency installation,
# whole-app type checks, existing regression tests and production build.
# The focused script creates .parts-test-build; do not commit that generated directory.
```

Review the entire PR against current main before merging. Do not replace existing lockfiles or environment secrets. In staging, verify:
- `/parts` renders eight references, search/category filters work, and no reference can be purchased.
- Demo stays explicitly fictional and never posts an order. Unknown shipping cannot win delivered-price sorting; changing quantity invalidates the sample freight quote.
- Denying location permission leaves distance unknown; clearing location removes it. No coordinates are sent to the stock search.
- Successful-empty public stock and failed stock reads show different messages. Same MPN from different manufacturers/packs/conditions is not silently merged.
- Valid, stale, denied-rights, duplicate and malformed CSVs produce the expected findings; network inspection shows no file upload. Downloads exist and formula-like exports are escaped.
- Both supplier paths render the correct page, not duplicate parent/child forms. PH/US/JP/TW and another region show the appropriate checklist. No file-upload/ID/tax-certificate collection is enabled.
- Use approved synthetic fixtures/staging for inquiry success/failure; do not spam production suppliers or create fake approved accounts.
- Existing used-parts/external listings/guided finder/navigation/account pages retain behavior. Check desktop/mobile, keyboard labels and contrast.
- No global shipping, registered-Philippines or guaranteed-fitment claim has been introduced elsewhere.

Only after full build and staging approval, release through the existing production pipeline and record deployed commit, hostname, timestamp and observed smoke-test results. A merged PR is not proof of deployment. Revert this feature commit if regression occurs; the release requires no database rollback because it makes no schema/data changes.

## Owner information needed before applications
Privately complete exact Wyoming LLC legal name, status/formation evidence, business address versus dispatch locations, authorized signatory/contact, relevant tax/resale credentials and payment entity. Do not place EINs, IDs, banking details or signatures in the public repo. Supplier acceptance and counsel/accountant review determine which activities/territories are permitted. Philippine corporation formation is not assumed to be universally mandatory or unnecessary.

Philippine foreign-company rules require activity-specific review: Revised Corporation Code, sections 140–142, official text https://elibrary.judiciary.gov.ph/thebookshelf/showdocs/2/86463 . This checklist is not a legal opinion or authorization to trade.

## Commercial release recommendation
Demonstrate the tested sourcing pilot, then request one authorized 25–100-product sample from one anchor supplier, for one dispatch location and one destination. Get written online resale/data/image permissions before publishing saleable offers. An honest small catalog plus validated supplier workflow is preferable to 10,000 unauthorized or fictional stock records.
