# Fixed manual stock native-source composition

17 October 2026, Asia/Manila. Local implementation based on
`c427e8e8b52f7864a03f85fa903eb5c63a14eac5`; subject
`Prepare fixed manual stock native source composition`. Same draft
[PR68](https://github.com/Hunting-Fishing/motorsales365/pull/68) target, **LOCAL
ONLY, not published, deployed or live verified**. Published head remains577c;
its unit completion is unknown and diagnostic retrieval remains STOPPED.

## Executable prerequisite, not a native trial

`buildManualAdjustmentNativeSource()` adds a fixed, no-argument source builder.
It preserves **every base property**, not just counts, from the unchanged
`buildMixedReservationOrderSource()`:75 setup actions,12 retained whole sources,
49 selected spans,14 complete tables, IDs/support/raw seeds/private ACLs and
pessimistic metadata. The existing inquiry `candidateSQL` and signature are not
overwritten by the manual candidate.

The separate `installationStatements` vector contains **77 actions**:

1. All75 original setup actions, in their exact original order.
2. The whole unchanged private mixed inquiry candidate script.
3. The whole pinned private manual adjustment script, including BEGIN/COMMIT.

This is an action-vector count, not a claim of77 individual SQL statements.
Consumers must use the explicit full vector rather than assuming the original
75 actions installed either candidate. No transaction wrapper is stripped, SQL
rewritten, source DDL fabricated or base metadata silently relabelled.

The manual SQL remains14,436 LF bytes/SHA256
`6b2899e15dc75ecffe943760604651aca9c63c22f4a7bc1bd4ca94bc8274b250`;
the older12-group test remains29,561 LF bytes/
`e69dcaa5383a655114fc2f2cbc3d7adfee4a29e3235292f4643980047e2b9a98`.
Neither changed or reran. The two fixed base-builder pins remain6452B/
`4cc3686000aed8e9fc4143af7035b24439616837ba52ed4ae43a43d5f381d106`
and17395B/`02daec7bfa4ac89e24f7ae0c95820e869758f3c6b61fb6cb53e5617e527bf606`.
Manual signature remains
`manual_stock_candidate.adjust(uuid,uuid,uuid,uuid,numeric,numeric,text)`.

Import/build performs fixed bounded local reads only, no database/engine/process,
network, connection or SQL execution. Caller arguments are refused before
accessors/proxies/options can be inspected. LF byte lengths and whole-source
hashes are mandatory. The returned graph, pins, installation vector and separate
manual metadata are deeply frozen. Its13 acceptance flags remain **FALSE**;
`sourceOnly=true` is not a native or authority acceptance flag.

The existing native runner, module-private admission/session helpers, global
failure latch, process cleanup and strict marker vector are unchanged. They are
not generalized into a caller-supplied SQL/run callback or bypassed from Windows.

## Actual first validation

Root first execution, after full source review and formatting:

`node --test --test-concurrency=1 scripts/parts-stock/manual-adjustment-native-source.test.mjs`

**7/7 groups in2254.6104ms**, exit0, zero failures/skips/cancellations. Six source
contracts cover complete base equivalence/order, whole pins/wrappers, actual
same-length source-tamper refusal, no-argument refusal, deep immutability and
source-only/false acceptance metadata. The tamper test mocks only the fixed local
file read, restores it in `finally`, writes no file and executes no SQL.

Exactly ONE fresh PGlite in-memory smoke (1459.9529ms within the above run) loops
all77 actions and always closes. Normal30s test/3s statement/1s lock limits are
retained. It confirms that manual installation leaves the entire selected base
graph intact, then checks30 retained FK definitions/cascade semantics, the
manual schema/function ACL/definition/INVOKER/search_path and ordinary/service
privilege metadata. No ordinary positive grant or Auth-table access is added.

One synthetic owner invocation pairs stock10→12 with one fully asserted eight-
field movement and all13 acknowledgment fields, then ROLLBACK restores the exact
selected graph/hash. The original unrelated raw8 B2B hold/counter0 seed remains
**synthetic**, not an actual B2B acceptance event or native-role witness. NUMERIC
is captured as text. All14 selected tables, events, id-only Auth, full movement
rows, selected catalog/ACL/RLS/FKs/functions/triggers/defaults/types, roles/
memberships/settings and sequence state are included. Manual-schema catalog is
explicitly added rather than silently omitted by the older native graph reader.
This is a selected same-memory graph comparison, not backup/restore or native
cross-session visibility/COMMIT proof.

Separate changed parsed-YAML CI guard: **5/5 in99.0844ms**, exit0, zero
failures/skips/cancellations. It adds one unconditional, never-quarantined
two-minute `--test-concurrency=1` step on the existing OCR runner, after manual
memory mechanics and before signup binding/Chromium/real OCR. All six jobs,
existing15/25-minute budgets, normal test timeouts, quarantine and native/real
browser coverage remain unchanged. This is not a Linux CI result. Syntax checks
for both new modules and the changed guard and full-file ESLint for those three
scripts exit0. No runtime/SQL/test correction or alternative was consumed.

| New/changed LF source                                          | Bytes | SHA256                                                             |
| -------------------------------------------------------------- | ----: | ------------------------------------------------------------------ |
| `scripts/parts-stock/manual-adjustment-native-source.mjs`      |  5046 | `93142642e168097468a2b5bebb21740a6c6149d10e515eec5d16e0e6c7b14303` |
| `scripts/parts-stock/manual-adjustment-native-source.test.mjs` | 17608 | `3cb7e9330e758bf9bd75b2d72a9b8100699412b766615cee7148300df35d4840` |
| `.github/workflows/ci.yml`                                     | 31195 | `7feb72e646c3415ea04d914aa8541a6d2d362f794896bffdbd1013104e95a98b` |
| `scripts/ci/native-commerce-ci.test.mjs`                       | 21600 | `79c49a1987aea35e9793b109dc904791183c211794e987ef1c1025574223e9a5` |

Read-only preparation had two resolved lookup failures: one inferred nonexistent
module filename was corrected ONCE using the actual `rg --files` inventory; the
web reader refused Markdown content type, then ONE direct fetch of that same
official changelog succeeded. Those alternatives are consumed, not fresh retry
budgets on recurrence. Neither was a SQL/native trial or a stopped Auth/CI route.
No unchanged Code Review/hosting/Auth-upstream action was retried.

Final integrated checks include the ten-file Prettier/diff gate and independent
read-only review. Exact local commit and follow-up read-back are checkpoints,
not remote CI/publication acceptance. The prior signup source and its tests are
unchanged and are not rerun for this MJS-only preparation.

## Native dependency and release boundaries

The dedicated native manual driver is **not implemented or executed** by this
slice. Its required next proof includes three distinct backend identities and
actual `pg_blocking_pids`/active Lock observation, both manual↔B2B and
manual↔inquiry orderings under COMMIT/ROLLBACK, manual↔manual stale40001 CAS,
Auth/business deletion fences and actual late movement item/business FK23503
rollback with complete manual-inclusive graph/persisted-row witnesses. Do not
invent an actor/Auth FK absent from retained movement DDL. Consistent lock order
and bounded transactions follow the reviewed
[PostgreSQL17 locking rules](https://www.postgresql.org/docs/17/explicit-locking.html);
elapsed sleeps alone are not blocking evidence.

Source composition does not close compatible all-writer/multi-item/phantom/
deadlock/numeric protocols, original-human/fresh-session/native membership/
tenant/revocation/TTL authority, durable operation/idempotency/unknown-outcome
reconciliation, real API/private Storage, current timestamp/full catalog parity,
whole recovery, owner/device or main/live gates. Existing broad stock grants,
private unapplied restrictions and separate public/native numeric domains remain.

Owner login remains dashboard-only verified; it does not restore Code Review,
Auth-upstream or hosting access. Published577c unit117292126712 remains last
observed running. No push, cancellation, unchanged diagnostic call, CLI/dashboard
fallback or inferred terminal result. Local c427 and this source slice await safe
publication and exact-head gates after new permitted evidence/access. No migration,
hosted change, app/adapter activation, user/account/Terms mutation, notification,
paid action, main promotion or deployment. All18+N1–N3/47 replay/12 historical/
5 unapplied/2 recorded classifications remain. Day2 authority/recovery/atomic
stock milestones are still open;22 October21:00 remains at risk with no supported
full-scope forecast or silent scope reduction.
