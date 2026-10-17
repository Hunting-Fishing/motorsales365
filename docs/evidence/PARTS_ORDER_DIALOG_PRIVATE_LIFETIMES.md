# Parts B2B order dialog private client lifetimes

Recorded 17 October 2026, Asia/Manila. Implementation subject:
`Fence Parts ordering drafts to the current account and source`.
Parent `bf6c57da62ade6090ecb3a9f90eecc8d4e5c41e5`; same attached
[draft PR68](https://github.com/Hunting-Fishing/motorsales365/pull/68).
This slice is LOCAL ONLY, not published, owner accepted, main ready or live.
Canonical source read-back retains remote integration577c and main70ab892a.
No push, branch replacement, CI cancellation, deployment or diagnostic fallback.

## Implemented boundary

The exported dialog preserves the existing signed-out Sign in / Join as an
Associate path. Auth loading and a closed/null row unmount private content.
A private reader is keyed by account, the whole public source-row snapshot and
work-order context. Its business/location query key contains account, supplier
business, inventory item, source stock location and work-order context, retaining
the existing user invalidation prefix. The server read consumes AbortSignal.

The unchanged client-only private-read helper configures staleTime:0, gcTime:0,
refetchOnMount:always, no placeholder, no automatic failed-read retry and no
structural sharing. Focus/reconnect refetch remains enabled. A current-mount
fresh read and exact cache status/fetch/invalidation/data identity are required.
Prefilled/inherited caches are masked, NOT actively purged or proven globally
erased; their previous longer retention may remain. Errors have a generic
refresh path; a successful empty list retains Associate setup.

A separately mounted form exists only after a usable nonempty fresh read.
Invalidation/refetch and account/source/context changes destroy its private
requester, destination, quantity, note and fulfillment drafts. Changing receiving
business also clears dependent drafts. A sole fresh requester may auto-select.
Current requester and selected destination must belong to the current read.
For an internal transfer the source must also exist in current requester
locations, with a different destination. A purchase supplier source is NOT
incorrectly required to belong to the receiving business.

Synchronous exact-cache and alive-instance checks fence captured submit, select,
cancel and frame-dismiss handlers. Per-instance single-flight prevents overlapping
dispatch. Completion checks again after awaiting and after synchronous onCreated,
so stale success/error/toast/close cannot affect a new scope, including A-B-A.
An unknown submit result says to check order history before continuing. That is
a user handoff, NOT a durable operation record, idempotent replay, reconciliation
implementation, server cancellation or permission to retry an unknown write.

The complete original createOrder call/DTO block is LF-identical to parent:
464 bytes, SHA256
`c671d599dfea87e5166a807724281d3dd37605d534ee11dfaa98bcd20acccf2d`.
Existing quantity conversion/clamps/defaults and fractional values remain.
There is no account field added to the create payload, optimistic stock mutation,
server/Auth/role/permission change, financial/stock-writer adoption or N2 consumer
checkout implementation. The selected public row is still a snapshot, not a live
availability guarantee. Client witnesses are NOT native membership/session
authority or a getUser wrapper.

## Actual validation, serialized

| Trial                                     | Actual result                                                                   |
| ----------------------------------------- | ------------------------------------------------------------------------------- |
| FIRST focused component trial             | 38/38 in one file,4.64s; tests2.32s; no failures/skips/cancellations            |
| FIRST changed parsed-YAML CI guard        | 9/9 in149.726ms; no failures/skips/cancellations                                |
| FIRST full normal TypeScript              | Exit0, no diagnostics                                                           |
| FIRST changed source/test/CI-guard ESLint | Exit0,0 errors/0 warnings using installed ESLint API and existing configuration |

The 38 expanded synthetic cases use the actual component and QueryClient with
typed synthetic Auth/server-function fixtures, toasts and thin Dialog/Select
shells. They cover loading/sign-out/guest/setup paths; cold and prefilled cache;
abort and late-read retirement; account/item/supplier/location/work-order/close
transitions; source snapshot changes with the same query tuple; A-B-A reads and
writes; invalidation/background fetch; draft reset; synchronous stale handlers;
exact purchase/transfer payloads and fractional quantity; missing/deactivated
transfer source; late completion and onCreated unmount/invalidation; exact data
replacement before React commit; and StrictMode replay. They do NOT execute a
real backend order, native PG17, Data API, real Auth or a real browser/device.

No executable source/test changed after its first passing cohort. No runtime,
SQL, test, TypeScript or lint alternative was consumed, and no unchanged prior
manual/native/UI/Windows/full suites were rerun. A review-only lookup supplied
an invalid rg option; ONE valid same-scope directory lookup succeeded, consuming
that lookup alternative. It did not resume the stopped raw Windows wildcard
search or any native-driver correction.

Initial documentation patch used relative paths against the task parent rather
than the inspected checkout and refused before any change. ONE safe alternative
used verified absolute checkout paths. That path-edit alternative is CONSUMED;
recurrence must stop the affected document edit, not another guessed repair.

A mandatory unconditional two-minute, single-worker synthetic step follows the
Parts inventory tests in the existing unit runner. All six jobs, existing 15/25
minute budgets, quarantine, native coverage and real OCR remain. Parsed YAML
asserts unique command, ordering, timeout and mandatory status. Wiring and local
passes do not establish total-head Linux/runtime headroom or own-head checks.

Ten-file Prettier and staged diff checks pass. Full independent read-only review
of source, all38 cases, CI wiring, evidence and all five central delivery updates
is clear. Four LF pins were re-read after validation and match this table. These
checks do not rerun the runtime cohorts or clear any release gate.

## LF source pins

| Source                                                                    | LF bytes | SHA256                                                           |
| ------------------------------------------------------------------------- | -------: | ---------------------------------------------------------------- |
| src/components/parts/network-part-order-dialog.tsx                        |    14720 | bc4fcbee56ff4ea9c4881ef9e24cfbb38b0e85512cca24c20da1fc0c42f85715 |
| src/components/parts/network-part-order-dialog.private-lifetimes.test.tsx |    36389 | d0f77e8a930ee0786b5b60b2dc3c9e7584ed19bc8486f44b5bafee8a9290ae29 |
| .github/workflows/ci.yml                                                  |    32694 | eccf4b7f13b117ffc2df5050062a8efbb4a28d43a683330a4ec4dc09fa659326 |
| scripts/ci/native-commerce-ci.test.mjs                                    |    27872 | 5ea37cb6838379b27d8c7f38b0d5e883ed2b48647dbbf12e6bef94dd7df7178e |

The shared helper remains unchanged at1561 LF bytes,
`bcc80b210a7e5932cf577613c3d245f468f41f87b9bfc3d1195b288365a399f6`.
This NEW UI evidence is not the stopped manual-driver final-pin append.

## Release and next dependency

Existing backend DTOs/writers, Auth/session/permissions, SQL/migrations/grants,
generated/dependency files, Storage, hosted365, Buddy and366 are unchanged.
No live order, account, stock, money or customer notification was submitted.
Implemented/local synthetic verification is separate from isolated real-role/API,
device verification, owner acceptance, main readiness and deployed/live proof.

Published577c unit117292126712 remains unknown. Code Review diagnosis/log retrieval
is STOPPED with its alternative consumed; NO PUSH, cancellation, elapsed-time
inference, unchanged retry, CLI/dashboard/connector fallback. Manual-driver label
correction/final-pin, Auth-source, hosting and recovery stops remain unchanged.
All18+N1–N3/47/12/5/2 gates and missed Day2 milestones remain;22 October21:00Manila
is at risk, not a supported full-scope forecast. No smaller scope is called done.

Next independent source finding: NetworkPartInquiryDialog retains contact
name/phone and potentially email across account/guest/source lifetimes, lacks
Auth-loading teardown and fences neither late submit feedback nor its tracking
toast callback. Inspect/fix/test within the client boundary while preserving the
intentional guest inquiry path, existing submit DTO/writer and numeric conversions.
This finding is not implemented/tested/API-exploited in this slice and does not
authorize outreach, adapter activation, native authority or consumer checkout.
