# Workspace notification refresh continuity

Recorded18October2026, Asia/Manila. Parent
`eae63517529efcb1fe046053ddd42e55498cdd20`; subject
`Keep workspace notification streams scoped through refetch`.
Same [draft PR68](https://github.com/Hunting-Fishing/motorsales365/pull/68),
canonical Git remote integration577c/main70ab892a observed unchanged.
LOCAL PARTIAL A02 candidate: implemented/integrated locally, not published,
isolated real-role/API/device verified, owner accepted, main ready or live.
No push/cancel/deploy/migration; non-main PR base is not promoted/reconciled.

## Implemented client lifecycle

The [provider](../../src/components/business-workspace/notifications-provider.tsx)
retains the committed account/business/owner lease in subscription state,
independent of masked ready data or captured isCurrent function identities.
No subscription starts until the first fresh validated current-mount read.
Manual/focus/event refetches with the same owner keep that exact channel.
The existing five INSERT filters, fresh-ready toast text/routes, member access,
counts, default permission action and owned UI-resource lifetimes remain.
ownerId is routing identity, NOT viewer-userId equality/native authorization.

A nonfresh event checks only its live lease and cached scope, not payload.new,
event row IDs or bodies. It stores one dirty boolean/hint, no payload buffer,
seen-ID entry, Audio/toast/Notification object or delayed popup replay. Direct
success/idle/validated same-owner QueryState plus the per-lease draining latch
coalesce one exact cancelRefetch:false refresh. Dirty is claimed/cleared BEFORE
dispatch, so an event during that follow-up may request one later read.
No event means no self-loop; pending/paused reads are not cancelled/restarted.
Failure retires the lease and does not automatically retry.

The old dirty bit is cleared on observed owner/error/account/business/loading/
sign-out/unmount retirement. Late finish callbacks require the original live
object-identity lease; observed A-B-A receives a different lease. Latest exact
currentRead/cache/data identity still fences visible rows, View/navigation,
permission results and fresh-ready event effects. gcTime0 is configuration, not
active global cache erasure; consumed AbortSignal is not database write cancellation.

## Deliberate idle-invalidated behavior

An event while exact cache status is success+idle but invalidated now permits
one scoped fresh READ, after retained envelope/owner validation. It does not
permit stale display, permission requests, payload inspection or native authority.
Non-invalidated drains additionally require the latest exact currentRead witness.
This is an intentional read-only behavior change, not merely old channel-test
wording. Before the first trial three existing tests were adjusted to:
prove same-channel deduplication PLUS a new ready event still alerts; assert
invalidated-idle automatic deferred read with masking/stale permission refusal;
and pin one coalesced cache-replacement read while old current/refetch witnesses
remain false. Owner/error/scope retirement assertions were not weakened.

Installed query-core/src/queryClient.ts293–339 and query.ts398–419 were reviewed:
the explicit second-argument cancelRefetch:false reaches query.fetch, which joins
an existing pending fetch instead of cancelling it. No SDK/config/dependency change.
The exact current query key remains workspace-notifications/accountId/businessId;
unrelated account/business and legacy query states stay unchanged in focused tests.

## What this does NOT recover

A02 stays PARTIAL. Pending events cause fresh selected-list reads, NOT individual
delayed popup replay, durable idempotency, no-loss delivery or whole recovery.
The server's tow list filters provider_id, not requested_provider_id: targeted
offers are not recoverable from that selected list. Status predicates, windows,
10-row limits and the unchanged A10 DAO-error swallowing further limit coverage.
No claim every pending event becomes a visible list item is accepted.
No paused/offline/reconnect/device/OS/real Supabase delivery acceptance follows.

[Server](../../src/lib/workspace-notifications.functions.ts) remains LF-identical:
2749 bytes/SHA256
`3a1339087c91b94c7c38f8834120d36c61fa9b1165bba5493b1ac65f25f180af`.
[Private helper](../../src/hooks/use-private-read.ts) is unchanged:
1561 bytes/`bcc80b210a7e5932cf577613c3d245f468f41f87b9bfc3d1195b288365a399f6`.
The bell source/tests are unchanged and its prior19 is NOT a new current trial.
No Auth/server/roles/RLS/permission/writer/financial/stock/SQL/migration/grant/
generated/dependency/Storage/hosted/Buddy/366 change. No real notification,
permission prompt, private customer/API action, adapter or outreach was performed.

## Actual validation

| Cohort                            | Result                                                                                                                                                                                                |
| --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Changed provider privacy file     | FIRST54/54;35.02s total/tests2.40s;0fail/skip/cancel                                                                                                                                                  |
| New continuity file               | FIRST24/24;3.87s total/tests2.14s;0fail/skip/cancel                                                                                                                                                   |
| Changed parsed-YAML group         | FIRST1/1;130.7095ms;old groups not rerun                                                                                                                                                              |
| Four-file ESLint                  | FIRST exit0;0errors/15warnings, all15 provider; one NEW any warning, not warning-free                                                                                                                 |
| Full normal TypeScript            | FIRST exit0/no diagnostics                                                                                                                                                                            |
| Final format/pins/diff/doc review | 13-file Prettier/diff clear;5pins/5central histories/4retained sources/16IDs/order/3links verified; new bounded source/test/CI/current-doc reviews clear; old stopped diff acceptance remains PARTIAL |

78 distinct provider cases in TWO separate runs, not a combined78 or a new97
including inherited bell19. No source/test behavior changed after these trials.
No new runtime/test/SQL/lint alternative or correction consumed; all older
consumed alternatives remain consumed. Required full-head Linux/runtime/headroom
gates are not accepted from these local focused trials.

Focused test processes were serialized. The compact lint command returned a
running session; TypeScript was started before lint completion, briefly overlapping
these read-only validations. Lint completed exit0; only TypeScript continued.
This orchestration deviation is recorded, not fully serialized validation or a
headroom pass. Await actual completion before further heavy validation; no
cancellation, unchanged rerun or manufactured success was used.

The24 cases use actual React/provider/QueryClient/focusManager, synthetic
Auth/server transport/SDK/channels/navigation/toast/Audio/Notification boundaries.
They cover first-read admission, same-channel manual/focus/ready-event refresh,
one dirty follow-up/bursts/events during follow-up, invalidated-idle dispatch,
throwing pending payload/ID/body getters untouched, no seen poisoning/replay,
owner/null/error/malformed/scope/A-B-A retirement, strict fresh malformed-ID
rejection and exact query isolation. Max one read during tested same-lease
refreshes is a fixture witness, not native concurrency/OS delivery proof.

The existing unconditional2min single-worker notification step now includes the
new continuity file; no additional job/step/budget/quarantine/native/realOCR/Docker
change. The changed YAML group pins its exact three-file command and old ordering.
Source/new24/three adjusted tests/CI expansions have independent bounded reviews.
No previous stopped audit-DIFF or05069 bulk reader was resumed or reassigned.

## Final LF pins

| Path                                                                                  | LF bytes | SHA256                                                             |
| ------------------------------------------------------------------------------------- | -------: | ------------------------------------------------------------------ |
| `src/components/business-workspace/notifications-provider.tsx`                        |    18324 | `813916c7e4443d83ce00cd1f58372d616919b714fb82994b55b4c266254e1116` |
| `src/components/business-workspace/notifications-provider.private-lifetimes.test.tsx` |    43004 | `283fcc5ded82b2a1547f5ebdb5c286218c2e9f36bd637510c149f572b5bf5a19` |
| `src/components/business-workspace/notifications-provider.continuity.test.tsx`        |    27073 | `da4b4d8247f35d6745c926adcb77d2739f1534db04a6d8491e8d9c614ae9dbd4` |
| `.github/workflows/ci.yml`                                                            |    33598 | `314c8c57f29dd08a26cbbe15cbaf4a5e197f28e742be0339d8f18e003340240c` |
| `scripts/ci/native-commerce-ci.test.mjs`                                              |    32853 | `d02be165db8c7973d8f0fcf90ed3bfa314eac48c5e9b9652e3de061552a2116d` |

## Custody, feasibility and next dependency

The five central records and16-item audit remain in this same integrated
candidate, not a serial planning-only PR. Prior eae635 audit-DIFF reader and05069
bulk-review STOP/PARTIAL remain separate and unchanged. Current-source/new-delta
review does not make those historical diffs complete or release-accepted.
A12 role/module policy, manual label/final-pin, CodeReview/Auth-source/hosting/
recovery/wildcard/Markdown and all other stops/consumed alternatives persist.

Published577c unit117292126712 remains UNKNOWN: no push/cancel/elapsed-time
inference/unchanged diagnostic discovery/status/log/CLI/dashboard/connector fallback.
All18+N1–N3/47 replay/12 historical/5 unapplied/2 recorded and missedDay2 gates
remain.22October21:00Manila is at risk, not a supported full-scope forecast.
Native authority, whole recovery, compatible atomic stock, hosting, device and
owner/main/live gates are not waived by this local client slice.

The bounded channel/selected-read continuity implementation and tests may now
precede independent A03/A06 Parts Operations scope/dialog/return-warranty exact
order-line work. A02 reliable delivery/A10 acceptance stays open; no full workflow,
consumer checkout, native API, owner or release closure is claimed.
