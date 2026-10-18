# LTO standalone workflow integration — local A11 dependency

18 October 2026. Parent `4f9b991ed9e501221d802cfd874b14556092ec2d`, same
`completion/365-seven-day-integration` branch and attached draft PR68. This is a
local implementation/integration slice, not publication or full A11/A14 closure.
**Fully closed original items: 0/16.** Target 22 October 2026, 21:00 Manila remains
at risk, not a verified forecast.

## Actual destination and retained workflow

The catalogue's unchanged `/lto-check` destination now has an actual source route
under the existing pathless authenticated parent. A saved owner-listing selection
mounts the existing `LtoVerificationSection` with that exact listing ID. This is
not a generic landing page, alias to one partial editor, disabled feature or new
verification substitute. The catalogue's IDs, copy, route and statuses are unchanged.

The route uses existing Auth context loading/sign-out/blank-account teardown. It
does not add a `getUser` wrapper, role policy or native session authority. The
existing parent uses persisted session/reactive client guards; source registration
under that parent is not independent fresh-session or least-privilege acceptance.

The new owner-listing read records exactly these seven SDK vectors:

1. `from("listings")`
2. `select("id,user_id,title,category_slug")`
3. `eq("user_id", accountId)`
4. `order("created_at", { ascending: false })`
5. `order("id", { ascending: true })`
6. `range(page * 50, page * 50 + 49)`
7. `abortSignal(signal)`

No status/category exclusion was invented. Fifty-row pages have Previous/Next
controls, with no total-listing cutoff; a full last page can lead to an empty next
page. The ordering/range arguments are tested transport records, not executed SQL
or a stable multi-page transaction snapshot. Concurrent inserts/deletes may shift
offset pages. The read exposes only four selected fields to this selector, not a
privileged detail `SELECT *` or a new server permission boundary.

Selected own-field UUID/account/text validation rejects malformed, duplicate,
foreign-account and oversized pages. Rows are copied/frozen. Account/page/reader
query identity and envelope, consumed signal, fresh-after-mount and exact whole
QueryState/data/idle/noninvalidated witnesses mask inherited/pending/paused/error
or invalidated content. Read-epoch and page remounts retire the selection and child
document form. Captured selection/page/create-link/refresh callbacks check their
originating lifetime/read; only a current-page row can mount the child. This is
client isolation, not native membership/RLS/schema validation. `gcTime: 0` is not
active global purge; abort is not server/database/write cancellation.

The actual LTO component, its server, private helper, SiteLayout, Auth parent and
catalogue remain unchanged from the parent. Existing upload/replacement/delete/
verification DTOs and providers are not newly adopted or activated. The four-phase
replacement can leave missing/orphaned objects or rows. Form-local uncertainty
latches disappear on remount; a refresh/page/account change is not durable
reconciliation or permission to retry an unknown Storage outcome. Already dispatched
actions cannot be cancelled by client retirement.

Existing server reads can still normalize errors into empty data. Its current
any-match/no-mismatch verdict is not complete forged/tampered-document detection,
official LTO authentication or human-review proof. The new page states those
limits. Real verification can cost money and transmit private images to the
existing provider; no real document/provider/Storage/API/database action occurred.

## Registration and compact presentation

The first generator run with the genuinely new route input succeeded (`ecdb23`).
The installed generator used the retained complete Start footer as one string.
The generated delta is exactly 21 additions/0 deletions across 11 hunks: import1,
update5, maps3, unions3, declaration7 and authenticated children type/object2.
Independent source review removed only those exact additions and reconstructed
the entire parent LF source. The complete 297-byte/14-line Start footer is exact.
This is new registration correspondence, not old compiled-output/compound/history
acceptance. The real router/parent lifecycle is not exercised by the UI mock.

One helper line classifies only `/lto-check` and `/lto-check/` as operational
presentation. Descendants, siblings, casing and query-like strings are not a new
operational family. Actual unchanged SiteLayout now omits the whole marketing
image and all nine hotspots for this destination while retaining main and seven
shared chrome slots. No image crop, CSS-hidden hotspots or Auth/role policy change.
This extends the local A14 candidate only; no real first-screen/device acceptance.

## First new verification — no unchanged historical reruns

- Separate parsed-YAML guard **1/1**, actual exit0 (`be27b0`),
  127.1132ms/subtest4.2658ms, **before** UI runtime. Not an application test.
- New integration suite **28/28 in one file**, actual exit0 (`10a0c2`), zero
  failures/pending; JSON start-to-last 3.0302495s, file tests 858.2495ms.
  These are 12 plain +16 parameterized cases in five groups (3 Auth,5 malformed,
  2 read errors,3 retirements,3 read states), not the old LTO35 or A14-39 cohorts.
- Normal whole scoped ESLint for new route/helper/new test/CI guard: actual exit0,
  **0 errors/0 warnings/0 fatal** (`42970e`). The unchanged old LTO sanitizer and
  its previously consumed lint alternative were not rerun or declared clean.
- Normal full `tsc --noEmit`: first actual exit0/no diagnostics, original session
  92263 fully awaited through `a3b181`. No alternate or early-success inference.

Runtime uses actual route component, LTO component, SiteLayout, private helper,
React/QueryClient, installed Button/Label and native select. Auth, router registration/navigation,
whole server functions/SDK transport, seven chrome imports and Sonner are synthetic.
Every case forbids Storage/SDK writes/delete/RPC/realtime/Auth I/O; exactly one
case permits a synthetic current verification DTO and success feedback. It is not
a real provider call or an AI accuracy test.

Assertions cover seven read vectors/options/key/envelope/copied frozen rows,
current selector to actual document read, exact verification DTO, whole masthead/
hotspot absence and retained chrome, exact presentation path boundaries, 50-row
paging/ranges/old callback retirement, empty/current categories, malformed/foreign/
duplicate/oversized rows, generic failures, observed account ABA/loading/sign-out,
invalidated/paused/error and identical-data QueryState replacement, forged
selection, injected pending cache and abort-ignoring late prior-account response.

No direct root StrictMode/remount/unmount/stale Refresh/captured empty Create-link
callback, current document upload/delete, wrong-account/page envelope or sparse/
getter fixtures were added. Corresponding guards were source-reviewed, not directly
runtime asserted. No real browser/navigation/CSS geometry/focus/AT/phone/tablet,
native Auth/RLS/privacy/tenant, durable Storage/provider/recovery or live proof.

Production/new assertions/generated-source/CI independent reviews were clear before
acceptance of this bounded slice. Tests were formatted before their first run; no
executable source/test behavior changed afterward. Heavy CI/runtime/lint/TSC checks
were serialized through actual exits. Light metadata work during TSC is not a
full-pipeline serialization or hosting/headroom claim. No runtime/type/lint/SQL
failure or correction alternative was consumed.

## Custody and fail-fast boundaries

New metadata preparation initially guessed `src/lib/use-private-read.ts` and failed
ENOENT before emitting its aggregate result (`c444a9`). One diagnosis read the new
route's actual import (`d5b73d`); one same-scope path-only alternative used
`src/hooks/use-private-read.ts` and completed (`26c7b2`). Alternative consumed;
recurrence stops that metadata action, no next guess/new budget. No owner help or
material schedule impact from this resolved preparation. It does not resume an
older guessed-helper/stopped reader or accept a missing result.

Published577c unit117292126712 is still terminal-UNKNOWN: **no push, cancel,
elapsed-time inference, unchanged CodeReview/status/log/CLI/dashboard/connector
fallback**. No fresh external PR-base/CI-log acceptance. All old source/readers,
MyRequests71/72+failed alternative, manual/native/hosting/recovery/A12 policy,
bulk/audit/ledger/compiled stops and consumed alternatives remain. Original compound
is still PARTIAL; the passed bounded 15-history phase is not repeated or expanded.
Audit is untouched/not content-read/reassigned/reaccepted. New reviews/metadata do
not take over old proof. Unknown financial/stock/Storage outcomes require durable
reconciliation before retry. No backend/schema/grant/migration/generated DB types,
dependency, hosted/Buddy/366 or real customer/notification/money/stock mutation.

LF metadata below identifies this new slice only; retained identities are not fresh
native/release or old whole-candidate acceptance. SHA256 hashes cover UTF-8 LF text.

| File                                                       | LF bytes | SHA256                                                             |
| ---------------------------------------------------------- | -------: | ------------------------------------------------------------------ |
| `src/routes/_authenticated/lto-check.tsx`                  |     9524 | `a38ba1359c4104cfab783017e22903358a06fabfd4236a5715d489ea92ee6736` |
| `src/routes/_authenticated/lto-check.integration.test.tsx` |    23013 | `b014bac6f2910de6f06b997a135b8ecc929e864b267aab80dffb7130b311ed68` |
| `src/lib/operational-layout.ts`                            |      485 | `cda04c2f02022f953fb14844ed36a3360e31f019ec3ddc7d224e6d52077c7037` |
| `src/routeTree.gen.ts`                                     |   367589 | `40692fafb58709414693c652e11b0851b206dfc6903d5477ba6a8db8ee12c12b` |
| `.github/workflows/ci.yml`                                 |    40327 | `546c96fd8fffc0812359a26626f4e9d9aacdf0f4ec4fec0c3fac4067e16fe1d2` |
| `scripts/ci/native-commerce-ci.test.mjs`                   |    92269 | `21b6c78bdc5570010b7414569ea25e98e38880f682e4d7bc783752a4e7f0bfc0` |
| unchanged `src/components/sell/lto-verification.tsx`       |    18837 | `34533005943989bd8cb3993d4df372c165a9eb1785152e41c4379ec8300ec8cf` |
| unchanged `src/lib/listing-verification.functions.ts`      |    12516 | `6bd12a8bba44e2849739d046d2ef1211e7b948d5ff867bef25849a247e98f535` |
| unchanged `src/hooks/use-private-read.ts`                  |     1561 | `bcc80b210a7e5932cf577613c3d245f468f41f87b9bfc3d1195b288365a399f6` |
| unchanged `src/components/site-layout.tsx`                 |     5550 | `2e3a6403bfcd5f417c83b065fd12f1c84d3b84e04eeb3ed7721ce5641033f670` |
| unchanged `src/routes/_authenticated/route.tsx`            |     4213 | `535ab4c6cb0d043f692a930c5d47c7406d996e3892b304a71f8e00232b7012ca` |
| unchanged `src/data/features-catalog.ts`                   |    88051 | `af2da3cd77c57ffd2b695053cd4acc3af757582f509a91dc589d518696d247be` |

## Remaining original acceptance

A11 remains PARTIAL. Seven other actual destinations remain absent: compare,
safe-meet, technician/bay calendar, notification settings, staff, campaigns and
referral dashboard. A source-registered `/lto-check` does not accept the complete
AI-document promise or its native/privacy/provider/durable-outcome gates. HR atomic
approval/balance, certificate expiry delivery and approved role/policy gaps remain.
The safe-meet source/maintenance question was requested once; no unchanged re-ask.

Next safe independent work is actual comparison source/contract integration, not
repeating this28/CI1 or old35/39/historical suites. It needs the IDs-only four-item
tray, fixed public exact-ID reader and a supported price-versus-market method; no
privileged detail cache or guessed methodology. Continue only within existing
authorization; any genuinely needed new server/policy authority requires a scoped
decision, not a fabricated frontend substitute.

Exact-candidate integrated/browser/representative-device/role/privacy and appropriate
owner/release/deployed-live evidence remain open for the original items. No unrelated
blanket gate was invented and no shared security/publication gate bypassed. Broader
18+N1–N3 remain scope only as concrete A01–A16 dependencies for this schedule. Same
chat/checkout/PR/follow-up/cadence; disable only genuine16/16 with per-item evidence
and broader work outstanding, not all365 completion.
