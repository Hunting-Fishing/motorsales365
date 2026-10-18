# A11 feature catalogue route targets

Recorded18 October2026, Asia/Manila. Parent
`d5d48b46e36d98acbb1353d1a7ba4b5224a07fae`; containing subject
`Repair six feature catalogue destinations`, branch
`completion/365-seven-day-integration`, same
[draft PR68](https://github.com/Hunting-Fishing/motorsales365/pull/68).
LOCAL partial candidate, NOT PUBLISHED. Remote577c/main70ab892a/non-main base
unchanged; no attached worktrees, push/cancel/deploy or stopped diagnostic.
Original A11 requirement is unchanged: **Feature Open links include absent route targets.**
[Sixteen-item record](../365_A01_A16_COMPLETION_RECORD.md): fully closed0/16.

## Implemented boundary

ONLY six route initializer strings in `src/data/features-catalog.ts` change.
FeatureRow already uses f.route for its Open Link, New-tab anchor and screenshot
props; no component, destination page, guard, provider or writer is changed.

| Feature ID                | Old target               | Repaired target              |
| ------------------------- | ------------------------ | ---------------------------- |
| `automation`              | `/workspace/automations` | `/workspace/automation`      |
| `saved-searches`          | `/dashboard/saved`       | `/dashboard/searches`        |
| `purchase-orders`         | `/workspace/purchasing`  | `/workspace/purchase-orders` |
| `partner-qr-codes`        | `/promoter`              | `/dashboard/referral`        |
| `learning-cross-domain`   | `/flashcards`            | `/learn/flashcards`          |
| `learning-certifications` | `/flashcards`            | `/learn/flashcards`          |

The six vectors reach FIVE unique pages. Automation's actual page provides service
reminder rules; Saved searches provides account-bound saved searches/alert controls;
Purchase Orders lists supplier POs and links receiving detail; My referral renders
eligible existing account's code/QR and its explicit no-code gate; Flashcards keeps
existing published/staff/Coming Soon behavior. Merely repairing a URL does not
verify these data flows, eligibility, real roles, QR provisioning, actual reminders,
financial/stock outcomes, courses or certification. Learning-certifications stays
roadmap; no marketing/status/A15 count or duplicate-content correction is inferred.

Whole LF catalogue equals fixed parent after reversing ONLY six initializer
literals, verified independently and by root.121 objects/108 targets/13 route-less
entries and every ID/order/copy/status/PLAIN_LANGUAGE/other export remain unchanged.
All115 retained whole objects are LF-identical by duplicate-safe positional
comparison. Existing rm-loans duplicate at zero-based42/120 remains untouched.
Generated FileRoutesByFullPath declares386 paths; index trailing slash normalization
removes false absence classifications. The initial raw exact list22 was diagnostic,
NOT22 broken routes; normalized15 absent vectors become9, not browser404 proof.

## Remaining original A11 implementation gaps

| Feature ID           | Still unmatched target |
| -------------------- | ---------------------- |
| `hr-leave`           | `/workspace/hr`        |
| `compare-listings`   | `/compare`             |
| `safe-meet-spots`    | `/safe-meet`           |
| `tech-calendar`      | `/workspace/schedule`  |
| `ai-doc-check`       | `/lto-check`           |
| `sms-email-notify`   | `/dashboard/settings`  |
| `role-based-access`  | `/workspace/staff`     |
| `campaigns`          | `/workspace/marketing` |
| `referral-dashboard` | `/promoter/dashboard`  |

No substitute route was guessed. Source inspection showed:

- Shop Settings covers identity/rates/hours, not notification preferences or staff roles.
- Scheduling covers shifts/swaps; Appointments groups bookings by day, not technician/bay capacity.
- Document Check is country-law reference; AI OR/CR section requires an existing listing ID in its edit page.
- My referral provides scan/signup/QR information, not the advertised combined commission dashboard.
- Partner QR-ads tab links an admin-ad manager and is not the personal referral-code page.

The other gaps still need their actual intended workflow/destination implementation
or a source-established equivalent, not removal/disabled Open buttons/aliases to
generic landings. This slice does not accept any of these nine vectors.

## Exact local verification

- FIRST focused `npx vitest run src/components/features/feature-row.routes.test.tsx --maxWorkers=1`:
  **9/9**, one file2.56s/tests235ms, actual exit0, zero fail/skip/cancel.
  9=3plain+6parameterized vectors. Actual React/catalogue/FeatureRow and installed
  Accordion/Button/StatusBadge execute; router Link is an anchor mock and the ENTIRE
  FeatureScreenshot boundary is mocked, preventing capture-history/provider/SDK I/O.
  Six exact Open names/hrefs, New-tab href/target/rel, screenshot ID/route/label/null,
  retained row ID/copy/PLAIN_LANGUAGE/Copy-link presence, roadmap status, an actual
  route-less roadmap row and unchanged latest-screenshot pointer identity covered.
  No clipboard click/write, actual route import/transition, destination/Auth/role/
  tenant/QR eligibility/publish gate/provider/image/network/browser/device execution.
- FIRST selected parsed-YAML guard
  `Feature catalogue route targets stay mandatory and single-worker`:
  **1/1**,101.4049ms/subtest5.2361ms, actual exit0, zero fail/skip/cancel BEFORE9.
  Separate runs, NOT combined10 runtime acceptance. New unconditional2min/maxWorkers1
  step follows inventory names. Whole workflow outside4lines/guard outside47lines
  equals parent; all6jobs/25minunit+native/15minOCR/quarantine/manual/native/realOCR/
  noDocker retained. Own-head Linux/full-head/build/artifact/headroom not verified.
- FIRST installed ESLint, same config/rules, existing fatal-or-changed-line policy
  using working+staged HEAD diff: actual exit0, zero changed errors/warnings/fatal.
  All6 source/177 NEW test/47 guard lines included; exact result/path and full-new-
  test coverage assertions prevent zero-line fallbacks. Catalogue167 errors OUTSIDE
  changed lines remain. Not whole-file lint/format clean or parent-lint attribution.
- FIRST normal full `npx tsc --noEmit`: actual exit0, no diagnostics; original
  process fully awaited. CI/runtime/lint/type checks serialized through actual exits.
  No executable source/test behavior change after9; no runtime/lint/type/SQL alternative.
  Do NOT rerun unchanged9/newCI1 or historical cohorts as fresh evidence.

Pretrial unused screen import was removed; no assertion changed. Source2389CRLF pairs
were mechanically normalized to LF BEFORE runtime/lint, preserving entire LF text/
hash; this was not a failed-lint correction or a source-token behavior change.

## Preparation custody and remaining gates

Broad route-keyword reader clipped36942>1500tokens because hr matched throw;
ONE bounded declared-path extraction succeeded, alternative CONSUMED. Recurrence
stops that affected reader. Independent ID Map comparison returned false despite
whole-file equality; ONE diagnosis found existing duplicate rm-loans. ONE positional
comparison alternative succeeded, CONSUMED; false Map output is NOT accepted parity.
No source/test/runtime correction resulted. Neither consumed alternative creates
a new budget for any old stopped reader/action.

Board read FIRST; other current prefixes/preambles read SEPARATELY with strict
unique ordered markers/full actual metadata. New production/9assertions/CI/newdocs/
record review and LF custody are not whole historical authority, old aggregate/
ledger-tail/bulk/audit/padded-reader or whole-candidate PARTIAL acceptance closure.
Audit was NOT content-read/appended/reassigned; only whole-LF metadata identity.
Supabase skill preserves access/data boundaries; no new SDK feature/hosted query/
stopped changelog retry. OpenAI Docs search+actual fetch preceded existing-automation
snapshot; same automation/chat/cadence retained.

Published577c unit117292126712 terminal UNKNOWN: no push/cancel/elapsed-time inference/
unchanged CodeReview/status/log/CLI/dashboard/connector fallback. MyRequestsUI FIRST
71/72+failed isolated alternative and all older CodeReview/Auth-source/manual-label/
final-pin/hosting/recovery/A12policy/bulk/auditDIFF/twoA07reader/oldledger/wildcard/
Markdown stops/consumed alternatives remain; no unchanged owner ask/notice.
Unknown money/stock/Storage outcomes require durable reconciliation before retry.

No Auth/server/role/permission/writer/SQL/schema/grant/migration/generated/dependency/
Storage/hosted/Buddy/366 change or real private/customer/notification/money/stock action.
Applicable exact-candidate integration, real access/role/tenant/navigation/browser/
device/owner/release/live evidence remain unaccepted. A11 is PARTIAL, not fully
closed; fully closed0/16. Broader18+N1–N3 only concrete16 dependencies for this schedule.
Target22Oct2026 21:00Manila remains at risk, not a supported forecast.
Next independent A13: inspect actual expiry arithmetic/classification before repair.

## Whole-LF custody pins

Four changed files and twelve retained whole files below. Retained files equal
fixed parent LF text. This is metadata/correspondence, not whole application,
route-runtime, native authority, old audit review or release acceptance.

- `src/data/features-catalog.ts`: 87632 LF bytes; SHA256 `1fdbfa2caea86ab56c1adb1eb8fc02af667d98b0e6db635a1b0c07e98a72c665`.
- `src/components/features/feature-row.routes.test.tsx`: 7111 LF bytes; SHA256 `68926ec1531b8e03be5302c6d33e5c8b04e77503e7228da981d222cb81196ea0`.
- `.github/workflows/ci.yml`: 38366 LF bytes; SHA256 `3b9188f6b49bcb90d96e19111b4877c54294270ddcca69837c09628013e5e5e9`.
- `scripts/ci/native-commerce-ci.test.mjs`: 74866 LF bytes; SHA256 `7ef9eec8407492bafe0694b9c2fa204903c9a956c17da0c8fe36aefbe0b97253`.
- `src/components/features/feature-row.tsx`: 5230 LF bytes; SHA256 `76ecc7b5c26e714c7ac2579fa17438d6e15d09bc4196a8b04dc5edca5edf7fae`; whole parent LF unchanged.
- `src/components/ui/accordion.tsx`: 2000 LF bytes; SHA256 `495a09b5ec67a59964d823408eded08a0cad048f38e8d31e4b525482527c4210`; whole parent LF unchanged.
- `src/components/ui/button.tsx`: 1851 LF bytes; SHA256 `02f370077cf974d5cd85bc2f07473b33710fd7dffb406b6832954c7f2b24044f`; whole parent LF unchanged.
- `src/components/features/status-badge.tsx`: 756 LF bytes; SHA256 `95afc5d0dc2208c97bfbef6dbc2236b201f75371fe22f2a64513ae5a97904237`; whole parent LF unchanged.
- `src/routeTree.gen.ts`: 365771 LF bytes; SHA256 `c3a9a79530eed1a7e002b6dbf34bd62b374975219388bf2af5c1b2f652655cdc`; whole parent LF unchanged.
- `src/routes/_authenticated/workspace.automation.tsx`: 11937 LF bytes; SHA256 `acaa6fa4ec097f62300f84bb9a235723a657c72a9fa0810c5aed1ce6aa8d52f6`; whole parent LF unchanged.
- `src/routes/dashboard.searches.tsx`: 5813 LF bytes; SHA256 `05bef235a7d2ba967cb51ae6dfeeb21bc04c8920517cffaa89788fbb3c7a0979`; whole parent LF unchanged.
- `src/routes/_authenticated/workspace.purchase-orders.tsx`: 6240 LF bytes; SHA256 `e29519159ca5269a7bb23e56a286661336db26dc05218b6614e7c483231ec8bd`; whole parent LF unchanged.
- `src/routes/dashboard.referral.tsx`: 27047 LF bytes; SHA256 `35de0cbc0e7f3cf61d66c770838500802d44e19502765a413b6edaad62491641`; whole parent LF unchanged.
- `src/routes/learn.flashcards.tsx`: 4986 LF bytes; SHA256 `6addf142a9b1fb167642166ddfdd48ee0e534f32110214210181c3fedf0fe525`; whole parent LF unchanged.
- `src/routes/_authenticated/route.tsx`: 4213 LF bytes; SHA256 `535ab4c6cb0d043f692a930c5d47c7406d996e3892b304a71f8e00232b7012ca`; whole parent LF unchanged.
- `docs/evidence/UI_AUDIT_2026_10_18.md`: 21477 LF bytes; SHA256 `12a728f6c2f6695f62e42def914f2aded93ee03ef2a26505dab5fe9cfbe6c3c8`; whole parent LF unchanged.
