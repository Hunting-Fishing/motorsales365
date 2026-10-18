# Wuling FitmentBar consumer verification

Recorded18 October2026, Asia/Manila. Parent `4fc338e2896c64d409500871fd2106e4657257f9`.
Subject `Verify Wuling picker and track original audit completion` on
`completion/365-seven-day-integration`, same [draft PR68](https://github.com/Hunting-Fishing/motorsales365/pull/68).
**LOCAL and not published; not full A09 closure. Fully closed0/16.**

## Scope and exact boundary

No production source changes in this slice. The preceding [Wuling data candidate](WULING_CATALOGUE_IDENTITY.md)
remains unchanged: one make, stable18 exact model strings with first-ten prefix and
eight appended formerly hidden models. Its historical50 tests are NOT rerun here.
This slice verifies actual `src/components/parts/fitment-bar.tsx` in a synthetic DOM.
Only router `useNavigate` is mocked; actual React, native selects, Button/Input,
CAR_MAKES and DOM sessionStorage execute. No API/Auth/Supabase/client/provider call,
real browser/storage migration, VIN decoder, model-year fact or global resolver proof.

FIRST new UI run:

```text
npx vitest run src/components/parts/fitment-bar.wuling.test.tsx --maxWorkers=1
Test Files 1 passed (1); Tests42 passed (42)
Duration3.87s; tests1.49s; actual exit0;0failed/skipped/cancelled
```

42 expanded cases:6plain +18exact model selections +8stored second-only model
hydration/remount +3same/different/empty make +3partial search +2VINbutton/Enter
+2part-numberbutton/Enter. Complete295-line assertion/source contract independently
reviewed before runtime. Callback expectations require latest payload, never once-only
or StrictMode counts because original callback is inside a functional updater.

Exact18 option values/order and actual selected values, one Wuling option,
string year in `onContextChange`/`365_parts_ymm` JSON, numeric year/undefined fields
in `/parts/search` mock-navigation DTO, all8 second-only stored strings after remount,
year-retaining model clearing and return-to-Wuling behavior are tested. The picker
is deliberately raw, NOT year-filtered: selecting2001 is retained behavior, not a
claim those models existed then. Blank searches skip; existing VIN trim/uppercase,
part-number trim/case and tab-local input/context retention remain. Only the owned
storage key is isolated/restored; other keys are not cleared. No fake timers,
assertion/deadline/configuration weakening or real contact/notification/write action.
Synthetic CSS-free button names do NOT resolve original A16 mobile mode names.

## CI, lint and types

FIRST separate parsed-YAML run BEFORE UI:

```text
node --test --test-name-pattern='^Wuling fitment picker stays mandatory and single-worker$' scripts/ci/native-commerce-ci.test.mjs
1/1;0failed/skipped/cancelled;101.0882ms;subtest4.875ms;actual exit0
```

This is NOT a combined43 runtime pass. New unconditional step
`Wuling fitment picker (synthetic UI, never quarantined)`,2min, exact test command,
maxWorkers1 directly follows existing Wuling catalogue identity. Whole workflow
outside4 new step lines and guard outside46 new lines match parent LF exactly.
Six jobs,25min unit/native,15min OCR, quarantine/native/manual/realOCR/noDocker retained.
No own-head Linux/full-head runtime headroom/build/artifact/device/owner/live inference.
FIRST normal installed CLI ESLint on new test+CIguard actual exit0,0errors/0warnings.
FIRST normal full `npx tsc --noEmit` actual exit0/no diagnostics. Root heavy checks
serialized through actual exits. No executable source/test behavior changed after42.
Unchanged old50/95/112/historical cohorts were not rerun; their gates are not inherited.

## Priority and original-row custody

[Sixteen-row record](../365_A01_A16_COMPLETION_RECORD.md) reconciles the new owner
priority without renaming/merging/reducing items or claiming whole365 completion.
All16 original requirement cells are copied verbatim from the unchanged audit.
The changed read configuration validates16 unique ordered IDs/consistent columns
before emitting ONE selected row at a time; exact serialized JSON is checked at
<=6000UTF8bytes before stdout, with8000token tool budget and actual completion.
All16 actual reads exited0 with complete output/metadata. This is selected-row
custody, NOT acceptance of whole audit content/diff, old padded prefixes or missing
old aggregate-ledger tail. Those STOP/PARTIAL records remain unchanged.

ONE pre-use review correction consumed: independent optional-bold regex could
accept unpaired markers. Selection and parsed-cell validation now require bare or
paired-bold exact IDs. Synthetic valid16/pairedbold/codepipe/escapedpipe checks pass;
missing/duplicate/renamed/unpaired-left/unpaired-right fixtures reject, actual exit0.
Final configuration SHA256 `261cab509449f83f706e94f0c121b4b5a37eb9ed9f50ec299621e6f079f4f756`.
Supported table syntax only, not a general Markdown parser or whole-file review.
Code handoff via agent-local store returned undefined; ONE direct-code handoff
succeeded, preparation alternative consumed; no actual audit read was delegated.
No older stopped reader was reassigned, retried unchanged or declared accepted.

ONE NEW metadata command failure: bash-style single-quote escaping in PowerShell
truncated node -e at the first quoted step string and produced SyntaxError before
checks/any mutation. ONE diagnosis identified shell quoting; ONE PowerShell doubled-
single-quote invocation of SAME code passed CI-outside equality and11LFpins, actual0.
This metadata alternative is CONSUMED; recurrence stops affected action absent new
condition/direction. No production/test/rule/timer change; no owner help or schedule
impact. It does not reset any prior alternative. No new runtime/lint/type/SQL failure.

ONE reviewed NEW completion-record wording correction distinguishes five primary
fixes still pending (A08/A11/A13/A14/A15) from A09 broader verification, not six
unimplemented primary repairs. Documentation correction CONSUMED; no item closure,
source/test/assertion/timer change or42 rerun. This is not the stopped manual-driver
final-pin edit or an old audit review resumption.

## Whole LF source pins

- `src/components/parts/fitment-bar.wuling.test.tsx`: 12373 LF bytes; SHA256 `41992279beb1605cce0c3648492b12d6af31bcb81c0222b4352cb060a1bae988`. New/changed acceptance source.
- `.github/workflows/ci.yml`: 37544 LF bytes; SHA256 `77e69d6a892e08340464a7918944ded01fe0d4cddf1f796787534711d51d492a`. New/changed acceptance source.
- `scripts/ci/native-commerce-ci.test.mjs`: 67197 LF bytes; SHA256 `0759cb656d0bf2bcbe6c26fd3ba8b831fc0a29ceb8231fa2fc976690ec86d491`. New/changed acceptance source.
- `src/components/parts/fitment-bar.tsx`: 9235 LF bytes; SHA256 `2ac677d94c8a074ce0010a975b823c894d120f8aa3566620d125fc87787a328f`. Whole LF identical to parent; not re-executed/fully reviewed by that custody alone.
- `src/data/vehicles.ts`: 100489 LF bytes; SHA256 `e4328f2f551c8514ba751fea44776888bc7afb26fbf568ef0ee3c0b4cc8cc763`. Whole LF identical to parent; not re-executed/fully reviewed by that custody alone.
- `src/data/vehicles.wuling.test.ts`: 9647 LF bytes; SHA256 `d2eae8cd709ebb3b3ba3dad1bf27e9473ee77041f57ac383a1288659e54a830a`. Whole LF identical to parent; not re-executed/fully reviewed by that custody alone.
- `src/components/ui/button.tsx`: 1851 LF bytes; SHA256 `02f370077cf974d5cd85bc2f07473b33710fd7dffb406b6832954c7f2b24044f`. Whole LF identical to parent; not re-executed/fully reviewed by that custody alone.
- `src/components/ui/input.tsx`: 776 LF bytes; SHA256 `92debb7d6d2d96d9e607a42d5ce8f37b2d63384ae5dd9ffbbf5f047b680ffb85`. Whole LF identical to parent; not re-executed/fully reviewed by that custody alone.
- `docs/evidence/UI_AUDIT_2026_10_18.md`: 21477 LF bytes; SHA256 `12a728f6c2f6695f62e42def914f2aded93ee03ef2a26505dab5fe9cfbe6c3c8`. Whole LF identical to parent; not re-executed/fully reviewed by that custody alone.
- `src/routes/_authenticated/parts.my-requests.tsx`: 15116 LF bytes; SHA256 `b1901b41ce26b9bfe505cd79a65f3344f0813130b59d3e68901030e6934779ca`. Whole LF identical to parent; not re-executed/fully reviewed by that custody alone.
- `src/routes/_authenticated/parts.my-requests.private-lifetimes.test.tsx`: 39844 LF bytes; SHA256 `e2d51ffe4dd51217023b94456e933cbeb447f404529a6c21479e1d882c74a7a9`. Whole LF identical to parent; not re-executed/fully reviewed by that custody alone.

## Acceptance and next dependency

All newly authored test/CI/current documentation reviews are separate from old
bulk/audit/ledger PARTIAL reviews. Five central histories are retained; audit source
is untouched. New tests prove selected DOM/options/storage/mock navigation, not
actual browser/device/native authority/API/RLS/live stock/fitment/saved production
record compatibility, every ambiguous resolver result, owner or release acceptance.
No new SQL/schema/migration/grant/generated/dependency/Storage/hosted/Buddy/366 change.

Published577c unit117292126712 terminal remains UNKNOWN. No push/cancel/elapsed-time
inference/unchanged CodeReview/status/log/CLI/dashboard/connector fallback. My Requests
first71/72+failed isolated alternative remains stopped. All older CodeReview/Auth-source/
manual-label/final-pin/hosting/recovery/A12policy/bulk/auditDIFF/twoA07reader/oldledger/
wildcard/Markdown stops and consumed alternatives persist. No changed priority is
new access or retry permission. Unknown money/stock/Storage outcomes need durable
reconciliation. Target22Oct21:00Manila remains at risk, not a forecast.

Next independent original-item source lane is A08 guided-finder context ordering,
not rerunning this42 or earlier50 and not remapping A09. Item-specific real browser/
device and applicable security/publication/owner gates remain in the completion record.
