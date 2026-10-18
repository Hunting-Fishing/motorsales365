# Inventory form accessible names — original A16 local candidate

Recorded18October2026, Asia/Manila. Parent
`b939810314f9f89a8680d2e5be875f6402a9937c`, containing subject
`Connect inventory dialog title and field labels`.
Same branch completion/365-seven-day-integration and
[draft PR68](https://github.com/Hunting-Fishing/motorsales365/pull/68).
LOCAL candidate, not published/deployed. Original A16 NOT fully closed.
[Sixteen-row record](../365_A01_A16_COMPLETION_RECORD.md): fully closed0/16.

## Implementation and exact boundary

Only production inventory-item-form.tsx changes. Existing visible Add/Edit title
and description use installed DialogTitle/Description wrappers and their existing
explicit classes. This supplies actual Radix title/description relationships;
not a claim that wrappers preserve every computed style or the entire DOM.

One unconditional useId in the private mounted form supplies instance prefixes.
42 Field callsites now have explicit htmlFor;43 syntactic Input/Textarea/
SelectTrigger sites get matching IDs. The Sub-category ternary has two exclusive
control branches using one field ID. Field requires htmlFor:string and forwards
it to actual Label. No label-derived IDs, cloned children/context/shared-wrapper
policy or hooks inside section/map branches. Existing canonical/network aria-labels
remain. All3 switches get unique label/ID pairs; existing network-visibility
paragraph becomes Label without changing wording/consent semantics or callback.
Repeated web row type/label/URL/remove controls have one-based accessible names,
preserving original index identity/edit/remove/DTO semantics.

Independent whole retained AST correspondence to fixed parent is true after ONLY
enumerated new imports/useId/IDs/htmlFor/helper binding+type/title-description/
network-label tags/four web aria attributes and standard JSX formatting
normalization. All original handlers/query/DTO/redaction/privacy behavior remains.
Complete Auth wrapper413LF, save3443LF, goPrev131LF, goNext149LF and rowToForm2382LF
spans are byte-identical. Parent whole48555 LF bytes/hash
`f6ba35d94af94153227237648c711c8820036cddeb2a7007ff115b8f3645481b`;
current53552 LF bytes/hash below. Existing stock/financial writes remain unchanged,
not newly made atomic/durable or adopted. Notes persistence/privacy gates remain.

## FIRST focused runtime

Command:
`npx vitest run src/components/business/inventory-item-form.accessibility.test.tsx --maxWorkers=1`.

FIRST20/20 in one file7.63s, tests2.68s, actual exit0,
zero failures/skips/cancellations.20=5plain+15parameterized:
2title/6section/4two-modal/3switch vectors. Entire499-line assertion suite reviewed.

Actual React, QueryClient, private-read/security/taxonomy and installed
Dialog/Label/Select/Switch/Button/Input/Textarea execute. Only Auth, server
transports/useServerFn and toast/plan-feedback boundaries are synthetic.
No SDK/provider/API/database construction or real inventory write is performed.

Assertions cover Add/Edit dialog accessible name/description/heading relation,
all42 native label.control/htmlFor/id/getByLabelText/accessible-name associations,
conditional Sub-category Input/Select cycle, redacted disabled controls and
45 stable field+switch IDs. Four two-modal section vectors require disjoint IDs;
the Radix-hidden lower modal has native associations inspected WITHOUT claiming
it has a currently exposed accessible name. Three real Label clicks toggle their
Switch and retain state through section cycles. Indexed web controls preserve
edit/type/remove behavior after renumbering. Selected save fields, raw multiline
Notes and original numeric conversions are asserted with toMatchObject, NOT full
DTO equality. Full source DTO preservation is separate static evidence above.

Restored inert ResizeObserver/scrollIntoView shims and synthetic keyboard events
are not measured geometry, browser focus/keyboard traversal, AT, physical-device,
SSR/hydration, native authority, real role/tenant/privacy, persistence or full-A16
acceptance. No source/test behavior changed after20. Prior9 mode/42 picker/Notes18/
private21 cohorts are historical, not rerun/combined/inherited current-head passes.

## CI, compatibility and static checks

FIRST new parsed-YAML group
`Inventory form accessible names stay mandatory and single-worker`:
1/1 in129.0131ms/subtest2.9013ms, actual exit0, zero fail/skip/cancel,
BEFORE20 and separate, NOT combined21 runtime acceptance.
New unconditional2min/maxWorkers1 step follows Parts mode accessible names.
Whole workflow outside4newlines and guard outside47newlines match parent LF.
Six jobs/25unit+native/15OCR/quarantine/native/manual/realOCR/noDocker retained.
No own-head Linux/full-candidate runtime headroom/build/artifact/release inference.

Both older thin dialog test mocks add ONLY two exports: DialogTitle renders h2
and DialogDescription renders p. Removing those2lines in each restores ENTIRE
parent LF source, including all assertions/fixtures/other mocks. Compatibility
source review is NOT a new old-cohort runtime pass or actual Radix acceptance.

FIRST normal installed5file ESLint actual exit0:0errors/7source no-explicit-any
warnings; other4files zero. Not warning-free or parent-lint attribution.
FIRST normal full `npx tsc --noEmit` actual exit0/no diagnostics; original process
fully awaited. Heavy runtime/lint/type checks serialized through actual exits.
No runtime/lint/type/SQL alternative consumed; no rules/deadlines/quarantine
weakened. New source/test/CI/adapter independent reviews clear.

## Preparation custody and stops

Board read FIRST; four other current prefixes/preambles read separately under
strict unique ordered markers/full actual metadata. These selected current/new
reviews and metadata equality do not resume/close old aggregate/ledger-tail/
bulk/audit/padded-reader/whole-candidate PARTIAL acceptance. Audit untouched/
not content-read, appended, reassigned or reaccepted.

Initial V8 command-string SyntaxError happened BEFORE any nested execution/
file changes. ONE same-builder function-toString representation succeeded;
that preparation alternative is CONSUMED. Test author's postpatch pattern reader
clipped6787tokens against2800cap; ONE bounded same-file known-range alternative
actual exit0/1438tokens succeeded, CONSUMED. Recurrence stops each action.

Separate unnecessary test-edit STOP: nested JSON representation was misread as
doubled source escapes. Proposed patch refused atomically before any change.
ONE TypeScript AST diagnosis confirmed regex one backslash and Notes two decoded
newlines/no literal backslash-n. Existing source was already correct; no safe or
needed correction/second patch/alternative. Proposed edit RETIRED, owner notified
once, no owner help/schedule impact. Not a repaired fixture or new runtime budget.

Supabase skill preserved current access/data boundaries; no hosted query/new SDK
feature/stopped changelog route. OpenAI Docs official search+actual page fetch
preceded initial existing-automation snapshot. Memory registry hits were unrelated
Unity context; applicable ancestor/repo AGENTS inventories had no hits.

Published577c unit117292126712 terminal UNKNOWN: NO PUSH/cancel/elapsed-time
inference/unchanged CodeReview/status/log/CLI/dashboard/connector fallback.
My Requests FIRST71/72+failed isolated alternative remains STOPPED; this20/type/
lint/CI does not reopen it. All prior CodeReview/Auth-source/manual-label/final-pin/
hosting/recovery/A12policy/bulk/auditDIFF/twoA07reader/oldledger/wildcard/Markdown
stops and consumed alternatives remain; no unchanged requests/notices.
Unknown money/stock/Storage outcomes require DURABLE reconciliation before retry.

## Acceptance still open

Known original A16 mobile-mode and inventory title/label portions have local
source/synthetic candidates; original coverage, real-browser/keyboard/AT/device,
applicable role/privacy/owner/release/deployed-live evidence remain unaccepted.
No full A16 closure or unrelated blanket CRM/commerce requirement is inferred.
All16 original requirement cells/IDs/fix order and other15 record rows retained;
fully closed0/16. Broader18+N1–N3 only concrete16 dependencies, not all365 completion.

A11/A13/A14/A15 primary fixes, A08/A09 verification, A12 policy, A02 durable/
selected-tow/mark-ACK and A07 live Notes privacy remain open. Shared security/
recovery/publication gates unchanged.22Oct2026 21:00Manila target remains at risk,
not a supported forecast. No Auth/permissions/server/writer/SQL/schema/migration/
grant/generated/dependency/Storage/hosted/Buddy/366 or real private/customer/
notification/money/stock mutation, main promotion or deployment.
Next independent original A11 lane: inspect actual feature cards and route sources,
not guessed aliases or repeated completed label checks.

## Whole-LF pins

- Changed `src/components/business/inventory-item-form.tsx`: 53552 LF bytes, SHA256 `e11485226de0069eb386e05931962fddc69d5f4ec30fdfe86f6f1c40fa73126e`.
- Changed `src/components/business/inventory-item-form.accessibility.test.tsx`: 20543 LF bytes, SHA256 `77fe0e1b30654b31be43580afa1e42d6b7c820937905f35c53849b631398a78e`.
- Changed `src/components/business/inventory-item-form.notes.test.tsx`: 15622 LF bytes, SHA256 `5287bbc22a4eaa9a0f6ecdc548fd70bed7976ce14e40237b46eb2d290b9c6579`.
- Changed `src/components/business/inventory-item-form.private-lifetimes.test.tsx`: 27707 LF bytes, SHA256 `ca7fe9421af76b4b15ac95ce3bbebc02c30b4fa6b9e4696c389906928ec04d8b`.
- Changed `.github/workflows/ci.yml`: 38163 LF bytes, SHA256 `ccde92856c09b8851a8cccc7dec4adc203e941122e6ab611ba171f5252587f14`.
- Changed `scripts/ci/native-commerce-ci.test.mjs`: 72946 LF bytes, SHA256 `e9a75a1a5d7791057468d4ec6b30b2627d009d351f7939b9d37276863827491f`.
- Retained `src/components/ui/dialog.tsx`: 3845 LF bytes, SHA256 `8c3692f444614ffd4723209c48f6c51a772b7b0edb26bcbb63aa8bec971084de`.
- Retained `src/components/ui/label.tsx`: 716 LF bytes, SHA256 `9f72e2ecf16206593aa9e3c4fbc14cd8e81aa8488d57d92d4a950b30935a9fa9`.
- Retained `src/components/ui/select.tsx`: 5734 LF bytes, SHA256 `093f04f75e4c39c495e54a2d3f344932b9467ef79ee304322b7512630e5c546b`.
- Retained `src/components/ui/switch.tsx`: 1156 LF bytes, SHA256 `c3c298df4ffb56695e4a8f0ff3e37eee08437dec542a677153ec16bed0820107`.
- Retained `src/hooks/use-private-read.ts`: 1561 LF bytes, SHA256 `bcc80b210a7e5932cf577613c3d245f468f41f87b9bfc3d1195b288365a399f6`.
- Retained `src/lib/security/restricted-columns.ts`: 6600 LF bytes, SHA256 `7420bf5cf4f7713ae34b778276517c8ef022e962ed8e1ff0d65ee6d0bc621a02`.
- Retained `src/lib/business-inventory.functions.ts`: 10456 LF bytes, SHA256 `45df8814f6ec563819107fc656fb9cb155b0f281c623ee17a8257bfe3a8099ab`.
- Retained `src/data/inventory-taxonomy.ts`: 9250 LF bytes, SHA256 `b2b74dfd95c809fb239b6f626b725887dc6a6ec52cebda5f2f1209486df73ab6`.
- Retained `docs/evidence/UI_AUDIT_2026_10_18.md`: 21477 LF bytes, SHA256 `12a728f6c2f6695f62e42def914f2aded93ee03ef2a26505dab5fe9cfbe6c3c8`.
