# A13 listing expiry presentation

Recorded18 October2026, Asia/Manila. Parent
`02e2de37929ff76f4fb94ade90cb3c116781dbea`; containing subject
`Separate expired listings from expiring soon`, same branch
`completion/365-seven-day-integration` and
[draft PR68](https://github.com/Hunting-Fishing/motorsales365/pull/68).
LOCAL implementation, NOT PUBLISHED; remote577c/main70ab892a/non-main base retained.
No attached worktrees, push/cancel/deploy or stopped external diagnostic.

Original A13 requirement remains verbatim:
**Past expiration qualifies as Expiring soon because remaining time has no lower bound.**
[Original sixteen-item record](../365_A01_A16_COMPLETION_RECORD.md): fully closed0/16.

## Source finding and bounded fix

Original dashboard truthy-expires_at guard followed by
`parsedEpoch - Date.now() < 7 * 24 * 60 * 60 * 1000` included negative and zero
remaining time. The active-only Expiring soon badge therefore misclassified a
stored-active row whose expiration time had passed.

New pure `src/lib/listing-expiry.ts` takes expiresAt string|null|undefined and an
explicit numeric clock. Native Date parsing is retained; no strict ISO/schema
validator or new timezone/calendar policy is invented. It returns:

| Parsed expiration / caller clock                   | State         | Active-row expiry badge |
| -------------------------------------------------- | ------------- | ----------------------- |
| Missing/empty/invalid timestamp or nonfinite clock | unknown       | none                    |
| Expiration <= clock                                | expired       | Expired                 |
| 0 < expiration-clock < 604800000ms                 | expiring-soon | Expiring soon           |
| Expiration-clock >= 604800000ms                    | future        | none                    |

The old strict upper seven-day cutoff is retained. Time is absolute milliseconds,
not rounded days. Explicit offsets resolve to epochs; native date-only/zoneless
parsing behavior remains unchanged, not newly validated by a timezone policy.
Caller supplies Date.now once per row render at the old calculation site; no
interval, continuous countdown or automatic exact-time rollover is introduced.
Client wall-clock classification is not server-native freshness/authority.

The dashboard now supplements ONLY active rows with the corresponding date badge.
Its existing stored-status badge remains, so a stored-active row can correctly
show active plus Expired date warning. No status, publication/market eligibility,
renewal, payment, boost, deletion, financial or stock behavior is changed.
Missing/invalid expiry does not produce a false healthy/expired/soon badge.
Existing formatDate invalid-date text remains unchanged; this is not complete
malformed-record handling or a new date-formatting policy.

Whole dashboard LF equals fixed parent after reversing ONLY helper import,
expiry declaration and selected badge expression. Independent review confirms
all8 loadStats/load/remove/confirmMarkSold/undoSold/togglePendingSale/renew/statusColor
declarations LF-identical. The whole outside proof also preserves all read queries,
DTOs/Auth/links/controls/boost/date formatting, not merely those sampled functions.
Parent22294LF bytes/SHA256
`dad3f337a74f0907752ed8b748c1f893b87b4bcc9bb0d3d8a89d90173666bbc2`;
current22421LF bytes/SHA256
`33c1669216264691d5087513fd3dc6adbfaa4003bb1cb6b61d5a0de031f3d338`.

## Exact verification and limits

FIRST focused command:
`npx vitest run src/routes/dashboard.index.expiry.test.tsx --maxWorkers=1`.
**39/39**, one file35.45s/tests1.11s, actual exit0, zero fail/skip/cancel.
39=19pure helper vectors+13active UI vectors+6nonactive statuses+1mixed-row/read case.

- Pure helper: -1ms/zero/+1ms,7days-1ms/exact7days/+1ms, null/undefined/empty/
  malformed/whitespace, NaN/+Infinity/-Infinity clocks, leap-day boundary,
  equivalent +08 offset, valid zero epoch/clock and negative finite clock.
- Actual page:6Oct and17Oct expiry timestamps under fixed18Oct clock; these are
  past-date cases, NOT exact historical6Oct/17Oct audit-clock reproduction.
  Additional exact-now/-1/+1/strict7day/future/missing/invalid rows show only their
  correct expiry badge. Six nonactive statuses retain their existing status and
  no active-only expiry badge. Mixed rows remain independent.
- Actual React/helper/page/installed Badge/Button/formatPHP/formatDate execute.
  Complete Supabase client module is mocked; stable synthetic Auth user avoids
  a fixture-induced user-dependency read loop. Router registration/Link, financial/
  boost/QR/profile/image/confirmation/toast boundaries are synthetic.
- All39 cases assert zero forbidden mutation/Auth/RPC/Storage/realtime/confirmation
  and toast calls. Edit/view/Renew controls are inspected, NOT clicked. Seven
  observed read-table vectors/account binding are recorded, NOT SQL/projection/
  filter/order/limit/RLS/provider/Auth/session/tenant enforcement.
- ONLY Date is faked/restored; real timers, normal waits/deadlines remain.
  No timer-driven rollover, renewal dispatch, unknown-write retry/reconciliation,
  actual API/native/browser/device/owner/release/live proof.

FIRST selected parsed-YAML group
`Listing expiry presentation stays mandatory and single-worker`:
**1/1**,132.1523ms/subtest5.8562ms, actual exit0, zero fail/skip/cancel BEFORE39.
Separate runs, NOT combined40 runtime acceptance. Mandatory unconditional2min/
maxWorkers1 step follows feature-catalogue route targets in existing unit job.
Whole workflow outside4lines/guard outside46 formatted lines equals parent.
Initial author guard47lines became46 through normal formatting BEFORE its FIRST
trial; assertions/command/timeouts unchanged. All6jobs/25minunit+native/15minOCR/
quarantine/native/manual/realOCR/noDocker retained. No own-head Linux/full-head/
runtime-headroom/build/artifact acceptance follows.

FIRST installed ESLint, same config/rules and existing fatal-or-changed-line policy,
working+staged HEAD diff: actual exit0, zero changed errors/warnings/fatal.
All8 route/15 helper/447 ALL new-test/46 guard lines included with exact result/path
and complete-new-file line checks; no zero-line fallback. Dashboard8 errors+
11warnings OUTSIDE changed lines remain. Not whole-route lint/format clean,
warning-free or parent-lint attribution.

FIRST normal full `npx tsc --noEmit`: actual exit0, no diagnostics.
Original process fully awaited; heavy CI/runtime/lint/type checks serialized
through ACTUAL exits. No source/test behavior change after39 and no runtime/lint/
type/SQL alternative consumed. Do NOT rerun unchanged39/newCI1/old cohorts.

## Preparation custody

Three separate new preparation alternatives are CONSUMED:

1. Official search output clipped12624>10000tokens; matching first official page
   was visible. ONE direct matching October9 official-page fetch completed before
   initial automation snapshot. Whole raw search was not accepted/reread; no
   stopped Markdown/changelog/source route resumed.
2. Root AST comparison's broad includes matched parent3/current4 outer/inner JSX
   nodes and refused BEFORE file write. ONE diagnosis plus ONE exact expression-
   prefix predicate alternative succeeded: whole outside ONLY3 changes equals
   parent. False/failed comparison is not accepted parity. No application repair.
3. New-test reviewer metadata observed327lines; root's normal pretrial formatter
   changed it to447lines. Guarded body read refused BEFORE content. ONE diagnosis
   plus ONE observed447-line bounded alternative completed. Test was then frozen.

Unchanged recurrence stops each affected preparation action, no second repair/
retry budget. Root mechanical604CRLF→LF source normalization preserved whole LF
semantic text/hash BEFORE39. Helper/test/selected badge formatting was pretrial;
no assertions, rules, deadlines, product permissions or policy were weakened.

ONE independent NEW record wording correction separates active-only expiry badges
from the stored-status badge, which remains for all statuses. Documentation-only
correction consumed; no source/test behavior change or39 rerun.

## Delivery and acceptance state

Board FIRST/current4 prefixes+preambles read SEPARATELY with strict unique ordered
markers/full actual metadata. Supabase skill preserves existing access/data
boundaries; no hosted query/new SDK feature/stopped changelog retry. OpenAI Docs
actual fetch preceded existing-automation snapshot. No relevant memory hits;
AGENTS ancestor/repository inventory had no hits.

New bounded source/39assertions/CI/docs/record reviews and LF custody do NOT close
old bulk/audit/aggregate/ledger-tail/whole-candidate PARTIAL reviews. Audit untouched/
not content-read/appended/reassigned; only whole-LF metadata identity.

Published577c unit117292126712 terminal UNKNOWN: NO PUSH/cancel/elapsed-time inference/
unchanged CodeReview/status/log/CLI/dashboard/connector fallback. MyRequests FIRST
71/72+failed isolated alternative and older CodeReview/Auth-source/manual-label/
final-pin/hosting/recovery/A12policy/bulk/auditDIFF/twoA07reader/oldledger/wildcard/
Markdown stops/consumed alternatives persist; no unchanged owner ask/notice.
Unknown money/stock/Storage outcomes require DURABLE reconciliation before retry.

No Auth/server/role/permission/writer/SQL/schema/grant/migration/generated/dependency/
Storage/hosted/Buddy/366 or real private/customer/notification/money/stock mutation.
A13 is locally implemented/tested/reviewed, NOT integrated/published/fully closed.
Relevant actual-browser/representative-device and owner/release/live acceptance
remain unaccepted; no unrelated blanket full-CRM requirement is invented.
Fully closed0/16; other15 rows and all original requirements/fix order preserved.
Broader18+N1–N3 only concrete16 dependencies for this schedule. Target22Oct2026
21:00Manila remains at risk, not a supported forecast.
Next independent A15: inspect feature counts/status/duplicate claims before repair,
without inventing live acceptance or silently replacing feature-status policy.

## Whole-LF custody pins

Five changed files and four retained whole files. Retained files equal fixed parent;
this is correspondence, not whole historical audit/application/runtime acceptance.

- `src/routes/dashboard.index.tsx`: 22421 LF bytes; SHA256 `33c1669216264691d5087513fd3dc6adbfaa4003bb1cb6b61d5a0de031f3d338`.
- `src/lib/listing-expiry.ts`: 676 LF bytes; SHA256 `3ce9278aa1ddb024b53c8cbf5e58ae0cb6059ee560ea1b27e41cbcae5a3826b8`.
- `src/routes/dashboard.index.expiry.test.tsx`: 15542 LF bytes; SHA256 `41dc1a7171c31a97fea3dd498fa191b6dd18c11ffae813018003cc3df331715b`.
- `.github/workflows/ci.yml`: 38556 LF bytes; SHA256 `eba19342ff7c9516fff9f3d68e2408ab51a40014cb42a1e18ba76805e0eb7268`.
- `scripts/ci/native-commerce-ci.test.mjs`: 76766 LF bytes; SHA256 `1880063b76d72fa5a09d49562990474d34613386dd324c85318085c6035a18ea`.
- `src/lib/format.ts`: 1095 LF bytes; SHA256 `fdadeb49dc240a22c8014fd5ecb0f2b097168d0ab1b2067196c988fdaa014975`; whole parent LF unchanged.
- `src/components/ui/button.tsx`: 1851 LF bytes; SHA256 `02f370077cf974d5cd85bc2f07473b33710fd7dffb406b6832954c7f2b24044f`; whole parent LF unchanged.
- `src/components/ui/badge.tsx`: 1123 LF bytes; SHA256 `6519775252fe729f21c60b92c7c9feefd1fe7d0a8c2cf16d6f1c2fa7e153fe75`; whole parent LF unchanged.
- `docs/evidence/UI_AUDIT_2026_10_18.md`: 21477 LF bytes; SHA256 `12a728f6c2f6695f62e42def914f2aded93ee03ef2a26505dab5fe9cfbe6c3c8`; whole parent LF unchanged.
