# Workspace notification private client lifetimes

## Current continuation (18 October 2026)

The [bounded refresh-continuity candidate](WORKSPACE_NOTIFICATION_REFRESH_CONTINUITY.md)
now retains the verified same-owner channel through reads and coalesces pending
events into fresh selected-list reads without payload storage or popup replay.
Its FIRST new24 and changed54 passed separately; it is LOCAL PARTIAL, not actual
delivery/A10/native/API/device/owner/live acceptance. Exact results/pins and the
lint/TypeScript execution overlap belong in that new evidence. The historical
ready-only gap and source pins below describe the prior eae63517 slice, not
the current continuation. Neither stopped audit-DIFF/bulk reader was resumed.

## Prior privacy implementation evidence

Recorded 18 October 2026, Asia/Manila. Subject:
`Fence workspace notifications to the current account and business`.
Parent `05069f7a295bed57d22e20e09227c313ae0048fe`; same attached
[draft PR68](https://github.com/Hunting-Fishing/motorsales365/pull/68).
LOCAL PARTIAL candidate: not published, real-role/API/device verified, owner
accepted, main ready or deployed/live verified. Canonical Git read-back retains
integration577c/main70ab892a. No push, cancellation, migration or deployment;
the recorded non-main PR base is not reconciled/promoted.

## Implemented privacy boundary

Existing Auth loading/sign-out or blank business gives a masked fallback with no
read, subscription or permission action. Account+business key remounts the private
reader and children, permanently retiring old A-B-A callbacks. Query key is
workspace-notifications/accountId/businessId. Server data remains exactly
{businessId}; installed TanStack signal support is a client transport option.
Existing privateReadOptions supplies stale0/gc0/refetchMountalways/no placeholder/
retryfalse/structuralSharingfalse; focus refetch remains. gcTime0 is configured,
not active/global cache erasure. Abort is not database/server-write cancellation.

A fresh current-mount read and exact cache/fetch/invalidation/data identity are
required. Invalid envelopes (arrays/owner/row IDs), pending/refetching/failed/
invalidated reads expose no private rows/counts. The bell shows distinct inactive,
loading, error, refresh or ready states, with explicit refresh where appropriate.
Only a fresh valid empty RESPONSE shows all caught up; that does NOT establish
error-free backend reads (A10 below). Captured Item links, exact-QueryState refresh
and permission/event callbacks have current-read plus instance witnesses.

## Realtime, actions and owned UI resources

The five existing INSERT/public filters remain unchanged:

| Table              | Filter                          | Destination               |
| ------------------ | ------------------------------- | ------------------------- |
| tow_requests       | provider_id = ownerId           | Current business dispatch |
| tow_requests       | requested_provider_id = ownerId | Current business dispatch |
| messages           | recipient_id = ownerId          | Dashboard inbox           |
| business_inquiries | business_id = businessId        | Current business          |
| business_bookings  | business_id = businessId        | Current business          |

Owner null omits only the first three registrations. ownerId is a routing
identity, NOT a requirement that viewer userId equals ownerId; existing business-
member access stays. Channel name includes account/business. Active/current-read
guards fence events before seen-ID registration, chime/toast/browser/invalidation.
Current variants, copy/truncation, duration, destinations and hidden-tab optional
browser behavior are retained. Reentrant constructors/toast calls register returned
handles then recheck/close them if retirement happened; browser clicks guard before
focus and again before navigation.

A monotonic object-identity owner lease survives ordinary same-owner successful
refetches. Existing View actions pause while pending/invalidated, then can resume
with fresh same-owner data. Committed owner change/error and account/business/
loading/sign-out/unmount retire the lease permanently, including owner A-B-A.
Only owned toast IDs/browser instances are dismissed/closed; unrelated resources
remain. Dismiss/auto-close/browser-close remove handles. No global toast.dismiss()
or user-data deletion is introduced. Local seen IDs are not durable idempotency.

Permission remains default-only/user-click/single-flight. Captured promise values/
errors require their exact original read. Fresh same-owner data rereads only the
browser's current GLOBAL permission; a replaced requesting read may synchronize
that current global value only under its original unretired owner lease plus
latest exact fresh witness. Pending reads wait for fresh data. The strict old-
promise test still expects default when only its returned value changes; two new
races independently change the synthetic global permission. No second prompt,
business authorization, OS rollback/cancellation or actual popup was performed.

## A02 continuity follow-up and unchanged A10/native gates

A02 is PARTIAL, not complete/live accepted. The ready-only subscription is removed/
recreated while its read refreshes; source indicates a potential event-arrival
gap. This is not a measured production loss or proof of reliable delivery.
The next bounded source slice must test and preserve safe account/business/owner
scoped continuity during pending/refetch windows without exposing unverified
payloads or relaxing current-read guards. Do not disable live alerts and call
scope complete; do not equate an in-memory buffer with a durable inbox/outbox.
No new continuity implementation or test has been accepted here.

[Server](../../src/lib/workspace-notifications.functions.ts) is LF-identical:
2749 bytes, SHA256
`3a1339087c91b94c7c38f8834120d36c61fa9b1165bba5493b1ac65f25f180af`.
Its authenticated is_business_member check, owner lookup, four SQL projections/
filters/windows and DTO are unchanged. Individual DAO errors still become arrays:
fresh client success does NOT prove the SQL reads succeeded or close A10.
[Helper](../../src/hooks/use-private-read.ts) is unchanged:1561 LF bytes,
SHA256 `bcc80b210a7e5932cf577613c3d245f468f41f87b9bfc3d1195b288365a399f6`.
Parent workspace usage/associate caches and other private surfaces remain outside
this bounded repair. No Auth/session/role/RLS/permission/backend/writer/financial/
stock/SQL/migration/grant/generated/dependency/Storage/hosted/Buddy/366 change,
adapter activation, customer outreach or real private read occurred. Strict
original-human/fresh native session/tenant authority remains unverified.

## Actual serialized validation

| Cohort                   | Actual result                                                                                                                                                                                                    |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Provider 54 cases        | FIRST54/54;7.64s total/tests3.53s; after TypeScript-only correction54/54;8.72s/tests2.77s; final lint-corrected source54/54;3.66s/tests2.39s;0fail/skip/cancel                                                   |
| Bell 19 cases            | FIRST19/19;13.29s total/tests2.20s;0fail/skip/cancel                                                                                                                                                             |
| New parsed-YAML group    | FIRST1/1;102.1253ms;prior groups not rerun                                                                                                                                                                       |
| Full normal TypeScript   | FIRST oneTS2367; ONE test-only identity correction; final exit0/no diagnostics                                                                                                                                   |
| Changed-file ESLint      | FIRST5errors/19warnings; ONE scoped correction; final0errors/19warnings/exit0 across5files                                                                                                                       |
| Final format/diff/review | 13-file Prettier/diff checks clear;6pins/5central pointers/16IDs/fix order/relative links verified; source/CI/test/targeted lint review clear; audit DIFF and full13-file independent diff review remain PARTIAL |

73 distinct cases across provider54 and bell19, NOT one combined73 cohort or
108/162 distinct provider tests. Provider was rerun only after its changed
test/source; unchanged bell19 and YAML1 were not rerun.
No runtime/test/SQL alternative consumed. Tests use actual React/QueryClient/
provider or actual bell with synthetic Auth/server function/SDK/realtime/
navigation/toast/Audio/Notification boundaries. They do NOT prove real OS
delivery/permission cancellation, DAO/RLS/native authority, merely queued parent
update intent or physical devices.

Provider54 covers DTO/signal/options, inherited caches, malformed/empty/unsupported,
five filter/text/route vectors, event/seen-ID and owned cleanup, exact stale read/
refresh/permission callbacks, account/business/loading/sign-out/A-B-A, owner/error
epochs, reentrant resource APIs, both permission races and root StrictMode.
Bell19 covers all five states, nonready retained-data masking versus true empty,
four sections/truncations/dates/paths/count caps, stale/current Item handlers and
ready-only existing popup controls. StrictMode proves aborted replayed read and
usable current channel; its retired-channel loop may be empty. Ordinary teardown
tests separately cover existing channel callback retirement. No actual replayed
channel count or real delivery is inferred.

Before FIRST provider trial, a permission-display patch expected a differently
wrapped inline guard and refused atomically before any change. ONE observed-line
correction succeeded. SOURCE-EDIT alternative is CONSUMED; recurrence STOPS that
edit pending changed cause/source/configuration or owner direction. No assertion,
timeout or permission was weakened, and no manual-driver stopped edit resumed.

An audit-row metadata capture tried parsing an empty in-progress exec result and
failed before any docs patch ran. ONE same-file completion-aware capture succeeded;
that READER alternative is CONSUMED. Recurrence STOPS the affected reader, not a
second guessed route or parse retry. No file, runtime or SQL alternative follows.

Full normal TypeScript FIRST reported one TS2367: the DOM constructor and partial
synthetic Notification constructor did not structurally overlap. ONE test-only
Object.is correction preserves the exact identity check and every assertion;
the changed provider54 passed. TYPE alternative is CONSUMED; recurrence STOPS
that action without a second guessed correction. Final normal TypeScript exits0
with no diagnostics after the final lint-corrected provider cohort.

ESLint FIRST found four empty catch blocks and one prefer-const error, plus19
warnings. ONE scoped correction adds explanatory catch comments and replaces
the mutable local toast ID with a const holder/const returned ID. Undefined ID
during a synchronous pre-return callback and owned-resource registration order
are preserved. Final provider54 passed, and the same5-file lint exits0 with0
errors/19warnings (provider14, bell5, tests/guard0), not warning-free. LINT
alternative is CONSUMED; recurrence STOPS that action. Independent targeted
review of this correction is clear. No source/test changed after its final cohort.

CI adds one unconditional2min single-worker step after dashboard privacy in the
existing unit job. New YAML group checks uniqueness/order/six jobs/retained25min
unit+native/15minOCR budgets and native/realOCR commands. No quarantine, timeout,
dependency or Docker change. Full head Linux/runtime headroom, prior focused/
full Windows/native/manual/database suites and physical devices were not rerun.

## Final LF source pins

| Path                                                                                  | LF bytes | SHA256                                                             |
| ------------------------------------------------------------------------------------- | -------: | ------------------------------------------------------------------ |
| `src/components/business-workspace/notifications-provider.tsx`                        |    15627 | `e442eac51dcbd299a0e229f2d9ea63976924d979fcaeca52d2bbfd6fc56d9b67` |
| `src/components/business-workspace/notification-bell.tsx`                             |     7433 | `cfc6e9f4d506642d6b3fb55e90c452bbd66a76b2ef74a01df2d9fc88ea280f8f` |
| `src/components/business-workspace/notifications-provider.private-lifetimes.test.tsx` |    42063 | `fff49983337d23c68c36e1691f75bffece153485dc3b2fb017a035a87e177bfd` |
| `src/components/business-workspace/notification-bell.private-lifetimes.test.tsx`      |    12995 | `d8dd4ecd97d7ef03fad681aedeb6b6486c8d3e8501f6082af281bb34b80d2730` |
| `.github/workflows/ci.yml`                                                            |    33521 | `5c49da29d12a101d63d781cca2b4c0f02742dd897c97d3796b5c7e9f5df80046` |
| `scripts/ci/native-commerce-ci.test.mjs`                                              |    32776 | `67c4fd6af40791dc8fe81db4a0c005c0b260cc1f4d2ebb6493738171c150135c` |

## Delivery custody and next dependency

All five central records and A02 audit disposition join this implementation,
not a serial planning-only PR. Prior A12 unsupported12-tool/KPI mapping policy
STOP and 05069 full13-file bulk-review STOP/PARTIAL remain. New A02 bounded review
does not inherit or close parent acceptance.

New A02 audit-diff review STOPPED after table-padding changes clipped its output.
One diagnosis identified formatting expansion; no unchanged retry, alternative
route or reassignment followed. Full current audit source, all16 rows/fix order,
the other6 document diffs and complete new evidence were read, but NOT the full
audit diff. The affected reader requires changed reading configuration/source
or owner direction. Owner notified once; full13-file independent diff review
stays PARTIAL and is not release acceptance. Prior05069 bulk-review STOP also
remains separate and unchanged.

Published577c unit117292126712 is UNKNOWN. No push/cancel/elapsed-time inference/
unchanged diagnostic discovery/status/log/CLI/dashboard/connector fallback.
CodeReview/Auth-source/manual-label/final-pin/hosting/recovery/wildcard/Markdown/
prior reader/edit stops remain; no unchanged owner or credential ask repeated.

All18+N1–N3/47 replay/12 historical/5 unapplied/2 recorded and missedDay2 gates
remain. Native authority/whole recovery/compatible atomic stock/hosting/device/
owner/main/live milestones stay open.22 October21:00Manila remains at risk,
without a full-scope forecast, guaranteed revenue or a silently smaller MVP.
Next: resolve A02 scoped refetch/event continuity before A03/A06 Parts Operations
private reads/dialog lifetimes and exact return/warranty order-line binding,
preserving DTOs/writers/permissions and unknown-outcome reconciliation.
