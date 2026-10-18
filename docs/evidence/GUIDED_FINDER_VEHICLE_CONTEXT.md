# A08 guided-finder vehicle-context consistency

Recorded18 October2026, Asia/Manila. Parent `b3ff3265551a5d5c9cce0a489b5764060908e894`.
Subject `Keep guided finder make and parent context aligned` on
`completion/365-seven-day-integration`, same [draft PR68](https://github.com/Hunting-Fishing/motorsales365/pull/68).
**LOCAL implementation/test evidence, not published or fully closed;0/16 closed.**

## Original requirement and minimal implementation

Original A08: Guided finder make change publishes new make then old render's make
through its model-reset callback; product context can disagree. Its requirement/ID
is unchanged in the [sixteen-row record](../365_A01_A16_COMPLETION_RECORD.md).
This is PartsWizard, NOT a rename of A09's FitmentBar/Wuling catalogue issue.

The actual Make onChange previously called `setMake(e.target.value)` and then
`setModel("")`. Existing setMake ALREADY setMakeRaw(v), setModelRaw("") and invoked
onContextChange with new make, blank model and retained string year. The second
setter captured the old render's make and could overwrite the parent context.
Only the redundant32-LF-byte line is deleted; no new setter/state/ref/effect.
Same-make changes still clear model through existing setMake. Model/year callbacks
continue using the current rendered context; no new once-only/StrictMode promise.

Parent whole LF18198 bytes/SHA256 `4569e11b0adfc4f089de659e70cd359829fa60425c4ab8961a42fd9640bb6c2f`
becomes18166/`630e078f957e93067542b052aa94e1f29dcf5702201f8c9775e78158def12750`.
Root and independent pinned-Git-parent comparison confirm ENTIRE file equals parent
after only that single line is removed. Independent retained setter definitions
and runSearch/runSuggest/navigate argument ASTs each compare equal,1/1 call sites.
The intended removed setModel call is the source-call change; no whole-call-count
invariance is claimed. No pre-edit working-copy capture is invented: fixed Git
parentb3ff is the baseline. All other render/Field/step/draft/OEM/raw part-number/
query payload/numeric conversion/result/badge/start-over code is byte-preserved LF.

## First focused acceptance

```text
npx vitest run src/components/parts/parts-wizard.context.test.tsx --maxWorkers=1
Test Files1 passed(1); Tests20 passed(20)
Duration4.10s;tests2.08s;actual exit0;0failed/skipped/cancelled
```

20 expanded=10plain+4make transitions+4vehicle DTOs+2OEM variants. Actual React,
PartsWizard, native selects, vehicle/needed-parts catalogues, Button/Input execute.
The ENTIRE parts-search server module is replaced, useServerFn is identity,
router Link/navigation and thin ListingCard/FormFeedback boundaries are mocked.
No real server module/client/SDK/provider/Auth/env/key/write action executes.
Unexpected browseUsedParts is guarded and zero after each case. This is synthetic
DOM and recorded transports, NOT real routing/server validation/SQL/RLS/API proof.

Every emitted callback after empty→make, A/model→B, make→empty and same-make events
must equal new make, empty model and retained string year. Requiring only the last
payload would miss intermediate stale emissions; the helper checks them all without
inventing exactly-once counts. Observed A–B–A, subsequent model/year/blank-year and
an actual parent useState consumer verify selection/context agreement. Optional
callback remains supported. Exact blank/partial/full payloads preserve make/model
nulls, Number(year), selected systems/partKeys, insertion order and catalogue-order
partLabels, raw untrimmed part number, OEM choices and60/6 limits. Steps/back retain
drafts; start-over keeps vehicle but clears systems/parts/OEM/part number. Wanted
prefill keeps string year and raw fields. Deferred search+suggest reads keep search
button disabled until BOTH settle; positive results/context/badge remain aligned.

Root full466-line assertion review preceded first trial; complete independent test/
component review cleared as part of this run, not claimed as an earlier runtime pass.
Independent full current470-line production and pinned-parent review cleared.
No fake timers, default deadline changes, assertions weakened or source/test behavior
changes after20. No global rapid-batch/queued-intent/private-lifetime/recovery contract
is introduced. Live fitment labels remain existing copy, not verified year facts.

## CI, lint and types

FIRST new parsed-YAML group BEFORE20:

```text
node --test --test-name-pattern='^Guided finder vehicle context stays mandatory and single-worker$' scripts/ci/native-commerce-ci.test.mjs
1/1;0failed/skipped/cancelled;125.1857ms;subtest5.3985ms;actual exit0
```

Separate from20, NOT combined21 runtime. Unconditional mandatory2min single-worker
step directly follows Wuling picker, exact focused test command. Whole workflow
outside4new lines/guard outside47new lines match parent LF. Six jobs/25min unit+
native/15min OCR/quarantine/native/manual/realOCR/noDocker unchanged. No own-head
Linux/full-head runtime headroom/build/artifact/browser/device/owner/live inference.

FIRST installed ESLint/config/rules on THREEfiles used the repository's existing
fatal-or-changed-line policy, staged+working diff against HEAD. Exact input/result
paths required, ALL466new test lines included,47new guard lines; production is one
deleted line and zero additions, explicitly validated rather than skipped/missing.
Actual exit0,0changed errors/0warnings/0fatal.466errors/1warning OUTSIDE changed
source lines remain, not whole-file lint/format clean or pre-existing-only attribution
without parent lint. No rule/ignore/config/source rewrite or lint alternative.
FIRST normal full `npx tsc --noEmit` completed actual exit0/no diagnostics; original
long-running process was fully awaited, with no rerun/cancel/process-cause/headroom
inference. CI/runtime/lint/TSC heavy checks were serialized through ACTUAL exit.
Historical unchanged20/42/50/95/112 and other cohorts were not rerun.

## Authority-reader stop and acceptance limits

Board read FIRST completed with strict unique ordered current markers. Applicable
AGENTS inventory had no hits; memory registry matches were unrelated Unity context,
not relevant memory used. OpenAI Docs official search+actual linked October9 dot
page fetched before initial automation snapshot. Supabase skill was fully read;
existing installed read-boundary APIs are mocked, no new Supabase feature or hosted
query and no stopped changelog/Markdown route retry.

The combined authority/source-capture outer output was11653tokens against10000 cap
and clipped current plan/ledger content plus source-capture completion metadata.
Nested command completion does NOT establish full read acceptance. This repeats the
already stopped aggregate reader whose alternative was consumed: STOP, no corrected
reread/reassignment/fallback/new budget. Owner notified once with evidence and impact.
Needed condition: genuinely changed reading configuration/source or owner direction.
Current whole-authority/release read acceptance remains PARTIAL. Root observed the
selected component text; independent production/test readers and root whole LF custody
are separate new-source evidence, NOT resumption or closure of old missing authority
sections/audit/ledger tails. No new runtime/type/lint/SQL alternative was consumed.

Original audit stays untouched/unread by root for content this run; whole LF custody
is not whole-audit acceptance. The completion record retains exact16 IDs/original
requirement cells and other rows, changes A08 only to local candidate state, and keeps
0/16 fully closed. A08 still needs exact-candidate integration and relevant real
browser/device/owner/release/live acceptance. No unrelated full-CRM/commerce blanket
requirement is invented for this context bug; shared publication/security gates hold.

## Whole LF pins

- `src/components/parts/parts-wizard.tsx`: 18166 LF bytes; SHA256 `630e078f957e93067542b052aa94e1f29dcf5702201f8c9775e78158def12750`.
- `src/components/parts/parts-wizard.context.test.tsx`: 18606 LF bytes; SHA256 `3360e69e2eaa2644ce95b262009685e7afc77a1d62281e2538bacdb8d25139ff`.
- `.github/workflows/ci.yml`: 37744 LF bytes; SHA256 `f9b382e189c26abfd733b2155908435b95c7a2a38db3bff4f1b5d98fb7c7edef`.
- `scripts/ci/native-commerce-ci.test.mjs`: 69103 LF bytes; SHA256 `b995e99d8948a86af0ee138ae0525542b5b23af041db9b8a8d7a8a8e65fe6e21`.
- `src/data/vehicles.ts`: 100489 LF bytes; SHA256 `e4328f2f551c8514ba751fea44776888bc7afb26fbf568ef0ee3c0b4cc8cc763`.
- `src/data/needed-parts-catalog.ts`: 24480 LF bytes; SHA256 `e1124c05f3564e9a795f6c285a2e93fe3c731ce7a03c40a8ff9fb3a3b3a99bb0`.
- `src/components/ui/button.tsx`: 1851 LF bytes; SHA256 `02f370077cf974d5cd85bc2f07473b33710fd7dffb406b6832954c7f2b24044f`.
- `src/components/ui/input.tsx`: 776 LF bytes; SHA256 `92debb7d6d2d96d9e607a42d5ce8f37b2d63384ae5dd9ffbbf5f047b680ffb85`.
- `src/lib/parts-search.functions.ts`: 12319 LF bytes; SHA256 `af84e88c1d806d109897ddd83b0c000edff12d033dd134dcd5d7df944b00d055`.
- `src/components/parts/fitment-bar.tsx`: 9235 LF bytes; SHA256 `2ac677d94c8a074ce0010a975b823c894d120f8aa3566620d125fc87787a328f`.
- `src/components/parts/fitment-bar.wuling.test.tsx`: 12373 LF bytes; SHA256 `41992279beb1605cce0c3648492b12d6af31bcb81c0222b4352cb060a1bae988`.
- `src/routes/_authenticated/parts.my-requests.tsx`: 15116 LF bytes; SHA256 `b1901b41ce26b9bfe505cd79a65f3344f0813130b59d3e68901030e6934779ca`.
- `src/routes/_authenticated/parts.my-requests.private-lifetimes.test.tsx`: 39844 LF bytes; SHA256 `e2d51ffe4dd51217023b94456e933cbeb447f404529a6c21479e1d882c74a7a9`.
- `docs/evidence/UI_AUDIT_2026_10_18.md`: 21477 LF bytes; SHA256 `12a728f6c2f6695f62e42def914f2aded93ee03ef2a26505dab5fe9cfbe6c3c8`.

All ten retained files match fixed parent whole LF; metadata custody is not a new
runtime/full-file content review. In particular server readers, prior42 picker and
stopped My Requests source/test remain unchanged and unexecuted here. Source alone
has the one intended deletion; no Auth/roles/RLS/permissions/server/financial/stock
writer/SQL/schema/migration/grant/generated/dependency/Storage/hosted/Buddy/366 change.

## Next dependency and feasibility

Original A16 mobile mode names are next safe source lane: existing FitmentBar
buttons expose aria-pressed but only `hidden sm:inline` text. Source-only prep suggests
`aria-label={label}` using existing By Vehicle/By VIN/Part number strings, no CSS/tab-
role/draft/storage/navigation policy change. NOT implemented/tested here. Inventory
dialog title and remaining disconnected labels are separate original A16 work.

Published577c unit117292126712 terminal UNKNOWN; no push/cancel/elapsed-time inference/
unchanged CodeReview/status/log/CLI/dashboard/connector fallback. My Requests first
71/72+failed isolated alternative stays stopped. Older CodeReview/Auth-source/manual-
label/final-pin/hosting/recovery/A12policy/bulk/auditDIFF/twoA07reader/oldledger/wildcard/
Markdown stops and consumed alternatives persist. A02 durable/selected-tow/mark-ACK
and A07 live Notes privacy remain open. Unknown money/stock/Storage outcomes require
durable reconciliation before retry. No real private/customer/notification/money/
stock action.22Oct2026 21:00Manila remains at risk, not a supported forecast.
