# Appointments client private lifetimes

19 October 2026, Asia/Manila. **A11 dependency: locally integrated/tested; NOT fully closed.**
Starting commit: `6f3014c508e3876a6a258aa605acfca87e9d6b95`.
Same `completion/365-seven-day-integration` checkout and attached draft PR68;
this record travels in the bounded implementation commit, NOT a separate planning PR.

## Requirement and acceptance boundary

Original A11 remains “Feature Open links include absent route targets.”
The existing `/workspace/appointments` day-list/editor is a concrete dependency
of that work, not the absent technician/bay allocation calendar or a substitute
for its allocation/conflict/reschedule/work-order-sync contract. No new route,
catalogue alias, disabled feature, policy or audit-ID remapping is introduced.
Fully closed remains **0/16**. The original sixteen-row record is not content-rereviewed,
rewritten or independently accepted by this slice; only its new introduction is added.

## Production behavior

- Existing Auth loading/signout/blank-account teardown keys the appointments reader
  by account. New `use-appointment-private-read.ts` uses resource/scope/useId keys
  and own-data account/resource/scope/rows envelopes, consumed AbortSignals,
  fresh-after-mount and exact whole QueryState/data/idle/noninvalidated witnesses.
  Inherited/pending/paused/error/refetch/invalidated private data cannot mount a
  ready editor. Source row checks copy selected own fields, IDs, containers,
  bounds and vehicle/customer binding; they are NOT complete schema validation.
- Existing list/read epochs retire day-list callbacks, private Customer/Vehicle
  links, toggle/open/close/refresh, customer choices and form drafts. A committed
  form frame/revision and vehicle read epoch fence captured field/select/submit
  handlers, including observed account A-B-A. No-op accepted edits still commit a
  new frame. A selected customer requires a current healthy vehicle read; genuinely
  empty vehicles still permit the original optional null vehicle.
- Associated useId field labels and an owned New appointment trigger preserve
  dialog focus return. A close ticket checks its account/read/frame, connected
  owned trigger and no intervening reopen before best-effort focus. This is
  source/jsdom evidence, NOT real keyboard/focus/assistive-technology acceptance.
- A synchronous form-local operation ticket is claimed before scheduling. It
  checks originating current read/frame before dispatch and cannot be cleared
  inside that Form. Read/frame retirement permanently fences old AND new submit
  callbacks; the UI shows reconciliation guidance rather than eternal Saving.
  Explicit mutation retry:false, local busy/uncertainty and late-feedback guards
  suppress duplicate dispatch/retired success/error/invalidation.
- A completed SDK write is not reclassified as unknown merely because toast
  publication throws. Current success closes then invalidates only the same-account
  appointments prefix, with post-toast/read guards. Accepted already-dispatched
  writes cannot be cancelled. Closing/remounting loses local tickets/latches:
  NOT durable/global idempotence, exactly-once, affected-row proof or permission
  to retry an unknown outcome. Check durable appointment history before retry.

## Retained contracts

The original three SELECT argument vectors remain, with ONLY consumed read
`.abortSignal(signal)` appended: appointments projection/order/limit500;
customers projection/last-name order/limit500 only while dialog open;
vehicles projection/exact customer filter/limit200 only with a selected customer.
No server writer, Auth wrapper, tenant predicate, permission or SDK policy is invented.

The create payload remains exactly customer_id, vehicle_id, date, duration,
status and notes. Existing customer-required/invalid-date checks, local date/time
construction, UTC date default,09:00,60,scheduled, optional null vehicle,
`Number(duration) || 60` and `notes.trim() || null` remain. No numeric clamp,
unit conversion, advisor/business parameter or new date/UUID rule is added.
Day grouping,24-hour historical cutoff, local day-key/midnight ordering,
row time/duration/notes/status, six status choices, two private link destinations
and route head/error/notfound contracts are retained per source review. The37
runtime cases cover selected grouping/links/defaults/DTO behavior, not runtime
head/error/notfound behavior or rendering all six statuses.
Parallel independent reads are NOT a transaction snapshot.

## Review and pretrial corrections

Root read the complete initial95-line helper/831-line route and every later changed
region; independent assertion review read the complete final37-case file before trial.
Four reviewed pretrial corrections addressed no-op edit frame retirement, optional
vehicle scheduling while lookup pending/error, owned dialog trigger/focus semantics,
and toast exceptions after completed SDK success. A further reviewed pretrial ticket
correction addressed a same-Form vehicle read change during a pending insert that
could otherwise leave a newer handler able to resubmit after the old handler retired.
The final appended regression covers that retirement before/after both late outcomes.
All corrections and assertion additions preceded the FIRST UI execution.

The original36-case test text is retained exactly after removing ONLY the appended
ticket case/separator (prior LF SHA256
`bd544ad7310873dc81cd98d78a20f562274eabbf0a7f6a36ae4feefde2a3fb74`).
Two earlier title-only clarifications preceded all trials and did not change bodies.
New source-only contract correspondence is separate from old compiled/pin/history
proofs; any representation-only comparison receipt is recorded below, not invented
as a runtime or native result.

Selected source correspondence initially returned PARTIAL (c704a6 actual1):
day-group token parity alone differed. ONE bounded diagnosis025aab found the
current group's token159 was only a Prettier trailing object comma at
`items: [] , } ;`. ONE reviewed exact-context alternative31a7db actual0 allowed
ONLY that comma omission,224→223tokens, and required all remaining223tokens
whole-equal. It rechecked all other selected contracts: three4→5-call read vectors
with only AbortSignal; six payload keys/whole tokens; six default initializers;
fmtDay/keyDay; Route.head; two row-link destinations/params; six status labels/values.
The source-comparison alternative is CONSUMED; recurrence STOP, no second
normalization/diagnosis. No source edits, runtime rerun or old compiled/history/
audit/pin takeover. This is selected source correspondence, not native acceptance.

## Exact new verification

| Check                        | Actual result and scope                                                                                                                     |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| FIRST focused UI             | 37/37, actual0, zero failed/pending, one file. Original80489 fully awaited; final62a91c. JSON start-to-last35.026661621s; file5.088661621s. |
| FIRST new parsed-YAML guard  | 1/1, actual0,04eafd;104.8067ms/sub6.5281ms. Separate from37 application tests.                                                              |
| FIRST installed ESLint       | Whole four files, actual0,6bf515;0errors/5 source any warnings, other three files0. NOT warning-free/pre-existing-only attribution.         |
| FIRST normal full TypeScript | `node node_modules/typescript/bin/tsc --noEmit`, actual0/no diagnostics; original7385 fully awaited through fe54eb.                         |

37 =22plain +15parameterized in five groups (3Auth +3malformed-resource
+4envelope-field +2late-lookup +3late-write outcomes).
The appended ONE plain ticket regression loops two independent synthetic fixtures;
those two outcomes are not two extra cases. No skipped assertions, deadline changes,
quarantine, runtime repair alternative or unchanged historical rerun.
Heavy validation was serialized through ACTUAL exits. Light Git/docs/metadata during
TypeScript is not full-pipeline/runtime-headroom proof.

Actual React/QueryClient/page/helper/installed controls run with synthetic
Auth/SDK/router/SiteLayout/Sonner boundaries. Coverage includes original query
vectors/options/envelopes, finite selected DTO/default examples, healthy-empty vs
error/loading, malformed/accessor/sparse/oversized containers, inherited cache,
observed A-B-A/remount/rootStrictMode, exact same-data QueryState replacement,
invalidated/paused reads, retired links/fields/selects/dialog callbacks, same-ID
vehicle choice, busy/uncertainty, late outcomes and post-toast retirement.
Mock forbidden Auth/Storage/RPC/realtime/fetch/extra-writer routes remain zero.
StrictMode does not assert exactly-once replay. The ticket regression replaces an
actual QueryState with same data; it is not a held second live SDK refetch.
Not exhaustive per-field/duplicate/numeric/date matrices, real middleware/Auth,
SDK/PostgREST/SQL/RLS/tenant/privacy, native authority, API, browser/device, affected
rows, durable recovery or deployed-live acceptance.

## CI and source custody

Only four workflow lines add the mandatory2-minute/maxWorkers1 appointment UI
step immediately AFTER equipment and BEFORE retail. Only54 guard lines add its
parsed-YAML invariant. Whole LF outside those exact additions equals baseline
(8e1c09); all six jobs, unit/native25-minute and realOCR15-minute budgets,
quarantine/native/manual cleanup and no-Docker restrictions remain.
This is not own-head Linux/full-pipeline/build or runtime-headroom evidence.

NEW slice LF metadata only (d8803d), NOT old17-pin or whole-candidate acceptance:

| Path                                                               | LF bytes | SHA256                                                           |
| ------------------------------------------------------------------ | -------: | ---------------------------------------------------------------- |
| src/hooks/use-appointment-private-read.ts                          |     2997 | 76d8eda209da9e44c732ebbd5e1dc1b4f0742c653ddc94d10b73eec7da6a11ea |
| src/routes/\_authenticated/workspace.appointments.tsx              |    28887 | 510312695c7fda4731ec136bd5f93dbf8959dc938cf80b032b68875b5185a93d |
| src/routes/\_authenticated/workspace.appointments.private.test.tsx |    49280 | ce0d83e3039e1870f7c560b9a41687017af406898a429d40b60fea59e3bb4947 |
| .github/workflows/ci.yml                                           |    41328 | fb4ba73eedbecbf07083a832ec96f11a54f4f16fb33189f7b45f44b475909a46 |
| scripts/ci/native-commerce-ci.test.mjs                             |   100143 | e7633804ead8f1e33377d54d6d632403a09ef1cc3e6fa67f9167df8afc04e8b9 |

## Final bounded custody receipt

NEW addition-only custody07ba0a actual0 removed only five3208-byte current
prefixes and the488-byte completion-record introduction to reconstruct the
immediate6f3014c baseline LF texts. This is whole-byte metadata equality, not
table content inspection, historical acceptance or old stopped-compound takeover.
Six new evidence links resolve. New five code/test/CI texts remain exactly the
trial-pinned texts after all checks (6effdc actual0). Six whole code/test/CI/new
evidence files pass formatting (c16d0c); staged diff486380 actual0 is clear.
Central histories/record were not whole-formatted. Twelve explicitly owned paths
are staged; no unrelated edit, branch/worktree/PR replacement, publication or deployment.

## Remaining actions and restrictions

Local existing-route integration/testing is not remote integration, independent
real-role/API/device verification, owner acceptance, main readiness or live closure.
No migration/grant/generated DB type/dependency/hosted/API/provider/Storage/Buddy/366
or real customer/notification/money/stock mutation; no route registration change.

A11 still needs its original actual destinations and full item-appropriate acceptance.
Six remaining source destinations, full comparison/detail/spec/trust-tier work,
equipment catalogue adoption, native privacy/policy, HR atomic approval/balance,
durable expiry delivery and representative browser/device/owner/release/live checks
remain open. No missing feature is disabled or smaller substitute called complete.

Published577c unit117292126712 remains terminal-UNKNOWN; NO PUSH/cancel/unchanged
CodeReview/status/log/CLI/dashboard/connector fallback. Old MyRequests UI runtime,
native Auth source, manual labels/final pin, hosting/recovery/A12 policy,
bulk/audit/ledger/wildcard/Markdown/compiled readers, old17-pin verification and
latest selected A11-row receipt stops/consumed alternatives remain unchanged.
No table/row/audit or stopped proof takeover. Unknown money/stock/Storage outcomes
require durable reconciliation before retry. Already-asked unchanged owner questions
are not repeated.22October2026,21:00Manila target remains AT RISK, not a forecast.
Same chat/checkout/branch/draft PR68/follow-up/cadence; disable only genuine16/16.
Broader365 and18+N1–N3 remain separate scope, only concrete sixteen-item dependencies
are scheduled here; no all365 completion or guaranteed continuous execution claim.
