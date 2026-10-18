# Equipment capacity, catalogue and attachment filters

18 October 2026. A11 dependency, same `completion/365-seven-day-integration` branch
and draft PR68. Source parent `856885667d741778e901420797cb252525adfc1e`.
LOCAL / UNPUBLISHED. **Fully closed0/16; A11 PARTIAL.** No hosted mutation or release.

## Received owner direction and preserved data

The owner explicitly chose load/lifting capacity, then tonnes and Max only, separate
hours/fuel controls, a table-backed Brand dropdown and one-or-more Attachments.
This is received direction, not an unanswered question. The earlier live equipment
filter visual handoff is context only, not exact-new-candidate browser acceptance.

| Purpose               | New listing attribute | New filter            | Contract                                     |
| --------------------- | --------------------- | --------------------- | -------------------------------------------- |
| Load/lifting capacity | `capacity_tonnes`     | `capacity_tonnes_max` | Tonnes, finite nonnegative number; Max only  |
| Operating hours       | `operating_hours`     | `operating_hours_max` | Separate finite nonnegative number           |
| Brand                 | `brand`               | `equipment_brand`     | Exact human name from active catalogue       |
| Fuel                  | existing `fuel`       | existing `fuel`       | Existing fuel options                        |
| Attachments           | `attachments`         | `attachments`         | Distinct name array; all selected must match |

Editor canonical numeric values are JSON numbers; URL draft numeric text is parsed
explicitly. Blank means omitted; zero stays zero. The sell route's existing
`CATEGORY_ATTR_KEYS` loop copies the new keys without changing its writers. No
sell submission was made. Existing equipment type/weight/rental/operator/trust
controls stay. Other categories do not mount the equipment catalogue.

Legacy `hours`, `hours_min/max`, substring `brand`, and `attachment_type` are not
reinterpreted, converted, split or backfilled. Old listing values stay visible as
unconfirmed legacy information; legacy URL filters retain resettable chips. New
comparison rows have tonnes/hours/multi-attachment values, while legacy rows remain
separate. No verified unit is inferred for an old value merely because the owner
has now chosen the new field's unit.

## Proposed table catalogue, not deployed schema

`docs/candidates/EQUIPMENT_CATALOG.sql` is PRIVATE UNAPPLIED, outside the migrations
directory. It proposes two fresh global non-personal tables, active-only SELECT
RLS and table-local read privileges, with ordinary writes withheld. It does not
change existing roles, Auth, listings or private tables. Seventeen real brands
come from the retained equipment list (not its Other affordance); Bucket/Fork/Hammer
come from existing editor examples, not a fitment/safety/compatibility assertion.
Stable names are stored as selected values; no automatic rename is proposed.

The GET reader constructs a fresh anonymous sole365 URL/modern publishable-key
client without browser Auth/JWT/cookies/admin fallback. Both fixed reads select
id/name/order/active, active=true, order then id, limit201; overflow above200,
malformed/duplicate/partial/error data rejects the entire result with a fresh
generic error. Returned options contain copied id/name only. No raw private fields.
`storage:undefined` is not proof of SDK storage erasure. Parallel reads are not a
transaction snapshot. Hosted table existence and deployed schema are unverified.

UI loading/error/retry/healthy-empty states are distinct, with no hardcoded fallback.
Retired query-state/form/unmount callbacks cannot add old options; unknown existing
names and malformed attachment data are preserved until explicit removal/clear.
These are client guards, not native membership/role/authority or global cache purge.
No table administrator, seed maintenance UI or schema adoption was authorized here.

## Numeric-query correction

The first browse tests passed while recording new calls that reused legacy
`attributes->>key::numeric`. Independent review checked current official PostgREST
documentation: horizontal casts are unsupported; JSON numeric comparisons use
`->`, not text `->>`. That initial20 pass is retained as interim synthetic evidence,
not accepted API behavior. The reviewed correction changes ONLY the new canonical
fields to JSON-number storage and nonnegative JSON numeric intervals. No existing
legacy helper/predicate is repaired or remapped by inference.

Sources: [PostgREST JSON columns and casting](https://docs.postgrest.org/en/stable/references/api/tables_views.html#json-columns),
[Supabase contains](https://supabase.com/docs/reference/javascript/contains).
An isolated SQL comparison test is not actual PostgREST/API/RLS/native execution.

## Exact local verification

- FIRST catalogue51/51, actual0 `675719`:49 synthetic GET/SDK-transport cases,
  one candidate/source check and one always-closed fresh in-memory PGlite smoke.
  File1108.5273ms; real native/hosted roles and current schema correspondence NOT tested.
- FIRST equipment UI11/11, actual0 `e574b1`, followed by changed numeric-storage
  UI11/11, actual0 `ccacdb` (file1169.1545ms). Same11 distinct cases, not22.
  Actual React/QueryClient/editor/filter/native controls, synthetic server module.
  Includes current selection, multi-array removal, zero/blank/negative, no legacy
  conversion, failed/pending/empty/refetch and captured callback retirement.
  Synthetic React event capture is not browser/keyboard/AT/device verification.
- FIRST changed comparison119/119 in two files, actual0 `fbd888`:server65 and UI54,
  zero failed/pending; file36.538ms /2434.9983ms. Actual handlers/Zod/React with
  synthetic router/SDK/server/layout/geolocation boundaries. No ListingCard runtime,
  actual router/API/RLS/browser/device/native or live proof.
- FIRST interim browse20/20 in two files, actual0 `fdc86a`:server12 and actual URL
  schema/loader8. URL roundtrip uses installed router parser/stringifier; no rendered
  browse page. Empty synthetic server responses do not test retained private admin
  enrichment. Existing `supabaseAdmin`/raw-attributes reader boundary is unchanged.
- FIRST new parsed-YAML guard1/1 actual0 `34c3a1`,123.3969ms/sub3.7738ms, separate
  from application tests. New mandatory two-minute/maxWorkers1 step follows comparison;
  existing six jobs, budgets, quarantine, real OCR/native/manual cleanup/noDocker retained.
- FIRST normal full TSC actual1 `733f56`:sole new test TS2339 at URLtest94, installed
  parser's broad AnySchema type. One type-only boundary correction allowed; not a
  runtime assertion/deadline change. Final lint/type/server results follow below.

## Independent reviews and retained stops

Root reviewed complete catalogue source/SQL/test and complete new comparison delta /
assertions. Independent catalogue/SQL/51-assertion/CI content review CLEAR, separate
bounded reads `5227c7/21af6d/ceba16/96f727/a060e9/3fe056/594960`. Distinct browse/URL
review found the numeric issue; URL source/assertion and corrected canonical source /
new SQL-test review CLEAR (`7a9b1a`). This is not real API/native acceptance.

Whole new equipment UI independent review remains PARTIAL/STOPPED: aggregate reader
`8b5b74` clipped10885tokens at9500 cap, known bounded-read alternative already consumed.
No corrected reread, reassignment, fallback or new budget. The visible stale-catalogue
callback issue received a substantive pretrial guard/regression, not reader-stop closure.
Earlier independent17-pin wrapper stop remains separate/unclosed; no new metadata
is presented as taking over it. Audit/history/compiled/bulk stops are untouched.

New preparation custody: optional absent docs/candidates inventory `5faab5` retired
without retry; root sell-context PowerShell formatting `240d36` omitted useful
context, one exact rg alternative `6d3606` completed/consumed. Initial UI creation
patch anchor refused atomically; one observed-anchor alternative succeeded. Separate
reviewed callback-guard edit refused on formatted-line wrap; one actual source diagnosis
`7288be` and exact-anchor alternative succeeded/consumed. No runtime-test failure or
deadline weakening. Author metadata report `ab086a` hit a known PowerShell representation
failure and STOPPED; no corrected report/takeover. These are not new budgets for any
older stopped action. Final numeric correction and type-only alternative are distinct.

## Final gate receipts and stopped lint

Corrected canonical browse server FIRST13/13 passed, actual0 `76b2ef`, file1393.4158ms.
The existing12 cases now assert supported nonnegative JSON-number intervals; one
fresh always-closed in-memory PGlite case covers both fields, numeric ordering,
zero/decimal/maxima, missing/null/string/negative/boolean/container exclusions and
all-selected attachment containment. This is not real PostgREST execution. URL8
was not rerun; its only source-text difference is the type-only Record assertion
at the already-tested parser-object boundary (plus formatting); runtime assertions
and behavior are unchanged. Installed parser
return AnySchema={} was independently diagnosed `bd107d/6c9ebf`; TYPE alternative
CONSUMED. First TSC's sole error is retained, not hidden or called a pass.

New sixteen-file lint action STOPPED. First wrapper `4f16e5` failed before ESLint:
PowerShell expanded the dollar filename to browse..tsx. One command-representation
alternative `48232b` constructed the literal dollar character and ran installed
ESLint with the existing fatal-or-changed-line policy, same rules/config, full new
files and nonempty exact-path coverage. It found ONE changed Prettier error at
browse.$category.tsx:406 (missing line break); zero changed warnings/fatal. Other
120 errors/40 warnings were outside changed lines, not attributed to parent lint
and not whole-file clean. No second repair or lint trial. One owner question asks
for this exact formatting correction and a separate bounded UI-review configuration;
pending/preselected is not approval. Earlier dollar/detail/index/other stopped readers
remain untouched; this is a distinct new lint action, not their resumption.

That alternative also performed whole-normalized-text-preserving340/308 CRLF-to-LF
conversion only in the editor/filter integration files. Earlier `b10a04` used an
over-escaped regex, so its reported zero CRLF/normalization claim is NOT accepted.
The later actual-character conversion is the witness; no executable token changed
and no passing UI cohort was repeated for line endings. New record-row capture
`9a1103` likewise refused before selected content after over-escaped newline handling;
ONE literal PowerShell row alternative `344f12` completed/CONSUMED. Optional test-title
lookup `6eb46f` had no match and was retired, not retried; the actual new SQL test
was reviewed through one separate bounded tail read. No unknown outcome was retried.

FINAL normal full TSC passed actual0/no diagnostics (`9dfdec`), original45846 fully
awaited. First failed TSC/sole type correction remain recorded. Heavy validation
was serialized through actual exits; light Git/doc/metadata work during TSC is not
full-pipeline serialization or headroom proof. No cancellation, elapsed-time success
inference or unchanged runtime rerun. This type pass does not close stopped lint /
UI independent review or release. One owner approval question remains pending.

## Committed implementation and final receipt-review custody

Implementation `4f5617c523bbedc00471f28dbee7f0d9eb539d26` (parent8568856,
treec8a17d5665d515aefeae7a4d004a1adc2b396500) committed actual0 `6ff46a`,25 files,
2655 insertions/42 deletions. Exact metadata/branch/files/clean read-back
`e51a6b/7eb1f5/78d66c/f790ca` actual0. LOCAL WIP, NOT PUBLISHED. This receipt adds no
application/test/CI behavior and does not inherit whole-head CI or release acceptance.

Final evidence wording and five-prefix TSC receipts independently CLEAR
(`571647/b463e8`, original26671 fully awaited). Reviewer receipt marker mismatch
`600ceb` used ONE scalar diagnosis`5fb328` / actual-marker paragraph alternative
`571647` successfully; alternative CONSUMED. Subsequent latest selected A11-row
receipt lookup`ebe8aa` refused before content at a guessed case-sensitive marker.
This was recurrence with the alternative consumed: STOP/no diagnosis/retry/fallback/
reassignment/new budget. Earlier A11 row review remains prior-wording evidence;
latest row-only TSC receipt is not newly independently accepted. Full latest
seven-doc receipt review therefore PARTIAL. No new owner question or older stopped
action resumption; existing formatting/UI-review question remains once-asked/pending.

## Release and remaining acceptance

No hosted query/schema/grant/migration, generated DB type/dependency/Storage, Auth,
role/policy, Buddy/366, real private customer/financial/stock/notification write,
provider activation, push, cancel, main promotion or deployment. Published577c unit
terminal remains UNKNOWN and diagnostic/publication stop unchanged. Catalogue adoption
requires reviewed current-schema/privacy/recovery/release evidence and required
owner approval, then real API/browser/representative-device/live checks. No disabled
feature, static list or synthetic test is called full original item completion.

Comparison detail/full semantic specifications/supported trust-tier, six other
destinations, original AI-document promise, native/privacy/policy/HR atomicity/
durable Storage and exact-candidate item-appropriate owner/release/live gates remain.
Fully closed0/16, not all365 complete.22Oct2026 21:00Manila AT RISK/not forecast.
