# Used-parts browse server READ contract

Recorded 18 October 2026. Parent: 23050767c59a0c1184c81285df244345a2a8c709.
Containing subject: `Reject malformed used-parts browse read responses`.
Same [draft PR68](https://github.com/Hunting-Fishing/motorsales365/pull/68);
LOCAL candidate, NOT published/main-ready/deployed/live or owner accepted.

## Implemented boundary

Only browseUsedParts changes. Handler-body errors now become a fresh fixed
'Used parts could not be loaded.'. The catch includes the dynamic import
and its exported client access, query building/await/result extraction and
mapping. Array.isArray rejects null/undefined/nonarray top data, so those
values cannot become successful empty. A genuine empty array still returns
a new mapped empty array; normal rows retain the unchanged mapListing(l,0).

The original POST/plain validator/handler parameters and all seven fluent
query calls are unchanged: from(listings), exact original projection,
active status, parts/salvage category filter, boost descending/nullsFirst:false,
created descending, data.limit. systems remains accepted/defaulted but unused.
limit remains Math.min(input.limit??30,120), without new lower/integer/type
validation. Original validator and parameter-binding failures before the
body catch remain unsanitized. Existing privileged supabaseAdmin read is
preserved; this work does not establish its authorization/privacy suitability
or grant any new access. No other export/helper/writer changes.

Container acceptance is NOT a per-row/media/price schema. Null/undefined rows
or throwing getters can fail generically, but nonthrowing undefined fields,
NaN prices and existing media conversions remain. A handler catch is NOT
framework-wide serialization/error handling or real provider availability.

## Exact verification and limitations

- FIRST focused: `npx vitest run src/lib/used-parts-browse-read.test.ts --maxWorkers=1`;
  73/73, one file,2.04s/tests135ms, actual exit0,0fail/skip/cancel.
- FIRST new parsed-YAML group: `node --test --test-name-pattern='Used parts browse server read stays mandatory and single-worker' scripts/ci/native-commerce-ci.test.mjs`;
  1/1,126.8759ms/subtest4.8717ms, actual exit0,0fail/skip/cancel.
  Separate guard result, NOT combined74 runtime acceptance.
- FIRST normal `npx tsc --noEmit`: actual exit0/no diagnostics.
- FIRST same-three-file CLI ESLint: actual exit1, reported304 errors/six
  warnings. Output20239tokens exceeded4500cap and was clipped, NOT complete
  per-message evidence. ONE installed-ESLint LF/parent diagnosis, actual
  exit0, found two identical parent format errors at98/110 and six warnings;
  new test and guard were clean. Diagnostic only, not lint acceptance.
- ONE reviewed LINT alternative, CONSUMED: normalize304 server CRLF→LF only,
  verify tested LF hash unchanged, stage four explicit implementation files,
  then run SAME installed ESLint rules/config on SAME three source/test/guard
  files using existing fatal-or-changed-line policy over git diff -U0 HEAD.
  Actual exit0: zero changed errors/warnings,0fatal; source19 changed lines,
  new test ALL598 lines, guard46 changed lines. Two errors/six warnings remain
  pre-existing elsewhere. NOT a whole-file lint pass. No rule suppression,
  ignored test lines, asserted-zero fallback, source token/test/timer change.
  Recurrence stops that affected lint action; no second guessed alternative.
- Heavy validation serialized through actual exit. No executable source/test
  behavior changed after73. LF normalization preserves its tested hash.
  Selected export is formatted; the two unrelated parent formatting errors
  are intentionally retained, so do NOT claim whole module formatting clean.

Tests execute actual registered validator/handler/map with synthetic framework
and a mocked client.server export getter; SDK construction throws and is zero
after every case. Other exports register only, never execute. No env/key read,
real client.server import, client SDK/provider I/O or writer call. Dynamic
export-getter failure is covered, NOT actual rejected module-loader proof.

73 expanded cases (10 plain+63 parameterized) cover registration, exact seven
query vectors/selection/order/limit and mapped full DTO/media with frozen input;
genuine[]; systems/unrelated-key behavior; ten legacy limit forms; validator/
parameter failure boundaries; client/export/build/transport/provider failures,
fresh generic identity including generic-looking provider errors; malformed
top data/envelopes/getters; seven mapping throws; retained price/media/falsy
value conversions; deferred success/rejection, single settlement/no SDK retry.
One reviewer arithmetic decomposition initially said14+59; corrected10+63,
total always73. Original decomposition NOT accepted; no reread/rerun or change.

Fake fluent query RECORDS but does NOT execute projection/filter/order/limit.
No real Auth/JWT/session/membership/native authority/API/RLS/DB/provider,
row-column privacy, real browser/device, authoritative live stock, durable
reconciliation, full recovery or owner/release acceptance is established.
The former hub27/network73 and other cohorts were NOT rerun/reaccepted here.

## Source correspondence and CI

Two independent production reviews clear. Method/validator/parameters,
seven query call AST vectors and retained import/query/return statements equal
parent after ONLY removing old/new error guards and normalizing the old
(listings??[]) wrapper. ALL complete before/after-export spans match parent
LF, including searchUsedParts, suggestCatalogParts and mapListing.

One pre-review evidence-only export-name correction used the observed
suggestCatalogParts name instead of an inferred absent name. This documentation
correction is consumed; no source/test change, new runtime trial or stopped
reader resumption.

One precommit metadata-command alternative CONSUMED: PowerShell parsed an
unquoted HEAD^{tree} revision as a script block, causing git exit1/ambiguous
encoded argument. ONE literal-quoted revision argument returned exact current
HEAD23050767c59a0c1184c81285df244345a2a8c709 and tree4f71128f11b8b4938503b628296749a17c6d2334,
actual exit0. No files/tests changed; recurrence stops that affected command,
no second guessed correction/new budget.

| Selected span           | Parent/current LF bytes | SHA256                                                           |
| ----------------------- | ----------------------- | ---------------------------------------------------------------- |
| Parent browseUsedParts  | 939 LF bytes            | d444e0ffd249d6a1ccbf4c47a55f5398a3751e792c9a3b3aa8725b6c212306c2 |
| Current browseUsedParts | 1130 LF bytes           | ae931bed8b744c0f7d90bd4885b11400ca4e55a94c8fc046368c7c313572b17c |
| Entire retained prefix  | 7116 LF bytes           | 5aee1c608cbc74bf3008eee3b5b2885c4c6a46deb10454174ad6e6dbb2ed8d80 |
| Entire retained suffix  | 3209 LF bytes           | 8ea2c5f967b3c417596a57ffc019c0122ff97292e0ad0c061eb23446f7d99e9b |

New mandatory unconditional2min/maxWorkers1 CI step
'Used parts browse server read contract (synthetic server, never quarantined)'
follows hub UI. Its new parsed-YAML guard retains six jobs,25min unit/native,
15min OCR, existing quarantine/native/manual/realOCR/noDocker. No own-head
Linux/full-head runtime headroom/build or inherited parent-pass claim.

## LF source custody

Four changed and eleven retained whole-file pins follow. Retained files are
LF-identical to parent; test/source behavior was frozen after passing73.

| File                                                                    | Size           | SHA256                                                           |
| ----------------------------------------------------------------------- | -------------- | ---------------------------------------------------------------- |
| src/lib/used-parts-browse-read.test.ts                                  | 19627 LF bytes | 879e0cfa2a22c0999acebd1fb5157fe671f17f59796f48760b92509006b22747 |
| src/lib/parts-search.functions.ts                                       | 11455 LF bytes | 688603841293d5364e82dfb0928cd040ea95f1f55fdd54886725bc548543eb6a |
| .github/workflows/ci.yml                                                | 36768 LF bytes | 2f7ba91a22cd9b6872ea37fe78e4fae08c72e0ec04d30c874789f84b813f973b |
| scripts/ci/native-commerce-ci.test.mjs                                  | 59528 LF bytes | d50875cdf0d4cc80255708559b9b603b1b2a4486d4ead48b6499bbeebae89bec |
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

## Delivery, next dependency and stopped-action custody

Five central docs retain their COMPLETE parent histories apart from the Prior
heading. New six-document deltas only; NOT closure of old aggregate-authority
ledger-tail/audit/bulk/padded-reader PARTIAL reviews. Audit file untouched and
NOT read/appended/reassigned/reaccepted. All16 IDs/fix order retained; A10
PARTIAL, A02 durable/no-loss/backlog/selected-tow/mark-ACK and A07 live Notes
privacy OPEN. All18 existing workflows plus N1–N3 remain in scope.

Next independent source-only finding is searchUsedParts in the same module:
raw fitment/listing errors and nullish-array normalization remain. Preserve
its original POST/plain validator,4000 fitment limit, listings query and
make/part/system/OEM/PN filters,1/2/3 scoring and attribute fallback,
boost/score/date sort, limit slice and mapListing(l,score). NOT implemented/
accepted/API-exploited here, not the earlier network stock search73 cohort.

Published577c unit117292126712 terminal UNKNOWN: NO PUSH/cancel/elapsed-time
inference/unchanged CodeReview/status/log/CLI/dashboard/connector fallback.
My Requests UI STOP first71/72+failed isolated alternative remains; no new
73/type/lint/CI evidence reopens it. All older CodeReview/Auth-source/manual-
label/final-pin/hosting/recovery/A12policy/bulk/auditDIFF/twoA07reader/oldledger/
wildcard/Markdown stops and consumed alternatives persist, no repeated asks.
No unchanged new73/newCI1 or historical cohorts rerun.

Only local selected SERVER READ behavior changes; no Auth/role/RLS/permission/
financial-stock writer/SQL/schema/migration/grant/generated/dependency/
Storage/hosted/Buddy/366 mutation or real private/customer/notification/money/
stock action. Unknown financial/stock/Storage outcomes require durable
reconciliation before retry. Deployment state unchanged; main promotion,
native authority/whole recovery/compatible atomic commerce-stock/hosting/
QA-device/owner/main/live gates remain OPEN. All18+N1–N3/47/12/5/2 and missed
Day2 milestones retained.22Oct21:00Manila remains at risk with no supported
full-scope forecast or silent smaller MVP.
