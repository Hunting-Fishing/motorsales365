# Personal realtime notification listener private lifetimes

Recorded18October2026, Asia/Manila. Parent
`fcfbfabf5de8d495e2d6fd1dafb2abea21ad81fb`; containing implementation subject
`Retire personal notification events and owned toasts with account lifetimes`.
Same [draft PR68](https://github.com/Hunting-Fishing/motorsales365/pull/68).
Canonical remote577c4610befe9246c1ccca0b2c8bfaf6042e2f97 and
main70ab892a8b7c05eac288ea4a6cce7a002d316f00 remain unchanged. The retained
non-main base is not reconciled/promoted. LOCAL A02 candidate, not published.

## Client callback and resource boundary

The [listener](../../src/components/notifications-listener.tsx) reads existing
Auth context, returns null while loading/signed-out/blank-account, and mounts an
account-keyed subscription child. One layout-effect lease owns each committed
generation; cleanup retires it before external cleanup calls. Observed account/
loading/sign-out/unmount/A-B-A and root StrictMode effect replay do not revive
captured callbacks. This does not promise a boundary before React commits merely
queued state intent, nor fresh server/session/role/tenant authority.

Installed realtime-js source reuses a channel with the same topic, and removal
is asynchronous. The topic now retains notif/account intent with unique useId
and committed-generation suffixes so a retiring lease cannot reacquire/remove a
new lease's channel. INSERT/public/user_notifications/user_id=eq.account filter
is unchanged. Registration is layout-timed rather than the old passive effect.
The captured channel is removed at most once, AFTER an in-progress factory/on/
subscribe call settles. No removeAll, private-SDK fallback or automatic resubscribe.
Calling removeChannel is NOT verified transport/server teardown; rejected/
non-ok cleanup and actual connectivity/reconnect/delivery remain unverified.

Events check the original lease BEFORE reading payload.new. Explicit matching
row.user_id precedes private id/title/body/link reads, with current checks after
each getter. Nonblank string ID and nullish/string title/body/link are required.
This is defensive client shape/target validation, not backend authorization.
Per-lease seen IDs dedupe repeats and are cleared on retirement; new lifetimes
may display a newly delivered same ID. No durable inbox, replay or global dedupe.
Snapshot primitives preserve nullish title "New notification", optional body,
"Open" label and exact current link destination. No new URL policy is invented.

Installed Sonner publishes synchronously before its API returns; dismissing an
absent/falsy ID can dismiss unrelated toasts. Every ticket therefore has a known
nonempty per-instance/generation/sequence string ID BEFORE toast registration,
passed as options.id. Only that owned ID is ever dismissed, not an unexpected
returned ID. All tickets are inactive and ownership is cleared before external
cleanup calls. Publishing/dismissed flags defer in-progress toast cleanup until
registration returns/throws and claim at most ONE dismissal attempt before its
external call, including reentry/failure. onDismiss/onAutoClose retire only their
originating ticket. No global dismissal or automatic retry of unknown UI outcomes.

Open requires a current active registered unused ticket. Stale/early/used/error
actions preventDefault so Sonner cannot proceed with their default action-close.
The action claims its one-shot use BEFORE reading window.location, rechecks after
that getter, and contains both getter/assignment exceptions without reset/replay.
This is not proof navigation completed, browser authorization or URL sanitization.
Toast return identity/lifetime is checked before accepting the ticket and issuing
user-notifications/account invalidation. Failed/mismatching/retired publication
does not invalidate another account or automatically replay the event.

The unchanged [personal read hook](../../src/hooks/use-user-notifications.ts)
still owns fresh validated query display; listener events do not populate cache
rows/counts directly. Account-prefix invalidation remains compatible with its
per-reader epoch keys. The [SiteLayout mount](../../src/components/site-layout.tsx)
is unchanged. There is no additional OS notification, audio, permission request,
adapter, server function, financial/stock writer or customer outreach.

## Open scope and next dependency

A02 remains PARTIAL: this is client callback/resource custody, not reliable/no-loss
delivery, durable dedupe, offline/backlog/reconnect recovery, native authority or
real-role/API/device/owner/main/live acceptance. Unchanged server unread-count
errors/default0 and mark ACK affected-row proof remain A10 OPEN; workspace selected
list/tow-offer coverage gaps are not closed by this separate listener slice.
Only known owned UI cleanup is attempted, not actual Sonner/browser acceptance.

NEXT bounded independent lane is A07 inventory Notes persistence in the
[editor](../../src/components/business/inventory-item-form.tsx) and
[server whitelist](../../src/lib/business-inventory.functions.ts). Verify the existing
notes field/schema/provenance and preserve role/redaction/financial/stock behavior
before changing the payload/whitelist; no stock writer adoption by inference.
All16 audit IDs/fix order,18 existing workflows plus N1–N3 and47/12/5/2 remain.
Unknown financial/stock/Storage outcomes still require durable reconciliation.

## Validation and custody

FIRST focused57/57 in1file2.04s/tests232ms,0fail/skip/cancel. Tests run the actual
listener/React/QueryClient with synthetic Auth/channel/callable Sonner only.
Current/fallback/empty/snapshotted one-shot Open, getter/assignment exceptions,
matching-target-before-private-read, malformed/throwing/committed-retirement
getters, account/loading/signout/unmount/A-B-A/remount/root StrictMode, owned
IDs/once-dismiss/remove, early/mismatched/throwing toast, in-flight publication,
reentrant event/invalidation/dismiss and setup failures are asserted. In-flight
toast unmount explicitly proves ZERO dismiss during publication and ONE after.
Fake window exists only for synchronous Open, restored before React/await/assertions.

Coverage limit: channel factory/on/subscribe do NOT synchronously retire the
scope in the mocks. Their deferred-removal/recheck path is SOURCE-reviewed, not
directly runtime asserted. Setup throw cases and actual observed cleanup/
StrictMode are tested; no nonexistent synchronous layout-retirement claim.

FIRST three-file ESLint exits0,0errors/0warnings. FIRST normal full TypeScript
exits0/no diagnostics. FIRST new parsed-YAML group1/1 in94.2017ms/subtest4.0203ms;
no old groups rerun. Heavy checks were serialized through actual process exit.
No executable source/test changed after passing cohorts. No runtime/test/type/
lint/SQL alternative was consumed. New unconditional2min single-worker CI follows
personal read privacy; six jobs/25min unit+native/15min OCR/quarantine/native/real
OCR/Docker configuration remain unchanged. No own-head Linux or full-head headroom.

Complete new production/57-case assertion/CI and seven NEW document-delta
independent reviews are clear. Eleven-file format and staged diff checks clear;
four source pins and five retained LF dependency identities match. All five
central documents preserve complete parent contents apart from the labeled
Prior header; the whole audit parent/table/history and all16 IDs/explicit fix
order remain. Eleven new relative evidence links resolve. This bounded review
does not resume/close older stopped bulk/audit-DIFF or full release acceptance.

### Final LF source pins

| Source                                                           | LF bytes | SHA256                                                           |
| ---------------------------------------------------------------- | -------: | ---------------------------------------------------------------- |
| src/components/notifications-listener.tsx                        |     6626 | d3ec943e5158451d715bb342f69e8f94c77b82f4d016fea953aa6689faed1cbf |
| src/components/notifications-listener.private-lifetimes.test.tsx |    27335 | 2d82d657fb78d9681eab30e1e5d46ed913dc13beddd5e2c2f3d6fcac56adbebc |
| .github/workflows/ci.yml                                         |    34697 | 08e8a04353be835ec28066b5ae848df3ea158295e34d1a65cbe9a6520d7ea896 |
| scripts/ci/native-commerce-ci.test.mjs                           |    40251 | db186a89d6f5ea258c8f2a2ea329550c8a8ad9883384df442b74c5886e9dd566 |

Five retained dependencies are LF-identical to parent:
src/lib/user-notifications.functions.ts: 2542LF B/198810e72ab411c98b8f58a1d5051fa7bb5ca7c98672d85eb4985ffe4bb972e1.
src/hooks/use-auth.tsx: 35676LF B/86b0645b254c4d3ffb235a0c57dd7af0e49fdec3db09457674ac0c8278127065.
src/hooks/use-user-notifications.ts: 9102LF B/4723390fece0f03dbabf81b700fb0aaf1332194e5a93513f3a3dc69a7142a54d.
src/components/advertise/creative-notifications-panel.tsx: 6239LF B/0a9fbc27789306089a64eb22b08fe7d6a7aeb3eca87de383444782dfd8b6b186.
src/components/site-layout.tsx: 5348LF B/b66b424ef1c17314d06bd662e580ac0961b70e336ca31358e304aec0522a5b3f.
These identities are source custody, not acceptance of unchanged backend gaps.

First source edit attempted delete+add operations for the same path and was
refused atomically before any file change. ONE single Update operation against
the observed existing source succeeded. This NEW listener SOURCEEDIT alternative
is CONSUMED; recurrence stops that edit. It is not any older stopped edit's resume.
Pretrial review then found the later Open action outside the event's try/catch
and potential repeated cleanup during synchronous publication. ONE reviewed
action-local exception/one-shot and deferred one-attempt cleanup correction is
CONSUMED. Source review was clear BEFORE trial; the new synthetic cohort above
is local client evidence, not native/API proof. No failed runtime/test/type/lint/
SQL trial is claimed or concealed here. Test-author preparation had no failure/
alternative. No older stopped reader was resumed to complete this slice.

Official OpenAI search and successful matching linked
[October9 guidance](https://learn.chatgpt.com/docs/whats-new/dots-october-9-2026#bring-your-dot-into-your-codex-work)
fetch preceded this turn's initial automation snapshot and any update. No new
official-reader alternate or stopped documentation-route retry was used.

No Auth/server/role/RLS/permission/writer/SQL/migration/grant/generated/dependency/
Storage/hosted/Buddy/366 change or real private API/notification action occurred.
NO PUSH/cancel/unchanged diagnostics while published577c unit117292126712
terminal state is UNKNOWN. CodeReview/Auth-source/manual-label/final-pin/hosting/
recovery/A12 policy/prior bulk/audit-DIFF/wildcard/Markdown stops and consumed
alternatives persist; no repeated unchanged owner question/notice. New bounded
review does not close those older partial reviews or full-candidate acceptance.
Native authority/whole recovery/compatible atomic stock/hosting/device/owner/
main/live/missed Day2 gates remain.22October21:00Manila is at risk, no forecast.
