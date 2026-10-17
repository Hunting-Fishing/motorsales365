# Parts inventory private client lifetimes

Recorded 17 October 2026, Asia/Manila. Implementation subject:
`Fence Parts inventory and editors to the current account scope`.
Parent `e07d948c39c20b38993a860f931807374c5f9dc9`; same attached
[draft PR68](https://github.com/Hunting-Fishing/motorsales365/pull/68).
This slice is LOCAL ONLY, not published, owner accepted, main ready or live.
Canonical source read-back still has remote integration577c and main70ab892a;
no push, branch replacement, CI cancellation, deployment or diagnostic fallback.

## Implemented boundary

The inventory route now unmounts its private child during existing Auth loading
or sign-out and keys that child by account+business. Inventory, inquiry, role
capability and business-kind caches include both scope values. Each consumes its
AbortSignal, requires a fresh read after mounting, masks pending/error/invalidated
data, configures gcTime:0, disables automatic failed-read retry and does not use
placeholder rows. Prefilled/inherited caches are masked, not actively purged;
their earlier longer retention may persist. Normal focus/reconnect refetch remains
enabled.

All four current read witnesses must be usable before the content child mounts.
Invalidation/refetch tears down its editor, link dialog, search and inquiry
drafts, rather than briefly hiding state that could revive later. Realtime
subscriptions retain the same tables/business filters, include the account in
their channel name, invalidate exact scoped keys and ignore old cleanup-era
callbacks. Synchronous cache status/fetch/invalidation/data-identity checks
refuse captured stale adjustment/delete/link/inquiry handlers before dispatch;
deletion checks again after confirmation. Per-instance single-flight/lifetime
guards suppress late old-scope feedback, including A-B-A. The fulfillment
validation entry guard also prevents stale validation notifications.

The inventory editor separately keys state by account/business/item/redaction
boundary and unmounts while closed. Its location/catalogue lookups are scoped,
fresh-only and signal-consuming; stale choices are checked synchronously.
Late save completion, plan-limit feedback and callbacks cannot affect a new
editor instance. The parent remains responsible for the custody of the editing
row: this child cannot authenticate arbitrary stale props from another caller.
The complete existing upsert payload and rowToForm suffix were compared to
the parent and are LF-identical. Name/category validation, plan-limit refusal,
cost/supplier/markup omission and ordinary current-scope saves remain.

The exposure card separately scopes exposure/audit reads to business+account.
It masks private review/audit notes and controls until fresh reads succeed,
uses a separately mounted audit reader and preserves its consent/approval copy.
Toggle dispatch and completion require a current exact read witness, with
single-flight and old-instance feedback fencing. The existing three success
status messages and set payload stay unchanged; no optimistic status is added.

The shared helper is only a client cache/lifetime witness, not an Auth wrapper,
native role check, membership grant or fresh-server-session guarantee.

## Actual validation, serialized

| Trial                                                                                            | Actual result                                                                                  |
| ------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------- |
| FIRST inventory route + exposure card                                                            | 41/41 in2 files,7.23s; tests2.51s                                                              |
| Review adds one fulfillment entry guard and stale-validation regression                          | Changed route21/21 in2.32s; tests946ms; card not rerun                                         |
| FIRST editor                                                                                     | 21/21 in3.29s; tests1.82s                                                                      |
| Reviewer isolates item-ID change from business change; sole TypeScript selector correction below | Final changed editor21/21 in3.81s; tests1.81s                                                  |
| FIRST changed parsed-YAML CI guard                                                               | 8/8 in95.9651ms                                                                                |
| Full normal TypeScript                                                                           | Initial five TS2769 test-selector errors; ONE supported correction; final exit0/no diagnostics |
| Eight-file ESLint                                                                                | Exit0,0 errors/27 no-explicit-any warnings; not warning-free                                   |

Fifteen-file Prettier check and working diff check pass. No source was changed
after its final passing cohort other than the documented editor test-only
selector/isolation changes, which were executed in the final editor trial.

The final distinct case inventory is21 route +21 editor +21 exposure =63.
These are the cohorts above, NOT one combined63-case run. All runtime trials
passed; no runtime/SQL test alternative was consumed. No unchanged prior
manual/native/Windows/full-suite work was repeated.

The initial TypeScript failure was solely five `getByRole` options containing
unsupported `exact`. Installed ByRoleOptions and role-query source were read.
ONE test-only correction removed these ignored options while retaining string
name matching; no assertion or production behavior was weakened. The alternative
is CONSUMED. Recurrence of that failure must STOP the affected check until a
new cause/configuration/source/owner direction, not another guessed repair.
The editor test-isolation refinement holds businessB fixed while changing the
item ID, so the selection reset is independently asserted.

Initial ESLint exited0, but its JSON included entire source fields and tool
output was clipped. ONE bounded installed-ESLint API summary of the same eight
files returned the exact0-error/27-warning result; that reporting alternative
is CONSUMED. Warnings are retained/moved application and new synthetic-mock
`any` annotations, not hidden or reclassified as pre-existing-only. Existing
diff-aware CI policy still blocks changed-line errors; it was not weakened.

Real React/QueryClient are exercised with synthetic Auth/server/read/write/
notification transports. Route tests use thin editor/exposure handoff doubles;
the two child suites execute their real components. The editor suite uses
Dialog/Select DOM shells; the exposure suite uses real UI primitives. Fixtures
use synthetic IDs/contacts only. This is not browser portal/device acceptance.

Independent review found and closed the fulfillment entry-guard gap and the
editor test-isolation issue before final evidence. Full local source, payload,
workflow and evidence review remains distinct from remote exact-head checks.
The final independent fifteen-file review found no source/CI blocker; its cache
retention wording refinement is incorporated above.

## CI, publication and impact

One unconditional two-minute single-worker synthetic step follows the existing
vehicle-history step in the existing unit runner. All six jobs, Ubuntu family,
15/25-minute budgets, quarantine policy, old native coverage and real OCR remain.
The YAML guard asserts exact command/placement/uniqueness/mandatory execution.
No own Linux execution, total-head runtime headroom or remote logs are claimed.

No server reader/writer body, backend DTO, Auth/session implementation, permission,
migration, SQL, private manual candidate, grant, generated type, dependency,
hosted data, Storage, notification adapter, Buddy or366 change. Member adjustment
remains separate from manager edit/delete and canonical permission. The legacy
split stock writer is unchanged; this is NOT atomic stock/financial acceptance.
Client abort is NOT cancellation, rollback or reconciliation of a sent write.
Unknown financial/stock/Storage outcomes still require durable reconciliation.

Code Review/auth-source/hosting/recovery and manual-driver label/final-pin stops
remain unchanged;577c unit117292126712 is still unknown, not canceled or inferred
complete. NO PUSH until new permitted evidence establishes its terminal state.
All18+N1–N3/47/12/5/2, native authority/all-writer/full recovery/device/owner/main/
live gates remain.22 October21:00 Manila remains at risk without a supported
full-scope forecast or scope cut.

Next independent source lane: `src/components/parts/network-part-order-dialog.tsx`
keeps requester/destination/note state across account changes, has no Auth-loading
guard and accepts late submit feedback. Its user-keyed business query alone does
not clear that state. This was inspected, NOT fixed/tested/API exploited here;
do not alter commerce writers or call B2B ordering N2 consumer checkout.

## Preparation and stopped-action custody

Two inferred reader filenames were absent; ONE actual source inventory lookup
succeeded and consumed that lookup alternative. An in-progress editor test file
was not yet present during an early read; it was read only after new source
creation/handoff. A reviewer follow-up hit the agent thread limit; ONE reuse of
the existing read-only reviewer succeeded, without a new branch or native work.
A raw Windows wildcard-path source search later repeated its known failure:
that affected lookup is STOPPED, previous alternative already consumed, no retry
or second guessed lookup. The workflow itself provided the exact lint-script
path, so independent exact-path source work continued. Owner notified once;
no new access or owner action is needed for this implementation slice.

This NEW independent UI evidence does not resume or replace the stopped
manual-driver final evidence-pin append.

## Final LF source pins

| File                                                                             | LF bytes | SHA256                                                             |
| -------------------------------------------------------------------------------- | -------: | ------------------------------------------------------------------ |
| `src/hooks/use-private-read.ts`                                                  |     1561 | `bcc80b210a7e5932cf577613c3d245f468f41f87b9bfc3d1195b288365a399f6` |
| `src/routes/dashboard.business.$businessId.inventory.tsx`                        |    35374 | `4cc3be070b313d9e17935af135822700b2ac3af29b563086d24d807d3622390a` |
| `src/routes/dashboard.business.$businessId.inventory.private-lifetimes.test.tsx` |    18126 | `5f2f67b5e9a2559fc6ff19c008a4b4b57f74ef7edf2eb2cb97f54d0fad9ea286` |
| `src/components/business/inventory-item-form.tsx`                                |    48516 | `70c4b33b1df29f336be8d9ddfb610d42f9bbab1820ed8efd5cba2527eecdd4f6` |
| `src/components/business/inventory-item-form.private-lifetimes.test.tsx`         |    27502 | `4e1c64d04869aaabf5fc3b6d9e947894fb40e81ea3047c792efd64934f32eae6` |
| `src/components/parts/network-exposure-card.tsx`                                 |    10430 | `f75df4967c9003299d0271d86f6a81317da9143e72dc28d54ebba3d777a572fc` |
| `src/components/parts/network-exposure-card.private-lifetimes.test.tsx`          |    25576 | `441135465fc46dbff2abe128e3d532313d6558e9c01b9417db52c7dd9aacd701` |
| `.github/workflows/ci.yml`                                                       |    32457 | `8225a3a6dff9865b1f96543dfcd1c996cd0a89dd0b9ece704159bf9ade396c7a` |
| `scripts/ci/native-commerce-ci.test.mjs`                                         |    26685 | `0e706d04cbf12d1e367be2207d74bb508261950be9dd1d2c4b90a5ec0ead6c2f` |
