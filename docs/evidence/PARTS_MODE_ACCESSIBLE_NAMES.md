# Parts mode accessible names — original A16 partial candidate

Recorded 18 October 2026, Asia/Manila. Parent
`ddfae26900942cf29298555cefda4450221f5c7f`; containing subject
`Name Parts modes when responsive text is hidden`.
Same branch completion/365-seven-day-integration and
[draft PR68](https://github.com/Hunting-Fishing/motorsales365/pull/68).
LOCAL implementation, not published/deployed. Original A16 remains PARTIAL;
[completion record](../365_A01_A16_COMPLETION_RECORD.md) fully closed0/16.

## Exact production boundary

Only `src/components/parts/fitment-bar.tsx` changes in production.
The mapped mode button gains ONE35-LF-byte line:
`                aria-label={label}`.
It reuses exact existing By Vehicle/By VIN/Part number labels independently of
the `hidden sm:inline` span. Existing type=button, aria-pressed, icons/CSS/text
and button semantics remain; no new tab roles, wording or state.

Removing that exact line makes the ENTIRE normalized current file identical to
parent9235 LF bytes/SHA256
`2ac677d94c8a074ce0010a975b823c894d120f8aa3566620d125fc87787a328f`.
Current9270 LF bytes/hash below. All modes, drafts, effects, callback semantics,
string year, storage key365_parts_ymm, YMM numeric search navigation, VIN
trim-uppercase and part-number trim-case remain exact outside the attribute.
Independent complete source review and root whole-file comparison clear.

Before runtime,247CRLF line endings were mechanically normalized to LF while
preserving ENTIRE normalized text/hash. This is a pretrial formatting operation,
not a failed lint alternative, source-token or test-behavior change.

## FIRST focused execution and limitations

Command:
`npx vitest run src/components/parts/fitment-bar.mode-labels.test.tsx --maxWorkers=1`.

FIRST9/9 in one file87.37s, tests4.33s, actual exit0,
zero failures/skips/cancellations.9=2plain+7parameterized
(3mode activation+2VIN submission+2part-number submission).

Actual React, FitmentBar, vehicle data, native buttons/selects, Button, Input
and synthetic-DOM sessionStorage execute. ONLY useNavigate is mocked.
Each responsive span has its actual classes checked, then display:none is
applied and verified both by style and visibility before exact aria-label,
accessible name and role/control identity are required. The old source fails
the explicit-attribute assertion; this is not CSS-free text naming alone.
Mode changes recheck names/hidden text and exactly one pressed mode.
The shared draft case verifies YMM string callback/storage, all three retained
drafts and numeric YMM navigation. Button/Enter cases retain VIN trim-uppercase
and part-number trim without changing case. No callback once-only/StrictMode
count contract is invented. Owner storage key is restored after every case;
no timers/media-query/global style/provider state is changed.

This explicitly models a label-unavailable condition, NOT actual Tailwind
breakpoint application, viewport geometry, physical mobile/browser/AT or
keyboard acceptance. It is not VIN decoding, fitment/model-year truth, actual
router/server/Auth/API/native authority or full A16 acceptance.
Existing42 Wuling picker and20 guided-finder results are historical and were
NOT rerun or combined with9. No source/test behavior changed after9.

## CI and validation

FIRST new parsed-YAML group:
`node --test --test-name-pattern='Parts mode accessible names stay mandatory and single-worker' scripts/ci/native-commerce-ci.test.mjs`.

Actual1/1,125.4208ms/subtest3.337ms, exit0/zero failures/skips/cancellations,
BEFORE9; separate, NOT combined10 runtime acceptance.
New unconditional2min/maxWorkers1 mode-name step follows Guided finder in the
existing test job. Whole workflow/guard outside ONLY4new/47new lines match parent
LF. Six jobs,25min unit+native,15min OCR, quarantine, native/manual, real OCR and
no-Docker boundaries retained. This is source wiring, not own-head Linux,
full-candidate runtime headroom, artifact/build/deployment/device acceptance.

FIRST installed ESLint3files uses the EXISTING fatal-or-changed-line policy and
same config/rules with staged+working HEAD diff. All197new test lines,47guard
lines and the exact ONE added source line are explicitly included; exact result
paths/no missing/zero fallback. Actual exit0:0changed errors/warnings/fatal.
5source errors and5warnings OUTSIDE changed lines remain; NOT whole-file lint/
format clean or parent-lint attribution. New test/guard have zero diagnostics.
FIRST normal full `npx tsc --noEmit` actual exit0/no diagnostics. Original long
process was fully awaited; no rerun, cancel, process observation, cause or
headroom inference. Runtime/lint/type checks serialize through ACTUAL exits.
No runtime/lint/type/SQL alternative consumed. Light metadata/doc preparation
is not a claim of complete pipeline/headroom validation.

## Read custody, alternatives and retained stops

Board FIRST/current board read complete. Current four other authority prefixes
and preambles read SEPARATELY with strict unique ordered markers and actual
completion metadata. This does NOT resume or close stopped aggregate-authority/
ledger tails,05069bulk/eae635auditDIFF/twoA07/padded-reader/whole-candidate PARTIAL
reviews. Audit content untouched/not read, appended, reassigned or reaccepted;
whole-LF metadata below is custody, not content acceptance.

Two NEW preparation alternatives succeeded and are CONSUMED:
the initially requested nonexistent CI guard filename used ONE observed actual
native-commerce-ci.test.mjs path; independent source reader's PowerShell
bare-for pipe parse refusal used ONE same-file assigned-array JSON reader.
Both corrected actions actual exit0. No further guessed repair/new budget.
No owner help or schedule impact from these resolved preparation actions;
recurrence stops that affected action. All older stops remain unchanged.

OpenAI Docs skill/official search and actual linked October9 page fetch preceded
initial existing-automation snapshot. Memory hits were unrelated Unity work;
applicable ancestor/repo AGENTS inventory had no hits. No Supabase/provider
request or new SDK feature is involved in this pure local component slice.

Published577c unit117292126712 remains terminal UNKNOWN. NO push/cancel/
elapsed-time inference/unchanged CodeReview/status/log/CLI/dashboard/connector
fallback. My Requests FIRST71/72+failed isolated alternative remains STOPPED;
new9/type/lint/CI does not reopen it. No third trial, instrumentation/reassignment
or assertion/deadline weakening. Manual-label/final-pin/Auth-source/hosting/
recovery/A12policy/bulk/auditDIFF/twoA07reader/oldledger/wildcard/Markdown stops
and consumed alternatives persist without unchanged requests/notices.
Unknown money/stock/Storage outcomes require DURABLE reconciliation before retry.

## Original-item acceptance still open

A16's mobile mode source/synthetic portion is locally implemented/tested/
independently reviewed. Inventory modal title and remaining disconnected labels
still require repair/verification; representative Chrome/Edge, Android Chrome,
iPhone/iPad Safari, keyboard/AT and required owner/release/live evidence remain
unaccepted. No unrelated blanket CRM/commerce requirement is invented for this
presentation issue; shared security/publication gates remain.

All sixteen original requirements/IDs/fix order remain, fully closed0/16.
Other15 record rows and original16 requirement cells stay exact to parent.
Four primary fixes A11/A13/A14/A15, A08/A09 verification, A12 approved policy,
A02 durable/selected-tow/mark-ACK and A07 live Notes privacy remain open.
Broader18+N1–N3 only concrete dependencies of16; no whole365 completion claim.
No Auth/permission/server/writer/SQL/schema/migration/grant/generated/dependency/
Storage/hosted/Buddy/366 mutation, real private/customer/notification/money/stock
action, main promotion or deployment.22Oct2026 21:00Manila target remains at risk,
not a supported forecast. Next: inspect actual inventory dialog title/label
source before a bounded remaining A16 repair; do not repeat accepted labels.

## Whole-LF pins

- Changed `src/components/parts/fitment-bar.tsx`: 9270 LF bytes, SHA256 `166f6b37701a75060340770610b7c99883095c0cf12488c0c2b20c18e4cfcec2`.
- Changed `src/components/parts/fitment-bar.mode-labels.test.tsx`: 8793 LF bytes, SHA256 `9a043cdb42e4c2403e99d681ba6db2f58db1fb1df3adb59aaf738a101be19040`.
- Changed `.github/workflows/ci.yml`: 37945 LF bytes, SHA256 `60fe977ca404f6c2d563436d60c8d7beea508ba25994120ab4de2fd0a3f03b27`.
- Changed `scripts/ci/native-commerce-ci.test.mjs`: 71015 LF bytes, SHA256 `27d89a57f30efb950ebd49fc7a016da1e17011e86b52cf501e70df8a6dbad7f0`.
- Retained `src/data/vehicles.ts`: 100489 LF bytes, SHA256 `e4328f2f551c8514ba751fea44776888bc7afb26fbf568ef0ee3c0b4cc8cc763`.
- Retained `src/components/ui/button.tsx`: 1851 LF bytes, SHA256 `02f370077cf974d5cd85bc2f07473b33710fd7dffb406b6832954c7f2b24044f`.
- Retained `src/components/ui/input.tsx`: 776 LF bytes, SHA256 `92debb7d6d2d96d9e607a42d5ce8f37b2d63384ae5dd9ffbbf5f047b680ffb85`.
- Retained `src/components/parts/fitment-bar.wuling.test.tsx`: 12373 LF bytes, SHA256 `41992279beb1605cce0c3648492b12d6af31bcb81c0222b4352cb060a1bae988`.
- Retained `src/components/parts/parts-wizard.tsx`: 18166 LF bytes, SHA256 `630e078f957e93067542b052aa94e1f29dcf5702201f8c9775e78158def12750`.
- Retained `src/components/parts/parts-wizard.context.test.tsx`: 18606 LF bytes, SHA256 `3360e69e2eaa2644ce95b262009685e7afc77a1d62281e2538bacdb8d25139ff`.
- Retained `src/routes/_authenticated/parts.my-requests.tsx`: 15116 LF bytes, SHA256 `b1901b41ce26b9bfe505cd79a65f3344f0813130b59d3e68901030e6934779ca`.
- Retained `src/routes/_authenticated/parts.my-requests.private-lifetimes.test.tsx`: 39844 LF bytes, SHA256 `e2d51ffe4dd51217023b94456e933cbeb447f404529a6c21479e1d882c74a7a9`.
- Retained `docs/evidence/UI_AUDIT_2026_10_18.md`: 21477 LF bytes, SHA256 `12a728f6c2f6695f62e42def914f2aded93ee03ef2a26505dab5fe9cfbe6c3c8`.
