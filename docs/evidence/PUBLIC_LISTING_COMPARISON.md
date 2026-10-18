# A11 public listing comparison: local integration

Implementation `e69e7e5b58bd45e264db25dfe165945c921b3b88` (parent
`a839b800b07e4fcabfc494bfa0178150ad48bd43`, tree
`1c3e0d62ea963da52644ec03b56ff53d4286464b`) is COMMITTED clean, NOT PUBLISHED:
18 files,2927 insertions/1 deletion, same branch/draftPR68. Exact postcommit
HEAD/parent/tree/branch/18 files/clean verified `4b348f`. This documentation-only
receipt follows; application/test source remains exactly that implementation.
It is not new application or inherited full-head CI/native/release acceptance.

18 October 2026. Candidate based on `a839b800b07e4fcabfc494bfa0178150ad48bd43`,
same `completion/365-seven-day-integration` checkout and attached draft PR68.
Not published, independently verified in a browser, owner accepted or live accepted.
**Fully closed: 0/16. A11 remains PARTIAL.**

## Original requirement and actual change

Original A11 remains “Feature Open links include absent route targets.” The
comparison catalogue entry still promises four pins from card OR detail, specs,
distance, seller trust/tier and price versus market. No catalogue ID, copy, status
or target was changed to reduce that promise.

Actual ListingCard now mounts CompareToggle outside its existing main Link,
before ServiceStrip, in both compact/full presentations. Two additions only;
whole LF source outside that import/call equals the parent (`a9e450`). Actual
`/compare` is source registered at the public root: 21 generated additions,
zero deletions, whole LF outside those additions equals parent. The complete
297-byte Start footer is retained. This is source integration, not real-router
or destination acceptance. Detail entry remains unimplemented/stopped; it was
not guessed, disabled, aliased or delegated around the existing reader stop.

The tray stores ONLY up to four normalized distinct public UUIDs. No listing
rows, price, seller/contact information or user location is persisted. The
SSR snapshot is empty. Matching localStorage events synchronize tabs; malformed
stored trays reject as a whole. Blocked storage retains an in-memory tray.
This is browser-local convenience, not an account/private-data authority.

Comparison shows nine whitelisted spec fields, three separate PHP price bases,
location/status/seller type and opt-in approximate straight-line distance.
Geolocation stays in that page's state and is not sent to the server or storage.
Retired geolocation completion callbacks are epoch-fenced. Supported full-category specs and seller
trust/tier remain incomplete: these two seller fields explicitly say unavailable,
not failed/unverified. No privileged subscription enrichment or invented badge.

## Public read and benchmark boundary

Two new GET server functions use a fresh direct supabase-js client with ONLY the
exact sole365 URL and a modern `sb_publishable_` key. No browser session, user JWT,
cookie, Auth-attacher, admin client, service-key or other-project fallback. Auth
persistence/refresh are disabled and no storage implementation is supplied. Tests use clearly
synthetic configuration only; no real environment value/key/provider call occurs.

Selected read admits 1–4 distinct UUIDs, active/pending_sale eligibility, a fixed
projection with JSON text aliases for ONLY the nine specs, and one photo cover.
No SELECT star/raw attributes/private contact/document/subscription object is
returned. Returned rows/own fields/IDs/status/scalars are checked and copied.
Requested order is preserved. Missing IDs return unavailable without a reason
that could distinguish private/draft/deleted existence. Hidden prices redact ALL
asking/monthly/down-payment amounts. Provider/build/transport/malformed failures
reject with a fresh generic error, not partial success/default empty.

Owner's received direction is interpreted as simple robust asking-price
information with workable filters, not approval of an external valuation source
or every numeric/display threshold. Market query requires category and a selected
PHP price basis; exact optional region/city/make/model/year filters are trimmed,
and blank optional controls are omitted. Only active, explicitly non-hidden,
positive chosen prices enter the query. Ordering is published_at descending,
nulls last, then ID ascending; limit200; exact count requested. No new SQL/RPC,
grant, migration or provider. Response validates count/sample/row/filter/price
contracts, then returns only sample prices, match count and cap.

UI labels median/range/count/read time and incomplete recent-sample coverage,
small samples fewer than5, excluded hidden/missing/zero values and possible
inclusion of pinned listings. Asking, monthly and down-payment values never mix.
No percent is shown for hidden/nonpositive/missing/out-of-filter/overflow values.
The positive finite even median avoids both MAX overflow and MIN underflow.
These are asking prices, not completed sales, whole-market coverage, appraisal,
confidence rating, independently verified condition or financing-term equivalence.
Exact count/order/JSON aliases/embedding/RLS are NOT executed SQL or native proof.

## Actual validation, separate runs

- FIRST new server **41/41**, actual0 `5f327b`, zero failed/pending.
  JSON start-to-last1.9197168s; file23.7168ms. 8 plain +33 parameterized in10
  groups (4+5+4+2+3+4+4+3+2+2). Actual Zod/handlers; synthetic framework and SDK
  constructor/fluent transport. Fixed projections/query vectors/config/ID order/
  unavailable/hidden3-price redaction/whitelist/copy/errors,3 price kinds,5 exact
  filter bindings+mismatches and selected sample/count/eligibility bounds.
  Real Auth/admin/browser-client/AI/fetch/Storage/write guards throw and assert0.
- FIRST new UI/store/helper **35/35**, actual0 `712165`, zero failed/pending.
  JSON start-to-last3.051178s; file1.668178s. 9 store +11 page +10 market +5 pure;
  32 plain +3 price-kind parameterizations. Actual React, paired real QueryClient,
  store/toggle/page/helpers/Button/Input/native controls. Router, ENTIRE server
  module, SiteLayout and geolocation are synthetic boundaries. Actual toggle-to-
  page flow, limit/storage/SSR/cross-tab, read/error/abort-ignoring masking, sparse
  filters, price-basis/hidden/sample/overflow and opt-in distance covered.
- These are TWO runs, NOT one combined76 application run. Actual ListingCard
  itself was NOT runtime imported/asserted; source correspondence is separate.
  No real router/Auth/SDK/PostgREST/RLS/API/geolocation/OS prompt/browser layout/
  camera/PDF/network recovery/representative physical device/native/live proof.
  Test retry/focus/reconnect settings are fixture-only; normal deadlines remain.
- FIRST separate parsed-YAML **1/1**, actual0 `95ba78`, total98.093ms,
  sub4.9163ms BEFORE runtime, not an extra application test. New unconditional
  two-minute/maxWorkers1 comparison step follows LTO server read. Four workflow
  plus53 guard additions; whole outside new additions equals parent (`2b223e`).
  All six jobs,25-minute unit/native,15-minute real OCR, quarantine, native/manual
  cleanup and no-Docker restrictions remain. No own-head Linux/headroom/build proof.
- FIRST same-nine-file existing fatal-or-changed-line ESLint FAILED actual1
  `318b56`: ONLY two changed DeleteCR errors at card37/460; other eight files0.
  Complete report retained. ONE independently reviewed mechanical468 CRLF→LF
  correction (`5fb02a`) preserved ENTIRE card LF text/hash and both test LF pins.
  SAME9files/config/rules/coverage final actual0 `64cb44`,0 changed errors,
  warnings or fatal. Card still has3errors/3warnings OUTSIDE; not whole-card clean
  or a parent-lint attribution. Lint alternative CONSUMED; recurrence STOPS.
- FIRST normal full TypeScript FAILED actual1 `f570a3`, sole TS2741 new test187:
  minimal synthetic position lacks the installed DOM serialization methods.
  ONE diagnosis read the fixture and both installed interfaces (`7cb6ad`). ONE
  reviewed TYPE-only `as GeolocationPosition` assertion at the mocked boundary
  is CONSUMED, not production weakening or DOM serialization conformance.
  Erasing ONLY that23-byte type text restores ENTIRE runtime-tested36016LF /
  `7e53ee58298ebb5ae0414b44c6aa9315aa79157eb5b387ec348e29ece2572a8b`.
  Final36039LF /
  `0066c1e3dbf3c53354b5b60e56d711c731e086413cddf782c3410de0c3fca09e`;
  custody `51a8c6`, changed-test lint actual0/no diagnostics `75a44e`.
  No runtime object/assertion/call/deadline/source change or35 rerun.

Final full TypeScript result: actual0/no diagnostics `7aaee8`, original86225 fully
awaited to completion. TYPE alternative consumed; recurrence STOPS, no second
guessed repair. No unchanged35/41 runtime rerun.

Heavy runtime/lint/type checks are serialized through ACTUAL exits. Light metadata
and document preparation during TypeScript are not full-pipeline/headroom proof.
No unchanged41/35/newCI1 or LTO/HR/MyRequests/historical cohorts were repeated.

## Preparation, consumed alternatives and stopped edits

Board FIRST nested original `cd93c0` actual0 stored complete2989chars, but the
conversation display was context-truncated. ONE retained-result reporting
alternative emitted the same saved bounded board prefix, not a shell rerun or
lost-output invention; reporting alternative consumed, recurrence STOP.
Four other current prefixes/preambles were read separately within strict bounds.
AGENTS no hits; memory only unrelated Unity hits unused. Supabase/OpenAI Docs/
Sites skills read; Sites local-only, no registration/manifest/hosting/preview.
Actual official OpenAI fetch preceded the first full automation capture.
Stopped Supabase changelog/Markdown routes were not retried; relevant new docs
and installed SDK types were used, no hosted test query or new dependency.

Root attempted whole dollar detail/index preflight refused41608>15000 BEFORE
content (`edd6db`); overlapping existing detail reader boundary retired with NO
alternative/retry/reassignment. Owner notified; no new help or access inferred.
Generator actual0 `99d7ca` preserved final footer/compare metadata, but repetitive
warning output was truncated. No full-warning-log acceptance or generator rerun.
Independent new registration correspondence—not warning recovery—passed.

UI author's pretrial new-source range races refused before content; ONE observed
corrected range completed for the first configuration, consumed. Later genuinely
changed source/formatter handoffs used new metadata/changed chunks, not an old
reader retry. Optional absent-server metadata fallback was not accepted.
Independent NEW prefix review preparation tried to store a function; serialization
failed BEFORE nested command/content. ONE same-guard script-STRING alternative
read the NEW board prefix actual0 `7939c4`, then the other four separate prefixes
completed. Alternative CONSUMED, recurrence STOP; no old reader or proof takeover,
owner help or material schedule impact.
Server authoring had no failure/alternative; array ID fixtures wrapped pretrial
to avoid Vitest tuple spreading, no expectation weakening/runtime failure.

Reviewed BEFORE trials: optional blank-filter omission/trim/year16 correction,
finite-percent guard and positive-subnormal median correction each consumed for
their respective affected source paths. Optional applied-filter-copy patch
refused on a formatter-split anchor; ONE attempted correction was EMPTY/no-op,
no source change. That optional edit is RETIRED/STOPPED, no further retry/budget
or reviewer takeover. Core Apply filters behavior remains tested; no owner help
or material schedule improvement follows from that retired copy enhancement.

## Remaining acceptance and publication restrictions

`/compare` now exists locally; six other destinations remain absent. Comparison
detail entry, full relevant spec coverage and supported public seller trust/tier
remain incomplete. No unavailable field/smaller substitute is counted as closure.
Full original AI-document, native role/tenant/privacy, HR atomic balance/expiry,
durable Storage reconciliation and item-appropriate exact-candidate browser,
representative device, owner, release and deployed-live gates remain open.
Safe-meet source/maintenance and A12 policy requests were already made once;
no unchanged re-ask, invented matrix/source or feature disabling.

Published577c unit117292126712 terminal remains UNKNOWN. No push, cancellation,
elapsed-time inference, unchanged diagnostic/status/log or CLI/dashboard/connector
fallback. Non-main PR base remains UNRECONCILED. All old manual/Auth/hosting/
recovery/bulk/audit/ledger/wildcard/Markdown/compiled stops and alternatives remain.
No audit content read/append/reassignment/acceptance or old compound proof takeover.
No hosted/backend/Auth/role/RLS/permission/SQL/schema/grant/migration/generated DB
types/dependency/Storage/Buddy/366 or real customer/notification/money/stock action.
Unknown money/stock/Storage require durable reconciliation before retry.

Original16 IDs/requirements/fix order retained; broader18+N1–N3 only concrete16
dependencies. Target22Oct2026 21:00Manila remains AT RISK, not a supported forecast.
Same chat/branch/PR/follow-up/cadence. Disable only genuine16/16 with evidence and
broader remaining work, not all365 completion.

## New-slice LF source custody

Ten whole NONlegacy code/test/CI/new-evidence files are format clean (`57f57e`);
legacy card/generated/central histories/record are not whole-format claims.
NEW18-file custody `3fddd8` checks five addition-only central prefixes, ONLY new
record intro/A11 row and its exact original requirement, and six new evidence
links. This does NOT resume or accept old history/original16cells/pin/owned/audit/
compiled phases. Explicit18 files staged, staged diff check actual0 `f6578e`.

These pins identify ONLY this new slice, not old compiled/whole-candidate proof.
Five retained dependencies (catalogue, LTO server/client/standalone and Auth
middleware) remain whole-LF identical to this slice's parent. New source reviews
and this metadata do not close any old bulk/audit/record/history/pin stop.

| File                                                  | LF bytes | SHA-256                                                            |
| ----------------------------------------------------- | -------: | ------------------------------------------------------------------ |
| `src/lib/listing-comparison.functions.ts`             |    12117 | `1693502e5068b1af50965e71cf80daa7341dcfbc411c898ce5d036920f42ed82` |
| `src/lib/listing-comparison.read.test.ts`             |    19797 | `6a8d48cbed5089c14cd3e5968ea55755dc43b2a6bd7eb4616169213456b4347a` |
| `src/hooks/use-listing-comparison.ts`                 |     2835 | `e0760e86038b2791ed56446d19bfa5f6ff14fbeed4a0a8bd50f242ef339c58a6` |
| `src/lib/comparison-summary.ts`                       |     1499 | `0d591865384030c8e90ea57858c13dd6b425817b325e66958d4843f4a0d4177f` |
| `src/components/listings/compare-toggle.tsx`          |     1463 | `685dc0d0454219547b7557f849011a465e4a8963975286e0dd44c5e6aa0af5a2` |
| `src/routes/compare.tsx`                              |    19690 | `6214b2422ae7e6b48f533dd6b10ff554d0cd86d8c14d63b41a81825e2b7a09b3` |
| `src/components/listings/listing-comparison.test.tsx` |    36039 | `0066c1e3dbf3c53354b5b60e56d711c731e086413cddf782c3410de0c3fca09e` |
| `src/components/listing-card.tsx`                     |    19747 | `c2a574a96b4c2a2eb18f5655541dafbdc7b206e0423285f6819ce055f1a0dbb3` |
| `src/routeTree.gen.ts`                                |   368194 | `33b06ecf095a3351623ce815948190d12818242e470f8d6242c24619d86bd853` |
| `.github/workflows/ci.yml`                            |    40774 | `42e5179e477f772a1e77e05d1af40de49d2f9288083b170d42eaea98a822a1c8` |
| `scripts/ci/native-commerce-ci.test.mjs`              |    96139 | `410cc122445506aa843566927727fecd3f39d06bed4f4adbd429ea4fa070cd3c` |
