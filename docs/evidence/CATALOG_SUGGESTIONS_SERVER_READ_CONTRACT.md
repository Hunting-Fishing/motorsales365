# Catalog suggestions server read contract — local candidate

Recorded 18 October 2026 on completion/365-seven-day-integration.
Parent27c888393799924466173136d1ec2ca7b6c6ac24; containing commit subject
`Reject malformed catalog suggestion read responses`.
Same [draft PR68](https://github.com/Hunting-Fishing/motorsales365/pull/68),
remote577c4610befe9246c1ccca0b2c8bfaf6042e2f97/main70ab892a8b7c05eac288ea4a6cce7a002d316f00.
LOCAL implementation, not published/isolated real-role/API/device verified,
owner accepted/main ready/deployed/live verified. No push/cancel/deployment.

## Intentional read boundary

Only suggestCatalogParts in src/lib/parts-search.functions.ts changes.
The handler-body try/catch throws a fresh fixed Error:
`Catalog suggestions could not be loaded.`
The original raw-provider guard becomes an error-or-nonarray guard.
Remove exactly the old top-level rows-nullish-to-empty wrapper; genuine[]
still maps to a new[] and succeeds. Dynamic import/export access, query
construction/await, provider/result access and thrown token/scoring/filter/
sort/slice/mapping/Number failures are contained. Nonthrowing malformed rows,
missing DTO fields, NaN/Infinity/negative prices and legacy coercions are
NOT newly rejected; this is not a complete per-row/input/schema policy.

The catch is inside the async handler body. Plain validator and async
parameter binding/getter errors BEFORE it remain unchanged/raw. Runtime
tests exercise a throwing dynamic export getter, NOT an actual rejected
module-loader promise. The body catch source covers the awaited import.
No new Auth wrapper, membership/userId gate, SDK construction or permission
grant. Existing privileged public supabaseAdmin read access is retained,
NOT endorsed as ordinary least-privilege/native authority or RLS proof.

## Preserved contracts and complete selected-source correspondence

POST and the complete original plain validator/async parameter AST match:
partKeys/partLabels/systems default[], make/model/year defaultnull and
Math.min(input.limit??6,12). Negative/fractional/numeric-string/NaN/Infinity
limits retain JavaScript behavior, including native slice semantics.
No new Zod/lower/integer/finite validation or input normalization.

All six SDK call-expression AST vectors match parent: parts_catalog, exact
projection, active=true, sort_order ascending, limit60, and conditional
category IN with the original systems array. The fluent fixture records
these calls; it does NOT execute projection/filter/order/limit as SQL.

Lowercased labels plus underscore-replaced/lowercased keys retain duplicates
and no trim. Exact haystack hits +3; otherwise words longer than3 +1.
Compatibility retains make +1/-2 and model +1/-1 when arrays are present,
with empty arrays as wildcard; year out-of-bounds penalty -1 and original
nullish infinite bounds remain. Score>0 OR no tokens, stable descending
score sort, native slice and seven-field DTO remain. Price is Number when
non-nullish, otherwise null. No native/authoritative fitment or stock claim.

Two independent production reviews and root custody are clear. Retained
whole handler-body AST equals parent after ONLY old/new error guard removal,
ONE old rows??[] wrapper removal and new try unwrap. Method/validator/params
and all six SDK vectors equal. Exact LF selected export:

- parent3074 LF bytes/af88f97df983635ce374ddd973e02bfc7f9a60c8b4e2cbcde50015aa00f15153
- current3375 LF bytes/c26eec80f98805f872b764bfbae42f4ce6d027fa634c9294ce704faf2202548d

ENTIRE outside-export prefix8943 LF bytes/
2ef6a1963690a63856c2e145a2c738c0a75d0f5867c5bc5494710239322ea2ae
and final newline1 LF byte/
01ba4719c80b6fe911b091a7c05124b64eeece964e09c058ef8f9805daca546b
match parent, including mapListing/searchUsedParts/browseUsedParts.
No Auth/role/RLS/permission/financial-stock writer change. Selected SERVER
READ error/container contract intentionally changes; no false whole-system
behavior-equivalence claim.

## Actual first trials, distinct cohorts

FIRST focused command:
`npx vitest run src/lib/catalog-suggestions-read.test.ts --maxWorkers=1`
Actual95/95 in one file3.42s/tests227ms, exit0, zero fail/skip/cancel.
Independently reviewed689 lines;95 =11 plain+84 parameterized.
Parameterized groups:10 limits +3 validator +2 validator getters +2
parameter binding +6 tokens +5 compatibility +9 year +7 prices +3 clients
+6 builders +3 transports +3 providers +6 nonarray rows +3 envelopes
+2 result getters +14 processing =84.

Actual validator/handler/scoring/DTO run with synthetic framework,
dynamic admin-export getter and isolated fluent transport. SDK construction
throws if called and zero is asserted after every case. No env/key,
real client.server/SDK/provider I/O/other exported handler/writer invoked.
Frozen input/unknown-key handling/defaults/exact queries, legacy slice,
token weights/compatibility/year/filter/stable ties/DTO/Number behavior,
raw pre-body boundaries, all six builder throws, fresh generic Error
identity/provider-with-rows, malformed containers/envelopes/getters,
14 processing paths and deferred settlement/rejection are covered.
No timer/assertion/deadline weakening. No live customer/private/financial/
stock/notification action.

FIRST new parsed-YAML group:
`node --test --test-name-pattern='Catalog suggestions server read stays mandatory and single-worker' scripts/ci/native-commerce-ci.test.mjs`
Actual1/1 in796.7801ms/subtest52.5598ms, exit0, zero fail/skip/cancel.
Ran BEFORE95; separate cohort, NOT combined96 runtime acceptance.
No unchanged old groups rerun.

FIRST normal CLI ESLint, same three source/test/guard files: actualexit0,
zero errors and six server no-explicit-any warnings; test/guard zero.
NOT warning-free or a pre-existing-only-warning attribution.
FIRST normal full `npx tsc --noEmit`: actualexit0/no diagnostics.
Its original process was fully awaited; no rerun/cancel or process
observation occurred. No failure/cause/headroom inference from its duration.

The NEW mandatory unconditional2min/maxWorkers1
'Catalog suggestions server read contract (synthetic server, never quarantined)'
follows used-search READ in existing unit job. Six jobs,25min unit+native,
15min OCR, quarantine/native/manual/realOCR/noDocker remain.
No own-head Linux/full-head runtime headroom/build/API/native/device/owner/
deployment/live inference. Do NOT rerun unchanged95/newCI1 or historical
cohorts, including stopped My Requests72/isolated1.

## Sequencing, custody and stopped-action boundaries

Selected-source metadata reading initially remained running when CI
formatting started. Both original processes later completed actualexit0
(reader4a51d5/formatterbba189). This is a recorded brief sequencing
deviation, NOT fully serialized pipeline/headroom proof. Two light read-only
source/pin readers were also pending together and later exited0. Subsequent
focused runtime, lint and TypeScript were serialized through ACTUAL exit.
No executable source/test behavior changed after95. No NEW failed runtime/
test/type/lint/SQL action or alternative. ONE reviewed NEW documentation
wording correction changes 'returns' to 'throws'; documentation correction
consumed, no source/test change or rerun. All older alternatives remain consumed.

Board read FIRST. Applicable AGENTS inventory and relevant memory registry
had no applicable hits; Supabase skill fully read, existing synthetic READ
work only/no hosted request or stopped changelog route. Official OpenAI
search and actual scheduled-task guide content succeeded BEFORE initial
automation snapshot. Current changed authority prefixes/preambles read
separately with strict unique ordered markers/full metadata/actualexit0.
No October9 fetch claimed this heartbeat. Audit file untouched/not read/
appended/reassigned/reaccepted this heartbeat. This NEW six-document delta
review is not OLD aggregate ledger-tail/audit/bulk/whole-candidate acceptance.

Published577c unit117292126712 terminal remains UNKNOWN. NO PUSH/cancel/
elapsed-time inference/unchanged CodeReview/status/log/CLI/dashboard/
connector fallback. My Requests UI STOP remains first71/72+failed isolated
alternative, exact stalled stage/cause unconfirmed;95/type/lint/CI do not
reopen it. No third trial, guessed repair, instrumentation, reassignment,
timer/assertion weakening or invented new budget. All older CodeReview/
Auth-source/manual-label/final-pin/hosting/recovery/A12policy/bulk/auditDIFF/
twoA07reader/oldledger/wildcard/Markdown stops and consumed alternatives
persist, no unchanged notices/asks. Unknown financial/stock/Storage outcomes
require durable reconciliation BEFORE any retry.

## Next independent lane and release scope

A10 remains PARTIAL, not closed by these three used-parts read contracts.
A02 durable/no-loss/offline/backlog/selected-tow/mark-ACK affected-row proof
and A07 live Notes privacy remain OPEN. All16 audit IDs/fix order and all
18 workflows+N1–N3 stay in scope; no silent smaller MVP. No SQL/schema/
migration/grant/generated/dependency/Storage/hosted/Buddy/366 mutation.
No server/private/customer/notification/financial/stock acceptance inferred.

NEXT A09 source-only finding: src/data/vehicles.ts CAR_MAKES contains two
exact Wuling entries with10/14 models,18 unique total/6 overlap.
getModelsForYear first-match semantics omit second-only8; raw make
consumers may produce duplicate same-key/value Wuling options.
A future bounded consolidation must preserve all18 exact saved string
values in a stable union at the first Wuling position, non-Wuling order,
current model-year ranges/2002 brand cutoff, category logic, engines,
aliases/resolver/scoring. MakeModels has make/models only, no invented IDs.
Do not simply delete either entry's unique models or invent year data.
NOT implemented/runtime/browser/API accepted here.

Native authority/whole baseline-recovery/compatible atomic commerce-stock/
hosting/QA-device/owner/main/live and47/12/5/2 remain OPEN; missed Day2
milestones are not closed by this slice.22 October2026 21:00 Asia/Manila
remains at risk, with no supported full-scope forecast.

## Whole-file LF pins

Four changed implementation/CI files plus thirteen retained whole files.
Retained files equal parent in full LF content; no old cohort reacceptance.

- src/lib/catalog-suggestions-read.test.ts: 23410 LF bytes; SHA256 ac51ecf22108e3ad1984c22e1a21fc7a3c31dce35dc95a7e70bedd1817227fc1

- src/lib/parts-search.functions.ts: 12319 LF bytes; SHA256 af84e88c1d806d109897ddd83b0c000edff12d033dd134dcd5d7df944b00d055

- .github/workflows/ci.yml: 37174 LF bytes; SHA256 a18729258ceff41d7427d84a01395d123b4794e196ae7f5387a140c54f2c8eb4

- scripts/ci/native-commerce-ci.test.mjs: 63394 LF bytes; SHA256 fd56b7c8f608c102c29845df38bb6713a3df1d3c95a65fcd41ed461b5e540bf5

- src/lib/used-parts-search-read.test.ts: 27506 LF bytes; SHA256 0ffff0b75e8d35d2cad25eeef347e0de654b0ebd71f5ff3a277f34bc824be721

- src/lib/used-parts-browse-read.test.ts: 19627 LF bytes; SHA256 879e0cfa2a22c0999acebd1fb5157fe671f17f59796f48760b92509006b22747

- src/routes/parts.index.tsx: 14777 LF bytes; SHA256 3f482a9b9f7953acce8a9b5b3e1b1a5f49fca4dcafe825f7cd56c5e9c97eb898

- src/routes/parts.index.used-read-states.test.tsx: 21898 LF bytes; SHA256 c23a6e244c9cf1eef293dfe9fc8abc2e6edde108094c370484f0c404e68836e7

- src/routes/parts.network.tsx: 36504 LF bytes; SHA256 7df9433eafe9d87489c6bfe5170155de083e2420009f95698bc0791944f92ef3

- src/routes/parts.network.selector-labels.test.tsx: 18356 LF bytes; SHA256 217c0230b078f3833e5f07325d283dff9ece321e3f9ff036a1a01dcc1ada6665

- src/routes/parts.network.read-states.test.tsx: 33929 LF bytes; SHA256 098d9d5021ba16edb23053e7ce83df5812e670de012cc9402d50e2a97153d1df

- src/routes/\_authenticated/parts.my-requests.tsx: 15116 LF bytes; SHA256 b1901b41ce26b9bfe505cd79a65f3344f0813130b59d3e68901030e6934779ca

- src/routes/\_authenticated/parts.my-requests.private-lifetimes.test.tsx: 39844 LF bytes; SHA256 e2d51ffe4dd51217023b94456e933cbeb447f404529a6c21479e1d882c74a7a9

- src/integrations/supabase/auth-middleware.ts: 2356 LF bytes; SHA256 3c16c38eda5e4213aaac23a16194722ca413ec454aa8006f4b48a7e586f51868

- src/lib/parts-catalog.functions.ts: 8796 LF bytes; SHA256 96d4e8a75b3739e04779661ab8b02bdcae1431de58808e67024c43fc8ab5db22

- src/lib/parts-analytics.functions.ts: 10498 LF bytes; SHA256 d60f17486dedf0f2e2b7c444fc54d4db52804f350e2f7bb68b5353656c390213

- src/components/marketplace/marketplace-toolbar.tsx: 4506 LF bytes; SHA256 1443d1e14839034f932a93197f5c9a057dfe7a2909ca8c96084ec4bc322554a2

## Explicit owned files

Only the four changed implementation/CI files above, this evidence and:

- docs/365_DELIVERY_BOARD.md
- docs/365_COMPLETION_CHECKLIST.md
- docs/CUSTOMER_360_BUILD.md
- docs/365_SEVEN_DAY_COMPLETION_PLAN.md
- docs/365_RELEASE_ACCEPTANCE_LEDGER.md
