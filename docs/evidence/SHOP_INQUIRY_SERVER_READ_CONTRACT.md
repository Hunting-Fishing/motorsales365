# Shop inquiry server READ contract

Recorded18October2026, Asia/Manila. Parent
`a09934cd0bba2c636726c734402da05bb2b3f396`; containing commit subject
`Reject malformed shop inquiry read responses`.
Same [draft PR68](https://github.com/Hunting-Fishing/motorsales365/pull/68).
LOCAL implementation/test/review only, NOT published, real-role/API/device
verified, owner accepted, main ready or deployed/live verified.
Fresh initial clean checkout/head/branch/remote/artifact checks succeeded:
remote577c4610befe9246c1ccca0b2c8bfaf6042e2f97, main70ab892a unchanged,
non-main base retained, PR68 attached, zero attached worktrees. No push,
cancellation/deployment or stopped diagnostic route resumed.

## Intentional contract change

Only listShopInquiries in network-stock.functions.ts changes. A handler-local
try/catch covers context destructuring, query construction, awaited transport,
provider error and result extraction failures. A fresh fixed Error says
`Shop inquiries could not be loaded.`. Array.isArray rejects
null/undefined/nonarray data, replacing the old healthy-empty rows??[] fallback.
Genuine[] and selected row-array identity remain unchanged; rows are not
reconstructed or normalized. No full row/nested DTO schema/count/membership/
userId gate, new Auth wrapper or SDK client construction is added.

Unchanged POST/requireSupabaseAuth and the exact Zod businessId UUID validator
remain outside the handler catch. Validator/middleware failures before this
handler are NOT newly sanitized. Actual invalid-input tests establish ordering
before HANDLER context/query I/O only; they do NOT execute real middleware or
prove validation occurs before real Auth I/O.

All five ordered query-call AST vectors match parent:
from network_part_inquiries; select\*; eq business_id to parsed data.businessId;
order created_at descending; limit200. Validator AST, method, middleware and
handler params match. Retained handler statements match after ONLY intentional
error/array guard and rows??[] removal normalization. Business data is still
caller-input plus the existing Auth/RLS boundary, not a newly enforced membership
policy. Synthetic success is NOT authorization of any actual caller/business.

Two independent production reviews clear. Root independently verifies the
ENTIRE file before/after this export is LF-identical to parent, including
requester/public readers, Auth/client helpers, types and ALL writers.

- Selected parent export564 LF bytes,
  SHA256 `80c38b126183d7740390b37dc7a85f2de49f211b6092a20e59e5fc0a1fc3e8c5`.
- Selected new export735 LF bytes,
  SHA256 `6d86bcf5cc8358984e48fa37fc089421a481f8db1537db31b0d9565c34140d2d`.
- Unchanged pre-export15669 LF bytes,
  SHA256 `375091f97dd1d57a3dd123f671257ff45873ca0ae518ed7181d4d3b64397f561`.
- Unchanged post-export9315 LF bytes,
  SHA256 `190691780232fbd4ec5e0ef71c90a31531947d0c2ff2e2e259d75252955f1446`.

## Actual validation and coverage

FIRST focused
`npx vitest run src/lib/network-inquiry-shop-read.test.ts --maxWorkers=1`:
48/48 in one file1.87s/tests24ms, actualexit0,0fail/skip/cancel.
Complete412-line NEW assertion/CI independent review clear.

The actual UUID validator and handler execute with synthetic framework/
Auth-registration marker and invocation-supplied context client. SDK construction
throws if called and every case asserts zero calls; no env/key read/stub/log or
other export/writer invocation. Other exports register but are not invoked.
The fake transport RECORDS but does not execute projection/filter/order/limit.
No real Auth/JWT/session/provider/RLS/API/DB/native membership/ownership,
row-schema, live freshness, durable recovery or release acceptance follows.

Positive cases preserve POST/Auth marker/one validator, exact five-step query,
frozen selected array AND row identity, genuine[] identity, unknown-key
stripping with parsed businessId/fixed limit, invocation-local client/business,
container-only row/count passthrough and absence of invented membership/
context-user targeting. Ten invalid inputs invoke the export directly so
undefined bypasses no helper default; each asserts actual ZodError before
handler context/query access, not before real Auth I/O.
Failures cover five malformed contexts, throwing context client getter,
all five builder throws before transport settlement, four transport rejection
kinds, three provider errors coexisting with rows (including generic-looking
message with FRESH Error identity), six nonarrays, three malformed envelopes
and two throwing result getters. Deferred success returns exact selected array;
deferred rejection settles once without another client or query retry.

FIRST new parsed-YAML group only,
`Shop inquiry server read contract stays mandatory and single-worker`:
1/1 in98.1182ms/subtest4.8788ms, actualexit0,0fail/skip/cancel.
NOT combined49 runtime acceptance; no old guard groups rerun.
FIRST normal installed ESLint CLI on server/new test/guard:
actualexit0,0errors/14 no-explicit-any warnings (server14,test0,guard0).
Not warning-free or a separate classification of every old warning.
FIRST normal full `npx tsc --noEmit`: actualexit0/no diagnostics.

Root focused runtime/lint/full TypeScript serialized through ACTUAL process
exit; no source/test behavior change after passing48. No NEW source/runtime/
test/type/lint/SQL/preparation failure or alternative consumed in this slice;
all historical consumed alternatives persist. No unchanged48/newCI1/requester38/
public73/networkUI25/MyRequests72/isolated1/historical cohort rerun.

## CI and persistent stops

New mandatory unconditional2min/maxWorkers1 step
`Shop inquiry server read contract (synthetic server, never quarantined)`
follows requester read. New guard and whole added CI delta reviewed.
Six jobs/25min unit+native/15min OCR/quarantine/native/manual/realOCR/noDocker
remain. No own-head Linux/full-head runtime headroom/build/device/owner/live
inference. No timers/assertions/rules/quarantine were weakened.

Board read FIRST. Applicable AGENTS inventories and memory registry had expected
no hits. Only NEW a099 current prefixes/preambles were read separately using
strict unique ordered literal markers and complete actualexit0 metadata.
These changed-source reads do not resume/complete the OLD aggregate-authority
ledger-tail read, which remains PARTIAL/STOPPED with alternative consumed and
owner already notified. No new budget, reassignment, fallback or repeated ask.
Older bulk/audit/padded-reader stops remain; audit file untouched, not read/
appended/reassigned/reaccepted. New six-doc delta review is not old-read or
whole-candidate acceptance.

Official OpenAI search, matching-week fetch and actual linked October9 fetch
all succeeded BEFORE initial automation snapshot. No stopped Markdown/
changelog/official-reader/diagnostic route resumed.

## Next independent UI lane and release limits

Root and independent source inspection confirm exactly four facet FilterSelect
invocations: Category, Brand, Province, Make, plus conditional nearby Within
radius (maximum five selects). Shared Label has no htmlFor/ID and Trigger no
explicit stable label/control association; conditional Within is likewise
unassociated. Placeholder/selected text MAY still name the trigger at runtime.
This source finding is NOT browser/screen-reader unnamed-proof, a new audit-ID
mapping/full accessibility closure, or an implemented/tested fix.

NEXT bounded lane: instance-stable label/control associations for these selectors
in actual parts.network.tsx, preserving queries, values/options/callbacks,
Make-clears-Model, disabled callback/ALL-item fences, radius String/Number
mapping and options10/25/50/100/250/500, and every read-error state.
No old functional cohort or stopped My Requests client gate is thereby reopened.

A10 remains PARTIAL. All16 audit IDs/fix order and18+N1–N3 persist; no smaller
MVP or disabled feature called complete. A02 durable/no-loss/offline/backlog/
selected-tow/mark-ACK affected-row proof, A07 live Notes privacy, native
authority/whole recovery/compatible atomic stock/hosting/device/owner/main/live
remain OPEN.22Oct21:00Manila remains at risk, not a supported full-scope forecast.

Published577c unit117292126712 terminal UNKNOWN. NO PUSH/cancel/elapsed-time
inference/unchanged CodeReview/status/log/CLI/dashboard/connector fallback.
My Requests UI STOP unchanged (first71/72 plus failed isolated alternative);
new48/CI/type/lint do not alter its condition. All prior CodeReview/Auth-source/
manual-label/final-pin/hosting/recovery/A12policy/bulk/auditDIFF/twoA07reader/
wildcard/Markdown stops and consumed alternatives persist; no unchanged notices.
No schema/migration/grant/generated/dependency/Storage/hosted/Buddy/366 mutation,
real private/customer/notification/financial/stock action or deployment.
Unknown financial/stock/Storage outcomes durably reconcile before retry.

## Frozen LF source custody

Four changed sources:

- src/lib/network-stock.functions.ts: 25719 LF bytes,
  SHA256 `ca707384963933915132717318b3542d515d11f959936808edfc19a1124c7328`.
- src/lib/network-inquiry-shop-read.test.ts: 14751 LF bytes,
  SHA256 `196dca73659dba1e4c38113ae48f628d7c4114a4c5f1eb9e3c95f57c4bdb8af5`.
- .github/workflows/ci.yml: 36173 LF bytes,
  SHA256 `7e8e5e1cd523b44f35ee57c8db29146074185aa253b049e30f8c2de92b947516`.
- scripts/ci/native-commerce-ci.test.mjs: 53797 LF bytes,
  SHA256 `1909060971ee08d5b39fd55f48797d44067dcd624a630972292143652e923107`.

Eight retained whole files, LF-identical to parent:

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
- src/lib/network-inquiry-requester-read.test.ts: 12448 LF bytes,
  SHA256 `6f7f108dd17d4aad4d14852cb9a51f8669f5d953c8b8747be2f80fc7f2c0cdb6`.
