# Wuling catalogue identity — local A09 data candidate

Recorded 18 October 2026. Branch completion/365-seven-day-integration.
Parent82820f9a3f7d775de68289c76a8e3fe01f0f3e33; containing commit subject
`Consolidate Wuling catalogue without losing models`.
Same [draft PR68](https://github.com/Hunting-Fishing/motorsales365/pull/68);
fresh initial Git/branch/canonical remote/artifact checks retain
remote577c4610befe9246c1ccca0b2c8bfaf6042e2f97/main70ab892a8b7c05eac288ea4a6cce7a002d316f00,
non-main base/zero attached worktrees. No push/cancel/deployment/stopped
external diagnostic call. LOCAL implementation/focused tests, not isolated
real-role/API/device verified/owner accepted/main ready/deployed/live verified.

## Intentional data change and complete correspondence

Only two Wuling CAR_MAKES objects in src/data/vehicles.ts change.
The first retains the exact Wuling make string and first10 model strings.
Append the second entry's eight previously unique models in original order,
then remove the redundant second object. Exact final stable union:
Hongguang; Hongguang Mini EV; Bingo; Bingo S; Almaz; Air EV; Cloud EV;
Cortez; Starlight; Xingguang; Confero; Confero S; Formo; Alvez; Almaz Hybrid;
Almaz RS; Mini EV Macaron; Mini EV Cabrio.

Two independent production reviews plus root complete source custody clear:
two parent objects10/14 models with6 overlap become one18-unique-model
object at the same zero-based index97 (between Skywell and Leapmotor).
First10 remain an exact prefix. All non-Wuling objects retain exact LF
content and relative order. First object outside ONLY its model-array
literal matches parent. ENTIRE module outside two parent/one current
objects is LF-identical:100103 LF bytes/
ee8edd90ec1b688a10b77962bab42c4e0ecabd2c735bcc059f6b293e22434848.
No whole-file reformat or helper/normalizer/year/category/type policy change.

Parent whole100647 LF bytes/67eb5e3434869ce1c1187717eb1f05d15becb59444579f141acc6f524dd72af6.
Current whole100489 LF bytes/e4328f2f551c8514ba751fea44776888bc7afb26fbf568ef0ee3c0b4cc8cc763.
Exact selected complete object-line blocks:

- first parent231 LF bytes/950687eb5e01fdee32a0f813dd89a72684f9127a1a1f60c7cc10797790a546b4
- second parent313 LF bytes/10b9bf35ee44cf4a8aad8211b9d5360df17175e714dfaec3ae7d8955b3a25a37
- current386 LF bytes/86166aa4cc5809d857379f3ecf72bedf9449f6e6da6d6bc734a91dda0bbc6ff5

Root three retained spans also match:59091 LF bytes/
87f5749c4529e9d89772ed8350310b6d9787b13c40bee8fe795fc00e7a348030;
7106 LF bytes/900028b31bb2065d11d60d0766e7a3bce2b13eb3f27125196c15e987fe04c8ed;
33906 LF bytes/f03afdc44893767c72d4bdf5eb80dcd0f51926b51cc0bf6aa71edd0eeef737f7.

## Preserved semantics and limits

MakeModels still has make:string/models:string[] only; no invented UUID/
numeric ID, normalization/renaming, saved-record rewrite or migration.
Existing Wuling year-map entries stay Hongguang2010, Hongguang Mini EV2020,
Air EV2022, Almaz2019, Bingo2023 (all original open-ended ranges). These are
pinned existing SOURCE values, not newly researched vehicle-year facts.
Unmapped models retain existing visible defaults. The independent2002
make-first-year cutoff is unchanged. getModelsForYear lowercases but does
not trim make; modelMatchesYear uses existing trim/lowercase normalization.
Existing non-motorcycle categories still select CAR_MODEL_YEARS; no repair
or new interpretation of that retained behavior here.

First-match consumers now reach the full union; raw make options no longer
have two exact Wuling entries from this data array. Actual discovered
imports are eight runtime consumers and one garage type-only import.
All nine files remain whole-file LF-identical to parent. Engine/alias/
resolver code is untouched. Model strings moving earlier in a full resolver
scan do NOT prove every ambiguous free-text outcome identical. No actual
browser/picker/saved-record hydration/API/native fitment/year-fact/global
catalogue-uniqueness/full-A09 or live acceptance is inferred.

Migration impact: no SQL/schema/generated/grant/dependency change or
saved-data rewrite. No hosted/private API/Auth/customer/notification/financial/
stock/Storage/Buddy/366 action. This is a local data-array repair only.

## Actual first trials and retained CI

FIRST focused:
`npx vitest run src/data/vehicles.wuling.test.ts --maxWorkers=1`
50/50 in one file2.08s/tests63ms, actualexit0, zero failures/skips/cancellations.
Complete227-line assertion review independently verifies8 plain+42
parameterized (2falsy-year+4case+8formerly-hidden+5mapped+13unmapped+
5make-gate+5other-category). Actual data module/helpers execute directly,
no mocks/provider/Auth/SDK/I/O/fake timer or timeout change. Frozen expected
models/ranges, exact strings/order/references, formerly hidden reachability,
five pinned boundaries,13 unmapped defaults, distinct normalization,
make-gate/category-map behavior, sorted copy/Other-last/nonmutation and
current-year-plus-one→1920 dropdown contract are covered. Position test pins
neighbors; independent source correspondence additionally pins index97.
NOT UI/browser/device/real saved-data/native/model-year-fact proof.

FIRST new parsed-YAML:
`node --test --test-name-pattern='Wuling catalogue identity stays mandatory and single-worker' scripts/ci/native-commerce-ci.test.mjs`
1/1 in3835.6287ms/subtest592.6153ms, actualexit0, zero fail/skip/cancel.
Ran BEFORE50; distinct cohort, NOT combined51 runtime acceptance.
New mandatory unconditional2min/maxWorkers1
'Wuling catalogue identity (synthetic data, never quarantined)'
follows catalogue-suggestions READ. Exact workflow outside four new step
lines and guard outside48 new group lines match parent LF. Six jobs,
25min unit/native,15min OCR/quarantine/native/manual/realOCR/noDocker remain.
No own-head Linux/full-head runtime headroom/build/device/owner/live inference.

## Lint failure, one consumed alternative and actual type result

Repository workflow explicitly uses changed-line ESLint. Root read the
complete unchanged scripts/ci/eslint-changed-lines.mjs. Local adaptation
uses staged+working git diff -U0 HEAD rather than the committed CI base...HEAD
range, with SAME installed ESLint/config/rules and fatal-or-changed-line
policy. Exact three result paths and all227 new test lines are required;
source8/test227/guard48 changed lines, no zero-result fallback. No altered
rules/ignore/config/assertions/deadlines. No false no-changed-files success.

FIRST actual lint exit1:8 added-source errors, all prettier Delete-CR,
0 changed warnings/0 fatal; test/guard zero. Original report outside changed
lines4608 errors is separate, not combined with final counts. ONE diagnosis
verified the eight exact CRLF-only messages and tested LF source pin.
ONE reviewed mechanical4632 CRLF→LF-only correction converted raw105121
bytes to LF100489 while preserving ENTIRE tested LF text and SHA256
e4328f2f551c8514ba751fea44776888bc7afb26fbf568ef0ee3c0b4cc8cc763.
No source token/model/helper/test behavior or assertion change.

SAME lint code/files/rules/policy final actualexit0:0 changed errors/
0 changed warnings/0 fatal.44 source errors OUTSIDE changed lines remain.
No parent lint was run; no whole-file lint/format-clean or pre-existing-only
warning attribution. Selected LF object fragment and nine other whole owned
files are formatted; the unrelated old44 problems are not repaired here.
Lint alternative CONSUMED. Recurrence STOPS this affected action, no second
guessed repair/new budget absent changed cause/configuration/owner direction.
LF-only normalization does NOT require rerunning the unchanged50 tests.

FIRST normal full `npx tsc --noEmit`: actualexit0/no diagnostics.
Heavy root CI/runtime/lint/type validation awaited ACTUAL exits; no new
sequencing deviation. No runtime/test/type/SQL alternative consumed.
No executable source-token or test behavior change after50. Do NOT rerun
unchanged50/newCI1 or any historical cohorts.

## Preparation, stops and next dependency

Board read FIRST. Applicable ancestor/repository AGENTS inventories had no
applicable hits. Memory registry had two unrelated Unity/cwd hits, not
relevant memory used. OpenAI Docs skill fully read; direct official search
and actual linked October9 dot page fetched BEFORE initial automation
snapshot. Pure local catalogue task, no Supabase request/new SDK feature
or stopped Markdown/changelog/CodeReview route. Current changed five
authority prefixes/preambles read separately with strict unique ordered
markers/full metadata/actualexit0. Audit file untouched/not read/appended/
reassigned/reaccepted. New six-document review is not acceptance of old
bulk/audit/aggregate-ledger/padded readers or whole candidate.

NEXT bounded independent A09 verification is actual
src/components/parts/fitment-bar.tsx. Independently inspected complete246
lines: real raw CAR_MAKES and first-match model list/native Year/Make/Model
selects, NO model-year filtering/API/Auth/Supabase reader. New isolated
synthetic UI tests should keep actual data/native options and verify one
Wuling/all18 exact selectable models, callback/string-year/365_parts_ymm
sessionStorage and Search /parts/search DTO, stored second-only-model
hydration/remount, and different/same/empty make model-clearing rules.
Router-only mock as needed; no component refactor, invented once-only/
StrictMode callback guarantee or A08 remap. This future UI evidence is
NOT implemented/accepted here; real browser/device remains separate.

All16 audit IDs/fix order and18+N1–N3 stay in scope. No whole-A09 status
reclassification or fully-closed count inferred from this data portion;
A10 remains PARTIAL. A02 durable/offline/backlog/selected-tow/mark-ACK
affected-row proof and A07 live Notes privacy OPEN. Published577c
unit117292126712 terminal UNKNOWN: NO PUSH/cancel/elapsed-time inference/
unchanged CodeReview/status/log/CLI/dashboard/connector fallback.
My Requests UI first71/72+failed isolated alternative remains STOPPED; no
new50/type/lint/CI reopener/third trial/guessed repair/instrumentation/
reassignment/timer/assertion weakening. All older CodeReview/Auth-source/
manual-label/final-pin/hosting/recovery/A12policy/bulk/auditDIFF/twoA07reader/
oldledger/wildcard/Markdown stops and consumed alternatives persist.
Unknown financial/stock/Storage outcomes require DURABLE reconciliation.
Native authority/whole recovery/compatible atomic commerce-stock/hosting/
QA-device/owner/main/live/47/12/5/2 and missed Day2 milestones remain OPEN.
22 October2026 21:00 Asia/Manila remains at risk, no supported full-scope
forecast or silent smaller MVP.

## Whole-file LF pins

Four changed files plus fourteen retained whole files. No old test cohort
runtime acceptance inferred from unchanged content.

- src/data/vehicles.ts: 100489 LF bytes; SHA256 e4328f2f551c8514ba751fea44776888bc7afb26fbf568ef0ee3c0b4cc8cc763

- src/data/vehicles.wuling.test.ts: 9647 LF bytes; SHA256 d2eae8cd709ebb3b3ba3dad1bf27e9473ee77041f57ac383a1288659e54a830a

- .github/workflows/ci.yml: 37354 LF bytes; SHA256 102ced5867dba536a661532fb1674467a161ad847f0da67506bcaf43f8ec3459

- scripts/ci/native-commerce-ci.test.mjs: 65307 LF bytes; SHA256 79d53a8068c5a9f112d21a70d698943187d5cd8a103d16e337cb3a814d19e6d5

- src/components/vehicle-picker.tsx: 15320 LF bytes; SHA256 e978a47e0bd1fe58a61599808bd4bd1dfd70999496c4137912bb278dd46a036b

- src/lib/vehicle-resolver.ts: 3819 LF bytes; SHA256 e7e112847d3cddedd355b4c94b5ec3d0ce0f0f8289d239667a875a02e8fa2909

- src/routes/admin.shop.tsx: 67039 LF bytes; SHA256 f272ba6803988d3a50a80aca490ec011358550ab5199d9377508062e3037210b

- src/lib/vehicle-aliases.ts: 9458 LF bytes; SHA256 a53a664e4c8019c270fae748f7fdd17ab4399676e019e4d5d03a3289c0b36e6b

- src/lib/garage.ts: 4039 LF bytes; SHA256 c07a461af79fa5c1653cabbe8953c467f7bda2802e09a488883666b856ca2996

- src/components/parts-wanted/vehicle-engine-picker.tsx: 4972 LF bytes; SHA256 42562d4bbc781c905894686c9fedb65d337981176ca47b885a09856f22f7b00e

- src/components/shop/vehicle-fitment-picker.tsx: 9448 LF bytes; SHA256 e231e39ba28fa60f8c37f8a75c26f9fa5ba3a8aac6a70fae9eb785e6a1696362

- src/components/parts/fitment-bar.tsx: 9235 LF bytes; SHA256 2ac677d94c8a074ce0010a975b823c894d120f8aa3566620d125fc87787a328f

- src/components/parts/parts-wizard.tsx: 18198 LF bytes; SHA256 4569e11b0adfc4f089de659e70cd359829fa60425c4ab8961a42fd9640bb6c2f

- scripts/ci/eslint-changed-lines.mjs: 4149 LF bytes; SHA256 e882f7348c634c25570179790766fa704e56ac7c7e8878f179a52d1ad46c2af1

- src/lib/parts-search.functions.ts: 12319 LF bytes; SHA256 af84e88c1d806d109897ddd83b0c000edff12d033dd134dcd5d7df944b00d055

- src/lib/catalog-suggestions-read.test.ts: 23410 LF bytes; SHA256 ac51ecf22108e3ad1984c22e1a21fc7a3c31dce35dc95a7e70bedd1817227fc1

- src/routes/\_authenticated/parts.my-requests.tsx: 15116 LF bytes; SHA256 b1901b41ce26b9bfe505cd79a65f3344f0813130b59d3e68901030e6934779ca

- src/routes/\_authenticated/parts.my-requests.private-lifetimes.test.tsx: 39844 LF bytes; SHA256 e2d51ffe4dd51217023b94456e933cbeb447f404529a6c21479e1d882c74a7a9

## Explicit owned files

Only the four changed files above, this evidence and:

- docs/365_DELIVERY_BOARD.md
- docs/365_COMPLETION_CHECKLIST.md
- docs/CUSTOMER_360_BUILD.md
- docs/365_SEVEN_DAY_COMPLETION_PLAN.md
- docs/365_RELEASE_ACCEPTANCE_LEDGER.md
