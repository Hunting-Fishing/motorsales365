# Parts inquiry private client lifetimes

Recorded18 October2026, Asia/Manila. Implementation subject:
`Fence Parts inquiry contacts and callbacks to their current scope`.
Parent `78d36caf4887f4abe82c4dfe582d45bce31882df`; same attached
[draft PR68](https://github.com/Hunting-Fishing/motorsales365/pull/68).
LOCAL ONLY, not published, owner accepted, main ready or live verified.
Canonical source read-back retains integration577c and main70ab892a; no push,
branch replacement, CI cancellation, deployment or diagnostic fallback.

## Implemented scope

NetworkPartInquiryDialog uses the existing Auth loading state to tear down the
boundary, now keyed by original user ID and email, including a distinct guest scope.
The boundary persists while row is null so a successful account-wide My requests
toast action remains usable after normal close. Loading, account/email change,
wrapper unmount and A-B-A permanently retire the old account action. Each Track
action is single-use. Same-account source selection does not invalidate this
account-wide action; it does retire the old private form.

A separately mounted form keyed by the whole public NetworkStockRow snapshot
initializes name/phone/message empty, quantity1 and only the current Auth email
(or empty guest/missing email). All fields reset on account/source/supplier/
snapshot/close lifetimes; equivalent serializable snapshots retain a current
draft. Per-instance alive and synchronous single-flight references fence old
submit/change/cancel/frame-dismiss handlers, late success/error and repeated
dispatch. Draft changes during an in-flight submission are refused.

Completion checks the committed lifetime before and after onSubmitted, then
before toast/close. It does not claim to suppress a parent state update merely
queued but not committed, nor to cancel an already-dispatched server request.
The actual caller's onSubmitted emits a generic toast; onClose clears the row.
Current signed-in success/Track text and guest submission/no-Track behavior
remain. Failures now use generic uncertainty copy telling the user to check
with the shop before sending again; no raw private server error is surfaced.
This is NOT durable inquiry reconciliation, idempotent replay or retry authority.

Five visible labels use useId-generated IDs and htmlFor associations. Required
name/email, quantity min1, original Number(quantity)||1 conversions and optional
null values remain. The complete original await submitFn call/DTO block was
independently compared and is LF-identical411 bytes, SHA256
`def793812be76f494d0024670b1f9a46dee926eb6bdf3fe4655173b610d35bb0`.

The intentional server guest path, validated original-bearer binding, minimal
{ok,id} response, writer/throttle/DTO/Auth/permissions and selected parent caller
remain unchanged. No SDK, shared helper, database/migration/grant/generated/
dependency/Storage/hosted365/Buddy/366 changes or real inquiry submission.

## Actual validation and per-action consumed alternatives

| Trial                                                                   | Actual result                                                                                                                              |
| ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| FIRST focused synthetic component trial                                 | 39/40,3.68s; tests1281ms; one failure, no skip/cancel                                                                                      |
| Sole reviewed test-only correction                                      | Import installed react-dom flushSync; commit only the callback's source-change rerender; keep all assertions and production code unchanged |
| After the test-only fixture correction                                  | 40/40 in one file,2.51s; tests1.31s; no failures/skips/cancellations                                                                       |
| Final changed-source focused trial after the sole TypeScript correction | 40/40 in one file,3.16s; tests1.30s; no failures/skips/cancellations                                                                       |
| Full normal TypeScript                                                  | Initial one TS2345; sole shape correction; final exit0/no diagnostics                                                                      |
| FIRST changed parsed-YAML CI guard                                      | 10/10 in101.5894ms; no failures/skips/cancellations                                                                                        |

Diagnosis: the test named a synchronous source transition but used rerender
inside its enclosing async act, so React batched it until after the callback.
The direct-unmount variant and independent pre-resolution source-transition
cases were separate controls. Installed react-dom's actual flushSync export
was inspected; independent review agreed the one correction represents the
claimed committed transition. The test title now explicitly says commits.
This does NOT establish suppression of queued/uncommitted update intentions.

That test alternative is CONSUMED. If it recurs, STOP the affected action until
new cause/source/configuration or explicit direction; no second guessed repair,
weakened assertion or unchanged40 rerun. No SQL/backend alternative was used.
Original failed test pin:23954 LF bytes,
`763b82c9bbf9187dbd901756d8604c22cf06a04469bc164567d6d526404bf9a5`.
The final test pin below is the executed corrected fixture. Production source
stayed unchanged between the first two trials. Full normal TypeScript then
found one TS2345 because hashKey expects readonly unknown[], not a row object.
ONE source-shape correction uses hashKey([row]), preserving snapshot equality
and retirement semantics. The changed-source40-case trial then passed3.16s;
the same corrected test was not changed again. This TypeScript alternative is
separately CONSUMED; recurrence STOPS without another guessed repair.

The40 expanded cases use the actual component, React, QueryClient and shared
lifetime helper. Auth/server function/toast and thin Dialog DOM shell are
synthetic. Tracking uses a tiny synchronous window.location stub restored in
finally before React/async work. Coverage includes real label associations,
guest/missing-email/own-email initialization, all draft lifetime transitions,
equivalent snapshots, exact signed/guest fractional DTOs and fallback/nulls,
single-flight/field freeze, seven completion retirements, captured stale handlers,
A-B-A old-error/new-flight isolation, generic errors, synchronous callback
unmount/source commit, normal close/source account-wide tracking, six tracking
retirements and StrictMode replay. No JWT/native membership/real navigation,
outreach, API, server cancellation, financial/stock or device proof is implied.

A mandatory unconditional2min single-worker step follows order-dialog privacy
in the existing unit job. All six jobs, 15/25min budgets, quarantine, old native
coverage and real OCR remain. No Linux own-head/total-head headroom or full-suite
acceptance follows. No unchanged prior UI/manual/native/Windows suites rerun.

Initial evidence patch contained multiple operations for the same file and was
refused atomically before any change. ONE safe alternative coalesced each file's
hunks into a single operation using verified absolute paths. That document-edit
alternative is CONSUMED; recurrence STOPS the affected edit, not another guessed
anchor/path repair. Earlier stopped manual-driver document work is untouched.

Final full normal TypeScript exits0/no diagnostics after the sole shape correction.
Three-file installed-ESLint API check exits0 with0 errors/0 warnings. Eleven-file
Prettier and working diff checks pass. No executable source/test changed after
its final passing cohort; no unchanged prior suite was rerun. Full independent
eleven-file source/test/CI/documentation review is clear with these documentation
clarifications; it does not establish native, device or release acceptance.

## LF source pins

| Source                                                                      | LF bytes | SHA256                                                           |
| --------------------------------------------------------------------------- | -------: | ---------------------------------------------------------------- |
| src/components/parts/network-part-inquiry-dialog.tsx                        |     6770 | 263d7373a580773fe23a9966a17ee354777df699872ea3f5af68c77c87420337 |
| src/components/parts/network-part-inquiry-dialog.private-lifetimes.test.tsx |    24009 | 7b5862a0bdcad1fa12ee2465b3290eb515f59a0142f5ad98166800eab245f31d |
| .github/workflows/ci.yml                                                    |    32932 | fa6d57c5eb2b49eefd56322f6543697eee11ecafc742b0bd1ee68429304f54b7 |
| scripts/ci/native-commerce-ci.test.mjs                                      |    29071 | b4e0d4eea14f6c670c60965356a6ac66b1ab9b02cfea068836127ffb414b6783 |

Shared helper remains1561 LF bytes,
`bcc80b210a7e5932cf577613c3d245f468f41f87b9bfc3d1195b288365a399f6`.
This NEW inquiry/audit evidence is not the stopped manual-driver pin append.

## Audit, next dependency and acceptance boundary

[The16-area read-only audit](UI_AUDIT_2026_10_18.md) preserves source/live/risk
distinctions. Only inquiry privacy and inquiry label associations are addressed
by this local candidate. Other audit findings remain open; no scope cut.
Next independent bounded lane is account-scoped private dashboard and employee-
context lifetimes at src/routes/\_authenticated/workspace.index.tsx. Server/
native authority, all-writer and financial/stock atomicity, durable reconciliation,
whole recovery/API/private Storage and physical-device/owner acceptance remain
separate required work.

Published577c unit117292126712 remains unknown. Code Review diagnostics STOP
and consumed alternative prohibit push/cancellation/elapsed-time inference/
unchanged discovery/status/log calls or CLI/dashboard/connector fallback.
Manual label/final-pin, Auth-source, hosting/recovery, raw wildcard and recurring
Markdown-reader lookup stops remain, with no unchanged retries here. No account,
password, permission, Terms, provider/email adapter or customer message action.

Implemented and locally synthetic-verified is separate from isolated real-role/
API/device verification, owner acceptance, main readiness and deployed/live proof.
All18+N1–N3/47/12/5/2 gates and missedDay2 milestones remain.18 October has not
closed native authority, whole recovery, compatible atomic stock, hosting or
owner/device acceptance;22 October21:00Manila remains at risk, not a supported
full-scope forecast.
