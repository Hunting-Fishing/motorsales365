# Inventory Notes persistence — local A07 candidate

Recorded18October2026, Asia/Manila. Parent
`bf52f171eaeccb6be1c9b38430225d94e0990178`; containing commit subject
`Persist inventory Notes through the existing scoped item save`.
Same [draft PR68](https://github.com/Hunting-Fishing/motorsales365/pull/68),
remote577c/main70ab892a/non-main base retained. LOCAL implementation only:
NOT published, isolated real-role/API/device verified, owner accepted,
main-ready or deployed/live verified.

## Existing provenance and bounded contract

The retained June table DDL defines `business_inventory_items.notes text`,
nullable with no default. Generated Row uses string|null and Insert/Update use
optional string|null. Existing FormState/default/Notes textarea/rowToForm and
INVENTORY_MEMBER_COLUMNS already include Notes. No migration or generated-type
change is needed for this local repair; this is selected provenance, NOT complete
migration/current-hosted lineage or whole-baseline recovery.

Editor save now adds `notes: form.notes || null` beside description.
Nonempty whitespace, multiline and Unicode text stay exact, without trim,
coercion, truncation or invented length limit. Empty string intentionally clears
to null. Server input validator checks an OWN Notes property before handler I/O:
string or null accepted; own undefined, boolean, number, object/array rejected.
Omitted or inherited-only Notes is not copied into the whitelist: older callers
continue omitting the column, preserving it on updates. EXTRA_COLS now includes
Notes. This intentionally changes the server metadata-write contract.

Existing Auth/read/callback lifetimes, business/item update binding, manager/
catalog/plan checks and restricted cost/supplier/markup omissions are unchanged.
Reverse LF reconstruction independently matches parent for everything except
the intended editor addition, server validator/whitelist, and original test title/
notes:null expectation. This is NOT a Notes-only database update: the existing
full-item upsert still sends/writes its original stock/counter fields. No atomic
stock/all-writer compatibility, durable operation, affected-row or unknown-write
retry guarantee follows. Unknown financial/stock/Storage outcomes still require
durable reconciliation before retry.

## Live Notes confidentiality is OPEN

The unchanged pinned catalog artifact was observed17October2026
01:11:13.137905UTC, server170006, sole365
`wjxaajgvddtrxxtocxen`. Its nullable Notes text column has effective SELECT true
for anon, authenticated and service roles. RLS is enabled, not forced; metadata
includes authenticated manager-write/member-read policies and a public-network
read policy targeting BOTH anon and authenticated. Captured policy predicate
HASHES are not raw qualifiers, so exact qualifier correspondence/effect cannot
be certified from this artifact. All five catalog acceptance flags remain FALSE.

The retained public network projection excludes Notes, and later retained
hardening SQL excludes it from anonymous allowed columns. That is NOT evidence
those protections correspond to the observed hosted policy/ACL lineage:
observed public-policy role vector differs from the later anon-only source.
Anonymous column privilege plus RLS is NOT a demonstrated row leak, but
projection checks alone cannot certify confidentiality of the base-table API.
Owner was notified once. A07 private Notes/live acceptance remains OPEN pending
a reviewed least-privilege API/native-role verification and recovery path.
No recapture, hosted/API exploit, application-row read, grant/policy mutation or
new authorization was attempted. Synthetic fixtures do not answer this gate.

## Actual checks and exact limits

Checks serialized through actual process exit:

- FIRST new editor18:15passed/3failed,13.72s/tests948ms. The raw click helper
  returned the async save Promise to unawaited act in the ABA case. B rerender
  remained inside that open scope; subsequent two empty-DOM failures followed.
  Installed React thenable handling and independent review corroborated this.
  ONE test-only block-bodied void-return correction at both act sites preserved
  ALL assertions, pending-save ordering and production. Final changed editor18/18
  in6.60s/tests3.05s,0fail/skip/cancel. Runtime fixture alternative CONSUMED;
  recurrence stops this affected trial pending changed cause/configuration/direction.
- FIRST new server32/32 in23.67s/tests21ms,0fail/skip/cancel.
- FIRST changed original DTO case1/1 in16.85s/tests494ms;20 intentionally filtered
  skips, NOT a rerun/pass of unchanged whole21. All other original assertions unchanged.
- These are50 NEW cases plus ONE changed case across THREE final runs,
  NOT a combined51 runtime pass or repeated distinct cases.
- FIRST new parsed-YAML group1/1 in153.6198ms/subtest3.3204ms.
- FIRST six-file ESLint exit0,0errors/21 no-explicit-any warnings:
  editor7/server14/old test+new2tests+guard0. NOT warning-free.
- FIRST normal full TypeScript exit0/no diagnostics. No type/lint/SQL alternative
  consumed; no executable source/test behavior changed after final passing cohorts.

Actual editor/React/QueryClient tests use synthetic Auth/server transport and
thin UI wrappers. Actual validator/handler/cost helpers use an explicit in-memory
JavaScript table fixture. Readback is fixture persistence, NOT PostgreSQL.
Auth middleware registration is not real middleware lifecycle; before-handler-I/O
assertions are not claims of no real transport/Auth I/O. Text/null/omission/
create/update/reopen/scope/ABA/cost-redaction/full DTO and stock-field parity
are covered. Real role/RLS/API/native session/DB/privacy/browser/device/network
recovery, atomic stock, durable operation and full recovery are NOT established.
No unchanged prior57/50/24/21/manual/full Windows or own-head Linux suite rerun.

New mandatory unconditional2min single-worker CI follows personal listener:
`npx vitest run src/components/business/inventory-item-form.notes.test.tsx src/lib/business-inventory.notes.test.ts --maxWorkers=1`.
Existing old editor gate remains. Six jobs/25min unit+native/15min OCR,
quarantine/native/realOCR/Docker restrictions unchanged. No full-head runtime
headroom/build/hosting/deployment acceptance is inferred.

## Preparation alternatives and stopped readers

Six DISTINCT new preparation alternatives are CONSUMED, not new budgets for
older stopped actions:

1. Broad migration notes/table output clipped; ONE filename-only actual DDL
   discovery succeeded. Only selected DDL then read, not missing broad hits.
2. Reviewer's combined fixed-file reader lost completion/session metadata;
   ONE known DDL completion-aware read succeeded. Missing output was not accepted.
3. Catalog selector guessed tables[0] and failed; ONE observed relations/columns
   shape correction succeeded.
4. Heterogeneous catalog reporting hid names/hashes; ONE JSON-only known-shape
   report succeeded. Catalog extraction/report reads then stopped; no further retry.
5. CI quarantine context output clipped; ONE44-line bounded read was complete,
   but wrapper printed only output and DID NOT preserve nested exit/session fields.
   No actual nested exit claim is made. Independent NEW changed CI readbacks later
   returned actual0/fullmetadata; no runtime result depends on the lost metadata.
6. Stored automation metadata inspection accidentally exposed its retained full
   output and clipped; ONE scalar-only metadata summary succeeded from the same
   already-loaded object, confirming original actualexit0 and prompt99147characters.
   No fresh route/query or full clipped-output acceptance.

NEW current-audit padded-prefix reader STOPPED after2642tokens exceeded2300cap.
This repeats known padded-table clipping with prior alternatives exhausted.
No reread, reassignment or fallback. Changed reading configuration/source or owner
direction is needed for that reader; owner notified once. This leaves affected
table reading unaccepted, not a source implementation blocker. New continuation
review/custody checks do NOT close older05069 bulk/eae635 audit-DIFF stops.
All older CodeReview/Auth-source/manual-label/final-pin/hosting/recovery/A12/
wildcard/Markdown stops remain. Official guidance fetched before this turn's
initial automation snapshot; no official-doc alternate consumed.

NEW audit-continuation independent review also STOPPED. Reviewer selected absent
`A07 continuation:` instead of actual `A07 Notes continuation:`; unchecked index-1
expanded into the known padded prefix/table and clipped2913tokens at1400cap
(chunk6a4e8a). Actual commandexit0 was preserved, but output is incomplete and NOT
accepted. No correction/reread/reassignment/fallback: prior alternatives exhausted.
Changed strict-marker reader configuration or owner direction is needed for that
action; owner notified once. Source/assertion/CI reviews are clear; five NEW central
prefixes and complete NEW evidence were reviewed, but seven-doc independent review
is PARTIAL for the audit continuation. It remains a review gate, not acceptance
of the old table or a block on independent implementation. No older stopped review
is closed by these new source or document observations.

## LF source pins

| Source                                                                 | LF bytes | SHA256                                                           |
| ---------------------------------------------------------------------- | -------: | ---------------------------------------------------------------- |
| src/components/business/inventory-item-form.tsx                        |    48555 | f6ba35d94af94153227237648c711c8820036cddeb2a7007ff115b8f3645481b |
| src/lib/business-inventory.functions.ts                                |    10456 | 45df8814f6ec563819107fc656fb9cb155b0f281c623ee17a8257bfe3a8099ab |
| src/components/business/inventory-item-form.private-lifetimes.test.tsx |    27541 | 74a1ac694d7702abc755989f354ca7bf6504fc13bbcab9e5653328cc7a2b33d5 |
| src/components/business/inventory-item-form.notes.test.tsx             |    15456 | d065fdd5d25895b9ce7f37113aafe72193d8ab7b0a03717af4f82dc158174e3b |
| src/lib/business-inventory.notes.test.ts                               |    19435 | 9870b18afcc70a9eee4dd650390eac865c44df07cab539213317e28486d1b893 |
| .github/workflows/ci.yml                                               |    34955 | 4844c6cda36b79a3a23aa4262560e5ed61ee414a400c0a7d1f785dd2ab2b2d70 |
| scripts/ci/native-commerce-ci.test.mjs                                 |    42258 | 45f84a1b69047df1c980b0d074ba274ada84c41c42f0d7a9450419457e10e643 |

Retained dependency LF identities verified equal parent:

| Source                                                                           | LF bytes | SHA256                                                           |
| -------------------------------------------------------------------------------- | -------: | ---------------------------------------------------------------- |
| src/lib/security/restricted-columns.ts                                           |     6600 | 7420bf5cf4f7713ae34b778276517c8ef022e962ed8e1ff0d65ee6d0bc621a02 |
| src/integrations/supabase/types.ts                                               |   509293 | 6a52ffd907362fb58ed79f1175ab5a61401f2debceff7bbad0de22a06c405189 |
| supabase/migrations/20260616033348_a261b9e7-281d-4e16-bf61-1f3043a80d12.sql      |    10038 | 69afe9112531bd75d0bc68d4b31461d9e1c9aae41337ebdf79e6f40056447d62 |
| supabase/migrations/20260831114500_associate_privacy_customer_vehicle_ledger.sql |    24293 | da2965899dfd286fec0bf4560872aaa313f407c1b1cb39e1585c2cd7f09efe1d |
| supabase/migrations/20260927090000_parts_network_cross_org_rls_hardening.sql     |    14336 | 0bdeb54f03c6a329835819a012bd58ca75f0f3800b736f15548b9ebb44417e0d |
| docs/evidence/stock-writer-catalog-2026-10-17.json                               |   856330 | 638be776f0192d8f4fa5a99ed0a1d4970dabba030e038c41f56c41526888aec8 |

## Delivery boundary and next dependency

Local A07 functional candidate only; live/private Notes acceptance OPEN.
NEXT bounded independent lane: A10 selected workspace-notification read errors
(default empty arrays), preserving current filters/DTO/permissions. No repeated
A02 listener/provider work or full A07/A02 closure.

No SQL/migration/grant/generated/dependency/Storage/hosted/Buddy/366 changes or
real private API/notification/customer/financial/stock writes. Intentional server
Notes metadata-write extension is distinguished from unchanged financial/stock
behavior. Published577c unit117292126712 terminal remains UNKNOWN; no push,
cancel, elapsed-time inference or unchanged diagnostic/route fallback.
All18+N1–N3/47/12/5/2/native authority/recovery/stock/hosting/device/owner/main/
live gates remain.22October21:00Manila is at risk, no supported full-scope forecast.
