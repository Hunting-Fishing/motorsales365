# Header business private lifetimes

Recorded18October2026, Asia/Manila. Parent
`4834ee031bdd73210c3c8ab7ef43e1a384f27a80`; containing implementation subject
`Bind header business links to current account reads`.
Same [draft PR68](https://github.com/Hunting-Fishing/motorsales365/pull/68).
Fresh canonical origin/remote integration577c4610befe9246c1ccca0b2c8bfaf6042e2f97
and main70ab892a8b7c05eac288ea4a6cce7a002d316f00 remain unchanged.
The non-main PR base security/claim-revision-invalidation-model is retained,
not reconciled or promoted. LOCAL A05 candidate, not published/deployed.

## Client boundary and preserved contract

[SiteHeader](../../src/components/site-header.tsx) now mounts its existing
content under a JSON account/loading key. The added useAuth call reads the
existing context only; no getUser/Auth-provider/session wrapper was created.
Observed account/loading/sign-out/A-B-A transitions destroy the old instance.

The new [read hook](../../src/hooks/use-header-businesses.ts) uses
header-businesses/account. Existing privateReadOptions provide stale0/gc0/
always refetch on mount/no placeholder/retryfalse/structuralSharingfalse.
Both parallel Supabase reads consume the shared AbortSignal. Either response
error, rejected transport or malformed business/profile shape prevents derived
list/setup display. A legitimate null profile and optional nullable fields retain
their existing semantics. Derived cache shape is also validated before display.

Both exact original read vectors remain, adding only consumed signals:
businesses select id,name,type_slug,status; owner_id=current account; statuses
active/pending/hidden; created_at descending; limit6.
Profiles select seller_type,business_kind,business_name; id=current account;
maybeSingle. No membership/admin/native-shop widening. Existing kindToLabel
body and setup predicate seller_type===business AND zero businesses remain.
These paired SELECTs are not a transaction snapshot or strict server authority.

Fresh current-mount and exact QueryState/data identity plus instance-alive
witnesses hide inherited, pending, error, refetch and invalidated reads.
The exact-state subscription retires captured handlers even if replacement data
identity is unchanged. Five derived business links (welcome, desktop/mobile
dashboard+billing) and three setup links retain their destinations/copy, with
both click and auxiliary-click guards that prevent default and propagation when
retired. Generic error retry and explicit refresh for idle-invalidated masked
state require the original live instance/exact cache state and no pending fetch.
A second captured retry cannot restart/cancel the already-current fetch.

Installed TanStack Link source composes the user onClick before its handler and
checks defaultPrevented. Tests use thin navigation/menu/sheet wrappers, not real
Radix/browser/device acceptance. Copied bookmarks, context-menu URLs and server
route authorization are not secured by a client event guard.

Independent selected static parity: all70 Link to/params/search vectors equal;
all13 role predicate trees and MOBILE_SECTIONS literal/token tree equal;
12 other selected declarations/callbacks have equal printer-normalized source.
No whole-header LF identity or blanket Auth/persona/sign-out lifetime guarantee.
Public navigation and existing role/persona bodies remain; header formatting
changes alone are not a feature/policy rewrite.

## Actual checks and independent review

FIRST focused50/50 in1file4.70s/tests2.85s,0fail/skip/cancel. These cover paired
settlement ordering, both error/rejection branches, nullable/malformed/inherited/
derived cache, exact vectors/options/signals, current/stale business callbacks,
fresh refetch/idle refresh/retry, remount, observed A-B-A and root StrictMode.
All eight link sites have current click/aux positive checks; representative
regular/admin/moderator/support behavior stays. The notifications mock preserves
options only and is explicitly not notification-cache privacy acceptance.

Review identified missing direct stale-negative coverage for setup links.
Two appended regressions leave all original50 assertions untouched: all three
setup links retire across observed A-B-A, and identical-data QueryState
replacement retires their old click/aux callbacks while fresh ones still work.
FIRST new2/2 in2.04s/tests304ms with50 intentionally filtered skips.
52 distinct cases in TWO runs, NOT one52-case runtime pass. No first50-version
hash was captured; the final52-file pin below is not invented earlier custody.

FIRST full normal TypeScript exits0/no diagnostics. Final full normal TypeScript
after the two additions also exits0/no diagnostics. First/final same four-file
ESLint exits0,0errors/2any warnings: header1/hook1, test+guard0. NOT warning-free
or pre-existing-only. No runtime/test/type/lint/SQL repair alternative consumed.
No production source changed after FIRST50; no test changed after its relevant
passing cohort. All heavy checks were serialized through actual process exit.

FIRST new parsed-YAML group1/1 in96.7611ms/subtest3.9748ms; no old group rerun.
The new mandatory unconditional two-minute single-worker synthetic CI step follows
Parts Operations. Six jobs,25min unit/native and15min OCR, quarantine, normal
timeouts/native/real OCR/Docker configuration remain unchanged. No own-head
Linux or total-head runtime/memory headroom/build/artifact acceptance follows.

Production/CI and complete50+new2 assertion source reviews were independently
clear, not release approval. Three preparation alternatives are CONSUMED:
test author's aggregate exact-range output clipped; ONE smaller single-range
completion-aware configuration completed only missing source;
two static printer comparisons differed only in representation, and ONE
structural AST alternative confirmed matching trees;
official OpenAI changelog fetch returned404, then ONE same-tool
[known official October9 page](https://learn.chatgpt.com/docs/whats-new/dots-october-9-2026#bring-your-dot-into-your-codex-work)
fetch succeeded. Each recurrence stops its affected reader, not a new budget or
resumption of older stopped readers. Initial read-only automation snapshot was
taken before official search/fetch, a preparation-order deviation; successful
official fetch preceded any checkpoint update. Do not claim fully docs-first
preparation or broaden these source checks into product/release acceptance.

Final custody: twelve-file Prettier and staged diff checks are clear. Independent
source/test/CI review and all seven NEW document deltas are complete, with no
actionable blocker. Five source pins and three unchanged dependency pins match.
All five central documents retain complete parent contents apart from the
labeled Prior header; audit table/history/all16 IDs/order remain intact.
Fourteen relative evidence links resolve. This bounded new review does not
resume or close any earlier stopped/PARTIAL review.

## Final LF source pins

- [src/components/site-header.tsx](../../src/components/site-header.tsx): 56105 LF bytes;
  `11a7507c086c7387efb6c747d971bc42d864d25ac07fe50d963fab882fe600a0`.
- [src/hooks/use-header-businesses.ts](../../src/hooks/use-header-businesses.ts): 5498 LF bytes;
  `654fefca0166604bfc6878f6f0f87840ba75c1a5d55920f65e99a885f4dfa6ca`.
- [src/components/site-header.private-lifetimes.test.tsx](../../src/components/site-header.private-lifetimes.test.tsx): 33402 LF bytes;
  `6fc73bd00289da9d3d3da986d9bb0183b06d87e58c2037c9c6b86565b0b6329b`.
- [.github/workflows/ci.yml](../../.github/workflows/ci.yml): 34165 LF bytes;
  `837de8ac5652cf3d30ac1e3777ad38447f9dc5e90b34d5703be1a31b4c7da54d`.
- [scripts/ci/native-commerce-ci.test.mjs](../../scripts/ci/native-commerce-ci.test.mjs): 36589 LF bytes;
  `f7b007a62d48b657f78ab99e7ace3b316da8d6c46819a8459e24dc69ab55998f`.

Unchanged dependencies (no implementation adoption or new authority):

- src/hooks/use-private-read.ts: 1561LF B/`bcc80b210a7e5932cf577613c3d245f468f41f87b9bfc3d1195b288365a399f6`.
- src/hooks/use-auth.tsx: 35676LF B/`86b0645b254c4d3ffb235a0c57dd7af0e49fdec3db09457674ac0c8278127065`.
- src/hooks/use-user-notifications.ts: 1289LF B/`1eecfdc77f1008d0a214469ca561ca2088371e19ca9aef7abdfc75c9868ceb80`.

## Remaining scope and release boundaries

IMPORTANT A02 source-only finding: the unchanged personal
[notification hook](../../src/hooks/use-user-notifications.ts) query key is
user-notifications/category/limit, omitting account; staleTime30s/refetch60s.
A05 keyed business reads do NOT fix inherited header notification counts.
No runtime exploit/API acceptance was attempted. Its account/read/callback
boundary is the next bounded independent lane BEFORE A07 Notes persistence,
not repeat work on the completed workspace notification-provider continuity.
All16 audit IDs/order remain, without renumbering or silent scope reduction.

No server/Auth/role/RLS/permission/writer/SQL/migration/grant/generated/dependency/
Storage/hosted/Buddy/366 mutation, real customer/API request, notification/adapter
action, financial/stock write or paid provisioning. gc0 is not active global
cache erasure; client abort is not server write cancellation or durable recovery.
Unknown financial/stock/Storage outcomes still require durable reconciliation
before retry. API/native least privilege/fresh session/tenant authority and real
Chrome/Edge/Android/iPhone/iPad/Safari/camera/PDF/network acceptance remain open.

Locally implemented/integrated and synthetically tested is separate from
isolated real-role/API/device verified, owner accepted, main ready and deployed/
live verified. All18+N1–N3/47/12/5/2/missed Day2 gates remain;22October2026
21:00Manila is at risk, no supported full-scope forecast.

Published577c unit117292126712 terminal state UNKNOWN: NO PUSH/cancel/elapsed-time
inference/unchanged diagnostics/status/log/CLI/dashboard/connector fallback.
CodeReview/Auth-source/manual-label/final-pin/hosting/recovery/A12 policy/prior
bulk/audit-DIFF/wildcard/Markdown stops remain already notified. No repeat ask.
New bounded review does not close earlier PARTIAL/stopped review coverage.
