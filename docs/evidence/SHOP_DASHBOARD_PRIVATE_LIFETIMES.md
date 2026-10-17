# Shop Manager home private client lifetimes

Recorded18 October2026, Asia/Manila. Implementation subject:
`Fence Shop Manager dashboard reads to the current account`.
Parent `84fc9a630f9585f1ebd63cef1eadee5df4eb6a62`; same attached
[draft PR68](https://github.com/Hunting-Fishing/motorsales365/pull/68),
base `security/claim-revision-invalidation-model`.
LOCAL ONLY: not published, isolated native/API verified, owner accepted, main ready
or live verified. Canonical source read-back retains integration577c and main70ab892a.
No push, cancellation, deployment, migration, branch replacement or diagnostic fallback.

## Implemented A01 boundary

ShopHome uses the existing Auth context, not a new getUser or server-authority
wrapper. Loading/sign-out removes the private account subtree. The original
account ID scopes employee context; a fresh valid context (nonblank shop/profile
IDs and a string-array allowed_modules) must finish before any dashboard reads.
An empty module list exposes no modules and starts no dashboard requests.

The dashboard key includes account plus hashKey of the entire returned context,
including shop/profile/access fields. Same-account shop/profile/access changes
create a new private lifetime. Both reads use existing privateReadOptions:
stale0/gc0/refetchOnMount always/no placeholder/retry false/structuralSharing false.
All seven SDK reads consume AbortSignal. Installed PostgREST abortSignal is used;
no provider or SDK version/configuration change. Abort is not database or write
cancellation. gcTime0 is configured; inherited caches are masked, NOT actively
purged or proven globally erased. Focus/reconnect refetch remains available.

usePrivateReadReady plus exact synchronous current-state/data-identity witnesses
hide pending/error/refetching/invalidated data and fence captured private Links.
Per-instance layout-alive guards retire old A-B-A callbacks. Retry captures the
exact QueryState so a discarded error/idle button cannot refetch a replaced
scope/state. All six responses must be error-free: a failure is a generic
retryable read error, never fabricated zero KPIs or healthy stock. Raw provider
messages are not displayed.

Realtime now accepts an optional home scope. Its account-local callback
invalidates only that exact context and its account dashboard prefix; retired
account callbacks do nothing. Effect cleanup retires callbacks before removing
the exact channel. All24 existing table registrations, wildcard events/schema,
default channel and default prefix invalidations remain for existing callers.
No hosted subscription, connection-recovery or native tenant proof follows.

The six selected query projections/count/order/limits and all numeric/status/
reorder calculations are preserved. No explicit shop filter, backend permission,
RLS/Auth/session behavior, writer, financial or stock operation is changed.
Source evidence alone does NOT prove that returned rows belong to the intended
native shop or that a current native role/session is authoritative.

The unchanged31-link source is2555 LF bytes,
SHA256 `657f2aa1380dc537c5986f027731065567998f6f3109686aaff8c5511dd6a5dc`.
The unchanged dashboard calculation/return block is843 LF bytes,
SHA256 `f3830d00fdaa8b4d85c7b7e4599cc8027ba056d3ada6396c7c13a8fcae682624`.
Both were compared exactly against parent, not merely counted.
Existing helper use-private-read.ts is unchanged.

## A12 partial repair and policy stop

Unavailable, malformed, failed or empty context no longer means allow all.
The19 existing explicit title-to-module mappings are preserved. These12 tools
still have no established mapping in the retained resolver:

- Counter Sale; Expenses; Segments; Service Reminders; Loyalty; Stock Alerts.
- Automation; Certificates; Leave; Leave Requests; General Ledger; P&L Statement.

For valid NONEMPTY context these unmapped links retain prior behavior pending
policy. The four KPI links, recent orders and Inventory affordance also remain
module-unfiltered. This is NOT comprehensive role-aware navigation or restricted
KPI visibility. A12 remains OPEN/PARTIAL; no feature is disabled and called complete.

The retained [latest resolver](../../supabase/migrations/20260901025637_add_driver_module_access.sql)
returns22 named module tokens for owner/admin/manager/operations_manager/developer,
after linked native profile/shop resolution; missing uid/profile/shop returns[].
Empty modules are never an unrestricted-owner sentinel.
The [context contract](../../supabase/migrations/20260831130502_employee_module_access.sql)
returns shop_id/profile_id/roles/allowed_modules/can_manage, no unrestricted flag.
The [can_manage predicate](../../supabase/migrations/20260831124952_employee_operations_ledger.sql)
has a different role set (includes parts_manager/office_admin, excludes developer).
Neither can_manage nor five privileged role names safely establishes access to31
links. These are retained-source facts, not verified hosted native authority.

**STOP: unsupported12-tool mapping.** One diagnosis found no authoritative aliases
or31-link wildcard in this contract. No safe alternative is available: guessing
functional aliases or a privileged-role bypass would create permission policy.
Needed help: owner-approved tool/role/module matrix covering these12 tools and
KPI/recent navigation, followed by real least-privilege acceptance. This remains
a release gate and schedule risk; continue independent A02 without repeating the
same lookup, granting roles or silently shrinking scope.

## Actual serialized validation

| Cohort                    | Actual result                                                                                                         |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| New route43 cases         | FIRST43/43,11.18s total/tests9.36s;0fail/skip/cancel                                                                  |
| New realtime hook17 cases | FIRST15/17,3.02s/tests39ms; two StrictMode fixture failures                                                           |
| Hook ONE safe alternative | Test-only root reactStrictMode:true; all assertions and production unchanged; final17/17,1.25s/tests36ms              |
| Changed YAML wiring       | FIRST1/1,115.0011ms; only new Shop dashboard group, no prior10 rerun                                                  |
| Full normal TypeScript    | FIRST exits0/no diagnostics; no TypeScript alternative consumed                                                       |
| Changed-file ESLint       | FIRST five-file check exits0:0 errors/15 warnings; no lint alternative consumed                                       |
| Final format/diff/review  | 13-file format/diff checks clear; source/CI/new-file reviews clear; full13-file independent integrated review PARTIAL |

Hook diagnosis: the nested wrapper fixture did not exercise root initial effect
replay in this installed React/RTL combination. Installed RTL implementation and
types expose reactStrictMode:true around the root. ONE fixture-only correction
used that option; no expectation, assertion or production relaxation.
Hook runtime-test alternative is CONSUMED. Recurrence STOPS the affected action
pending changed cause/configuration/source or owner direction, no second repair.
No route/SQL/native runtime alternative was consumed.

The five linted files are both route/hook sources, both new tests and the CI
guard.15 warnings are12 in the route and3 in the hook; tests/guard have none.
One route warning is the new fetchDashboard named export (Fast Refresh);
the others are any/dependency warnings. They are not reported as warning-free
or all pre-existing. No source/test behavior changed after its final passing
cohort; no normal timeout, quarantine or assertion was weakened.

The43 route cases use actual ShopHome/React/QueryClient with synthetic SDK/Auth/
Link/Layout/realtime doubles. They pin all seven signals, six full query vectors,
numeric exclusions/totals/reorder equality, inherited caches,11 malformed contexts,
empty modules,19 mapped+12 unsupported links, each of six response errors,
explicit fresh retry, exact synchronous invalidation/identity guards, retired
retry/realtime/navigation, A-B-A late results, same-account shop changes, loading/
sign-out/remount and root StrictMode usability. The17 hook cases use real React
effects with synthetic channels/client boundary: defaults/scoped behavior,
dependencies/cleanup/A-B-A/StrictMode retirement. These are60 distinct cases
in TWO separate final runs, NOT a combined60 run. No unchanged prior UI/native/
manual/Windows/full suite was rerun; Linux exact-head/headroom remains unverified.

CI adds one unconditional2min single-worker synthetic step after inquiry privacy
in the existing unit job. Its parsed-YAML guard checks command uniqueness/order,
six jobs, retained25min unit/native and15min OCR budgets and native/realOCR steps.
No timeout/quarantine/test weakening, new dependency or Docker workflow.

## Final LF source pins

| Path                                                                   | LF bytes | SHA256                                                             |
| ---------------------------------------------------------------------- | -------: | ------------------------------------------------------------------ |
| `src/routes/_authenticated/workspace.index.tsx`                        |    18530 | `61c00aa11ed0a08c99d9ec3239da3e7fc7f1437ef3faf167b9625b5b7702ce69` |
| `src/routes/_authenticated/workspace.index.private-lifetimes.test.tsx` |    33315 | `f3d39ea2fcb340381710a502d06424f67ab47911fad6d246f44388a71463693b` |
| `src/hooks/use-shop-realtime.ts`                                       |     1780 | `0427786046ecbb9c1926790147f538b6353b465b4a586fe6f4b2006a74ff883c` |
| `src/hooks/use-shop-realtime.test.tsx`                                 |    13719 | `5d1f029416f9eff979bc35e7d501cafa20a61cc7479362e41dbe497f2edb8e6d` |
| `.github/workflows/ci.yml`                                             |    33194 | `7a2e2c56fa66d4198a708f6678c348afc7e08e4217f97a893ac7444db2f883c3` |
| `scripts/ci/native-commerce-ci.test.mjs`                               |    30890 | `7b03db985783261f7db0a7903c383fdcd82e0a621d1a77cd2add8278e99fa520` |

## Custody, stopped actions and next dependency

The parent-route reader was guessed absent; ONE actual-directory inventory found
the existing \_authenticated/route.tsx and that same-file read succeeded. This
lookup alternative is consumed. A separately guessed scripts/ci/run-unit-tests.mjs
was absent; that unnecessary lookup is STOPPED with no second filename guess.
The already observed workflow contains the actual npx test commands.

Reviewer repeated known raw Windows wildcard-path failure; that lookup remains
STOPPED, prior alternative consumed, no retry/connector/route switch. An absent
retired src/shop-manager legacy directory and guessed workspace.settings.roles.tsx
extension lookup are STOPPED, no further discovery. A clipped final reviewer
read used ONE bounded same-file recovery successfully; that read alternative is
consumed. A later13-file bulk tracked-diff review clipped again. That reader
action is STOPPED with its prior read alternative consumed; no unchanged retry,
another-agent reassignment or fallback resumed it. Complete independent reads of
the three new files and prior source/CI reviews are clear, but the full integrated
independent review remains PARTIAL. Needed help before resuming that bulk read:
changed reading configuration/source or owner direction, not a fresh retry budget.
The owner was notified once; this remains a publication/review limitation.

The final validation-doc patch placed its evidence hunks out of file order.
It refused atomically before any file change; observed source confirms the
earlier expected line existed before the already-consumed later anchor. ONE
observed ascending-hunk correction succeeded. This NEW validation-edit alternative
is CONSUMED; recurrence STOPS that action pending changed cause/configuration/
source or owner direction. No manual-driver final-pin stop was resumed.
No new runtime/native budget follows from any lookup correction.
Existing unsupported Markdown reader, manual driver label/final-pin, CodeReview,
Auth upstream source, hosting and recovery stops remain unchanged.
This new evidence is NOT the stopped manual-driver final-pin append.

Published577c unit117292126712 terminal state remains UNKNOWN. No push/cancel,
elapsed-time inference, unchanged discovery/status/log read, CLI/dashboard or
connector fallback. Restore changed permitted diagnostic access/evidence before
publication and exact-head gates; parent passes are not inherited.

All18+N1–N3/47 replay/12 historical/5 unapplied/2 recorded gates remain. Native
authority, whole baseline/recovery, compatible atomic all-writer stock, hosting,
device and owner acceptance milestones are still open.22 October21:00Manila is
at risk with no supported full-scope forecast or smaller MVP substitution.
Next independent slice: A02 notifications-provider current-account/business
reads and callback lifetimes; preserve server/notification/outreach policy.
