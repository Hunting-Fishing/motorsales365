# Used/salvage Parts hub client read states

<!-- PARTS_HUB_USED_READ_STATES_CURRENT_START -->

## Local scope and custody

Parent `2503abb746fbc3b71515306befa486fe87cda025`; containing subject
`Distinguish used Parts browse failures from empty results`.
Same [draft PR68](https://github.com/Hunting-Fishing/motorsales365/pull/68).
Fresh initial clean-head/branch/remote/artifact checks retain remote integration
577c4610befe9246c1ccca0b2c8bfaf6042e2f97 and
main70ab892a8b7c05eac288ea4a6cce7a002d316f00, non-main base and zero attached
worktrees. No stopped diagnostic route, publication/cancellation/main promotion
or deployment. LOCAL implementation is not owner-accepted/main-ready/live verified.

Only production file `src/routes/parts.index.tsx` changes. The previous
effect converted rejection to[] and prevented same-mount retry with its
browseRows!==null guard, falsely showing0/'No used parts listed yet.'.
It is replaced with actual useQuery and unconditional per-page useId key
['parts-hub-used', readerId], enabled only when the used section is open.
Exact browse({data:{limit:30}}) remains. Top result.listings must be an array;
original array and existing ListingCardData[] cast are retained. No per-row
schema or server authority is invented.

Error-first generic 'Used parts could not be loaded.' withholds cached rows,
count/toolbar/map/grid/empty copy. 'Retry used parts' is a read-only refetch,
disabled and callback-guarded unless fetchStatus is idle, using
cancelRefetch:false. Pending/no-data paused reads retain loading toolbar and
density-aware skeletons, not healthy empty. Successful empty/card/map/
compact and toolbar view/density callbacks remain.

Infinity freshness deliberately retains a successful same-mounted-page
snapshot across collapse/reopen, matching the old successful local-state
behavior. It is NOT authoritative/live stock. Separate instance keys prevent
another page's inherited/remounted/concurrent response adoption; they do not
actively purge global cache or prove timely GC/private-lifetime authority.
No gcTime override or consumed AbortSignal was added; transport may continue
after collapse/unmount. retry:false/focus-refetch:false/reconnect-refetch:false
are explicit configuration, not universal no-I/O-on-reconnect proof: an
already paused read may resume. Re-enabling an errored reader can initiate
another read; the new button is not claimed to be the only recovery trigger.

## Source and independent review

Two complete production reviews clear. Normalized whole-route AST outside
ONLY new imports/useId/query, removed browseRows state/effect and replaced
used section content equals parent. Exact browse DTO call AST1/1 is retained.
Meta/countries/stored fitment/analytics/partner query/remaining callbacks/footer/
SecondarySection remain. Four old effects become three solely by removing
the browse effect. Card/skeleton vectors and non-read toolbar props match;
map differs only browseRows→usedParts.data. Successful empty copy is unchanged.
These selected source correspondences are NOT whole browser/layout/API proof.

ONE NEW comparison-only alternative was consumed: the first static serializer
returned [kind,'browseRows'] for a synthetic Identifier while real identifiers
were [kind,'browseRows',children], causing map parity false. One diagnosis and
one safe tuple-shape-only correction to [kind,'browseRows',[]] returned true
with one old/one new map and only that data-reference mapping. Original false
is diagnostic, not accepted parity. No application/test/source behavior or
deadline was changed; no second guessed correction/new budget on recurrence.
This is not an old stopped bulk/reader closure or a runtime/SQL alternative.

Backend `browseUsedParts` is unchanged: public POST/validator and dynamic
supabaseAdmin read, exact projection/status/category/order/limit/map remain.
It STILL throws raw provider errors and maps (listings??[]) into[] before
return. Therefore successful client[] does NOT prove backend healthy-empty.
No endorsement/new permission of that privileged public reader follows.
Countries/analytics catch behavior remains unchanged/out of this slice.

## First actual local validation

- Focused `npx vitest run src/routes/parts.index.used-read-states.test.tsx --maxWorkers=1`:
  27/27, one file3.42s total/tests1.26s, exit0, zero fail/skip/cancel.
- NEW parsed-YAML group `Used parts hub read states stay mandatory and single-worker`:
  1/1 in97.5364ms/subtest4.8066ms, exit0, zero fail/skip/cancel.
  Separate, NOT combined28 runtime acceptance.
- Normal CLI ESLint on route/new test/CI guard: exit0, zero errors,
  three route no-explicit-any warnings; test/guard zero. NOT warning-free.
- Normal full `npx tsc --noEmit`: exit0, no diagnostics.

Heavy validation serialized through ACTUAL exit. No executable source/test
behavior changed after the passing27 cohort. No runtime/test/type/lint/SQL
alternative consumed. The comparison-only alternative above is the sole new
preparation alternative; every historical stop/consumed alternative persists.
No unchanged old cohorts or full Windows/native/API suites were rerun.

The new mandatory unconditional2min step
`Used parts hub read states (synthetic UI, never quarantined)`
follows selector labels and invokes the exact focused command above.
The unique guard checks command/name uniqueness, no job/step if or continue,
deadline/single-worker/adjacency, sixjobs,25min unit/native and15min OCR,
native/manual/OCR/noDocker presence. Complete CI diff review confirms older
lines/gates/budgets/quarantine retained. A local guard pass is not own-head
Linux/full-head runtime headroom/build/native/API/device/owner/live proof.

## What the27 cases establish

Actual route/React/QueryClient and actual MarketplaceToolbar are exercised.
Only its Legend is mocked. Listing/map/skeleton/density, external reads,
fitment/layout/router/analytics boundaries are synthetic; every case asserts
zero analytics calls. No real listing/private/customer/Auth/provider/analytics
write or map/browser/network action is used.

Fourteen plain cases, three rejected-value forms and ten malformed-container
cases cover: collapsed/other-utility no dispatch; per-page key/exactlimit30/
explicit overrides despite different client defaults; pending toolbar and
density-aware skeleton; true empty; initial row/array identity/compact/grid/
map/density; successful same-mount reopen and close-before-settlement;
different prefilled reader/new mount/two concurrent readers; Error/string/
object rejection without raw-body display or an observed automatic loop;
explicit deferred recovery/failed retry; cached-refetch-error masking and
disabled duplicate pending clicks; paused read recovery; null/undefined/
array/missing results and null/undefined/object/string/boolean/number listings.

Direct DOM events and query.options inspection are bounded evidence.
Disabled-click checks wait for observed rendered disabled state, not a global
synchronous mutex; cancelRefetch:false is not server cancellation. Synthetic
onlineManager pause/resume is NOT real network/offline/backlog/recovery proof.
No GC timers/retention/native session/row-schema/fitment/live-stock/browser-map/
camera/device/owner/durable-outcome acceptance is inferred.

## Exact LF pins

Four changed sources plus ten retained dependencies. Retained files are whole
LF-identical to parent2503; prior tests are pinned, NOT rerun/accepted again.

| File                                                                     |       LF bytes | SHA256                                                             |
| ------------------------------------------------------------------------ | -------------: | ------------------------------------------------------------------ |
| `src/routes/parts.index.used-read-states.test.tsx`                       | 21898 LF bytes | `c23a6e244c9cf1eef293dfe9fc8abc2e6edde108094c370484f0c404e68836e7` |
| `src/routes/parts.index.tsx`                                             | 14777 LF bytes | `3f482a9b9f7953acce8a9b5b3e1b1a5f49fca4dcafe825f7cd56c5e9c97eb898` |
| `.github/workflows/ci.yml`                                               | 36567 LF bytes | `76f9a3f1d479b1625c10200db88704cdc71b76498258035d9b5d29e0b596e8ca` |
| `scripts/ci/native-commerce-ci.test.mjs`                                 | 57620 LF bytes | `5657b081c13e9b1e9a7d992173f1ec287d3a7d4eb97a68b69da64165428a5e94` |
| `src/lib/parts-search.functions.ts`                                      | 11264 LF bytes | `d4187aed6fac29b1faa6bbad167efadfdd761129b53a1c0c755aa8fd18671475` |
| `src/lib/parts-catalog.functions.ts`                                     |  8796 LF bytes | `96d4e8a75b3739e04779661ab8b02bdcae1431de58808e67024c43fc8ab5db22` |
| `src/lib/parts-analytics.functions.ts`                                   | 10498 LF bytes | `d60f17486dedf0f2e2b7c444fc54d4db52804f350e2f7bb68b5353656c390213` |
| `src/components/marketplace/marketplace-toolbar.tsx`                     |  4506 LF bytes | `1443d1e14839034f932a93197f5c9a057dfe7a2909ca8c96084ec4bc322554a2` |
| `src/routes/parts.network.tsx`                                           | 36504 LF bytes | `7df9433eafe9d87489c6bfe5170155de083e2420009f95698bc0791944f92ef3` |
| `src/routes/parts.network.selector-labels.test.tsx`                      | 18356 LF bytes | `217c0230b078f3833e5f07325d283dff9ece321e3f9ff036a1a01dcc1ada6665` |
| `src/routes/parts.network.read-states.test.tsx`                          | 33929 LF bytes | `098d9d5021ba16edb23053e7ce83df5812e670de012cc9402d50e2a97153d1df` |
| `src/routes/_authenticated/parts.my-requests.tsx`                        | 15116 LF bytes | `b1901b41ce26b9bfe505cd79a65f3344f0813130b59d3e68901030e6934779ca` |
| `src/routes/_authenticated/parts.my-requests.private-lifetimes.test.tsx` | 39844 LF bytes | `e2d51ffe4dd51217023b94456e933cbeb447f404529a6c21479e1d882c74a7a9` |
| `src/integrations/supabase/auth-middleware.ts`                           |  2356 LF bytes | `3c16c38eda5e4213aaac23a16194722ca413ec454aa8006f4b48a7e586f51868` |

Parent hub13584LF bytes/SHA256
`2517af4cd4743d1bf21972c910e548e6998a35f9b5e4427f6e6d9c084b42b933`.
Five full central document histories, apart from the Prior heading, new
relative links and exact ten owned files are checked separately. Pin/history
custody is not independent acceptance of older partial bulk/audit/ledger reads.

## Next dependency and unclosed gates

NEXT independent bounded server READ lane is actual `browseUsedParts` in
`src/lib/parts-search.functions.ts`: generic error/container contract,
preserving method/validator/admin-client/projection/status-category/order/
limit/map semantics and existing permission boundary. Do not infer new Auth,
membership, per-row schema, SDK construction or database adoption.
This server finding is not implemented or accepted in this client slice.

Only changed current authority prefixes/preambles were separately read under
strict unique ordered markers/full metadata. OLD aggregate-authority ledger
tail STOP/PARTIAL,05069bulk/eae635auditDIFF/twoA07reader/padded/audit continuation/
whole-candidate partial reviews remain unresumed/unclosed. Audit file is
untouched, NOT read/appended/reassigned/reaccepted. No audit-ID remap.
All16 fix IDs/order and all18 existing workflows plusN1–N3 remain in scope.

A10 remains PARTIAL. A02 durable/no-loss/offline/backlog/selected-tow/mark-ACK
proof and A07 live Notes privacy remain OPEN. My Requests UI remains STOPPED
after first71/72 and one failed isolated alternative; no third unchanged trial,
guessed repair, instrumentation/reassignment or assertion/timer weakening.
Published577c unit117292126712 terminal UNKNOWN: NO PUSH/cancel/elapsed-time
inference/unchanged CodeReview/status/log/CLI/dashboard/connector fallback.
CodeReview/Auth-source/manual-label/final-pin/hosting/recovery/A12policy/bulk/
auditDIFF/twoA07reader/oldledger/wildcard/Markdown stops and consumed alternatives
persist; owner already notified, no unchanged ask/notice.

No Auth/role/permission/RLS/server/writer/SQL/schema/migration/grant/generated/
dependency/Storage/hosted/Buddy/366 mutation or real customer/notification/
financial/stock action. Sole hosted365 remains wjxaajgvddtrxxtocxen;
no hosted request/366/Buddy production action. Unknown financial/stock/Storage
outcomes require durable reconciliation before retry.
All18+N1–N3/47/12/5/2/missed Day2 native authority, whole-baseline/recovery,
compatible atomic commerce/stock, hosting/QA-device/owner/main/live gates remain.
This27-case bounded client slice does not close those missed milestones.
22October2026 21:00Asia/Manila remains at risk, not a supported full-scope
forecast; no silent smaller MVP/disabled feature called complete.

<!-- PARTS_HUB_USED_READ_STATES_CURRENT_END -->
