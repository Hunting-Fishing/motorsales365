# Notification read error contracts — local A10 candidate

Recorded18October2026, Asia/Manila. Parent
`d7b7757d0bc5e0913ea2f42733fad545e3926632`; containing commit subject
`Reject failed notification reads instead of healthy empty results`.
Same [draft PR68](https://github.com/Hunting-Fishing/motorsales365/pull/68),
remote577c/main70ab892a/retained non-main base unchanged.
LOCAL implementation/test/review candidate only: NOT published, isolated
real-role/API/device verified, owner accepted, main-ready or deployed/live.

## Intentional read behavior, preserved success contracts

Workspace read now checks membership error and boolean shape. Exact verified
false alone throws Forbidden, using a local Error sentinel identity; provider
messages named Forbidden do not impersonate that decision. Error, malformed or
rejected membership results reject generically before owner/list reads.
This preserves existing member access, not userId==ownerId or a new role policy.

Owner lookup error/rejection/malformed record rejects. Successful data:null or
an own owner_id:null retains ownerId:null and skips ONLY tow/messages.
Nonblank string owner IDs remain exact, without normalization. Missing, inherited,
blank or nonstring owner fields reject rather than inventing an owner.
Each of four actual list results must have no reported error and array data.
A failure rejects the whole response, not partial success/default empty arrays.
Valid empty arrays remain accepted. No per-row DTO schema validation is claimed.

Personal item result likewise requires no error and an array. Unread count
requires no error, a number, Number.isSafeInteger and >=0. Missing/null/string/
NaN/infinite/negative/fractional/unsafe values reject; genuine0 stays valid,
including when current item rows are nonempty. The count remains the selected
category's unread total, independent of item limit/unreadOnly. Item read still
precedes count. Input schema/default20/max100 remain unchanged.

Errors/build/transport rejection in these handlers become only
`Workspace notifications could not be loaded.` or
`Notifications could not be loaded.`; private provider messages are not exposed.
Verified membership false remains `Forbidden`. This intentionally changes server
READ behavior, not an Auth provider, permission grant, writer or delivery adapter.

Independent structural AST comparison verifies all30 workspace and17 personal
Supabase call-expression vectors equal parent: selections, RPC parameters,
business/owner/user/category/status predicates, seven-day window argument,
descending ordering and limits. Existing Date cutoff arithmetic is unchanged.
The combined personal suffix from unique markNotificationRead export contains
BOTH writers and is EXACT LF-identical1000B. No mark-read mutation is invoked
by the new tests. Workspace five response keys and personal two response keys
remain; valid results retain original row objects and count values.

Parallel workspace SELECTs are NOT one transaction snapshot. Sequential personal
item/count reads may observe different moments. A rejected aggregate does not
cancel already-started SELECTs, prove authority or create durable delivery.
No row eligibility, requested-provider tow-offer coverage,10-row/window coverage,
offline/backlog/reconnect/no-loss, mark ACK affected-row or durable retry fix follows.

## Actual validation

Serialized through actual process exit:

- FIRST new111/111 in1file3.70s/tests99ms,0fail/skip/cancel.
  Exactly68 workspace,42 personal and1 shared registration case.
- FIRST new parsed-YAML group1/1 in95.8131ms/subtest2.2496ms,0fail/skip/cancel.
  This separate Node source-wiring group is NOT a combined112 runtime cohort.
- FIRST four-file ESLint exit0,0errors/3 no-explicit-any warnings, all in personal
  server; workspace/new test/guard0. NOT warning-free.
- FIRST normal full TypeScript actualexit0/no diagnostics.
- No executable source/test behavior changed after passing cohorts. No runtime/
  test/type/lint/SQL alternative consumed. No unchanged earlier Notes18/32/
  selected1/oldnotification57/50/24/provider/manual/full Windows suites rerun.

Actual server validators/handlers run with synthetic framework registration,
Auth marker and fluent response transport. Deferred results assert membership
before owner/lists, owner before lists and items before count. Exact query/DTO
vectors, owner-null skipping, genuine[]/0/positive results, malformed/error+data/
rejected results at each selected read, safe-integer boundaries, provider error
sanitization and retained Zod limits are covered. The one shared registration
case is NOT real middleware lifecycle/Auth execution.

No actual Auth/RLS/role/API/DB/native session/transaction/notification/OS/
browser/device/network recovery/owner/hosting/live acceptance is established.
Existing client read/privacy lifetimes are unchanged, not newly runtime accepted.
No automatic read retry policy or financial/stock/Storage retry permission added.

Mandatory unconditional2min single-worker CI step follows Notes:
`npx vitest run src/lib/notification-read-errors.test.ts --maxWorkers=1`.
Unique guard: Notification read errors stay mandatory and single-worker.
Six jobs/25min unit+native/15min OCR/quarantine/native/realOCR/Docker restrictions
remain. No own-head Linux/full-head runtime headroom/build/deploy inference.

## Alternatives, custody and retained stops

ONE pretrial SOURCE correction alternative CONSUMED: independent review found the
runtime .some array guard did not narrow nullable SDK data properties in the
inferred return type. ONE reviewed post-guard data! assertion per workspace list
preserves element types and runtime behavior, without any/DTO cast/empty fallback.
This was before FIRST runtime/type trials, not a failed-test or TSC repair.
Same unchanged recurrence stops the affected action, not another guessed repair.

ONE auxiliary READER alternative CONSUMED: an inferred optional
src/lib/private-query.ts was absent. The combined Get-Content command returned1
after printing the personal reader; the helper used SilentlyContinue, so no raw
missing-path diagnostic was accepted/invented. ONE actual filename inventory of
src/lib with a private filename glob completed0 and confirmed no matching helper
(only unrelated receipt files, not read). No next guessed path/helper read.
The unnecessary lookup is retired; actual notification source was available,
so no main-lane schedule impact or owner input is needed for that lookup.
No stopped wildcard/Markdown/audit-source route resumed.

No test-author/CI preparation failure or alternative. Official search and matching
week/actual linked October9 documentation fetch preceded initial automation
snapshot; no new official-doc alternative consumed. Existing follow-up is reused,
not duplicated. All older CodeReview/Auth-source/manual-label/final-pin/hosting/
recovery/A12/bulk/audit-DIFF/current padded-prefix/audit-continuation/wildcard/
Markdown stops and consumed alternatives remain. New source/assertion/CI reviews
are clear; new six-document review does NOT close prior PARTIAL/stopped reviews.
Audit source is UNTOUCHED, not reread, appended, reassigned or accepted here.

## LF source pins

| Source                                       | LF bytes | SHA256                                                           |
| -------------------------------------------- | -------: | ---------------------------------------------------------------- |
| src/lib/workspace-notifications.functions.ts |     3936 | 6a64e844b1e2758c73c45e3b1c87670563749d36945a2f7b7ef63bc1d525d4a2 |
| src/lib/user-notifications.functions.ts      |     3071 | f499109d5dd3007cfdd7b2e44c94edd86f88abb29739e4ca04db2918b17084ac |
| src/lib/notification-read-errors.test.ts     |    27387 | f2f60eb7f03857f15b2ba813a73d7fdfe082c7c9d6998c17b74f0a8f12d7eb4a |
| .github/workflows/ci.yml                     |    35153 | 2e419feac201c8e1a9b7633fd3fbdf4222294c58fcc8863e4f99f0da6b2e6d7f |
| scripts/ci/native-commerce-ci.test.mjs       |    44175 | 09c3ee17b16701e131514b32b4955be743b8d757629b53aa0eb3a11070a32937 |

Retained dependencies verified LF-identical to parent:

| Source                                                       | LF bytes | SHA256                                                           |
| ------------------------------------------------------------ | -------: | ---------------------------------------------------------------- |
| src/integrations/supabase/auth-middleware.ts                 |     2356 | 3c16c38eda5e4213aaac23a16194722ca413ec454aa8006f4b48a7e586f51868 |
| src/components/business-workspace/notifications-provider.tsx |    18324 | 813916c7e4443d83ce00cd1f58372d616919b714fb82994b55b4c266254e1116 |
| src/hooks/use-user-notifications.ts                          |     9102 | 4723390fece0f03dbabf81b700fb0aaf1332194e5a93513f3a3dc69a7142a54d |
| src/components/advertise/creative-notifications-panel.tsx    |     6239 | 0a9fbc27789306089a64eb22b08fe7d6a7aeb3eca87de383444782dfd8b6b186 |

## Remaining A10 source and delivery boundary

Selected reads no longer manufacture healthy empty responses from failed reads.
A10 remains PARTIAL: existing Parts network and My Requests views omit error
states. My Requests reads Auth user but not loading, retains account-keyed cached
rows without fresh-mount/exact-read guards and has an unfenced realtime callback.
NEXT bounded independent lane: src/routes/\_authenticated/parts.my-requests.tsx
current-account/error/realtime callback lifetimes, preserving existing inquiry
server, DTOs, status labels, links, filters, permissions and writers.
This is a remaining source finding, NOT implemented/tested/API-exploited here.

A02 durable/no-loss delivery/coverage/mark ACK proof and A07 live/private Notes
confidentiality remain OPEN. Keep all16 audit IDs/fix order and18+N1–N3 in scope.
No SQL/migration/grant/generated/dependency/Storage/hosted/Buddy/366 change or real
private API/notification/customer/financial/stock action. Unknown financial/stock/
Storage outcomes still require durable reconciliation before retry.
Published577c unit117292126712 terminal UNKNOWN: no push/cancel/elapsed-time
inference/unchanged diagnostic/status/log or CLI/dashboard/connector fallback.
All47/12/5/2/native authority/whole recovery/compatible atomic stock/hosting/
device/owner/main/live gates remain.22Oct21:00Manila at risk, no supported
full-scope forecast, feature disabling or smaller MVP by inference.
