# Leave-request private read and callback lifetimes

18 October 2026, Asia/Manila. Parent `c12e0dbc5710d262eab4a0ab43aa38b1b8298fc5`.
Subject: `Isolate leave requests by account and current read`.
Same completion/365-seven-day-integration and draft PR68; LOCAL, not published.
Original A11: Feature Open links include absent route targets.
This is a security dependency of the actual HR destination, not a replacement
requirement or full A11/HR completion. **Fully closed0/16.**

## Implementation

Only production workspace.leave-requests.tsx changes. Both the standalone page
and hub use the same existing-Auth loading/sign-out/blank-ID boundary. A keyed
account reader owns a four-part shop-manager/leave_requests/account/reader key.
A per-reader useId separates remounts/observers; it is not native identity.

The three original SELECTs, profile role read and has_role fallback consume the
same query AbortSignal. The existing getUser is not abortable by that signal;
its result must match the expected account before role reads or first writes.
Errors and non-array top-level collections reject rather than become healthy
empty. A partial row/container/account check also masks malformed injected cache
data; this is not a complete row/date/numeric schema or tenant authority.

Existing privateReadOptions require fresh after-mount reads, stale0/gc0,
alwaysMount/noPlaceholder/retryfalse/structuralSharingfalse. Full QueryState
subscription plus exact state/data/idle/noninvalidated and live-instance witnesses
mask pending/paused/refetch/error/invalidated data. Every new state epoch replaces
the form, retiring local request/review drafts. The render-local epoch counter
is React bookkeeping, not a native or committed transaction identifier.
gc0 is configured retention, not proven global erasure; client abort is not
database cancellation. Focus/reconnect behavior remains, so background fresh
reads can retire a draft or in-flight form.

Captured submit/review/field/select/cancel/dialog-frame callbacks check the
originating current read. A shared synchronous busy ref prevents overlapping
local form intents before mutation scheduling. Exact pending-row membership,
original self-review and canApprove checks remain; no role/module policy invented.
An uncertainty ref latches before React state after current errors so a captured
pre-error callback cannot redispatch. Busy/uncertainty are FORM-local only:
refresh/remount can discard them. They do not implement durable operation IDs,
global locking or authorization to retry unknown outcomes.

Before the first write, existing getUser must still match the captured account
and read. Review rechecks after request UPDATE and balance lookup before any
further old-scope write. Late completion/error/feedback/invalidation is fenced.
Success rechecks after the external toast as well. Realtime uses the existing
scoped hook with a stable account/reader scope and exact current-key invalidation,
cancelRefetch:false; retired instances cannot invalidate a later account.

Already-dispatched writes cannot be undone. Approval STILL updates request,
then separately reads/updates balance; stopping after the first update can leave
a partial outcome. The retained balance lookup/final update do not inspect their
provider errors/affected-row counts. No atomic/exactly-once decrement claim.
Current uncertainty copy directs history/balance reconciliation; a read-only
refresh does not grant permission to repeat an unknown write.

## Retained source contracts

Independent complete640-line production review is clear for the bounded client
scope. All29 retained SDK method/argument vectors and all3 insert/update DTO
argument token streams match parent after skipping only source trivia; literals,
operators and property order remain. All5 Number conversions, original
owner/admin/manager role normalization, strict has_role(true) fallback and
self-review comparison remain. New signals/guards/error-container behavior and
current pending-row requirement are intentional additions.

One NEW comparison-only alternative is CONSUMED: printer-vector comparison first
returned FALSE at inline-versus-multiline review UPDATE layout; one diagnosis and
one actual-token/trivia-only representation alternative passed. The first FALSE
is not accepted parity. This selected-source check is not compiled/whole-DOM/
whole-history proof and does not close any older stopped comparison.

## Exact local verification

- FIRST parsed-YAML group1/1, actual0,110.8772ms/sub5.2681, before runtime.
  New unconditional2min/maxWorkers1 step immediately follows HR integration;
  all6jobs/budgets/quarantine/native/manual/realOCR/noDocker preserved.
  Outside additions workflow4/guard47 lines match parent in independent review.
- FIRST combined runtime75/76 FAILED, actual1: direct51/52 and changed HR24/24,
  zero pending. JSON start-to-last-file23.667s; direct file10.8488s,
  HR file7.4310s. This is not a passing combined76 cohort.
- Sole runtime fixture alternative: supplied multiline review notes entered a
  native single-line text input. Installed jsdom sanitizeValueByType/text and
  value setter remove LF; a direct diagnostic observed the exact resulting
  string. ONE independently reviewed TEST-only correction retains supplied LF,
  adds a pre-click explicit native-value assertion, and keeps exact DTO/filter/
  clock/no-balance-read assertions. No production/assertion/deadline weakening.
  Alternative CONSUMED; unchanged recurrence stops that affected trial.
- FINAL changed direct52/52 separately, actual0,zero failed/pending,
  JSON start-to-last-file5.9437219s/tests4.5347219s. Changed HR24 was not repeated.
  These are76 distinct cases in different results, not a final76/128 pass.
  Reversing only the corrected fixture/indentation restores the full released
  44432LF test/hash20d7b32a4294736daa717456e4eb96cb1c2261e6eb9c5b344588cd28746680ef.
- Full four-file installed ESLint actual0:0errors/10sourcewarnings
  (9 explicit-any,1 new snapshot-epoch dependency warning); test/compat/guard zero.
  Not warning-free or a parent-warning attribution.
- FIRST normal full TypeScript actual1 after fully awaiting original84782: one
  TS2345 in the new test options helper. ONE independently reviewed explicit
  flatMap<ReactNode> type parameter corrects inference without a cast/any or
  executable/fixture/assertion change. TYPE alternative CONSUMED; changed-test
  full ESLint0errors/0warnings. FINAL normal full TypeScript actual0/no diagnostics;
  original34995 fully awaited. No runtime rerun for the erased type-only parameter.
- No executable source/test behavior changes after final52. Heavy checks serialized
  through ACTUAL runtime/lint/typecheck exits.

52=31 read/lifetime/error/realtime +21 writer/DTO/busy/stale/late cases.
Actual page/React/QueryClient/private-read helper/mutations/installed Tabs/Card/
Badge execute. Auth/SDK/transport/realtime/toast/router/layout are synthetic;
Button/Input/Textarea/Dialog/Select are thin native callback-capture adapters.
The changed24 composition suite uses installed Tabs/Dialog/Select and the actual
hub/all3 contents, with only abortSignal/RPC-thenable/key compatibility changes.
Original positive24 assertions remain except the intended four-part key.

Coverage includes original reads and shared signal/options, inactive accounts,
inherited caches, remount/loading/observed A-B-A ignoring abort, genuine empty,
six read failure sources, malformed containers/cache data, exact invalidation,
refetch/identical-data state replacement/draft retirement, paused/Retry lifetimes,
scoped realtime, exact submit/reject/approve optional-balance DTOs/conversions,
own/nonapprover affordances, synchronous shared busy, read/write identity mismatch,
uncertainty latch, stale form controls,5 deferred write phases,2 late insert outcomes
and reentrant toast retirement. Positive writer cases intentionally execute
synthetic writes; there is no global afterEach zero-write assertion.
Recorded calls do not execute SQL/RLS/provider semantics. Synthetic paused state
is not real offline recovery. No browser/AT/physical-device proof.

## Remaining acceptance and stops

A11 stays PARTIAL. Eight other absent destinations remain; balances and
certificates still need their own account/read/callback isolation. Approval
atomicity, retained schema correspondence, native least-privilege tenant/privacy,
durable expiry notification delivery, exact-candidate browser/device/owner/
release/deployed-live acceptance remain open. No hosted query or grants adopted.
No feature disabled or smaller destination substituted.

The prior documentation-history compound STOP and its failed sole alternative
remain OPEN; pending owner input is not approval. No retry/diagnosis/reassignment/
fallback/new budget or whole-history/record/pin/owned compound closure this run.
New content reviews and metadata do not take over that gate. All older bulk,
audit, aggregate-ledger, compiled-output, MyRequests, A12 policy, native/Auth/
hosting/recovery stops and consumed alternatives persist. Published577c unit
117292126712 terminal UNKNOWN still prohibits push/cancel or unchanged diagnostic
fallback. Unknown money/stock/Storage outcomes require durable reconciliation.

ONE pretrial source correction CONSUMED: independent test-author review found
captured dispatch retained uncertain=false after error; a synchronous ref latch
now precedes setState and is read by dispatch. No second guessed correction.
Unneeded guessed lib/helper and nested history-component reads returned1 and
were retired; observed inventories supplied actual paths, no further guesses.
An initial official abortSignal URL404 used ONE successful search+observed page
alternative/CONSUMED. The old stopped changelog route was not resumed.
[Official abortSignal reference](https://supabase.com/docs/reference/javascript/using-modifiers-abortsignal)
and the installed builder confirm signal chaining; no new SDK/dependency installed.
Runtime fixture and TYPE alternatives are consumed separately; no lint/SQL
alternative consumed at this checkpoint.

No Auth/permission/writer policy/SQL/schema/grant/migration/generatedDBtypes/
dependency/Storage/hosted/Buddy/366 or real customer/notification/financial/stock
mutation. The application client guards intentionally change dispatch lifetimes,
not the retained writer DTOs or transaction protocol.
22Oct2026 21:00Manila remains an at-risk target, not a supported forecast.
Same chat/cadence/automation; disable only genuine16/16 with per-item evidence.

## Current LF metadata

These are current content pins only, not the stopped compound acceptance.
The52 runtime-tested test version is44638LF bytes/
ae1471ad82890258e88c3807b6bc46256d66293d88fdc5e70c7da66e82d8ccef.
Removing ONLY the final explicit flatMap type parameter restores that entire
runtime-tested text/hash; this is source-text custody, not the stopped compiled proof.

| File                                                                           | LF bytes | SHA256                                                           |
| ------------------------------------------------------------------------------ | -------: | ---------------------------------------------------------------- |
| src/routes/\_authenticated/workspace.leave-requests.tsx                        |    21259 | 4dbd434b749ddb3c06e4559693e5fdc2752710690bbf9c58f40d3a5e6b5fcb55 |
| .github/workflows/ci.yml                                                       |    39586 | cad7dbcc936eb32a03aeb8ae5e5c4bbcd4fd76037f446a906ea0712b1b66feda |
| scripts/ci/native-commerce-ci.test.mjs                                         |    86332 | 2e0c62b369c8d30e0e01316ec37d16b37c093ec68f083fde38a8359696a0d217 |
| src/hooks/use-private-read.ts                                                  |     1561 | bcc80b210a7e5932cf577613c3d245f468f41f87b9bfc3d1195b288365a399f6 |
| src/hooks/use-shop-realtime.ts                                                 |     1780 | 0427786046ecbb9c1926790147f538b6353b465b4a586fe6f4b2006a74ff883c |
| src/routes/\_authenticated/workspace.hr.tsx                                    |     2418 | db9a780ac2b19ec67285574ea609286ba6a4a72b19072e039822d85845db3aa1 |
| src/routes/\_authenticated/workspace.leave.tsx                                 |    13406 | eb9ca0705e955d2548f57a425e6623e88d3f4917facab6786f84a01adcf9d6ab |
| src/routes/\_authenticated/workspace.certificates.tsx                          |    13215 | 1b955ae073a9c45bd77a926a26de80c375704cbd90872f46c3d93f1887ab130a |
| src/routeTree.gen.ts                                                           |   366713 | 472102e57f722b1d14a6d79ba5b18e8c3ce47b428d315bd1fad26eeae191bc37 |
| src/data/features-catalog.ts                                                   |    88051 | af2da3cd77c57ffd2b695053cd4acc3af757582f509a91dc589d518696d247be |
| src/routes/\_authenticated/workspace.leave-requests.private-lifetimes.test.tsx |    44649 | 52c1366b414da5c7be74ac42d3c9a056be8bf077d34a8756d6dc167341bcfe7f |
| src/routes/\_authenticated/workspace.hr.integration.test.tsx                   |    27501 | 50dc06ffe3405263798e240d14c3a4701b997d7d921d987bd9c8fea05d4934f7 |
