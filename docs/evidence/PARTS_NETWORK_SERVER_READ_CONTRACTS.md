# Selected public Parts server READ contracts

Recorded 18 October 2026, Asia/Manila. Parent
`010436cf1facd4ce49f45631c6b1c2de49915c15`; containing commit subject
`Reject malformed public Parts read responses safely`.
Same [draft PR68](https://github.com/Hunting-Fishing/motorsales365/pull/68).
This is bounded LOCAL implementation/test/review custody, NOT publication,
isolated real-role/API/device verification, owner acceptance, main readiness or
deployed/live acceptance. Remote577c/main70ab892a/non-main PR base retained.

## Intentional response contract change

Only searchNetworkStock and getNetworkStockFacets in network-stock.functions.ts
and getCanonicalCatalogMatches in parts-network-operations.functions.ts change.
A handler-local try/catch includes publicClient construction, fluent query
construction, awaited transport, provider errors and thrown post-processing.
Failures reject afresh with these fixed messages:

- Stock: `Network stock could not be loaded.`
- Facets: `Filter options could not be loaded.`
- Catalogue: `Canonical catalogue matches could not be loaded.`

The unchanged input validators run before handler I/O/catch; invalid Zod inputs
are not converted into these generic read errors. Array.isArray guards reject
null/undefined/nonarray top-level query data rather than normalizing it with
rows??[]. Genuine[] remains successful. Stock count must be exactly null or a
number satisfying safe-integer and nonnegative checks. Zero alongside nonempty
rows is valid; no count>=row-count rule is invented. Null retains unknown total
on the ordinary paging path; nearby processing still computes filtered total.
No coercion, rounding, new numeric/domain bounds, full row/nested DTO schema or
nonthrowing malformed-row guarantee is added. Existing transformation throws
are caught, but a malformed row that does not throw can retain old behavior.

## Retained semantics and independent review

Both independent production reviews clear the bounded change. Ordered query
call vectors match parent: stock18/18, facets3/3, catalogue5/5.
Methods POST/GET/POST, validators, handler parameters and declared return types
match parent. Dropping only the intentional top-level error/array/count guards
and normalizing the three top-level rows??[] removals gives retained AST
statements22/22 stock,9/9 facets,12/12 catalogue (parentheses ignored).
This correspondence includes projection, filters, query sanitization, exact
count request, paging/ranges/limits/defaults, Haversine/radius/sort, facet
String coercion/dedupe/sort, catalogue scoring/ranking/reasons and successful
DTOs. Nested catalogue nullish defaults remain.

Entire content outside the three whole selected exports is LF-identical to
parent in both server files, including client/Auth helpers, other readers and
ALL writers. Exact unchanged suffix witnesses:

- src/lib/network-stock.functions.ts, from `export const getNetworkStockForSku`: 16194 LF bytes,
  SHA256 `6a43edbefbfee3ebfdcb25f68b0acd2037343b5fc5b00e313d70ad36477bd47a`.
- src/lib/parts-network-operations.functions.ts, from `export type PartsBusinessOption`: 19375 LF bytes,
  SHA256 `dba1e8f8e5a303920e85341572262c3578bda09115adf6c157217ec4ab95963b`.

Independent complete NEW73 assertions and CI review also clear. All685 formatted
test lines were reviewed;73 expands as1 method-registration +39 shared reader
cases +23 stock +2 facets +8 catalogue. No old audit/bulk reader or stopped UI
runtime was resumed or assigned elsewhere.

## Actual validation

- FIRST focused `npx vitest run src/lib/parts-network-read-errors.test.ts --maxWorkers=1`:
  73/73 in one file,2.21s total/tests75ms,0fail/skip/cancel, actualexit0.
- FIRST new parsed-YAML group only:
  `Parts network server read contracts stay mandatory and single-worker`,
  1/1 in99.7314ms/subtest4.9457ms,0fail/skip/cancel, actualexit0.
  This is NOT a combined74 runtime cohort; old guard groups were not rerun.
- FIRST installed ESLint on two server files/new test/CI guard: actualexit0,
  0errors/40 no-explicit-any warnings (network-stock14, operations26,
  test0,guard0). Not warning-free or a claim that all warnings are pre-existing.
- FIRST normal full `npx tsc --noEmit`: actualexit0/no diagnostics.
- Source/test behavior frozen after the passing73 cohort. Root focused runtime,
  lint and full TypeScript serialized through ACTUAL exit, not just emitted
  payload/session intent. No runtime/test/type/lint/SQL alternative consumed.

The suite executes the actual selected validators/handlers with fully mocked
SDK/framework/Auth-registration and fixture-only URL/key set with vi.stubEnv,
then vi.unstubAllEnvs. No actual credentials are read/logged by the fake SDK,
no provider/network I/O is performed and no writer is invoked. Fake fluent
transport RECORDS query calls; it does NOT execute filters, count semantics,
database projection, transactions, RLS or real middleware lifecycle.

All three readers cover genuine empty responses/exact public-client options,
client-construction throws, from/select builder throws, rejected transport,
provider error coexisting with usable rows, malformed top-data/envelopes and
deferred settlement. Stock covers exact default/explicit filter/paging vectors,
nullable/zero/nonnegative-safe count and rejected invalid counts, original
nearby/coarse-query/Haversine/radius/sort/page, missing/lone coordinates/polar
clamp and selected existing input bounds. Facets cover projection/2000 limit,
coercion/dedupe/sort/nested-null fallback and thrown partial processing.
Catalogue covers projection/default DTO/nested defaults, number/text ranking,
active-number exclusion, confirmed/approved object+array profiles, maximum
confidence, legacy range, alphabetical/default12, thrown nested processing and
selected validator bounds. Not every fluent method's throw is independently
sampled; the source catch is reviewed across the full construction chain.

These are not real Auth/provider/session/RLS/API/DB/native/fitment authority,
actual stock availability, row-schema, privacy, durable recovery/delivery or
owner/device/live proof. Parallel/sequential query snapshots are not upgraded
to atomic commerce by error handling.

## CI, stopped actions and next dependency

New mandatory unconditional2min/maxWorkers1 step
`Parts network server read contracts (synthetic server, never quarantined)`
follows network UI read states in the existing unit job. Six jobs,25min
unit/native,15min OCR, quarantine/native/manual/realOCR/noDocker remain.
No own-head Linux/full-head runtime-headroom/build/deploy inference.

ONE NEW source-edit alternative CONSUMED: initial two-server-file apply_patch
expected the facets makes footer as last field, but provinces is last. It
refused atomically BEFORE either server file changed; read-only diagnosis and
diff confirmed only the independent CI files were then modified. ONE exact
observed provinces-footer correction succeeded, followed by formatting.
Recurrence STOPS that affected edit; no second guessed anchor budget.
No test-author/CI preparation failure/alternative. Official OpenAI search,
matching-week page and actual linked October9 fetch succeeded BEFORE the
initial automation snapshot; no stopped Markdown/changelog route resumed.

My Requests UI gate stays STOPPED: first71/72 plus failed isolated alternative,
stage/cause unconfirmed. This73 pass or a type/lint result cannot reopen it.
No unchanged73/newCI1/priorUI25/MyRequests72/isolated1/historical suite rerun.
No source/test edits to the stopped route. NEXT independent lane is the
unchanged listMyNetworkInquiries authenticated server READ contract, currently
raw error + rows??[], preserving POST/requireSupabaseAuth/requester filter,
projection/order/limit200/DTO/writers. It is NOT reopening client72 execution.

A10 stays PARTIAL; unnamed-control accessibility/A02 durable delivery,
backlog/selected-tow/mark-ACK affected-row proof/A07 live Notes privacy remain
OPEN. Audit file untouched, not read/appended/reassigned/reaccepted; all16 IDs
and fix order persist, along with all18+N1–N3. Older bulk/audit/padded-reader
PARTIAL reviews remain separate and unclosed.

Published577c unit117292126712 terminal UNKNOWN; NO PUSH/cancel/elapsed-time
inference/unchanged CodeReview/status/log/CLI/dashboard/connector fallback.
All prior CodeReview/Auth-source/manual-label/final-pin/hosting/recovery/
A12policy/bulk/auditDIFF/twoA07reader/wildcard/Markdown stops and consumed
alternatives remain; no unchanged owner asks/notices. No schema/migration/
grant/generated/dependency/Storage/hosted/Buddy/366 mutation or real private/
customer/notification/financial/stock action. Unknown financial/stock/Storage
outcomes require durable reconciliation before retry.

Five central docs preserve their complete parent histories apart from labelling
the prior current heading Prior; bounded new source/assertion/CI/doc review is
not whole-candidate acceptance. Native authority, whole recovery, compatible
atomic stock, hosting/device/owner/main/live gates remain.22Oct21:00Manila is
at risk, no supported full-scope forecast or silent smaller MVP.

## Frozen LF source custody

Five changed sources:

- src/lib/network-stock.functions.ts: 25389 LF bytes,
  SHA256 `763398f8b1ae3bb25ecc4c2c53ff03ff2c88fddf3e6aa2901a67304e91dfa871`.
- src/lib/parts-network-operations.functions.ts: 27534 LF bytes,
  SHA256 `913252d8aaa9377bd1811bb5328cca3f2375bda4ad34454380364fa6221fd464`.
- src/lib/parts-network-read-errors.test.ts: 25717 LF bytes,
  SHA256 `ce0ededba374d3f31488f0ac1226fe8c14733c91cf49111ce3c3274edb79d9e2`.
- .github/workflows/ci.yml: 35765 LF bytes,
  SHA256 `dc002e3b282421cd2d5a1336081fde23bb3abdfbcd89407091b684a604e726fb`.
- scripts/ci/native-commerce-ci.test.mjs: 49921 LF bytes,
  SHA256 `b527e010b726ffc762e002abee2a3bdbc58afc3a92d86679454a5071385acfa2`.

Five retained whole files, LF-identical to parent:

- src/routes/parts.network.tsx: 36301 LF bytes,
  SHA256 `2cb4b26c776f8c68347bfafdd52c7b7342e435b1078c5783b54f138066701823`.
- src/routes/parts.network.read-states.test.tsx: 33929 LF bytes,
  SHA256 `098d9d5021ba16edb23053e7ce83df5812e670de012cc9402d50e2a97153d1df`.
- src/integrations/supabase/auth-middleware.ts: 2356 LF bytes,
  SHA256 `3c16c38eda5e4213aaac23a16194722ca413ec454aa8006f4b48a7e586f51868`.
- src/routes/\_authenticated/parts.my-requests.tsx: 15116 LF bytes,
  SHA256 `b1901b41ce26b9bfe505cd79a65f3344f0813130b59d3e68901030e6934779ca`.
- src/routes/\_authenticated/parts.my-requests.private-lifetimes.test.tsx: 39844 LF bytes,
  SHA256 `e2d51ffe4dd51217023b94456e933cbeb447f404529a6c21479e1d882c74a7a9`.
