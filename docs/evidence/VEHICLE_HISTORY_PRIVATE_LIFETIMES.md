# Vehicle history private client lifetimes

17 October 2026, Asia/Manila. Parent local
`bd6c9c772b2cea2dbd3e4e64bdb2819d9f77e273`; subject
`Fence vehicle history to the current private account scope`.
Same draft [PR68](https://github.com/Hunting-Fishing/motorsales365/pull/68) target,
**LOCAL ONLY, unpublished, not deployed or live accepted**. This independent UI
slice does not correct or resume the stopped manual-driver label/test action or
its stopped evidence-pin append.

## Observed source defect and bounded implementation

The owner-only timeline previously queried `["vehicle-history", vehicleId]`,
without an Auth loading guard, account key, abort signal or local freshness
policy. Its render read `data` even while a replacement read was pending or
failed. In a shared QueryClient, a subsequent account could therefore receive
the previous account's cached title/summary/odometer and sharing controls for
the same vehicle. This is a source-level client privacy race, not a demonstrated
hosted exploit or server/RLS bypass.

The existing server reader still explicitly checks the vehicle's
`owner_user_id` against its authenticated context. Its input remains
`{vehicleId}`; the sharing command remains `{id, publicSummary}`.
Neither server function, middleware, public-history projection, RPC, policy,
migration, generated type, dependency or private SQL changes.

The component follows the existing receipt panel's private-mount pattern:
Auth loading or sign-out returns no private subtree, and the private child is
keyed by account+vehicle. Its exact query key is now
`["vehicle-history", accountId, vehicleId]`. It consumes React Query's abort
signal, sets `staleTime:0`, `gcTime:0`, `refetchOnMount:"always"`,
`placeholderData:undefined` and `retry:false`. Existing unscoped cache entries
are not rendered; new account-local observers discard their own unused cache.
This is not a claim that all historical global caches are purged.

Rows and sharing controls require a successful fetch after this mount, no
pending fetch/refresh and no invalidation. A narrow query-cache subscription
observes invalidation itself, even if QueryObserver data identity did not change.
The checkbox callback also synchronously checks the exact cache status,
invalidation, fetch state and data identity; disabling rendered controls alone is
not the guard. A ref fences repeated same-tick sharing dispatches. Instance-local
mount custody prevents late old-account/vehicle mutation feedback or invalidation
from affecting the new private scope, including A-to-B-to-A.

The existing sharing feature, entry content, labels and genuine empty copy are
retained after a fresh read. A Refresh history button revalidates explicitly.
Invalidated-idle state permits refresh rather than becoming permanently disabled;
failed reads stay generic and retryable with old data hidden. Query
`retry:false` prevents the query retry loop, not default focus/reconnect
refetches; any such refetch masks private rows. Current sharing errors are also
generic rather than displaying raw backend diagnostics.

## Actual first validation

`node ./node_modules/vitest/vitest.mjs run src/components/vehicle-history-timeline.test.tsx --maxWorkers=1`

**20/20 tests in one file,3.82s**, exit0, no failures/skips/cancellations. Test time
1.26s; transform123ms/setup168ms/import979ms/environment1.27s. Real React and
QueryClient use deliberately hostile Infinity cache defaults; Auth, both server
transports and toast are synthetic. No real request, record or sharing setting
is read/changed. Cases cover signed-out/loading states (including retained user),
scoped/unscoped cache seeds, A/B/A and vehicle changes, aborted/late reads,
refresh/invalidation (including idle no-refetch and failure), genuine empty/label
behavior, synchronous stale-handler refusal, sharing single-flight, late
old-scope success/error and StrictMode usability.

After this run, independent review changed one test title from "permits only
explicit retry" to "permits explicit retry"; no assertion, implementation or
test behavior changed and no unchanged20 rerun occurred. Tested LF test source
was22358B/`fabc6a68d487b42827a10a5822d757c44d16c4b4c626adb679bfe4b71c6ec53f`;
the title-only final source is pinned below. Full normal
`tsc --noEmit -p tsconfig.json` exits0 with no diagnostics. Three changed
scripts/component/test full-file ESLint exits0/no diagnostics. Formatting,
diff and complete independent source/test/CI review are clear.

Separate changed parsed-YAML CI guard **7/7 in90.4453ms**, exit0, no failures,
skips/cancellations. It requires one unconditional two-minute single-worker
synthetic history step on the existing unit runner after existing customer/
receipt lifetimes. All six jobs, existing15/25-minute budgets, normal timeouts,
quarantine, real OCR and native coverage remain. This does not prove new-head
Linux/full-suite headroom; historical near-budget runs and current unknown unit
state still require exact-head evidence. No CI dispatch or push occurred.

| Final LF source                                    | Bytes | SHA256                                                             |
| -------------------------------------------------- | ----: | ------------------------------------------------------------------ |
| `src/components/vehicle-history-timeline.tsx`      |  5990 | `7285e78cfabcd2589a0f65a248ea4291b5a5acabf92cfd2f321ecb8c29b07950` |
| `src/components/vehicle-history-timeline.test.tsx` | 22353 | `69734d59ab178696aef1b98ff5116787a4b9179e1e7b9fae387aa93febe47468` |
| `scripts/ci/native-commerce-ci.test.mjs`           | 25350 | `c909541dfe164866999689e2a103642bf7324c4eaca45c6f7018054e42b5313e` |
| `.github/workflows/ci.yml`                         | 32078 | `1e703b7c7f7f7ba2d462bbd530cc86cb01506adb6674f277b3b43d21359cc0f3` |

## Limits, stopped actions and next dependency

Client scope keys and UI read witnesses are not original-human/fresh-session,
native role/membership/revocation or API/RLS authority. Client abort is not
database/write cancellation. The unchanged sharing RPC returns no durable
operation acknowledgment here; suppression of late feedback does not prove
rollback, public propagation, dedupe or reconciliation of an unknown outcome.
No physical-device/browser/network/camera/PDF, private Storage, whole recovery,
owner, main or live acceptance follows. No feature is silently accepted merely
because cached content is hidden.

Both manual-driver stops (31/35 plus atomically refused correction, and refused
final-pin edit), their consumed alternatives, Code Review/Auth-source/hosting/
recovery restrictions and unknown published577c unit remain unchanged.
No native35/old20/older full Windows suite, status/log retry, alternate connector,
canceling push, grant, migration, API/Auth/Storage/Buddy/366 or production action.
A local source grep initially passed Windows wildcard paths literally; ONE
actual-directory `--glob` correction succeeded. Its lookup alternative is
consumed; no runtime/test/SQL alternative was used or old stop reset.

Next bounded independent source lane is the Parts owner/member inventory page:
inventory/inquiry keys omit account identity and retained edit state can survive
an account transition, including role-restricted cost/supplier data. That source
finding is not implemented or API-exploited by this slice. Existing native stock,
durable transaction/recovery and ordinary role gates remain before adoption.

All18 existing workflow IDs plus N1–N3,47 replay failures and12 historical/
5 unapplied/2 recorded distinctions stay in scope. Day2 strict authority,
whole recovery and compatible atomic stock milestones remain missed;22 October
21:00 Manila remains at risk without a supported full-scope forecast or scope cut.
