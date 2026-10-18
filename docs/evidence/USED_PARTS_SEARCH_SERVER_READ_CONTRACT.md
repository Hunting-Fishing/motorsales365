# Used-parts search server READ contract

Recorded 18 October 2026. Parent:64deacbd040dab19a2e789b696a6f0af84b677f2.
Containing subject:`Reject malformed used-parts search read responses`.
Same [draft PR68](https://github.com/Hunting-Fishing/motorsales365/pull/68).
LOCAL implementation/test/review candidate, NOT published/main-ready/
isolated real-role/API/device verified/owner accepted/deployed/live.

## Selected implementation and correspondence

Only searchUsedParts changes. A handler-body catch throws a fresh fixed
'Used parts search could not be loaded.'. It covers dynamic import/export
access, fluent build, transport/provider/result access, fitment ID processing,
local filtering, scoring, ranking and mapping throws. Fitment top data must
be an array ONLY when truthy make dispatches its query; listings must always
be an array. Genuine[] remains valid. The no-make local[] seed is not a failed
read. Nullish/nonarray responses no longer become healthy empty by fallback.

POST, original plain validator and async handler parameters remain. Validator
and parameter-binding failures before body catch are unchanged/unsanitized.
Original defaults/nulls/part-number-only trim and Math.min(limit??60,120)
remain, including negative/fractional/NaN/infinity/numeric-string behavior.
Candidate limit remains Math.max(limit\*2,120); result native slice behavior
remains. No Zod/lower-bound/integer/input schema or per-row schema is added.

Two independent production reviews clear. Exact12 SDK call-expression AST
vectors match parent: fitment4, candidate7, optional OR1. Initial broad
method-name inventory13 included Array.from, a NON-query; it was never accepted
as13 SDK calls or a failed comparison. No old failed map serializer reused.
Entire retained handler-body AST equals parent after ONLY dropping the two
old/new error guards, removing the exact two top nullish wrappers and
unwrapping the new try. Method/full validator/async parameters AST equal.
Original projections/status/category/4000 fitment limit/candidate bound,
fitment ID dedupe/OR/local filters/OEM/part number,1/2/3 maximum score,
attribute fallback/year bounds/boost-score-created sort/slice/map arguments
are retained. Selected long-line wraps are formatting only.

Entire outside-export spans match parent LF, preserving mapListing,
browseUsedParts and suggestCatalogParts. Existing privileged public admin
reader is retained, NOT endorsed/granted/newly authorized. No Auth/role/
RLS/permission/financial-stock writer/SQL/schema/migration change.
A catch does NOT prove framework-wide serialization or provider availability.
Array guards are NOT full fitment/listing/media/price schemas; nonthrowing
undefined/NaN/default/falsy/coercion outcomes remain.

| Selected span            | Size          | SHA256                                                           |
| ------------------------ | ------------- | ---------------------------------------------------------------- |
| Parent searchUsedParts   | 5953 LF bytes | 52c5ca457358611e64ee6d03c58af9fa8bb4ab35196aefff60365ad1da42ed4e |
| Current searchUsedParts  | 6516 LF bytes | cfce620f5e48b00f38a32e6e57f4411df41c69d45312f204503522603ffe4eb7 |
| Complete retained prefix | 249 LF bytes  | fba8963a441a168c0842b533e78bdb7159abe8c5630b187136b417fcc73db003 |
| Complete retained suffix | 5253 LF bytes | 48009eb2bfd8bcb1533290b2a2de975604a31dedbbacb4ea5873c51106ab668c |

## First actual validation, not inherited acceptance

- FIRST focused:`npx vitest run src/lib/used-parts-search-read.test.ts --maxWorkers=1`;
  112/112, one file,2.10s/tests282ms, actual exit0,0fail/skip/cancel.
- FIRST new parsed-YAML group:`node --test --test-name-pattern='Used parts search server read stays mandatory and single-worker' scripts/ci/native-commerce-ci.test.mjs`;
  1/1,121.4897ms/subtest3.3203ms, actual exit0,0fail/skip/cancel.
  Ran before the focused112; separate, NOT combined113 runtime acceptance.
- FIRST normal CLI ESLint, same changed source/new test/CI guard: actual
  exit0,0errors/six source no-explicit-any warnings; test/guard0. NOT
  warning-free. No changed-line fallback or lint correction used this turn.
- FIRST normal full `npx tsc --noEmit`: actual exit0/no diagnostics.
  The process initially remained running; root waited through actual exit
  before further validation. No inferred success or heavy-check overlap.
- Heavy root checks serialized. Source/test behavior frozen after112.
  No NEW preparation/edit/runtime/type/lint/SQL failure or alternative.
  All historical stops and consumed alternatives remain, no fresh budget.

Root and independent reviewer read ALL790 test lines in complete bounded
chunks.112expanded=18plain+94parameterized: outside source groups62
(14plain+48parameterized), fitment23 and listing27. The two source groups
include4/8 builder failures respectively, plus each3 transport/3 provider/
6 nonarrays/3 malformed envelopes/2 getters/2 plain deferred cases.

Tests execute actual validator/handler/mapper using synthetic registration
and dynamic admin-export getter, two isolated fluent source fixtures.
SDK construction throws if called and is zero after every case. No env/key/
real client.server/SDK/provider I/O or other export/writer invocation.
Fake queries RECORD, not execute projection/filter/order/limit/RLS semantics.
Dynamic export-getter failure is NOT actual rejected import-loader proof.

Coverage includes exact source order/query arguments/defaults/nulls/unknown
input stripping;10 legacy limit forms and native slice; frozen inputs/
mapped DTO/media/attribute identity; actual local key/system AND filters/
singular-system fallback/OEM substring+legacy nullish/part-number matching;
seven fitment-score cases, maximum not sum, attribute fallback and no-make
behavior; Date-only fixed clock for future-vs-equal boost/score/created rank.
Both source builders (including both listing orders/OR), raw transport/
provider with rows/fresh generic Error identity, malformed containers/
envelopes/getters, deferred no-early-advance/one settlement, fitment and
listing processing/mapping failures and pre-body raw boundaries are covered.
Date-only fakes restore after each; ordinary waits/deadlines unchanged.

NOT real framework serialization/Auth/JWT/session/membership/API/RLS/DB/
native authority/row-column privacy/authoritative live stock/real-device/
durable reconciliation/full recovery/owner/release proof. Prior used-browse73,
network73/hub27/My Requests72 and historical cohorts were NOT rerun or
reaccepted. No combining112 with older results.

## CI and LF custody

New mandatory unconditional2min/maxWorkers1
'Used parts search server read contract (synthetic server, never quarantined)'
follows browse READ. Parsed guard preserves six jobs,25min unit/native,15min
OCR, existing quarantine/native/manual/realOCR/noDocker. No own-head Linux/
full-head runtime headroom/build/API/native/device/owner/live inference.

Four changed and twelve retained whole-file LF pins follow. All retained
whole files match parent. Prefix/suffix equality is separately pinned above.

| File                                                                    | Size           | SHA256                                                           |
| ----------------------------------------------------------------------- | -------------- | ---------------------------------------------------------------- |
| src/lib/used-parts-search-read.test.ts                                  | 27506 LF bytes | 0ffff0b75e8d35d2cad25eeef347e0de654b0ebd71f5ff3a277f34bc824be721 |
| src/lib/parts-search.functions.ts                                       | 12018 LF bytes | adc8b6b8e86d52f5c29b5fb05ae1422922e1d55830dccd45f7ce949b488319e8 |
| .github/workflows/ci.yml                                                | 36969 LF bytes | 50b6b2f1da2c2eed46fbfd5027c9b69f5aaae6b87d749459823f283d67bedcb8 |
| scripts/ci/native-commerce-ci.test.mjs                                  | 61458 LF bytes | 8a19f723fa570cd7566066aeca36cf95afa2ec60960ad9695edbc96d6199a821 |
| src/lib/used-parts-browse-read.test.ts                                  | 19627 LF bytes | 879e0cfa2a22c0999acebd1fb5157fe671f17f59796f48760b92509006b22747 |
| src/routes/parts.index.tsx                                              | 14777 LF bytes | 3f482a9b9f7953acce8a9b5b3e1b1a5f49fca4dcafe825f7cd56c5e9c97eb898 |
| src/routes/parts.index.used-read-states.test.tsx                        | 21898 LF bytes | c23a6e244c9cf1eef293dfe9fc8abc2e6edde108094c370484f0c404e68836e7 |
| src/routes/parts.network.tsx                                            | 36504 LF bytes | 7df9433eafe9d87489c6bfe5170155de083e2420009f95698bc0791944f92ef3 |
| src/routes/parts.network.selector-labels.test.tsx                       | 18356 LF bytes | 217c0230b078f3833e5f07325d283dff9ece321e3f9ff036a1a01dcc1ada6665 |
| src/routes/parts.network.read-states.test.tsx                           | 33929 LF bytes | 098d9d5021ba16edb23053e7ce83df5812e670de012cc9402d50e2a97153d1df |
| src/routes/\_authenticated/parts.my-requests.tsx                        | 15116 LF bytes | b1901b41ce26b9bfe505cd79a65f3344f0813130b59d3e68901030e6934779ca |
| src/routes/\_authenticated/parts.my-requests.private-lifetimes.test.tsx | 39844 LF bytes | e2d51ffe4dd51217023b94456e933cbeb447f404529a6c21479e1d882c74a7a9 |
| src/integrations/supabase/auth-middleware.ts                            | 2356 LF bytes  | 3c16c38eda5e4213aaac23a16194722ca413ec454aa8006f4b48a7e586f51868 |
| src/lib/parts-catalog.functions.ts                                      | 8796 LF bytes  | 96d4e8a75b3739e04779661ab8b02bdcae1431de58808e67024c43fc8ab5db22 |
| src/lib/parts-analytics.functions.ts                                    | 10498 LF bytes | d60f17486dedf0f2e2b7c444fc54d4db52804f350e2f7bb68b5353656c390213 |
| src/components/marketplace/marketplace-toolbar.tsx                      | 4506 LF bytes  | 1443d1e14839034f932a93197f5c9a057dfe7a2909ca8c96084ec4bc322554a2 |

## Next dependency, scope and stopped actions

Five central docs retain their COMPLETE parent histories apart from Prior
heading. Only NEW six-document deltas are reviewed; no closure of old
aggregate-authority ledger-tail/audit/bulk/padded-reader PARTIAL acceptance.
Audit file untouched, NOT read/appended/reassigned/reaccepted. All16 audit
IDs/fix order and18+N1–N3 retained. A10 PARTIAL; A02 durable/no-loss/offline/
backlog/selected-tow/mark-ACK affected-row and A07 live Notes privacy OPEN.

NEXT independent source-only finding: suggestCatalogParts still throws raw
provider errors and maps (rows??[]) to successful empty suggestions; malformed
containers or processing may propagate uncontrolled errors. Preserve POST/
plain validator/default6 cap12, dynamic admin import, parts_catalog exact
projection/active/sort_order asc/limit60/conditional category.in; token exact
+3/partialword>3 +1, make +1/-2, model +1/-1, year penalty-1, score filter/
stable descending sort/slice and seven-field DTO/Number-null conversion.
NOT implemented/accepted/API-exploited here or a new native/privacy policy.

Published577c unit117292126712 terminal UNKNOWN: NO PUSH/cancel/elapsed-time
inference/unchanged CodeReview/status/log/CLI/dashboard/connector fallback.
My Requests UI STOP first71/72+failed isolated alternative/exact stage unknown
remains; new112/CI/type/lint does NOT reopen it. All older CodeReview/Auth-
source/manual-label/final-pin/hosting/recovery/A12policy/bulk/auditDIFF/
twoA07reader/oldledger/wildcard/Markdown stops and consumed alternatives
persist; no repeated unchanged asks or new budgets.

No grants/generated/dependencies/Storage/hosted/Buddy/366 mutation or real
private/customer/notification/financial/stock action. Unknown financial/
stock/Storage outcomes durably reconcile before retry. Deployment unchanged;
native authority/whole recovery/compatible atomic commerce-stock/hosting/
QA-device/owner/main/live gates OPEN. All18+N1–N3/47/12/5/2 and failed Day2
milestones/access/capacity/policy gaps remain.22Oct21:00Manila at risk,
no supported full-scope forecast or silent smaller MVP.
