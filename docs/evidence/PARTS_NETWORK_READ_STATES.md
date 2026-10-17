# Parts network read states: local A10 candidate

Recorded18October2026, Asia/Manila. Parent6b77b6c1e66f1abf851f4320190bf3f8aa52dada;
containing subject `Show Parts network read failures without empty results`.
Same draft [PR68](https://github.com/Hunting-Fishing/motorsales365/pull/68),
remote577c/main70ab892a/non-main base retained. LOCAL implementation and synthetic
checks only: not published, deployed, API/native/device verified or owner accepted.

## Bounded implementation

The actual public Parts network route now distinguishes read failures from empty
results for stock, facets and canonical catalogue. Provider error text is not
rendered by these three error branches. Each has its own read-only Retry control;
stock/facets/catalogue retries call their original refetch with cancelRefetch:false
and rendered in-flight guards. No new server input DTO, query/projection, grant,
permission, financial/stock writer, database, Storage or hosted change.

- Stock first-page/refetch errors take priority over cached rows/counts and show
  “Network stock could not be loaded.” Initial pending/paused reads remain
  “Loading network stock…”. Original filtered/unfiltered empty copy is reserved
  for a successful CLIENT empty page.
- Next-page errors retain prior rows, label their count “previously loaded” and
  show the generic partial-read warning. Retry more stock uses the original
  fetchNextPage/server nextOffset; normal Load more is disabled during any stock
  fetch. This is not a transaction snapshot, durable operation or no-loss delivery.
- Facets distinguish pending/error/successful-empty. Four dependent Selects
  (Category/Brand/Province/Make) are disabled while pending/error; failed cached
  options are withheld. Existing free-text search/model/year and URL filters remain.
  Current disabled callbacks reject selection, and ALL/mapped SelectItems receive
  their own disabled prop; enabled ALL→empty/option passthrough is unchanged.
- Enabled catalogue reads distinguish pending, generic Unavailable and actual
  CLIENT0matches. Error has priority over cached matches/Matching/count/no-record.
  Successful positive fitment/manufacturer/alternate-number display remains.

These are current rendered state guards, NOT stale captured/private-account
lifetimes, synchronous/global singleflight, durable reconciliation or native
session/tenant authority. Default app query retries/poll/focus/reconnect behavior
is unchanged. No new retry:false or private-read helper was introduced.

## Retained source correspondence

Independent selected AST comparison against parent verifies entire1useInfiniteQuery,
2useQuery and3useEffect call trees; query keys/functions/filter DTO/page20/
server nextOffset/stale15s/poll60s/facets stale60s/catalogue limit8 remain.
Seven selected initializers and VIN/geolocation/Chip/StockRow functions match.
Both inquiry/order and StockRow invocation vectors retain selected parity.
Root exact LF suffix comparison additionally verifies StockRow8414B/
364631fced960f2798c9c36188e19aae1f26881178d030d26ed46f1fd6c99c08 and
Chip+StockRow8720B/87cbb51e059c7e8cc5a3deeddcd8c14453a9a89b53525da164783c6583fa7746.
This is selected source correspondence, not whole DOM, API, real-role or device
equivalence, live availability or fitment acceptance. Original declared “live”
and fitment labels are retained, not newly verified.

Both server modules, both order/inquiry dialogs and stopped My Requests route/test
are whole-file LF-identical to parent (pins below). The selected public handlers
still normalize rows??[]; client-valid empty results do NOT prove backend
healthy-empty. Full malformed-response validation/backend read contracts remain
a separate bounded lane. Current Select labels do not establish accessible
combobox names: accessibility remains OPEN, not concealed by synthetic aria-labels.

## Actual validation and consumed alternatives

FIRST UI command:
`npx vitest run src/routes/parts.network.read-states.test.tsx --maxWorkers=1`

FIRST actual exit1:21passed/4failed of25, in4.11s (tests1.73s),0skip/cancel.
Four failing names were pending facets, generic facets error, failed cached facets
and successful empty facets. First/final shown stacks identify the common
facetSelects named-role helper; the role dump shows4comboboxes with empty names,
while “All category” is a separate named item. Middle raw failure output was
truncated (original17533tokens/cap4500); no complete four-stack/failure-log claim.

ONE diagnosis corroborated the actual mock and role dump. ONE independently
reviewed helper-only correction uses getAllByRole("combobox") plus explicit
toHaveLength(4), then retains EVERY original enabled/disabled/free-text/call-count
assertion. All fixtures keep nearby=false, so the radius Select is absent and
these are exactly the four dependent selectors. No production label/mock aria-name,
deadline, server/permission change or assertion weakening.

The ONE changed alternative ran the same full25-case command: actual exit0,
25/25 in5.19s (tests2.85s),0fail/skip/cancel. These are25 distinct cases, not46.
Runtime selector alternative CONSUMED. Recurrence stops this affected selector
action; no second guessed correction/retry absent genuinely changed condition.

Two DISTINCT pretrial alternatives were also CONSUMED before first runtime:

1. Independent review of installed Radix Item confirmed that an already-open
   item checks its OWN disabled prop, not Root disabled. One reviewed production
   correction guards current onValueChange and ALL/mapped items. Direct synthetic
   regression calls current-disabled callbacks and then verifies enabled recovery.
2. Installed Query notifyManager/batchCalls uses a scheduled timer. One reviewed
   test-only correction awaits observed disabled/enabled DOM around Load more
   refetch, retaining both assertions/call counts and normal deadlines. This tests
   observed UI, NOT queued intent-before-commit. It is not a failed-test repair.

Final suite uses actual route/React/QueryClient with synthetic server/Auth-free
SDK/realtime/router/Select/dialog transports/shells. Test-client retry:false is
fixture control only; production options remain unchanged. It covers pending/
paused/empty/error/refetch states, independent non-cancelling read retries,
cached-data masking,4facet guards/ALL recovery, original filter/catalogue DTOs,
current stock/dialog props, irregular server offsets/pagination termination and
partial-page retry. No real API/RLS/projection/Auth/session/permissions, private
lifetimes, VIN/geolocation, order/inquiry/financial/stock action, Radix popup,
device/headroom/live-freshness acceptance or global singleflight follows.

FIRST new parsed-YAML group only:
`node --test --test-name-pattern='Parts network read states stay mandatory and single-worker' scripts/ci/native-commerce-ci.test.mjs`
passed1/1 in108.682ms/subtest1.9637ms,0fail/skip/cancel; not combined26runtime.

FIRST3file installed ESLint API exited0:0errors/2no-explicit-any warnings, both
route (setParam/VIN catch); test and guard0. Not warning-free.
FIRST normal full TypeScript actually exited0 with no diagnostics.
UI/lint/full TypeScript checks were serialized through actual process exit.
A later custody reader returned its result while its process wrapper remained
open; formatting began before that reader's observed exit. Both then actually
exited0. This is not full-pipeline serialization/headroom proof. No executable source/
test change after final25 runtime. No lint/type/SQL alternative consumed.

New CI step is unconditional2min/single worker directly after My Requests private
lifetimes. Six jobs, unit/native25min, OCR15min, quarantine/native/manual/realOCR/
noDocker remain. No own-head Linux/full-head headroom/build/deployment proof.

Earlier implementation preparation had no source-edit/reader failure or guessed-path correction.
ONE reviewed NEW documentation alternative removes an unsupported audit-ID
attribution in favor of plain accessibility wording. All16 IDs/order are retained;
no audit file read/remap or stopped-reader resumption.
ONE final-addendum reader alternative was consumed: two guessed terms returned
no hits, so those lookups stopped. A genuinely changed configuration supplied
exact applied-source start/end markers; the bounded tiny-addendum review then
completed without reading prior/audit content. Recurrence stops that reader;
no new retry budget or older stop closed.
Official OpenAI search, matching-week and actual linked October9 fetch succeeded
before initial automation snapshot. Formatting was allowed to exit normally;
one read-only filtered process observation made no ownership/cause claim or
process termination. A point-in-time free physical402004KB of16474168KB is pressure
evidence only, not a failure cause, capacity acceptance or a new condition
reopening stopped My Requests. No unchanged diagnostic/action route resumed.

## Final LF source pins

| Source                                        | LF bytes | SHA256                                                           |
| --------------------------------------------- | -------: | ---------------------------------------------------------------- |
| src/routes/parts.network.tsx                  |    36301 | 2cb4b26c776f8c68347bfafdd52c7b7342e435b1078c5783b54f138066701823 |
| src/routes/parts.network.read-states.test.tsx |    33929 | 098d9d5021ba16edb23053e7ce83df5812e670de012cc9402d50e2a97153d1df |
| .github/workflows/ci.yml                      |    35564 | c06fed2bdfa3e5ee2ea9165be6e420ca58fcc02e1ee950337103da224b33c691 |
| scripts/ci/native-commerce-ci.test.mjs        |    48009 | 3ba665df67a05b75927ae5af7bec008102b86b0227773c780da5ffad44dd8f17 |

Failed-first UI version was captured33952LF bytes/
82530f88d833b0a19aa57b2b0b8f3085037a0c4fdb3f44ae385d4e339ea05ecd;
the only post-failure test change was the reviewed shared selector helper.
No production/test behavior changed after final25.

Retained whole-file LF identities equal parent:

| Source                                                                  | LF bytes | SHA256                                                           |
| ----------------------------------------------------------------------- | -------: | ---------------------------------------------------------------- |
| src/lib/network-stock.functions.ts                                      |    24692 | cdbcb8e3b8c0e293cc2f007c32783a0ec99dd4bb660fe176110b25f1e080b40a |
| src/lib/parts-network-operations.functions.ts                           |    27001 | ab13e2fa5581038f57c0935fda65f58c7203f1c5b3bf273e50e6fd6cdcb6b576 |
| src/components/parts/network-part-inquiry-dialog.tsx                    |     6770 | 263d7373a580773fe23a9966a17ee354777df699872ea3f5af68c77c87420337 |
| src/components/parts/network-part-order-dialog.tsx                      |    14720 | bc4fcbee56ff4ea9c4881ef9e24cfbb38b0e85512cca24c20da1fc0c42f85715 |
| src/routes/\_authenticated/parts.my-requests.tsx                        |    15116 | b1901b41ce26b9bfe505cd79a65f3344f0813130b59d3e68901030e6934779ca |
| src/routes/\_authenticated/parts.my-requests.private-lifetimes.test.tsx |    39844 | e2d51ffe4dd51217023b94456e933cbeb447f404529a6c21479e1d882c74a7a9 |

## Delivery boundary and next independent lane

All five central docs retain complete histories with a new current prefix.
Audit file untouched, not read/appended/reassigned/reaccepted. NEW source/25case/
CI/six-doc reviews do not close older05069bulk/eae635auditDIFF/twoA07reader
PARTIAL/stopped reviews or whole-candidate release acceptance.

A10 remains PARTIAL. Next independent bounded source lane is selected public
stock/facets/catalogue server read response/error contracts, preserving queries,
projections, pagination, permissions and writers. The unnamed-control gap remains
open. A02 durability/coverage, A07 private Notes, all16audit IDs/fix order and
all18+N1–N3 remain. The unrelated My Requests first71/72+failed isolated alternative
runtime STOP remains unchanged; this25 pass does not reopen it.

No SQL/migration/grant/generated/dependency/Storage/hosted/Buddy/366 mutation or
real private/customer/notification/financial/stock action. Unknown financial/stock/
Storage outcomes require durable reconciliation. Published577c unit117292126712
terminal UNKNOWN: no push/cancel/deploy/elapsed-time inference/unchanged diagnostics/
status/log/CLI/dashboard fallback. Older CodeReview/Auth-source/manual-label/
final-pin/hosting/recovery/A12/bulk/audit-reader/wildcard/Markdown stops and47/12/5/2/
native authority/whole recovery/compatible atomic stock/hosting/device/owner/
main/live gates persist.22October21:00Manila at risk, no supported full-scope
forecast or silent smaller MVP.
