# A11 HR balances and certificates: client private lifetimes

18 October 2026, Asia/Manila. Parent
`a7710744f677150d7f91fbf2c5bc77df7ffae861`, existing
`completion/365-seven-day-integration`, same draft PR68. Local candidate only;
not published, independently native/API/device verified, owner accepted or live.
Original A11 remains **PARTIAL; fully closed 0/16**. This is a concrete privacy
dependency of the existing HR destination, not a replacement for its functions or
the eight other absent destinations.

## Implementation

Both existing standalone pages and the actual HR hub now use the existing Auth
context to tear down during loading, sign-out or a blank account. Each account
has a separately keyed reader. The new shared `use-hr-private-read` hook uses an
account/resource/reader query key and an own-account envelope containing the
three original reads. All database reads consume one AbortSignal per aggregate.
The original table/projection/order/limit vectors remain; any selected source
error rejects the aggregate instead of accepting partial healthy-looking data.
This grouping is parallel SELECT composition, **not a transaction snapshot**.

Fresh-after-mount and exact whole QueryState/data/idle/noninvalidated witnesses
gate the private form. A new state epoch retires old drafts and captured callbacks,
including identical-data state replacement. Pending, paused, inherited, failed and
invalidated reads cannot supply a ready form. Read-only refresh is bound to the
originating exact idle state. Existing scoped realtime invalidates only its owned
read; the realtime helper itself is unchanged. Zero retention is configuration,
not global cache purging; abort is not DB or write cancellation.

Both forms guard captured fields, selects, dialog state and writer dispatch with
the originating form/read lifetime. A synchronous shared busy ref covers each
form's three writers. A synchronous uncertainty ref blocks redispatch after an
unconfirmed result; explicit mutation `retry:false` prevents inherited automatic
retries. Late feedback, close/reset and invalidation are current-read checked,
including after external success toasts. Certificate deletion rechecks exact row
identity and current/busy/uncertain state after external confirmation. Current
staff/type choices are checked at selection and submission. These are client
intent bindings, **not native membership or role authority**.

Original leave-type/balance/certificate/type payloads, defaults and numeric/null
conversions remain. Balance adjustments still compute an absolute value from the
displayed row; `Use 8h` only increases `used_hours`, not a transactional balance
deduction. Existing certificate date parsing, floor arithmetic, 30-day counters
and badges remain, including invalid-date quirks. Badges are not durable expiry
notifications. No getUser wrapper, new role policy, SQL, schema, grants, migrations,
generated DB types, dependency, hosted, Storage, Buddy or 366 change.

The latches are **form-local**, not durable/global idempotency. Refetch or remount
can discard them. Already-dispatched writes cannot be cancelled. Read refresh is
not durable outcome reconciliation or permission to retry an unknown write.
Approval/balance atomicity and affected-row evidence remain open.

## Source review

Complete new production review is clear within the client-only limits above.
FIRST actual-token comparisons against the exact parent retain six chains per
page (three reads and three writers), omitting only the new read abortSignal calls
for correspondence. Both default objects per page are retained. Balance retains
nine Number argument vectors. Certificates retain one payload initializer, one
Number vector and four expiry contracts: daysUntil, expiringSoon, expired and
the row status calculation. This is not printer/compiled output equivalence or
closure of any older stopped review.

## Verification

FIRST focused balance/changed-HR run passed **73/73 in two files**, actual exit 0,
zero failed/pending. JSON start-to-last-result 27.556990967s; summed per-file test
intervals 22.424558s. These are 49 new balance cases plus the changed 24-case HR
fixture, not an unchanged historical rerun. New49 = 14 plain plus 35 parameterized
across 12 groups: 25 read/lifetime/error and 24 writer/DTO/StrictMode cases.
Complete independent assertion review is clear; original HR24 positive contracts
remain with necessary grouped-key/loading-copy changes and two added scoped-key
assertions. No production or tested balance/HR fixture behavior changed after
this passing run; the then-unexecuted certificate cohort was completed separately.

Actual React, QueryClient, shared/private-read helpers and balance content run with
synthetic Auth/SDK/realtime/UI boundaries. Exact three read vectors/shared signal,
envelope/current-state masking, inherited/paused/error/refetch/ABA states, captured
fields/selects/dialog/writer callbacks, all three writer DTOs, Number/default
semantics, synchronous busy and settled uncertainty are covered. Six late writer
outcomes assert the one already-dispatched write, not cancellation or durable
reconciliation. Two post-toast retirement cases and observed root StrictMode are
covered; this is not real transport or once-only mount proof. The HR integration
fixture retains actual hub/standalone content and installed Tabs/Dialog/Select,
with synthetic boundaries; no role/RLS/browser/device or expiry delivery proof.

FIRST separate certificate run passed **43/43 in one file**, actual exit 0,
zero failed/pending. JSON start-to-last-result 23.357919434s; file test interval
7.042919434s. New43 = 19 plain plus 24 parameterized across seven groups
(4 + 3 + 3 + 3 + 2 + 3 + 6). No production/test behavior changed after this run.
These and the earlier73 are separate runs, **not a combined116 runtime result**.

Certificate cases cover exact read vectors/shared signal/private options, generic
source errors and read rejection, genuine empty versus inherited rows, account
ABA/loading/sign-out, malformed account/current-row caches, invalidated-idle and
same-data draft retirement, synthetic paused state, full certificate/default-null
payloads, selected certificate-type payload fields, current choices, original
delete filter/declined confirmation, account/state reentry during confirmation,
shared synchronous busy, all three explicit retry overrides and error latches,
six late provider outcomes after A→B, captured input/frame/save, retired realtime
and native-Date floor expiry categories. Fixtures record calls, not actual SQL.
Captured stale Select callbacks, mutation A→B→A, unmount, post-toast and root
StrictMode are not directly asserted by this certificate file; production checks
are source-reviewed. It is not SDK/RLS, persistence, browser, Radix or delivery
proof. Complete independent assertion review is clear.

FIRST normal full seven-file installed ESLint exited 0: **0 errors / 47 warnings**,
all no-explicit-any (balance22/certificates25; other five files zero). This is not
warning-free or a parent-only warning attribution. No rules or ignores changed.
FIRST normal full `tsc --noEmit` exited 0, no diagnostics; original session86176
was fully awaited through actual exit (final chunk bf3c3d), not rerun or cancelled.
Runtime, lint and TypeScript heavy checks were serialized through actual exits.
No runtime/lint/TypeScript/SQL failure or correction alternative was consumed.

FIRST separate parsed-YAML CI group passed **1/1**, actual exit 0,
92.3844ms total / 4.1405ms subtest, before runtime. New unconditional two-minute
single-worker HR balances/certificates step follows leave-request privacy.
All six jobs, budgets, quarantine, native/manual, real OCR and no-Docker rules
remain. This guard is not combined runtime acceptance or own-head Linux proof.

## Fail-fast and acceptance boundaries

One reviewed pretrial certificate correction is consumed: all three explicit
no-retry settings plus current-read staff/type choice checks, retaining optional
empty staff as null and the exact DTOs/expiry calculations. No failed runtime
repair is implied.

One reviewed pretrial test-type correction is consumed: installed ByRoleOptions
does not accept `exact`; remove only five unsupported role-query properties,
retaining the same string accessible names and every assertion. The supported
getByText exact option remains. One title-only correction removes an uninvoked
captured-Select coverage claim. These are before the first certificate trial,
not a failed TypeScript or runtime repair; captured certificate Select retirement
and post-toast retirement remain source-reviewed rather than directly asserted.

New resolved preparation alternatives are consumed: the test author's absent
shorthand agent target used one parent-forward to the observed exact agents;
the main selected-record reader refused an incorrect padded-header assumption,
then one metadata diagnosis and a bounded 1–50 plus single-A11-row alternative
completed; the production reviewer resolved one ambiguous `a771` reference with
the observed exact commit; its stale line guard refused before content after the
declared formatter, then one final-metadata/bounded read completed. Recurrence
stops the affected actions. No owner help or schedule impact from these resolved
preparations, no new budget for older stopped actions.

One reviewed documentation wording correction is consumed: the after73 no-change
claim is scoped to production and the tested balance/HR files, not the certificate
test then still being authored. No executable/assertion or runtime change.

The prior documentation-history compound STOP and failed sole alternative remain
open. No third comparison, diagnosis, reassignment, fallback, original-cell/pin/
owned-file or compiled takeover was attempted. This new-content review is not
whole-history/integrated custody acceptance. The pending owner question is not
approval; no repeated unchanged request.

Published `577c4610befe9246c1ccca0b2c8bfaf6042e2f97` unit
`117292126712` terminal state remains UNKNOWN. No push, cancellation, deployment,
unchanged diagnostics or alternate connector/CLI/dashboard route. My Requests,
native/manual, Auth-source, hosting/recovery, A12 policy, bulk/audit/ledger and
compiled-output stops and consumed alternatives remain as recorded on the board.
The audit file is untouched and not content-read or reaccepted in this slice.

## Remaining A11 acceptance

Eight other actual destinations remain absent. HR still needs approved native
tenant/privacy/policy checks, atomic approval/balance semantics and durable expiry
delivery, exact-candidate browser/representative-device and appropriate owner/
release/live acceptance. This slice closes no original audit item. All sixteen
IDs, meanings, requirements and fix order remain. Broader eighteen workflows and
N1–N3 remain project scope, but this schedule uses them only as concrete A01–A16
dependencies. The 22 October 2026 21:00 Manila target remains **at risk**, not a
supported forecast or all-365 completion claim.

## Current LF metadata

Individual current source/test/CI metadata only, not the stopped compound's
whole-history, original-cell, retained-file or integrated custody acceptance.

| File                                                                          | LF bytes | SHA256                                                             |
| ----------------------------------------------------------------------------- | -------: | ------------------------------------------------------------------ |
| `src/hooks/use-hr-private-read.ts`                                            |     2801 | `9ab79bbc2a6706f115176e5a6cdaaa7aa9b11c774d24178a2b2a6d77529b427a` |
| `src/routes/_authenticated/workspace.leave.tsx`                               |    22552 | `267207de4cd29a248763f4efaf24bf78e54aeffbf14202b36a4eb0b3f3df1de0` |
| `src/routes/_authenticated/workspace.certificates.tsx`                        |    21580 | `4890dc8b2edbdcd4bee94863adb8ae289f3eaa1416e9a8f6db4a7823348ffa66` |
| `src/routes/_authenticated/workspace.leave.private-lifetimes.test.tsx`        |    41484 | `896683895880f0325494a97f8b35addc05dd2b367ada85f7196fc540830eca41` |
| `src/routes/_authenticated/workspace.certificates.private-lifetimes.test.tsx` |    30016 | `8b2c3b105146e645ce84a9b39f9d21fd214b6eb5654f69219dd3af76dd2f4129` |
| `src/routes/_authenticated/workspace.hr.integration.test.tsx`                 |    27920 | `ccf0ebc3d86f4fff051ab3c33d5875b01d06b14068b063a1aa53340f4d5a6f4d` |
| `scripts/ci/native-commerce-ci.test.mjs`                                      |    88367 | `02b2fdeee01b85316ec231d0afaebabc1c4ea98254ee2d9073a2696f0331d4a7` |
| `.github/workflows/ci.yml`                                                    |    39897 | `681d2ce2eabf49a203c34c127a72bf0abfcd60740297957fc570ffe0b4ac89b8` |
