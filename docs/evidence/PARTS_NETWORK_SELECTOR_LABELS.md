# Parts network selector label associations

<!-- PARTS_NETWORK_SELECTOR_LABELS_CURRENT_START -->

## Scope and custody

LOCAL UI implementation on parent `2fa4450b85160115e495078dcb6ad2da7841b904`,
containing commit subject `Associate Parts network selector labels with controls`.
Same [draft PR68](https://github.com/Hunting-Fishing/motorsales365/pull/68);
remote integration remains577c4610befe9246c1ccca0b2c8bfaf6042e2f97,
main70ab892a8b7c05eac288ea4a6cce7a002d316f00, non-main base retained.
Initial working tree was clean; attached artifact inventory showed PR68 and
zero attached worktrees. This slice is NOT published, owner-accepted,
main-ready or deployed/live verified. No stopped diagnostic route was resumed.

Only production file `src/routes/parts.network.tsx` changes:
React useId import; one unconditional radiusSelectId at the start of the page;
one unconditional selectId per FilterSelect instance; matching htmlFor/id
pairs for shared facet Label/Trigger and conditional Within Label/Trigger.
There are four facets plus at most one radius selector per page. No wrapper,
query, handler, DTO, visible copy or accessible-name override is introduced.

Two independent production reviews are clear. Whole-route AST matches parent
after removing ONLY that import/two declarations/four attributes and normalizing
formatting-only JSX whitespace. One useInfiniteQuery, two useQuery and three
useEffect call ASTs/counts are unchanged. This preserves meta/search schema,
filters/options/query keys/functions/pagination, Make-clears-Model,
disabled callback/ALL/mapped-item fences, radius String/Number mapping and
10/25/50/100/250/500 choices, VIN/geolocation handlers, Chip/StockRow,
dialogs and retained read-error states. This is source correspondence, NOT
whole-browser rendering/geometry/SSR hydration or assistive-technology proof.

The earlier source lacked explicit association, but selected text/placeholder
may still have named a trigger at runtime. No claim of prior real-browser
unnamed controls, no audit-ID reassignment and no full accessibility closure.

## First actual local trials

- Focused `npx vitest run src/routes/parts.network.selector-labels.test.tsx --maxWorkers=1`:
  18/18, one file,6.25s total/tests2.37s, exit0, zero fail/skip/cancel.
- New parsed-YAML group `Parts network selector labels stay mandatory and single-worker`:
  1/1,97.1333ms/subtest4.1937ms, exit0, zero fail/skip/cancel.
  This is separate, NOT combined19 runtime acceptance.
- Normal installed CLI ESLint on route/new test/CI guard: exit0, zero errors,
  two route no-explicit-any warnings; test/guard zero. NOT warning-free.
- Normal full `npx tsc --noEmit`: exit0, no diagnostics.

Root heavy validation was serialized through actual process exit.
No executable source/test behavior changed after the passing18 cohort.
No new source/preparation/runtime/test/type/lint/SQL failure or alternative
was consumed. All historical stops and consumed alternatives persist.
Do not repeat the unchanged18/newCI1 or historical cohorts.

## What the18 cases establish

Actual route/React/QueryClient and actual installed UI Label/Select/Radix are
unmocked in the DOM test. Routing, server reads, Auth, geolocation, layout,
dialogs, toast and realtime boundaries are synthetic. Synthetic responses
contain no real private/customer/financial/stock information. Every case
asserts no VIN decode call. Geo fixture callbacks do not access a real device
or prompt. scrollIntoView and ResizeObserver are inert, restored test shims,
following an existing fixture pattern; they do not simulate browser geometry.

The18 expanded cases comprise one four-control association case, four
selected-value/name cases, one rerender stability, one pending-to-ready,
one error/retry stability, one genuine-empty options, one two-page
uniqueness (eight facets then ten controls with radius), one conditional
Within/default/Geo-data case, one exact radius options/numeric conversion,
one radius clear/reentry stability, one Make/ALL/model-clear case, three
other facet selection/ALL cases and one disabled keyboard/click case.

Assertions check native Label htmlFor/control, Trigger id/button.labels,
document target identity, getByLabelText and role accessible name; selected
value must not replace the field name. IDs stay stable across observed
rerenders/read states and radius conditional unmount/reentry, and distinct
across controls/two mounted pages. Actual Radix keyboard selection preserves
selected callback values/ALL clearing, Make-clears-Model, other search
fields and numeric radius. These bounded DOM events are NOT complete
keyboard/focus/browser/AT conformance or physical-device acceptance.
No complete client-state/read contract or previous25-case cohort is accepted
again by inference; the stopped My Requests72 gate is untouched.

## CI and migration/deployment impact

The new unconditional mandatory2min step
`Parts network selector labels (synthetic UI, never quarantined)`
follows Shop inquiry server read and invokes the exact focused command above.
The new unique parsed-YAML group guards command/name uniqueness, no job/step
condition or continue-on-error, single-worker/deadline/adjacency, six jobs,
existing25min unit/native and15min OCR budgets, and native/manual/OCR/noDocker
presence. Independent review confirms all older workflow/guard lines retained.
No total integrated-head runtime headroom, own-head Linux/build/API/native/
device/owner/live result is implied by one local guard pass.

No Auth/session/server/role/permission/RLS/writer/SQL/migration/grant/generated/
dependency/Storage/hosted/Buddy/366 mutation or real customer/notification/
financial/stock action. The sole365 project remains wjxaajgvddtrxxtocxen;
no Buddy or366 project action. No publication/cancellation/main promotion
or deployment occurred. Unknown financial/stock/Storage outcomes must be
durably reconciled before retry.

## Exact LF source pins

Four changed sources and eight retained whole-file dependencies follow.
Retained dependencies match parent2fa whole-file after LF normalization.

| File                                                                     |       LF bytes | SHA256                                                             |
| ------------------------------------------------------------------------ | -------------: | ------------------------------------------------------------------ |
| `src/routes/parts.network.selector-labels.test.tsx`                      | 18356 LF bytes | `217c0230b078f3833e5f07325d283dff9ece321e3f9ff036a1a01dcc1ada6665` |
| `src/routes/parts.network.tsx`                                           | 36504 LF bytes | `7df9433eafe9d87489c6bfe5170155de083e2420009f95698bc0791944f92ef3` |
| `.github/workflows/ci.yml`                                               | 36372 LF bytes | `e4747831001c36c74c0df459442aef8f428119bb64f2a05c8db1d31c14ba91c2` |
| `scripts/ci/native-commerce-ci.test.mjs`                                 | 55719 LF bytes | `f1676b631c3ba43d51ffec694b728ae3fe3611ee0b45b2b16d0df6673628e189` |
| `src/components/ui/label.tsx`                                            |   716 LF bytes | `9f72e2ecf16206593aa9e3c4fbc14cd8e81aa8488d57d92d4a950b30935a9fa9` |
| `src/components/ui/select.tsx`                                           |  5734 LF bytes | `093f04f75e4c39c495e54a2d3f344932b9467ef79ee304322b7512630e5c546b` |
| `src/routes/parts.network.read-states.test.tsx`                          | 33929 LF bytes | `098d9d5021ba16edb23053e7ce83df5812e670de012cc9402d50e2a97153d1df` |
| `src/lib/network-stock.functions.ts`                                     | 25719 LF bytes | `ca707384963933915132717318b3542d515d11f959936808edfc19a1124c7328` |
| `src/lib/parts-network-operations.functions.ts`                          | 27534 LF bytes | `913252d8aaa9377bd1811bb5328cca3f2375bda4ad34454380364fa6221fd464` |
| `src/routes/_authenticated/parts.my-requests.tsx`                        | 15116 LF bytes | `b1901b41ce26b9bfe505cd79a65f3344f0813130b59d3e68901030e6934779ca` |
| `src/routes/_authenticated/parts.my-requests.private-lifetimes.test.tsx` | 39844 LF bytes | `e2d51ffe4dd51217023b94456e933cbeb447f404529a6c21479e1d882c74a7a9` |
| `src/integrations/supabase/auth-middleware.ts`                           |  2356 LF bytes | `3c16c38eda5e4213aaac23a16194722ca413ec454aa8006f4b48a7e586f51868` |

Parent route was36301LF bytes/SHA256
`2cb4b26c776f8c68347bfafdd52c7b7342e435b1078c5783b54f138066701823`.
No new test source existed at parent. Full five central document histories
are preserved apart from the Prior heading; evidence links and exact ten
owned files are checked separately. Pin/history custody is NOT old incomplete
independent bulk/audit/ledger acceptance.

## Open gates and next dependency

Only NEW current authority prefixes/preambles were read separately with strict
unique ordered markers and complete metadata. The OLD aggregate-authority
ledger-tail reader STOP/PARTIAL is NOT resumed or closed. Older05069bulk,
eae635auditDIFF, twoA07reader/padded/audit-continuation/whole-candidate partial
reviews remain untouched. Audit file is NOT read/appended/reassigned/reaccepted.
All16 IDs/fix order and all18 existing workflows plusN1–N3 remain in scope.

Next bounded independent source finding is `src/routes/parts.index.tsx`:
the used/salvage browse rejection catch sets[], toolbar reports0 and render
says 'No used parts listed yet.'. The effect guard browseRows!==null then
prevents same-mount re-open retry. Root and independent reviewer read the
effect/render blocks. Source-only, not implemented/reproduced/API-exploited.
Future work should distinguish failure/loading/genuine-empty with read-only
recovery, preserving browse({data:{limit:30}}), listing/map/toolbar/filter
contracts and writers. This is NOT another network-selector or old cohort run.

A10 remains PARTIAL. A02 durable/no-loss/offline/backlog/selected-tow/mark-ACK
proof and A07 live Notes privacy remain OPEN. My Requests UI STOP remains
first71/72 and one failed isolated alternative; no third trial, guessed
repair, instrumentation/reassignment or assertion/timer weakening.
Published577c unit117292126712 terminal UNKNOWN: NO PUSH/cancel/elapsed-time
inference/unchanged CodeReview/status/log/CLI/dashboard/connector fallback.
CodeReview/Auth-source/manual-label/final-pin/hosting/recovery/A12policy/
bulk/auditDIFF/twoA07reader/oldledger/wildcard/Markdown stops and consumed
alternatives persist; owner already notified, no unchanged ask/notice.

Native authority, whole-baseline/recovery, compatible atomic commerce/stock,
hosting, QA/device, owner/main/live acceptance and47/12/5/2 gates remain open.
Missed Day2 gates remain missed.22October2026 21:00Asia/Manila remains at risk,
not a supported full-scope forecast. No smaller MVP/feature disabling or
synthetic/native authority equivalence is claimed.

<!-- PARTS_NETWORK_SELECTOR_LABELS_CURRENT_END -->
