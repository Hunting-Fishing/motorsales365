# Personal notification private lifetimes

Recorded18October2026, Asia/Manila. Parent
`5d7703f6effa8a35d7331a3c81ecf01cae65531d`; containing implementation subject
`Bind personal notification reads and actions to committed account lifetimes`.
Same [draft PR68](https://github.com/Hunting-Fishing/motorsales365/pull/68).
Canonical remote577c4610befe9246c1ccca0b2c8bfaf6042e2f97 and
main70ab892a8b7c05eac288ea4a6cce7a002d316f00 remain unchanged. The retained
non-main base is not reconciled/promoted. LOCAL A02 candidate, not published.

## Client boundary and retained contracts

The [personal notification hook](../../src/hooks/use-user-notifications.ts)
reads existing Auth context, with no new getUser/session/provider wrapper.
Account/loading/enabled/category/limit changes retire a committed read scope.
The query key is user-notifications/account/category-or-null/limit followed by
a per-reader useId string and committed numeric epoch. The epoch is allocated
in a layout effect whose dependencies exclude the generated key. Same-scope
poll/refetch retains its key; re-entry/remount cannot adopt an older in-flight
response even if its transport ignores abort. Pre-dispatch alive/key/epoch
checks, a post-scope update barrier, fresh-mount and exact QueryState/data
witnesses guard display and captured callbacks, including observed A-B-A.

Read DTO remains exactly `{limit: options?.limit ?? 20, category: options?.category}`;
the existing server-function request now also consumes AbortSignal. Stale30s
becomes stale0/gc0/always-mount/no-placeholder/retryfalse/structuralSharingfalse.
The60s poll is retained; default focus/reconnect refetch is not disabled.
Per-reader keys deliberately remove header/mobile request deduplication and can
increase SELECT/poll traffic. No total-head runtime/memory/hosting headroom is
proven. No global query cancellation is used to steal another reader's request.
Global user-notifications prefix invalidations remain compatible; current mark
success invalidates only user-notifications/account, across that account's readers.

Malformed results, pending/error/refetch/invalidated/inherited data are masked.
The hook exposes an allowlisted client API, not raw query errors/results/promise;
refetch returns only an originating-live-scope fresh validated result or undefined.
Its retry/refresh and navigation click/aux guards check exact current state.
This narrows the former raw query API; actual header/mobile consumers only use
data/count/loading. Cache gc0 config is not active global cache erasure.

Mark-one and mark-all hooks now require the displayed read. Existing writer
calls stay `mark({data:{id}})` and `markAll()` with no server DTO change.
Mark-one must name a currently displayed unread row; mark-all needs a positive
current count. A synchronous per-read single-flight ticket guards both writers,
rechecks before dispatch, suppresses retired ACK/error state and wrong-account
invalidation, and releases only its originating scope. Mutations have retryfalse;
no dispatched server write is cancelled. An otherwise positive ACK may yield
undefined after its own invalidation retires the exact displayed read. This is
not affected-row proof, global writer locking, durable idempotency or permission
to retry an unknown financial/stock/Storage outcome.

The [creative panel](../../src/components/advertise/creative-notifications-panel.tsx)
keys its content by account/loading, preserves limit15, row destinations/copy,
icons and9+ badge. Row link click retains mark-read behavior; auxiliary click
only guards navigation, not a new write. Captured stale navigation/mark callbacks
are fenced. Inactive/loading/error/ready-empty states are separate; caught-up
requires fresh valid zero rows AND zero count. Count-positive/row-empty has a
distinct no-details message. Unknown mark acknowledgement feedback offers a
READ-only refresh, not automatic write retry. Thin test UI/navigation wrappers
are not real Radix/native browser/device acceptance.

## Open boundaries and next dependency

Server/Auth/roles/permissions/RLS/writers/SQL/migrations/grants/generated files/
dependencies/Storage/hosted/Buddy/366 are unchanged. No real private API read,
notification action, OS prompt, adapter activation or customer outreach occurred.
Only hosted365 remains wjxaajgvddtrxxtocxen; no cross-project identity sharing.
Client AbortSignal is not server write cancellation, native authority or recovery.

The unchanged server ignores the unread-count query error and defaults to zero
(A10 OPEN); mark ACK `{ok:true}` does not establish affected rows. Neither is
accepted as healthy-empty/backend completion. The unchanged
[realtime listener](../../src/components/notifications-listener.tsx) still has
unfenced INSERT/toast/Open callbacks and cross-account seen state. That is the
NEXT bounded A02 source lane, then A07 Notes; no repeat of completed workspace
provider continuity. A02 reliable delivery/targeted offers/reconnect/OS/native
authority/API/device/owner/live acceptance stays OPEN/PARTIAL. All16 audit IDs
and their order, all18 existing workflows plus N1–N3 and47/12/5/2 gates remain.

## Validation and custody

FIRST focused hook50/50 in1file4.01s/tests2.10s and FIRST panel24/24 in1file
2.19s/tests933ms, each0fail/skip/cancel. These are74 distinct cases in TWO runs,
NOT one combined74-case pass. Tests run actual hook/panel/MobileTabBar/React/
QueryClient with synthetic Auth/server transport and thin UI/navigation wrappers.
Both unresolved-old-request loading/enabled cycles require a separate fresh
dispatch/epoch before old abort-ignoring settlement; independent reader behavior,
malformed/errors/caches/refetch/paused state, A-B-A/StrictMode/remount and stale/
current read/mutation/panel callbacks are asserted. No real API or device proof.

FIRST five-file ESLint exits0,0errors/0warnings. FIRST normal full TypeScript
exits0/no diagnostics. FIRST new parsed-YAML group1/1 in207.3958ms/subtest1.8954ms;
no older groups rerun. Heavy checks were serialized through actual process exit.
No executable source/test changed after its passing cohort. No runtime/test/
type/lint/SQL alternative was consumed. New unconditional2min single-worker CI
follows header privacy, retaining six jobs/25min unit+native/15min OCR/quarantine/
native/real OCR/Docker configuration. No own-head Linux or full-head headroom.

Complete new production/74-case assertion/CI and seven NEW document-delta
independent reviews are clear. Thirteen-file format and staged diff checks clear;
six source pins and six retained LF dependency identities match. All five central
documents preserve complete parent contents apart from the labeled Prior header;
the whole audit parent/table/history and all16 IDs/explicit fix order remain.
Nine new relative evidence links resolve. This bounded review does not resume or
close prior stopped bulk/audit-DIFF reviews or full-candidate/release acceptance.

### Final LF source pins

| Source                                                                           | LF bytes | SHA256                                                           |
| -------------------------------------------------------------------------------- | -------: | ---------------------------------------------------------------- |
| src/hooks/use-user-notifications.ts                                              |     9102 | 4723390fece0f03dbabf81b700fb0aaf1332194e5a93513f3a3dc69a7142a54d |
| src/components/advertise/creative-notifications-panel.tsx                        |     6239 | 0a9fbc27789306089a64eb22b08fe7d6a7aeb3eca87de383444782dfd8b6b186 |
| src/hooks/use-user-notifications.private-lifetimes.test.tsx                      |    28517 | 1e12c454e43b9f622b384297e239b2c5c99965ac334b2c22f63ff5789bc369bc |
| src/components/advertise/creative-notifications-panel.private-lifetimes.test.tsx |    18886 | 18f7fcbb7bb82bc6ea2d8652258a0acc0b731a795095ae287d0e8de5bbaef256 |
| .github/workflows/ci.yml                                                         |    34469 | 75aedad9866aa3ed59edd81e7f23ce1d0dcf000b9074a7fb09b5a7279f7ff383 |
| scripts/ci/native-commerce-ci.test.mjs                                           |    38452 | 1578bbd60ba90ca1f2ce9ea6783046748e0ae030c7221e52fef7392ea2cc55d7 |

Six retained dependencies are LF-identical to parent: server2542B/
198810e72ab411c98b8f58a1d5051fa7bb5ca7c98672d85eb4985ffe4bb972e1;
private helper1561B/bcc80b210a7e5932cf577613c3d245f468f41f87b9bfc3d1195b288365a399f6;
Auth context35676B/86b0645b254c4d3ffb235a0c57dd7af0e49fdec3db09457674ac0c8278127065;
header56105B/11a7507c086c7387efb6c747d971bc42d864d25ac07fe50d963fab882fe600a0;
mobile2921B/76845700b1048eb3892dd6232ea18a9100e7bf9e5872fb87e301f87c6c346b60;
listener1620B/11984d8888af5eccdcb422cf5e2159c68da4333e2fa224f9dec4d26564e8044d.
These identities are source custody, not runtime acceptance of the unchanged gaps.

Preparation reader aggregate output clipped a small CURRENT ledger section;
ONE smaller exact40-line same-source completion-aware read succeeded. That new
reader alternative is CONSUMED; recurrence stops the affected reader. No old
bulk/audit-DIFF/wildcard/Markdown stop was resumed. Pretrial source review
confirmed a pending-read loading/enable re-entry race in the first account-key
design. ONE reviewed per-reader committed-epoch correction is CONSUMED; the
specific source race was independently clear BEFORE trial. The new synthetic
cohorts above provide local client evidence, not native/API proof. No second
guessed correction is authorized on unchanged recurrence.

Official OpenAI search and successful fetch of the linked
[October9 guidance](https://learn.chatgpt.com/docs/whats-new/dots-october-9-2026#bring-your-dot-into-your-codex-work)
preceded this turn's initial read-only automation snapshot and any checkpoint
update. No failed official fetch or alternate was needed this turn.

NO PUSH/cancel/unchanged diagnostics while published577c unit117292126712
terminal state is UNKNOWN. CodeReview/Auth-source/manual-label/final-pin/hosting/
recovery/A12 policy/prior bulk/audit-DIFF/wildcard/Markdown stops and consumed
alternatives persist; no repeated unchanged owner question/notice. This new
bounded review does not close older partial reviews or release gates.
Native authority/whole recovery/compatible atomic stock/hosting/device/owner/
main/live and missed Day2 milestones remain.22October21:00Manila is at risk,
with no supported full-scope forecast or silent scope reduction.
