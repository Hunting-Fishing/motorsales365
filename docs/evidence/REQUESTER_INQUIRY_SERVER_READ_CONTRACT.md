# Requester inquiry server READ contract

Recorded 18 October 2026, Asia/Manila. Parent
`86e5291a4d74d8896e9161146c26a1d9fc672e55`; containing commit subject
`Reject malformed requester inquiry read responses`.
Same [draft PR68](https://github.com/Hunting-Fishing/motorsales365/pull/68).
LOCAL implementation/test/review, NOT publication, real-role/API/device
verification, owner acceptance, main readiness or deployed/live acceptance.
Fresh initial local Git/remote/artifact checks succeeded: integration remote
577c4610befe9246c1ccca0b2c8bfaf6042e2f97, main70ab892a unchanged,
non-main PR base retained. No stopped diagnostic route used.

## Intentional response change and retained boundary

ONLY listMyNetworkInquiries in network-stock.functions.ts changes.
Handler-local try/catch covers context destructuring, query construction,
awaited transport, provider error and thrown result extraction. It rejects
afresh with `Requests could not be loaded.`. Array.isArray rejects
null/undefined/nonarray data instead of returning a healthy-empty rows??[].
Genuine[] and nonempty selected arrays return unchanged, without reconstruction.
No per-row/nested DTO schema/count/userId rule, new client or new Auth wrapper.
Nonthrowing malformed elements can still pass; container validity is not row
ownership, private-data correctness or native authority.

POST, existing requireSupabaseAuth middleware and lack of an input DTO are
unchanged. Middleware rejection happens BEFORE the handler and is not newly
sanitized by its catch. Exact five query-call AST vectors match parent:
from network_part_inquiries; select
`*, businesses:business_id(name, slug, city, province)`;
eq requester_user_id to context.userId; created_at descending; limit200.
No caller input controls that predicate. Synthetic missing-userId passthrough
preserves the absence of a second handler-local rule; it does NOT prove that
real middleware supplies or SDK accepts undefined, or authorize such a request.

Two independent production reviews clear this bounded change. Handler params
match; retained AST statements match after normalizing ONLY the changed error/
array guard and removal of the top-level rows??[] fallback. Root independently
verifies the complete pre-export and post-export text is LF-identical to parent,
including all public readers, other readers/writers, types and client/Auth
helpers. No existing stock/financial/notification writer is invoked or changed.

Selected whole export (no leading trivia):

- Parent509 LF bytes,
  SHA256 `aef802b2429afd8f6e02e6b84ce2491862c6359a1b74ab0e03531f80ce28ad76`.
- Current668 LF bytes,
  SHA256 `5a48ddf992203072f2c36e4704fa398f6858decbfb7b6031f833d0b1bf068557`.
- Unchanged pre-export14999 LF bytes,
  SHA256 `ca59e2f610f23faef7da1817e228afe05f935deb372f032e374e9dfbcc6ee6f1`.
- Unchanged post-export9881 LF bytes,
  SHA256 `c450011400ffdcfd298664620691a618ef229022f770ec404031f1b68328ee9e`.

## Actual validation and coverage

FIRST focused
`npx vitest run src/lib/network-inquiry-requester-read.test.ts --maxWorkers=1`:
38/38 in one file1.78s/tests12ms, actualexit0,0fail/skip/cancel.
Complete355-line NEW assertion review independently clear. Expanded cases:
1 registration +6 positives +5 malformed contexts +2 context getters +
5 builder throws +4 transport rejections +2 provider errors +
6 nonarray data +3 malformed envelopes +2 result getters +2 deferred outcomes.

Actual handler runs through a tiny framework mock with Auth registration marker
and an invocation-supplied fake context client. SDK construction throws if
called; every case asserts zero calls. The target does not resolve environment
credentials, create another client, retry a query or invoke another export.
No real SDK/provider/network/Auth/JWT/session/RLS/API/DB/native requester
authorization/ownership, row-schema, live freshness or recovery proof follows.
The fake transport RECORDS but does not execute database filters/projection/
order/limit. Other exports register but are never invoked. No actual middleware
lifecycle or original-human/fresh-session authority is established.

Positive assertions include exact POST/Auth-marker/no-input-validator metadata,
single SELECT vector/context binding, frozen selected array AND row identity,
genuine[] identity, ignored input-targeting hints, invocation-local client/user,
and explicit no extra count/row/userId-policy gate. All five fluent builder
throws occur before transport settlement. Context/result getters and provider
errors coexisting with rows reject generically; Error/string/object/
Forbidden-looking transport rejection cannot leak provider text. Deferred
success preserves exact array; deferred rejection settles once with no client
construction or retry.

FIRST new parsed-YAML guard only,
`Requester inquiry server read contract stays mandatory and single-worker`:
1/1 in100.7667ms/subtest4.7606ms, actualexit0,0fail/skip/cancel.
This is NOT combined39 runtime acceptance; old groups were not rerun.
FIRST normal full `npx tsc --noEmit`: actualexit0/no diagnostics.

Initial installed-ESLint reporter exited1 with
`TypeError: (intermediate value)(...).catch(...) is not a function`:
the root command appended an extra invocation after catch. Its asynchronous
lint request had been initiated, but NO lint report was returned or accepted.
ONE diagnosed, safe reporter-only correction removed that final invocation,
retaining SAME3 files, installed ESLint API and rules. Final actualexit0:
0errors/14 no-explicit-any warnings (server14,new test0,guard0).
Not warning-free or a claim that all warnings were independently classified.
Reporter alternative CONSUMED; recurrence STOPS that reporter, no second
guessed syntax correction. No source/rule/assertion/timer change.

Root focused runtime, initial reporter exit, full TypeScript and corrected
reporter were serialized through ACTUAL exit; no executable source/test change
after passing38. No runtime/source/type/SQL alternative consumed. No unchanged
38/newCI1/public73/networkUI25/MyRequests72/isolated1/historical cohorts rerun.

## CI and stopped preparation reader

New mandatory unconditional2min/maxWorkers1 step
`Requester inquiry server read contract (synthetic server, never quarantined)`
follows public Parts server contracts. New CI source and full guard reviewed.
Six jobs/25min unit+native/15min OCR/quarantine/native/manual/realOCR/noDocker
remain. No own-head Linux/full-head runtime headroom/build/deploy inference.

Preparation aggregate-authority reader STOPPED after outer combined output
10286 tokens exceeded10000 cap and clipped the ledger current-prefix tail.
The nested read command returned actualexit0 but that is NOT a complete ledger
read. Historical same-aggregate bounded-reader alternative was already
consumed. No new alternate, corrected reread, fallback or reassignment was
attempted. Owner notified once. Exact needed change: genuinely changed reading
configuration/source or owner direction before this affected reader resumes.
Independent source lane continued under the already-read board/current
authorities; full old ledger-tail read acceptance remains PARTIAL. Schedule
impact: no added blocker to this bounded source slice, but no release-document
gate or full-scope forecast can be closed using the incomplete read.
NEW changed six-document delta review is not the missing OLD read or a new
budget for that stopped route. All prior bulk/audit/padded-reader stops remain.
Audit file untouched, not read/appended/reassigned/reaccepted.

Official OpenAI search, matching-week fetch and actual linked October9 page
fetch all succeeded BEFORE initial automation snapshot. No stopped Markdown/
changelog/official-reader/diagnostic route resumed. No test-author/source-edit/
CI preparation failure or alternative; the distinct reporter alternative above
and exhausted aggregate-reader stop are retained.

## Next dependency and release limits

Unchanged listShopInquiries is the NEXT bounded authenticated server READ
error/container lane: POST+requireSupabaseAuth, businessId UUID validator,
select\*, business filter, descending creation date, limit200, raw error and
rows??[] still remain. Preserve its existing Auth/permission/RLS boundary and
writers; no guessed membership policy or native authority by inference.
This is NOT resuming the stopped My Requests client72 runtime gate.

A10 remains PARTIAL. Unnamed-control accessibility, A02 durable/no-loss/offline/
backlog/selected-tow/mark-ACK affected-row proof and A07 live Notes privacy
remain OPEN. All16 audit IDs/fix order and all18+N1–N3 remain; no audit remap.
No SQL/migration/grant/generated/dependency/Storage/hosted/Buddy/366 change,
real private/customer/notification/financial/stock action, push or deployment.
Unknown financial/stock/Storage outcomes durably reconcile before retry.

Published577c unit117292126712 terminal UNKNOWN. NO PUSH/cancel/elapsed-time
inference/unchanged CodeReview/status/log/CLI/dashboard/connector fallback.
My Requests UI STOP unchanged (first71/72 then failed isolated alternative);
new38/type/lint/CI do not reopen it. All older CodeReview/Auth-source/
manual-label/final-pin/hosting/recovery/A12policy/bulk/auditDIFF/twoA07reader/
wildcard/Markdown stops/consumed alternatives persist; no unchanged owner asks.
Native authority/whole recovery/compatible atomic stock/hosting/device/owner/
main/live gates remain.22Oct21:00Manila at risk; no supported full-scope
forecast or silent smaller MVP.

## Frozen LF source custody

Four changed sources:

- src/lib/network-stock.functions.ts: 25548 LF bytes,
  SHA256 `ff12f3dea561bd60213febceae850fcaef8a248c58b9debfe8444702bb2054c0`.
- src/lib/network-inquiry-requester-read.test.ts: 12448 LF bytes,
  SHA256 `6f7f108dd17d4aad4d14852cb9a51f8669f5d953c8b8747be2f80fc7f2c0cdb6`.
- .github/workflows/ci.yml: 35974 LF bytes,
  SHA256 `e1d0bc13ad4ee4754cafabece53ef8ef5a8e115fd8a9bce5cc3a7380e4e8e342`.
- scripts/ci/native-commerce-ci.test.mjs: 51865 LF bytes,
  SHA256 `454c7ac9ccbf3b7be38804292f196d617bbf4fa6f9f90ba7004eb4f0d2a8e50b`.

Seven retained whole files, LF-identical to parent:

- src/integrations/supabase/auth-middleware.ts: 2356 LF bytes,
  SHA256 `3c16c38eda5e4213aaac23a16194722ca413ec454aa8006f4b48a7e586f51868`.
- src/routes/\_authenticated/parts.my-requests.tsx: 15116 LF bytes,
  SHA256 `b1901b41ce26b9bfe505cd79a65f3344f0813130b59d3e68901030e6934779ca`.
- src/routes/\_authenticated/parts.my-requests.private-lifetimes.test.tsx: 39844 LF bytes,
  SHA256 `e2d51ffe4dd51217023b94456e933cbeb447f404529a6c21479e1d882c74a7a9`.
- src/routes/parts.network.tsx: 36301 LF bytes,
  SHA256 `2cb4b26c776f8c68347bfafdd52c7b7342e435b1078c5783b54f138066701823`.
- src/routes/parts.network.read-states.test.tsx: 33929 LF bytes,
  SHA256 `098d9d5021ba16edb23053e7ce83df5812e670de012cc9402d50e2a97153d1df`.
- src/lib/parts-network-read-errors.test.ts: 25717 LF bytes,
  SHA256 `ce0ededba374d3f31488f0ac1226fe8c14733c91cf49111ce3c3274edb79d9e2`.
- src/lib/parts-network-operations.functions.ts: 27534 LF bytes,
  SHA256 `913252d8aaa9377bd1811bb5328cca3f2375bda4ad34454380364fa6221fd464`.
