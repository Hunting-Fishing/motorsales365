# Parts Operations private lifetimes and order-line binding

Recorded18October2026, Asia/Manila. Parent
`29cfd1326c8fa011de1ecec25a0e533767ba0ae4`; containing implementation subject
`Scope Parts Operations reads and order-line drafts`.
Same [draft PR68](https://github.com/Hunting-Fishing/motorsales365/pull/68).
Canonical Git origin, remote integration577c4610befe9246c1ccca0b2c8bfaf6042e2f97
and main70ab892a8b7c05eac288ea4a6cce7a002d316f00 freshly observed unchanged.
PR non-main base security/claim-revision-invalidation-model is retained, not
reconciled/promoted. LOCAL A03/A06 candidate: locally implemented/integrated and
synthetically tested, NOT published, isolated real-role/API/device verified,
owner accepted, main ready or deployed/live verified.

## Implemented boundary

The [route](../../src/routes/dashboard.business.$businessId.parts-operations.tsx)
uses existing Auth loading/sign-out teardown and an account+business keyed reader.
The key is parts-operations/account/business. The existing five server reads and
their DTO stay unchanged. Orders/returns/warranties/exceptions/locations must be
arrays with nonblank row IDs; each order must have an array of nonblank line IDs.
No malformed/failed response is fabricated as an empty healthy state.

Existing private-read settings consume AbortSignal, stale0/gc0/always refetch
on mount/no placeholder/retryfalse/structuralSharingfalse. Current-mount freshness
plus exact QueryState/data identity mask inherited/pending/error/invalidated/
refetching rows. An explicit useSyncExternalStore exact-state subscription
observes replacements even when data identity is unchanged. A committed
state/data/generation witness tears down old content and retained drafts.

The new [action hook](../../src/components/parts/use-operations-action-scope.ts)
adds per-instance alive/current-read and synchronous single-flight checks.
Four page transitions require the exact current row object and existing status
action policy. Old page actions, private links, retries and dialog open/close
callbacks retire on read/account/business/loading/sign-out/unmount changes,
including observed A-B-A.

All six dialogs are conditionally mounted with account/business/whole order or
location keys. Their fields/selectors/validation/submit/cancel/frame dismissals
and late success/error/refresh/close callbacks check the current instance/read.
Return/warranty/exception/installation line choices must belong to the current
order both on selection and submit; receive edits reject foreign line IDs.
Close/reopen and same-ID changed line snapshots destroy prior drafts.
Success still awaits the existing refresh callback before closing; reentrant
toast/callback retirement is checked. Page refresh invalidates existing
business-inventory/business and network-stock prefixes first, then the exact
current account/business operations key last so self-retirement does not skip
the first two. No invented account-first inventory key remains.

All TEN complete await-writer call/DTO blocks occur once and match the parent
after common-indent normalization: four transitions and six dialog writers.
Existing fractional/default/trim/conversion semantics are preserved; no new
return numeric bounds or atomic stock guarantee is claimed. Nine display/action
helpers are LF-identical. labelStatus body was manually identical, but its
comparison EOF representation differed; do NOT claim a tenth LF identity.

## Actual validation and review

Focused processes were serialized; no heavy check started before the preceding
actual process exit. FIRST page34/34 in1file4.17s/tests1.44s and FIRST dialog47/47
in1file4.52s/tests3.05s,0fail/skip/cancel. Six additional direct Return/Warranty
cases cover different observed order, same-ID replaced line snapshot and observed
A-B-A. Their FIRST selected run passed6/6 in3.04s/tests1.13s, with47 intentionally
filtered skips. These were coverage additions, not failed-test weakening.

FIRST full normal TypeScript failed one TS18048 at route169: optional
current?.state could equal an undefined readState before current.data access.
ONE diagnosis and reviewed explicit current && existence guard corrected it;
no type assertion or test weakening. The TYPE alternative is CONSUMED;
recurrence STOP pending genuinely changed cause/config/source/owner direction.
Changed-source FINAL focused run passed87/87 in2files8.25s/tests5.16s,
0fail/skip/cancel. The final87 cohort includes page34+dialog53 and is an actual
combined run, NOT counts added from old runs. Final full normal TypeScript
exits0/no diagnostics. No executable source/test changed afterward.

FIRST parsed-YAML new group1/1 in98.1065ms,subtest4.1728ms. Old groups were not
rerun. First five-file ESLint exits0,0errors/70 route any warnings. After the
one-line type correction, final same five-file lint again exits0,0errors/70
warnings; helper/tests/guard have none. This is NOT warning-free or an assertion
that all warnings pre-existed. No runtime/test/SQL/lint alternative was consumed.

Source/helper/CI and complete page34/dialog53 assertion reviews were independently
clear, including the one-line type guard. Ten DTO common-indent comparisons,
nine helper LF matches and manual labelStatus read were completed. The comparison
reader initially failed PowerShell variable-colon parsing before execution;
ONE braced-label correction succeeded, READER alternative CONSUMED. Root's
removal of an invented inventory invalidator initially hit an atomic stale-wrap
anchor refusal; ONE observed wrapped-anchor correction succeeded, SOURCE-EDIT
alternative CONSUMED. Recurrence stops each affected action; these are not new
budgets for old stopped bulk/audit/manual readers or final-pin edits.

The mandatory unconditional two-minute single-worker synthetic CI step follows
the existing notification step and includes both new test files. Dollar-containing
route paths are quoted. Six jobs,25min unit/native and15min OCR budgets, normal
timeouts/quarantine, native and real OCR gates are retained. No own-head Linux/
full-head runtime/memory headroom, build/artifact or deployment acceptance follows.

Final thirteen-file Prettier and staged diff checks are clear. Independent
source/helper/test/CI review plus all seven NEW document deltas are complete,
with no actionable blocker. Six source pins and two unchanged dependencies
match. All five central documents retain their complete parent contents apart
from the labeled Prior header; the audit retains its table/history/all16 IDs
and fix order, adding only the new continuation. Twelve relative evidence links
resolve. This does not resume or close any earlier stopped review.

## Source custody, LF bytes and SHA256

- Helper585B: `ba2f07cdb3b06f9ce3241926d871406592be6648ede6c068e4bfb8a7132e5169`.
- Route67773B: `fb218e8b3cb437f4ee67b2bc2a9906f70f802e70f53406d9628ae4b2cffd8b16`.
- [Page test](../../src/routes/dashboard.business.$businessId.parts-operations.private-lifetimes.test.tsx)25589B:
  `63197c2d16cda2f52cae19f78a02a074e115f721de91c6f8c2fafd6e936aef6c`.
- [Final dialog53 test](../../src/routes/dashboard.business.$businessId.parts-operations.dialog-lifetimes.test.tsx)28222B:
  `22548ff55ce45e4aa06f90b79a6ff0add435fe5756f17787f3a87c6da5283fae`.
  No first47-version hash was captured; do not invent one.
- [Workflow](../../.github/workflows/ci.yml)33954B:
  `e1a7ea3488240a493c6d00c3f330a336e2d7352fc2c1fee500d1e4c43f049e8b`.
- [Parsed guard](../../scripts/ci/native-commerce-ci.test.mjs)34795B:
  `01772f3f1520856c6ef2c0a3e76d10226e1432308f37a81f4f7eb842a28b57e8`.

Unchanged server27001LF B/SHA256
`ab13e2fa5581038f57c0935fda65f58c7203f1c5b3bf273e50e6fd6cdcb6b576`;
unchanged private helper1561LF B/SHA256
`bcc80b210a7e5932cf577613c3d245f468f41f87b9bfc3d1195b288365a399f6`.
No server/Auth/role/RLS/permission/writer/financial/stock/SQL/migration/grant/
generated/dependency/Storage/hosted/Buddy/366 mutation, real private/customer API
request or financial/stock action. Existing member+approved-associate server
read and manager-specific location writer policy remain; no owner/admin fallback.

## Acceptance and stopped actions retained

This proves client lifecycle/order-line binding under synthetic transports,
not real Auth freshness/least privilege/tenant authority, full Radix/device
accessibility, database cancellation/rollback, global writer serialization,
durable reconciliation/idempotency or complete recovery. gc0 config is not active
global cache erasure. Unknown financial/stock/Storage outcomes require durable
reconciliation before any actual retry; generic UI advice is not retry authority.

All16 original audit IDs/fix order and18+N1–N3/47/12/5/2 remain. Next independent
source lane is A05 site-header account-bound businesses/setup callbacks.
A02 reliable delivery and A10 error coverage remain open, and A12 policy remains
stopped. Prior05069 bulk/eae635 audit-DIFF review stops remain PARTIAL; this new
bounded review does not close them.

Published577c unit117292126712 terminal state remains UNKNOWN: NO PUSH/cancel/
elapsed-time inference/unchanged diagnostic discovery/status/log/CLI/dashboard/
connector fallback. CodeReview/Auth-source/manual-label/final-pin/hosting/recovery/
wildcard/Markdown stops and all consumed alternatives remain; no repeated unchanged
owner ask/notice.22October2026 21:00Manila remains at risk, no supported full-scope
forecast or silent scope cut. Native authority/whole recovery/compatible atomic
stock/hosting/API/device/owner/main/live gates and missed Day2 milestones remain.
