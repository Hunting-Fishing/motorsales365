# LTO document server read contract — A11 integration dependency

18 October 2026. Parent `474afebcbcce96b91c64ce4667eb17482949a3e9`, same
`completion/365-seven-day-integration` checkout and attached draft PR68.
**Fully closed: 0/16.** Local implementation/testing only; no publication, native
privacy, browser/device, owner/release or deployed-live acceptance.

This repairs the actual LTO workflow's server read, applying the existing A10
error-handling pattern as an A11 dependency. Original A10's stock/request/
notification requirement, IDs, meanings and acceptance are not broadened or remapped.

## Selected source change and retained contracts

Only `getListingVerification` changes in `listing-verification.functions.ts`.
Its handler-body catch emits a fresh fixed `LTO documents could not be loaded.`
Error for context access, query construction, await/provider/result extraction
or thrown container processing failures. Both selected provider errors reject the
whole response even when data accompanies an error. Missing/undefined/non-object/
array verification data rejects; exact null or a non-array object is accepted.
Documents must be an array; nullish/non-array data no longer becomes healthy-empty.
Genuine verification null plus documents[] remains valid.

This is top-container validation only. Legacy object/row contents, array/object
identity and the original documents type cast remain. Date/null-prototype objects
and malformed per-row fields are not newly validated. The client has its own
selected checks; neither layer is a complete server row schema or native authority.

Independent selected-source correspondence (`83f8e4`) confirms the complete parent
LF source outside this export is exact, including verification/delete writers,
provider extraction/AI/verdict helpers. All eight query-call vectors/arguments/order
are retained: verification from/select/eq/maybeSingle and documents from/select/eq/
order. GET, existing `requireSupabaseAuth`, original UUID validator, Promise.all,
listing-ID binding, projections, descending uploaded_at and two successful DTO keys
are unchanged. No new Auth wrapper, SDK client, permission/RLS/owner policy or writer.

Validator and asynchronous parameter-binding failures before the body catch remain
raw, not newly sanitized. Parallel reads are not a transaction snapshot. Aggregate
failure does not cancel already started reads or provide durable retry/recovery.
Synthetic builder cases do not cover every combined sibling-rejection/build-failure
ordering. A successful RLS-filtered[] cannot prove native permission/owner visibility.

## First new checks and exact limits

- Separate parsed-YAML **1/1**, actual exit0 `9dcde1`, total107.5235ms/
  subtest5.031ms, before application runtime; not a 59th application test.
- First new runtime **58/58 in one file**, actual exit0 `3aed1d`, no failed/pending.
  JSON start-to-last11.703194s, file78.194ms. Count5 plain +53 parameterized in13
  groups:2+5+3+8+2+4+4+6+6+6+2+3+2. No unchanged LTO35/standalone28/HR or historical
  cohort was rerun or inherited as current-head acceptance.
- First normal whole3-file ESLint failed, actual exit1 `19ecab`: source19 errors,
  zero warnings/fatal; new test and guard clean. All19 are outside the changed read.
  Full file is **not lint-clean**; no parent-lint/pre-existing-only assertion.
- One diagnosis read actual CI policy (`aabbd9`, workflow546) and the complete first
  report. ONE independently reviewed alternative filtered that SAME complete report
  under the existing fatal-or-changed-line policy, SAME3 files/rules/config and no
  second ESLint run. Actual exit0 `ed2787`: exact38 source/445 ALL new test/46 guard
  lines, positive coverage/exact paths/no missing fallback, zero changed errors/
  warnings/fatal;19 outside errors remain. Alternative consumed; recurrence stops
  the affected lint action, not another cleanup or rule change.
- First normal full TSC failed, actual exit1 `07cd3a`, soleTS2554 at new test142:
  forbidden-write mock inferred zero arguments while defensive fixture passes a
  table name. Installed Vitest4.1.7 declaration398 supports the reviewed generic.
  ONE TYPE-only `vi.fn<(...args: unknown[]) => never>` correction is consumed.
  Final normal full TSC actual exit0/no diagnostics, original98239 fully awaited
  through `41d0e8`. Changed-test-only lint actual0/zero warnings `75303c`.

The type correction changes no runtime implementation, calls, assertions or normal
deadlines. Removing ONLY that generic restores the complete runtime-tested test
16155 LF bytes/SHA256 `8abc03748899ca2b44dbb95b29270b9d9ccdcc794d7ffd1ca1d0d02c90454a3b`
(`cc13bc`). Final test is16186 LF bytes/hash below. This is new source-only erasure
correspondence, not the old stopped compiled-output proof; no unchanged58 rerun.
Production executable behavior did not change after58.

Actual real Zod validator/handler runs through synthetic framework registration,
Auth marker and eight-vector fluent transport. AI/gateway/SDK/fetch/write/Storage
guards throw and are asserted unused in every case; no env/key/provider I/O. Tests
cover GET/Auth/validator registration, UUID/key stripping, exact queries/result keys,
frozen identity/genuine empty/legacy container contents, all8 builder failures,
both transports, four provider+data errors, four result getters, six invalid
verification/six invalid document/six bad envelopes, actual concurrent deferred
settlement/two whole-response errors, fresh Error identities and prebody/inbody
boundaries. Invalid-input tests establish before-handler work only, not before
real middleware/Auth I/O. No actual SDK/SQL/filter/RLS/API/session/owner/tenant,
private Storage/AI accuracy/browser/device/durable/recovery/live proof.

New CI adds only4 workflow and46 guard lines: unconditional2-minute/maxWorkers1
server-read step immediately after LTO standalone. Six jobs, unit/native25,
realOCR15, quarantine/native/manual cleanup and no-Docker configuration remain.
Independent production/assertion/CI reviews were clear. Heavy checks were serialized
through actual exits; light metadata during TSC is not full-pipeline/headroom proof.
No runtime/SQL alternative was consumed. Lint and TYPE alternatives remain consumed.

## Comparison direction and preparation custody

Source investigation found only each listing's own latest qualifying price change,
not comparable market value. Existing SQL computes `(new-old)/old*100`, rounded2,
within30 days; no peer/geographic/cohort/median method. Service-price averages are
for matching business services, not vehicle/parts valuation. Those existing features
and the catalogue's original comparison requirement remain unchanged.

One owner question requested a market source/method. The human answered to make
information simple but robust, with workable filters and more information. That
answer is now the current comparison design direction, not an unanswered question.
The communicated implementation interpretation is public365 asking-price filters
with median/range/match count, explicit small samples/incomplete results and
asking-price information, not an appraisal. These are implementation assumptions,
not a claim the owner specified every threshold or approved an external provider.
No currency mixing, hidden-price leakage, private detail cache or invented trust/
tier authority. No external provider activation, hosted permission or old stopped
action is authorized by this reply. Next comparison implementation must make actual
filters/data coverage explicit and retain the full four-listing/spec/distance/
tier/trust/market requirement. Do not re-ask the already answered unchanged question.

New preparation: optional `src/contexts` inventory was absent (`50a7c4`); unnecessary
lookup retired without another guess, owner help or schedule impact. Separate price
source reader refused guessed145-line end before content (`f94d8f`); one metadata
diagnosis observed128 and ONE actual128-line bounded alternative completed
(`da228d`), consumed. Recurrence stops that reader. No stopped dollar-path/migration/
wildcard/audit/compiled reader was resumed or reassigned.

Mechanical364CRLF-to-LF normalization preceded runtime and preserved whole LF source
(`c19c54`). Its scalar label `testedTextUnchanged` was explicitly clarified as
pretrial text preservation, not then-unrun runtime acceptance. The NEWtest array
fixture was wrapped before trials so Vitest receives[] as data, not tuple arguments;
no expectation or failed-runtime repair. No source-token change from normalization.

## Remaining gates and new-slice metadata

A11 remains PARTIAL; seven other destinations remain absent. The current LTO
server read no longer intentionally normalizes errors into empty data. That does
not validate the unchanged any-match/no-mismatch AI verdict as full fake/tampering/
officialLTO/human-review proof. Non-atomic four-phase Storage replacement, remount-
lost form uncertainty, durable reconciliation, native privacy, original workflow
coverage and browser/device/owner/release/live gates remain. Unknown money/stock/
Storage outcomes must be durably reconciled before retry. No real writes occurred.

Published577c unit117292126712 remains terminal-UNKNOWN: no push/cancel/elapsed-time
inference/unchanged CodeReview/status/log/CLI/dashboard/connector fallback. All old
MyRequests/manual/Auth-source/hosting/recovery/A12 policy/bulk/audit/ledger/history/
compiled stops and consumed alternatives persist; original compound remains PARTIAL.
Audit is untouched/not content-read/reassigned/reaccepted. No old15-history/cohort
rerun or old proof takeover. No schema/grant/migration/generated DB types/dependency/
hosted/Buddy/366/real customer/notification/money/stock mutation. This is an intentional
LOCAL server READ contract change, not a no-server-change claim.

UTF-8 LF hashes below identify only this new slice/retained dependencies. They do
not establish native/release or old whole-candidate acceptance.

| File                                                     | LF bytes | SHA256                                                             |
| -------------------------------------------------------- | -------: | ------------------------------------------------------------------ |
| `src/lib/listing-verification.functions.ts`              |    13024 | `28f4275bf7bfcfb975467995c865fe859a1b5e62de49c96ac5db0d48639fb401` |
| `src/lib/listing-verification.read.test.ts`              |    16186 | `35b6fc214ad4c46969de162662aca06c729b13ce1563c2337a30d57ee9bf6c57` |
| `.github/workflows/ci.yml`                               |    40526 | `2cd58e228316d45b8efcb60f65ba4d50921a33fe9c30f249bab0a0490d83a75d` |
| `scripts/ci/native-commerce-ci.test.mjs`                 |    94185 | `a338093e3b15b8969077477e6c45c1039bc90e62a2d4c5d13bdaf26124778e51` |
| unchanged `src/components/sell/lto-verification.tsx`     |    18837 | `34533005943989bd8cb3993d4df372c165a9eb1785152e41c4379ec8300ec8cf` |
| unchanged `src/routes/_authenticated/lto-check.tsx`      |     9524 | `a38ba1359c4104cfab783017e22903358a06fabfd4236a5715d489ea92ee6736` |
| unchanged `src/hooks/use-private-read.ts`                |     1561 | `bcc80b210a7e5932cf577613c3d245f468f41f87b9bfc3d1195b288365a399f6` |
| unchanged `src/integrations/supabase/auth-middleware.ts` |     2356 | `3c16c38eda5e4213aaac23a16194722ca413ec454aa8006f4b48a7e586f51868` |
| unchanged `src/data/features-catalog.ts`                 |    88051 | `af2da3cd77c57ffd2b695053cd4acc3af757582f509a91dc589d518696d247be` |

## Postcommit delivery custody addendum

Implementation `23990623c56d3417d21c2ee67b1064d4faabd4ae` committed successfully
(`d544a0`), parent474afebc/tree`b9677c00506da7d1e490a07e7fc4d4a1953286c0`.
The first metadata wrapper failed at its exit guard before preserving/printing its
result. Original command exit/session is not established; no initial metadata
acceptance or definite pending-process cause is claimed. The guard can reject a
still-running result, but that is not retrospective proof of this lost result.
ONE safe completion-aware read-only alternative retained its own result and checked
actual completion before accepting exit; actual0 `a846b1` independently
verified exact HEAD/parent/tree/branch/11 files/clean. Alternative consumed;
recurrence stops that capture, no new budget. No commit retry/amend/cancel/push or
process intervention. The following documentation-only custody commit changes no
application/test source and does not rerun or inherit old gates. No owner help or
material schedule impact from this resolved metadata preparation; forecast remains
at risk. This addendum does not accept the lost initial output or any older stop.

Target22October2026 21:00Manila remains AT RISK/not forecast. Original16 IDs/fix
order preserved; broader18+N1–N3 only concrete dependencies. Same chat/checkout/PR68/
follow-up/cadence, disable only genuinely closed16/16 with per-item evidence and
broader remaining work; no all365 completion, replacement automation or archive.
