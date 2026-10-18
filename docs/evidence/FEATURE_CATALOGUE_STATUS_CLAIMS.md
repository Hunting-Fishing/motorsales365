# A15 catalogue status counts and planned CRM claims

Recorded18 October2026, Asia/Manila. Parent:
`deb1c219264ec5e0c3294f8918e181cb5638d797`.
Containing subject: `Correct catalogue counts and planned CRM claims`.
Branch `completion/365-seven-day-integration`, same
[draft PR68](https://github.com/Hunting-Fishing/motorsales365/pull/68).
LOCAL PARTIAL candidate, NOT published/main-ready/deployed/live accepted.
Fresh remote heads/attachment evidence is separate from the recorded unreconciled
non-main PR base; no fresh PR-base/CI-log acceptance is claimed. A final new-prefix
wording correction makes that distinction explicit; no production change.

## Requirement and decision

Original A15 remains: “Feature count includes Beta/New as live, duplicate
capability entries inflate counts, and cross-shop CRM is simultaneously Live
and Roadmap/Coming soon.” Original sixteen IDs/requirements/fix order retained.

Initial source121 records/120 exact IDs:94Live+9Beta+4New+14Roadmap.
The former107 live pill counted all non-roadmap entries. Two rm-loans entries
share one ID, module, roadmap status and loan-prequalification capability.
New helper keeps the first object/reference/order for each exact ID, returns a
new array, does not mutate the catalogue, and counts only each stated status.
Page counts, filters, module rows and roadmap cards use that same array.
No trimming/case folding/name-based heuristic or automatic status reconciliation.

After the source-supported CRM correction, current raw121 status counts are
93Live+9Beta+4New+15Roadmap. The repeated roadmap ID is displayed/counts once:
**93 labelled Live /9 labelled Beta /4 labelled New /14 labelled Roadmap**,
sum120. These are exact-ID catalogue labels, NOT unique-capability or verified
release-availability claims. The page explicitly distinguishes Beta/New from Live.
First rm-loans copy stays; later duplicate copy remains in raw source, not another
visible card. Every unique feature ID, relative order and route remains unchanged.

The owner answered the status-evidence question: “please inspect furthur to see
which is correct. And adjust as needed to complete to production”. This is new
source-inspection/adjustment direction, NOT restoration of stopped external access
or waiver of privacy/release gates. No repeated status choice was requested.

## CRM source findings, not hosted acceptance

- `customer-detail.functions.ts` reads caller-bound native shop_manager customers,
  vehicles and work orders for the selected customer. This is shop-scoped Customer360,
  not a unified any-partner profile/quotes/notes reader.
- `customer-vehicle-activity.functions.ts` calls three narrowly scoped activity RPCs.
  Its retained SQL explicitly says OFFLINE CANDIDATE, uses invoker/RLS context and
  customer/shop/vehicle binding. This is not live full cross-shop acceptance.
- `vehicle-history.functions.ts` private history requires the vehicle owner.
  Public history uses a published owner-bound ride or public passport plus an
  opted-in event, with a fixed summary projection excluding receipts, prices,
  names, account IDs and metadata. It is not the full advertised partner CRM.
- August consent SQL contains customer identity, revocable business consent and
  history primitives. Its business history branch requires membership in the
  event's own business and consent to that same business, not an arbitrary next
  partner shop receiving every origin's profile, prior quotes and notes.
- October receipt SQL also contains narrower REAL source functionality: active
  owner-approved vehicle/shop links and opted-in receipt sharing to linked shops,
  with owner sharing/revocation controls. Do not describe this as “no sharing exists”.
- Exact production-src search for `set_customer_business_consent`,
  `customer_business_consents` and `customer_accounts`, excluding generated/types/tests,
  found only the security table-name inventory. This bounded search is not proof
  that no external caller exists or a hosted schema is absent.
- Franchise includes_shared_crm is tier/package metadata and admin configuration;
  its boolean/seed marketing copy does not demonstrate an integrated CRM reader,
  consent lifecycle, native least-privilege acceptance or deployed functionality.

Thus the FULL CRM promise is accurately planned, not delivered/Live. ONLY
shared-crm changes status Live→Roadmap. Its catalogue copy/plain-language/module
intro/related tier copy explain the planned full workflow and narrower existing
flows. BenefitsGrid and FAQ say planned/not yet; a true includes_shared_crm tier
cell says Planned instead of an availability check, false X remains. Franchise
page/head copy and explicit package disclaimer are consistent; dynamic tier
descriptions/booleans remain untouched and do not grant access.

This is a claim correction, NOT a disabled feature, CRM implementation or full
production completion. Full consent/revocation/recipient-purpose minimization,
fresh role/tenant authority, cross-shop integration and native/API/privacy/recovery
acceptance remain project work. Do not invent them or broaden permissions.
Full CRM delivery is not added as an unrelated blanket prerequisite for A15's
presentation/identity acceptance.

## Exact local validation

1. FIRST selected parsed-YAML guard1/1, actual0, zero fail/skip/cancel,
   165.6401ms/sub2.4377ms, BEFORE runtime. Separate from runtime, not16 combined.
   Unconditional2min/maxWorkers1 step follows Listing expiry in the existing job.
   Whole workflow outside4 and guard outside46 added lines equal parent. All6jobs,
   budgets/quarantine/native/manual/realOCR/noDocker restrictions preserved.
2. FIRST focused15/15, one file6.28s/tests3.50s, actual0/zero fail-skip-cancel.
   After the formatting correction below, FINAL changed-source15/15, same file,
   5.36s/tests3.29s, actual0/zero fail-skip-cancel. Same15 distinct cases, not30.
   No source/test behavior edit after FINAL15.
3. FIRST nine-file installed ESLint, SAME rules/config and existing fatal-or-changed-
   line policy, found6 changed Prettier errors. ONE observed repo-printWidth100
   formatting correction; SAME files/policy then actual0:
   features16/helper20/catalogue11/franchise8/benefits2/FAQ2/tier2/ALL450test/
   guard46 changed lines covered, exact paths/no zero-fallback. Changed errors,
   warnings and fatal0. Outside errors181/warnings4 remain (features13/3,
   catalogue166/0, franchise0/1, tier2/0); not whole-file clean or parent attribution.
4. FIRST normal full `npx tsc --noEmit`, actual0/no diagnostics. Original session50331
   fully awaited, no cancellation/rerun/cause/headroom inference.
5. Heavy guard/runtime/lint/final-runtime/TypeScript validation serialized through
   ACTUAL process exits. No own-head Linux/build/full-head runtime/CI-log/device/
   release/live acceptance follows. Do not rerun unchanged FINAL15/newCI1/old cohorts.

15 cases =11 plain+4 parameterized:4 plain helper+4 exact-status pure vectors,
4 actual feature-page instances,3 actual franchise component instances.
Actual helper/catalogue/page/ModuleSection/FeatureRow/StatusBadge/installed UI run.
Router registration/Link/useLoaderData are synthetic; entire screenshot-server and
screenshot-component boundaries are mocked, ComparisonTable is unrelated mock.
Every case asserts zero screenshot-server invocation; no loader/provider/SDK/Auth
runs. Inert IntersectionObserver is restored; no geometry or real browser proof.
Tests cover first-ID references/order/frozen input/nonmutation/empty/exact IDs,
status buckets/global pills, exact status badges/filtering, search/module-union/
clear/reset/empty, both CRM claims now Roadmap, first loan copy, retained navigation/
screenshot props, planned benefit/actual FAQ open/tier true Planned vs false X.
Copy-link is queried, not activated. Franchise tests are THREE pieces, not full
franchise.index page/head/loader, consent-sharing workflow or package activation.

## Custody, stops and remaining scope

New production/test/CI and new documentation/record deltas are independently
reviewed within this bounded candidate. Whole-route outside seven count/filter/
qualification spans equals parent; catalogue outside two selected feature objects,
module intro and plain-language property equals parent LF. All121 IDs/order/
108route targets/13routeless, other120 statuses and other119 whole feature objects
are retained. Franchise changes stay within selected copy/CRM true-cell spans.
These source proofs do not close stopped compiled-output or older bulk reviews.

Lint-format alternative is CONSUMED. Separate whole-compiled-output comparison
failed on franchise representation; ONE alternative failed at tested compiled
parity BEFORE producing markup proof. STOP this affected comparison; owner notified
once. No exact whole-compiled/static-markup equivalence was accepted; no third
comparison, corrected retry, reassignment or new budget. Final changed-source15
is independent runtime evidence, not resumption/closure of that stopped proof.

A15 evidence reader alternative CONSUMED: declared intro edit changed198→201 lines;
guard refused before content; ONE observed201-line alternative completed.
Recurrence STOP; no older reader or compiled-output proof is closed.

New preparation alternatives consumed: source-review JSON reporting-name fix;
catalogue literal-only comparison accounted for the observed plain-language
property newline using ONE property-aware alternative; author's mixed-format
display used ONE explicit-string alternative. All succeeded. Optional guessed
features.test.tsx read returned no content/exit1 and was retired with no retry,
owner help or schedule impact. Mechanical LF normalization preserved whole LF
text before runtime; selected source formatting did not change permissions/DTOs.

A15 remains PARTIAL: exact-ID dedup is not canonical capability dedup.
Observed distinct-ID candidates still need source/provenance reconciliation:
slug-history/slug-redirects; inquiry-lifecycle/network-inquiries;
rm-auctions/rm-live-auctions; rm-vhistory/rm-vehicle-history.
No title heuristic, guessed alias, renamed ID or silent feature deletion accepted.
Next inspect these actual capability definitions before bounded canonical mapping;
continue independent A14 if a genuinely needed identity decision blocks that work.

**Fully closed0/16.** Relevant exact-candidate integration, browser/representative
device and owner/release/live acceptance remain unaccepted. This does not complete
all365. Broader18+N1–N3 remain scope, schedule only concrete16dependencies.
22Oct2026 21:00Manila target remains at risk, not a supported forecast.

Board read FIRST. Other4 current prefixes/preambles read separately with strict
unique ordered markers/full actual metadata; no old aggregate/audit reader resumed.
OpenAI Docs official search+actual fetch preceded initial automation snapshot.
Supabase skill privacy guidance used for existing source review, no hosted query,
new SDK feature, stopped changelog retry or permission/schema change.
Memory hits unrelated Unity only, no relevant memory used; AGENTS inventory no hits.
Audit untouched/not content-read/reassigned/reaccepted; whole LF identity only.
Old bulk/auditDIFF/twoA07reader/aggregate/ledger-tail/whole-candidate PARTIAL reviews
remain open. ALL older stops/consumed alternatives persist, no unchanged notices.
Published577c unit117292126712 terminal UNKNOWN: NO PUSH/cancel/elapsed-time
inference/unchanged CodeReview/status/log/CLI/dashboard/connector fallback.
MyRequests FIRST71/72 plus failed isolated alternative remains STOPPED.
Unknown money/stock/Storage outcomes require DURABLE reconciliation before retry.
No backend/Auth/role/RLS/permission/writer/SQL/schema/grant/migration/generated/
dependency/Storage/hosted/Buddy/366 or real private/customer/notification/money/
stock action. Same follow-up/chat/cadence; disable ONLY genuine16/16.

## Whole LF pins

Hashes are custody evidence, not whole SQL/source review or hosted correspondence.
Retained files are whole LF identical to parent; source findings above use bounded
selected source, not blanket acceptance of those entire migrations.

- src/routes/features.tsx: 18087 LF bytes, SHA256 `51a965e6f6db25044a8bebb0a8a7931cf6906f121fb4dc49142697d8d1b77cf7`.
- src/lib/feature-catalogue-summary.ts: 685 LF bytes, SHA256 `9f219ee095075b5f0fe5b2848dffb4b44da250ffee1b33174617a692a77e618a`.
- src/data/features-catalog.ts: 87823 LF bytes, SHA256 `7f77b29a8fc545d9113eae75f8f46a9cf4ede5da72a810d9412e98c6a5185763`.
- src/routes/franchise.index.tsx: 7637 LF bytes, SHA256 `8c7790ce42fce09a1bf9c5ce93a5dd19ce29e41698284d5de3dd108109568bab`.
- src/components/franchise/benefits-grid.tsx: 1396 LF bytes, SHA256 `75f80445505fd3a94e333d01e8c83c30dfa71d8aaf74ecc0794d8d788a645f9c`.
- src/components/franchise/franchise-faq.tsx: 2394 LF bytes, SHA256 `cdeb917844b4648c07a1f9fd1940d12bef3b0a9a4a4e2396907d07cb1022c0fd`.
- src/components/franchise/tier-compare-table.tsx: 2734 LF bytes, SHA256 `014c3df286f0fd5564b4f61774c4de4d893cbb8ee1901f3db9d8b05b5ac0e138`.
- src/routes/features.catalogue-status.test.tsx: 19978 LF bytes, SHA256 `4f76cf3d221f26b6a2dce198279d6ed2ea7ce3dd9b6c88881bcd89e1641ecf7c`.
- .github/workflows/ci.yml: 38753 LF bytes, SHA256 `8464509e3d18e80ab2ce13e2fd713eb8261261b3aac3848e7fef024257bd6b75`.
- scripts/ci/native-commerce-ci.test.mjs: 78672 LF bytes, SHA256 `d106e1aaf866e4bc22c0347d0d24130234369c536e4baa16f069c545e32e051f`.
- src/components/features/module-section.tsx: 1899 LF bytes, SHA256 `55843c3aa4a26624fa2a2d80c0a2cff92cd47025cd2d2e1d1e00e0002558dbca` (retained).
- src/components/features/feature-row.tsx: 5230 LF bytes, SHA256 `76ecc7b5c26e714c7ac2579fa17438d6e15d09bc4196a8b04dc5edca5edf7fae` (retained).
- src/components/features/status-badge.tsx: 756 LF bytes, SHA256 `95afc5d0dc2208c97bfbef6dbc2236b201f75371fe22f2a64513ae5a97904237` (retained).
- src/lib/customer-detail.functions.ts: 4434 LF bytes, SHA256 `480cf4b508bbfdca106b79faa9db905309c18720ea02b25cf4a6a25ebd8c8dec` (retained).
- src/lib/customer-vehicle-activity.functions.ts: 2173 LF bytes, SHA256 `cc2d8d59d05ee70ffcb0f543d9ab9b7ed7720d00d8b8a0efe419603cbbb088b5` (retained).
- src/lib/vehicle-history.functions.ts: 3736 LF bytes, SHA256 `4d176515fdbaff641d913a96aa15e1e6efc718872f37cbab6558569cfa17c049` (retained).
- src/lib/franchise.functions.ts: 36831 LF bytes, SHA256 `81e78f3057ed3b6a1c6f980d44b746981d781e0c6d2660b2d42220fa3bde8435` (retained).
- supabase/migrations/20260831114500_associate_privacy_customer_vehicle_ledger.sql: 24293 LF bytes, SHA256 `da2965899dfd286fec0bf4560872aaa313f407c1b1cb39e1585c2cd7f09efe1d` (retained).
- supabase/migrations/20261014043336_vehicle_receipts_shared_history.sql: 44529 LF bytes, SHA256 `73de34ce2f20b6fb0b2bb9b343fd48cbed7e09091e0000f931fc7aa51637d21d` (retained).
- supabase/migrations/20261014194659_customer_vehicle_activity_readers.sql: 8738 LF bytes, SHA256 `e6359571027741ea6402e2b6adda868c952e0d4776995b443400a8b3c34404b8` (retained).
- docs/evidence/UI_AUDIT_2026_10_18.md: 21477 LF bytes, SHA256 `12a728f6c2f6695f62e42def914f2aded93ee03ef2a26505dab5fe9cfbe6c3c8` (retained).
