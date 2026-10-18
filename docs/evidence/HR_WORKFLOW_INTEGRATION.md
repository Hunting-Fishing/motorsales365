# A11 actual HR workflow integration

## Owner-authorized bounded central-history review — 18 October 2026

The human answered **“Authorize bounded history-check review”** to the exact pending
Markdown-normalized source-only HR history question. This is new direction for that named check
only, not blanket resumption of other stopped actions.

**FIRST actual run: 15/15 comparisons passed, actual exit 0** (chunks2ceef6/2f9601). Frozen checked
application candidate: `b9af4542e58b98da4a7b4f0034afa405a3fde117`. Five central Markdown histories,
three immutable transitions: e9d796bb→c12e0dbc→a7710744→b9af4542. Exact parent chain, unique
whole-line ordered markers and LF-exact unchanged preambles were enforced. Only the documented c12
first-heading relabel was reversed, once per history. No stored expected NEW-prefix text was used;
new checkpoint prose was excluded, not silently accepted as historical material. The full retained
suffixes passed formatter, cleaned Markdown AST and exact raw digit-stream equality. Their LF source
hashes also match after that one documented heading reversal. This does not retrospectively
establish the second cause of the original failed attempt.

This clears **only the five-central-history phase** for these fixed commits. Completion-record
history/original cells, application pins, retained files, ownership/CI/link phases, audit, compiled
output, whole-candidate/native/release acceptance were **not executed or accepted**. The old
compound remains PARTIAL. Historical failures and consumed alternatives stay recorded; this result
does not close old bulk/audit/ledger/compiled or other unrelated stops.

### Reviewed configuration and evidence

Installed Prettier3.8.2 is pinned, no configuration discovery or file formatter writes. Options:
markdown parser, printWidth100, proseWrap always, embedded language formatting off, LF,
requirePragma/insertPragma false. The AST cleaner removes only positions, folds ordinary text
whitespace without trimming, and joins only adjacent same-parent plain text nodes with exactly
type/value keys. It never crosses emphasis/link/code/HTML/break boundaries or drops attributes. Raw
ASCII digit streams independently prevent numbered-list normalization from erasing a source-number
change. Code/URLs/qualifiers/hard breaks/table cells are retained through the AST and formatter
checks. This is bounded Markdown-source retention evidence, not a general
semantic/render/literal-whole-file proof.

FIRST synthetic preflight **FAILED** f22203 on the literal-glob case before any actual historical
read. ONE diagnosis ae9355 showed that an escaped literal asterisk becomes three adjacent text
nodes, while unescaped text is one node; formatted output and numbers already matched. ONE
independently reviewed representation-only adjacent-plain-text alternative passed **all17 original
expectations**, actual0/5674dc. That alternative is **CONSUMED**; no third unchanged configuration
repair/trial. All negative fixtures remain: changed number, URL, “not” qualifier, deleted paragraph,
code character, hard break, table cell, ordered-list collision and emphasis;
duplicate/missing/out-of-order markers are refused. Positives cover wraps, padding, literal glob,
blank lines and the single permitted heading reversal/new-prefix exclusion.

Two literal/escaping representation details were corrected before execution: the synthetic child
marker's intended newline escape, and copying the original ordinary-whitespace regex source exactly
into the new text-coalescer. Neither was another runtime trial or assertion change. No
application/test file changed and no prior application/runtime/CI cohort was rerun. No
package/configuration change.

Factory SHA256: `017279361566dc7957e3ef36536f35e90dd4d2e2b719ec630f5ef038b5347ac5`. Manifest SHA256:
`4ff687355990505e4dd23d46f7352f80ed1693a4ae5a8dd5a7d2f5092988e2c9`.
Those digests identify the actual in-memory factorySource string and compact
JSON.stringify(manifest) used by the runner. The following pretty-printed manifest
and readable factory describe the reviewed configuration; code-fence whitespace
and displayed form are not the byte serialization used for those digests.
They are not permission to rerun unchanged checks. This reviewed documentation-only
clarification leaves checker/configuration/results and assertions unchanged.

The first clarification patch refused before changes at a substring-only wrapped
anchor. ONE diagnosis9b6c14 observed the actual two whole lines; ONE whole-line
correction succeeded/CONSUMED. Recurrence stops that edit; no older final-pin or
anchor action is reopened, no checker/runtime rerun or new owner help.

```json
{
  "docs": [
    "docs/365_DELIVERY_BOARD.md",
    "docs/365_COMPLETION_CHECKLIST.md",
    "docs/CUSTOMER_360_BUILD.md",
    "docs/365_SEVEN_DAY_COMPLETION_PLAN.md",
    "docs/365_RELEASE_ACCEPTANCE_LEDGER.md"
  ],
  "pairs": [
    {
      "id": "HR composition",
      "parent": "e9d796bb5ecaf90a2ff31ff1ccefe874fd13072a",
      "child": "c12e0dbc5710d262eab4a0ab43aa38b1b8298fc5",
      "parentCurrent": "**A14 operational masthead is a LOCAL implementation, not published.**",
      "childCurrent": "**A11 HR workflows are locally connected, not published or fully accepted.**",
      "childHistory": "**Prior A14 operational masthead, LOCAL and not published.**"
    },
    {
      "id": "Leave requests",
      "parent": "c12e0dbc5710d262eab4a0ab43aa38b1b8298fc5",
      "child": "a7710744f677150d7f91fbf2c5bc77df7ffae861",
      "parentCurrent": "**A11 HR workflows are locally connected, not published or fully accepted.**",
      "childCurrent": "**A11 leave-request client privacy is locally implemented; release remains open.**",
      "childHistory": "**A11 HR workflows are locally connected, not published or fully accepted.**"
    },
    {
      "id": "Balances/certificates",
      "parent": "a7710744f677150d7f91fbf2c5bc77df7ffae861",
      "child": "b9af4542e58b98da4a7b4f0034afa405a3fde117",
      "parentCurrent": "**A11 leave-request client privacy is locally implemented; release remains open.**",
      "childCurrent": "**A11 HR balances/certificates client privacy is locally implemented; release remains open.**",
      "childHistory": "**A11 leave-request client privacy is locally implemented; release remains open.**"
    }
  ]
}
```

```js
async function(){
 const prettier=require("prettier"),markdown=require("prettier/plugins/markdown"),crypto=require("crypto");
 if(prettier.version!=="3.8.2")throw Error("Unreviewed formatter version");
 const options={parser:"markdown",printWidth:100,proseWrap:"always",embeddedLanguageFormatting:"off",endOfLine:"lf",requirePragma:false,insertPragma:false};
 const lf=s=>s.replace(/\r\n/g,"\n");
 const hash=s=>crypto.createHash("sha256").update(s).digest("hex");
 const clean=node=>{
  if(Array.isArray(node)){
   const out=[],isPlainText=value=>value!==null&&typeof value==="object"&&!Array.isArray(value)&&value.type==="text"&&typeof value.value==="string"&&JSON.stringify(Object.keys(value).sort())===JSON.stringify(["type","value"]);
   for(const value of node.map(clean)){
    const previous=out.at(-1);
    if(isPlainText(previous)&&isPlainText(value))previous.value=(previous.value+value.value).replace(/[ \t\r\n]+/g," ");
    else out.push(value);
   }return out;
  }
  if(node&&typeof node==="object"){
   const out={};for(const key of Object.keys(node).sort()){
    if(key==="position")continue;
    out[key]=node.type==="text"&&key==="value"?node[key].replace(/[ \t\r\n]+/g," "):clean(node[key]);
   }return out;
  }return node;
 };
 const signature=async text=>{
  text=lf(text);
  if(Buffer.byteLength(text)>16*1024*1024)throw Error("Source exceeds retained 16MiB bound");
  const formatted=await prettier.format(text,options);
  const tree=JSON.stringify(clean(await markdown.parsers.markdown.parse(text,options)));
  const numbers=JSON.stringify(text.match(/[0-9]+/g)||[]);
  return {formatted,tree,numbers,sourceHash:hash(text),sourceBytes:Buffer.byteLength(text)};
 };
 const compare=async(a,b)=>{
  const x=await signature(a),y=await signature(b);
  return {equal:x.formatted===y.formatted&&x.tree===y.tree&&x.numbers===y.numbers,formatterEqual:x.formatted===y.formatted,treeEqual:x.tree===y.tree,numbersEqual:x.numbers===y.numbers,left:{sourceHash:x.sourceHash,sourceBytes:x.sourceBytes,normalizedHash:hash(x.formatted),treeHash:hash(x.tree),numbersHash:hash(x.numbers)},right:{sourceHash:y.sourceHash,sourceBytes:y.sourceBytes,normalizedHash:hash(y.formatted),treeHash:hash(y.tree),numbersHash:hash(y.numbers)}};
 };
 const at=(text,marker)=>{
  const index=text.indexOf(marker);
  if(index<0||text.indexOf(marker,index+marker.length)>=0||(index>0&&text[index-1]!=="\n")||(index+marker.length<text.length&&text[index+marker.length]!=="\n"))throw Error("Missing, duplicate or non-line marker");
  return index;
 };
 const extract=(parent,child,spec)=>{
  parent=lf(parent);child=lf(child);
  const p=at(parent,spec.parentCurrent),n=at(child,spec.childCurrent),h=at(child,spec.childHistory);
  if(h<=n)throw Error("Historical marker is not after new checkpoint");
  if(parent.slice(0,p)!==child.slice(0,n))throw Error("Preamble changed");
  const left=parent.slice(p),rawRight=child.slice(h);
  const right=spec.childHistory===spec.parentCurrent?rawRight:spec.parentCurrent+rawRight.slice(spec.childHistory.length);
  return {left,right,parentOffset:p,childNewOffset:n,childHistoryOffset:h,headingReversal:spec.childHistory!==spec.parentCurrent};
 };
 return {options,hash,compare,extract};
}
```

### Fifteen retained suffix witnesses

The hash below is equal on both extracted LF suffixes after the permitted first heading reversal;
all three independent comparisons also passed.

| Transition            | Document                              | LF suffix bytes | Equal suffix SHA256                                                |
| --------------------- | ------------------------------------- | --------------: | ------------------------------------------------------------------ |
| HR composition        | docs/365_DELIVERY_BOARD.md            |          254095 | `97968d54a81a931a8c67feda64a0c665e5dfcc526f742e39da738587777742ee` |
| HR composition        | docs/365_COMPLETION_CHECKLIST.md      |          469625 | `be9e9aebf5e5ec1dc7e1729dfde5fff7dd0b314103e0b27f68e418a2ce8ef153` |
| HR composition        | docs/CUSTOMER_360_BUILD.md            |          299438 | `abe3558e3d055b3f7b14cbadeac2a999dd04526afa79ed9351a37d66828c2630` |
| HR composition        | docs/365_SEVEN_DAY_COMPLETION_PLAN.md |          216559 | `9710b3f3a8bc8dfe7742016a639f311d391da2272d84929f25e55e78f108f913` |
| HR composition        | docs/365_RELEASE_ACCEPTANCE_LEDGER.md |          306185 | `1ac4fafe4965ab70ea519ae10630b7273d63e170fcf60ad0ba6b9f8dcac6ee74` |
| Leave requests        | docs/365_DELIVERY_BOARD.md            |          261699 | `7151e73fa1b42e3b43bae504ea2088bd4b20be891ec72b7987bfdcc7ddb9c822` |
| Leave requests        | docs/365_COMPLETION_CHECKLIST.md      |          477229 | `12ab102270d7faf06627f297f81cf362a6d1b448cc6ab0714fc11c335ce7975b` |
| Leave requests        | docs/CUSTOMER_360_BUILD.md            |          307042 | `64465d4a5b163c4e0a52b25e3a3cdea544644c64754b9d18e7ad3c84a7569c6a` |
| Leave requests        | docs/365_SEVEN_DAY_COMPLETION_PLAN.md |          224163 | `9845ac82c7bc8a4f6cef4145423c9b7b39e609c03cccb4436f55252404664e32` |
| Leave requests        | docs/365_RELEASE_ACCEPTANCE_LEDGER.md |          313789 | `b644ed0be105244246312d4af3aafba0715a97b9da7cc38936a57fbf7349c43b` |
| Balances/certificates | docs/365_DELIVERY_BOARD.md            |          265472 | `468faf986481b5f1779ac557b823b91b2cad9180d43381ae0755732d00f4d4e2` |
| Balances/certificates | docs/365_COMPLETION_CHECKLIST.md      |          481002 | `e1e8239dbb8460a0ca45433d0ebb6c696cd143688237d56402ebf1fbfc06b6eb` |
| Balances/certificates | docs/CUSTOMER_360_BUILD.md            |          310815 | `383f502972e9644a9ed3a24847b260a74278d27c46e4b351d91fdcd975fac324` |
| Balances/certificates | docs/365_SEVEN_DAY_COMPLETION_PLAN.md |          227936 | `c323c1999684bb9b9f64a4653c331c57db60c34c376b660fd1b63d236db39119` |
| Balances/certificates | docs/365_RELEASE_ACCEPTANCE_LEDGER.md |          317562 | `605d759b94949e326f7c5d5f053344796aa5832b32f2b9861e88a84818ece691` |

**Fully closed remains0/16; A11 PARTIAL.** No push/cancellation/deployment or restored CodeReview
access. Published577c unit117292126712 terminal UNKNOWN and all
publication/native/privacy/browser/device/owner gates remain. The existing follow-up retains its
cadence and A01–A16 focus.22Oct2026 21:00Manila remains at risk, not a supported forecast. Continue
safe independent A11 work; do not repeat completed application privacy cohorts or unchanged history
checks.

Preparation order: board read first; OpenAI Docs skill/local metadata inspection preceded official
search, so no full docs-first claim. Actual official OpenAI fetch succeeded before the automation
snapshot. Relevant memory lookup had only unrelated Unity hits; AGENTS inventory had no hits.

A new evidence-fragment capture parsed an empty still-running formatter response
before exit and failed before any patch. One metadata diagnosis identified original
session78961; ONE completion-aware continuation fully awaited that same process,
actual0/06c512, then parsed the complete result. No formatter rerun or file change
preceded completion. This new capture alternative is CONSUMED; recurrence stops
that affected action, not a new budget for older stopped readers.

The prior HR implementation evidence below is retained as historical evidence.

Recorded18 October2026, Asia/Manila. LOCAL candidate on
`completion/365-seven-day-integration`, parent
`e9d796bb5ecaf90a2ff31ff1ccefe874fd13072a`.
Subject: `Connect the existing HR workflows at their catalogue destination`.
Same [draft PR68](https://github.com/Hunting-Fishing/motorsales365/pull/68).
Fresh initial clean Git/canonical remote/artifacts retain remote577c4610/
main70ab892a/no attached worktrees. Recorded non-main base remains unreconciled;
no fresh PR-base/CI-log acceptance. NOT published/integrated/main ready/deployed.
No push/cancellation/deployment/stopped diagnostic.

## Original requirement and scope

A11 remains exactly: "Feature Open links include absent route targets."
The original hr-leave object at features-catalog468–485 still points to
/workspace/hr and promises certificates, requests, balance tracking, approval
decrement and expiry alerts. No ID, target, copy, status, count or feature disabled.
This slice implements that actual entry with the existing three workflow screens;
it does not declare the promises or original item fully accepted.
Earlier six literal target fixes remain historical. Eight other absent vectors
remain: compare-listings /compare; safe-meet-spots /safe-meet;
tech-calendar /workspace/schedule; ai-doc-check /lto-check;
sms-email-notify /dashboard/settings; role-based-access /workspace/staff;
campaigns /workspace/marketing; referral-dashboard /promoter/dashboard.
No generic landing, partial-leaf alias, renamed issue or smaller substitute.

## Intentional source changes and retained boundaries

- New workspace.hr route is registered under existing pathless Auth/Workspace.
  Existing parent guards/ssr behavior remain, not new native/fresh-session authority.
- One SiteLayout wraps installed Radix Tabs. Requests are selected initially.
  Actual LeaveRequestsContent, LeaveBalancesContent and CertificatesContent mount
  in their selected panels. These include the existing forms/history/approval,
  balance/type controls and certificate/type/expiry views, not navigation cards.
- Three standalone route components now wrap their extracted content in SiteLayout.
  Whole-file LF reconstruction reverses ONLY wrappers/extraction to match parent.
  All original query keys/projections/calls, payloads, mutations, numeric/date
  conversions, canApprove/self-review logic and callbacks remain unchanged.
- Existing useAuth context loading/sign-out/blank-ID states do not mount workflows.
  Account-keyed workspace retirement resets observed tab/form state, including
  account changes. It is NOT private-read/callback/transport or native authority.
- Installed generator adds22 HR import/route/type/registration lines and4 empty
  Start-footer lines. Exact nonblank footer/all other generated LF content retained
  after removing only these additions. No third generator/further formatter trial.
- Catalogue, Auth/Workspace parents, DB adapter, Tabs, realtime helper and retained
  SQL remain whole-parent LF-identical. Audit is metadata-only, not content read.

## Exact local verification

FIRST focused24/24 onefile17.11s/tests11.47s, actual0/zero fail-skip-cancel.
24=9plain+15parameterized:8 core (including3 standalone/read-vector cases),
4 inactive,3 pending-to-ready,3 tab drafts,3 observed account A-B-A,2 loading/
sign-out drafts and1 remount. Actual hub/all3 contents/standalone wrappers and
installed Tabs/Dialog/Select/QueryClient; Auth/router/layout/DB/realtime/toast
are synthetic. Exact read vectors/keys, active-only workflow, panels/history/
approver affordances, one chrome and observed local draft resets covered.
Every case enforces zero insert/update/delete/toast. No writer activated.
Fixture stale/gcInfinity deliberately retains caches, NOT private-read acceptance;
mock realtime cleanup is not actual channel/transport proof. Synthetic Enter/
captured tab behind modal is not keyboard/focus/AT/browser/device verification.
FIRST separate parsed-YAML1/1 actual0 in141.0508ms/sub5.22 BEFORE runtime,
not combined25. New unconditional2min/maxWorkers1 follows Operational masthead;
CI/guard outside4/47 lines equal parent, all6jobs/budgets/quarantine/native/manual/
realOCR/noDocker retained. FIRST same-rule six-file changed-line lint actual0:
8/8/8/70/758/47 lines; ALL new route/test lines required/no zero fallback,
0 changed errors/warnings/fatal.349 errors+52 warnings OUTSIDE remain,
not whole-file lint/format clean or parent attribution. Generated route excluded
by the existing lint policy, not a new ignore. FIRST normal full TypeScript actual0/
no diagnostics; original83509 fully awaited. Heavy checks serialized through
ACTUAL exits. No executable source/test behavior edits after24;
no runtime/lint/type/SQL alternative consumed.

No unchanged earlier A11-nine/A14-thirtynine or other historical cohorts rerun.
Normal deadlines/assertions/quarantine retained. New mandatory unconditional
two-minute/maxWorkers1 HR step follows Operational masthead in existing unit job.
Six jobs/unit-native25/OCR15/native-manual/realOCR/noDocker retained.
CI outside only4 workflow/47 guard additions is whole-parent LF-identical.
No own-head Linux/full-head headroom/build/API/native/device/live inference.

## Inherited functional and security gates still OPEN

The combined destination is meaningful navigation/workflow integration, NOT a
complete HR substitute. Existing keys omit account, readers consume no signal and
late mutation callbacks are not lifetime-fenced. Keyed remount can still adopt
old unscoped QueryClient data; no cache/privacy isolation acceptance is claimed.
Selected existing readers also normalize absent data or ignore errors; no new
backend healthy-empty contract is accepted.

Leave-request review still updates the request first, then separately reads and
updates balance; balance-update result is ignored. No atomic/exactly-once decrement,
affected-row, concurrent-review or unknown-outcome recovery proof. No writer runs.
Certificate expiry alerts here are render-time counters/badges, not durable
notification delivery. No adapter activation or real notification.

Retained source evidence, NOT current hosted correspondence:

- 20260714041231_2a64059b-ef9b-4388-b34d-dcae0ab40cd2.sql1–38:
  nullable shop_id; authenticated CRUD and USING/CHECK(true) request policy;
  only attached trigger stamps updated_at, not approval/decrement transaction.
- 20260713062739_e0144043-a7a4-43b7-8fc6-050ea0304634.sql514–528:
  balance NUMERIC(10,2), year and employee/type/year uniqueness.
- 20260713063318_90b3f5d4-5173-4f8a-b355-7634671276fe.sql600–629:
  certificates/types, expiry/status/document fields and NOT NULL staff/issue date.
- 20260713070436_a4f482f9-5657-4142-88e7-047bd0e90a42.sql10–12:
  profile FKs wrapped in exception/notice skip blocks, not proof actually applied.
- 20260714040242_e2995194-583b-4ca7-9f5e-a8456e9af42f.sql3–20/28–46:
  authenticated CRUD and conditional blanket policies for selected HR tables.
  Only the leave-request migration was read completely (1–38); the other four
  migrations received selected-span semantic review, not whole-migration acceptance.
  Whole hashes below are custody only. Current client technician IDs/nullable form
  fields are not proved compatible with native certificate/profile constraints.
  No policy/grant/schema/SQL adoption, native role/tenant/privacy acceptance or
  invented A12 matrix. These gaps block release and appropriate original acceptance.

## Fail-fast custody and historical stops

Preparation custody: root selected-source cap refused leave14071>14000 before
printing it; ONE diagnosed bounded four-chunk alternative completed/CONSUMED.
Known raw Windows vite.config.\* lookup recurred and stays STOPPED; old alternative
already consumed, no corrected lookup/new budget. Guessed Auth-file absence used
ONE observed filename-inventory alternative to actual \_authenticated/route.tsx.
Generator first omitted retained Start footer; ONE installed-source diagnosis and
exact-parent-footer configuration alternative restored original footer tokens,
with4 generated blank lines/CONSUMED; no third generator/formatter attempt.
Root extraction comparison first removed the newly inserted wrapper closing;
ONE diagnosed order-only comparison alternative passed/CONSUMED. Independent
generated-source comparison first concatenated tuple counts into fragments;
ONE named-object representation alternative passed/CONSUMED, no source change.
Test-author aggregate reader clipped10468>10000 tokens; ONE separate remaining
source read completed/CONSUMED. Mechanical221/239/216 CRLF-to-LF normalization
preserved whole normalized sources before runtime. Recurrences stop affected
actions; no older stop resumed or new owner help/material delay from preparations.
New documentation custody first differed at the formatter-escaped literal glob;
ONE comparison-only Markdown-escape normalization alternative/CONSUMED.
Alternative also failed at the central-history guard (actual1); affected custody
comparison STOPPED. No third comparison/reassignment/fallback/new budget.
New whole-history/record/pin/owned-file compound acceptance is PARTIAL because
the guard stopped before later checks; earlier independent source/CI/test reviews
remain clear, not takeover/closure. Resume only a reviewed genuinely changed
comparison configuration or explicit owner direction. Needed help: authorize that
bounded configuration review; no source/test change requested. Schedule impact:
new integrated history acceptance remains open; no publication/promotion.
ONE reviewed documentation correction distinguishes that full leave-request read
from the other four selected-span migration reviews; no source/test change.

Runtime/lint/type/SQL alternatives: NONE consumed.
Old bulk/audit/aggregate/ledger-tail/whole-candidate PARTIAL reviews stay unclosed.
Whole compiled-output STOP/failed alternative stays OPEN; LF custody is not that
proof. MyRequests FIRST71/72 plus failed isolated alternative stays STOPPED.
Published577c unit117292126712 terminal UNKNOWN: NO PUSH/cancel/elapsed inference/
unchanged CodeReview/status/log/CLI/dashboard/connector fallback.
All Auth-source/manual-label/final-pin/hosting/recovery/A12 policy/reader stops
and consumed alternatives persist. No repeated unchanged owner asks/notices.
Unknown money/stock/Storage outcomes need DURABLE reconciliation before retry.

## Item state and next dependency

Fully closed0/16. A11 PARTIAL: actual HR destination locally connected/tested/
source-reviewed; exact-candidate integration, real role/tenant/privacy, browser/
representative-device and item-appropriate owner/release/live acceptance unaccepted.
Next safe A11 work is scoped HR read/callback isolation with existing writers
preserved, then approved native/policy/integration acceptance and remaining eight
actual destinations. No routine repeat of completed local checks.
Original16 meanings/fix order/all history retained. Broader18+N1–N3 only concrete
dependencies; no all-of-365 completion.22Oct2026 21:00Manila target is at risk,
not a supported full-scope forecast. Same chat/cadence/automation; disable only16/16.

No hosted/Auth/role/permission/SQL/schema/grant/migration/dependency/Storage/Buddy/
366/private customer/notification/financial/stock action. Local generated route
registration/extracted component files are intentional; writer bodies unchanged.
[Completion record](../365_A01_A16_COMPLETION_RECORD.md) and
[delivery board](../365_DELIVERY_BOARD.md).

## Whole LF custody pins

| File                                                                          | Whole normalized size | SHA256                                                             | Scope                      |
| ----------------------------------------------------------------------------- | --------------------- | ------------------------------------------------------------------ | -------------------------- |
| `src/routes/_authenticated/workspace.hr.tsx`                                  | 2418 LF bytes         | `db9a780ac2b19ec67285574ea609286ba6a4a72b19072e039822d85845db3aa1` | changed/new                |
| `src/routes/_authenticated/workspace.leave.tsx`                               | 13406 LF bytes        | `eb9ca0705e955d2548f57a425e6623e88d3f4917facab6786f84a01adcf9d6ab` | changed/new                |
| `src/routes/_authenticated/workspace.leave-requests.tsx`                      | 12391 LF bytes        | `4b3fc31a6a919e26ac4a39dea67f8177006c66d7f8302a68a138ad17562b4086` | changed/new                |
| `src/routes/_authenticated/workspace.certificates.tsx`                        | 13215 LF bytes        | `1b955ae073a9c45bd77a926a26de80c375704cbd90872f46c3d93f1887ab130a` | changed/new                |
| `src/routeTree.gen.ts`                                                        | 366713 LF bytes       | `472102e57f722b1d14a6d79ba5b18e8c3ce47b428d315bd1fad26eeae191bc37` | changed/new                |
| `.github/workflows/ci.yml`                                                    | 39356 LF bytes        | `d3b82ceab3877a00cd1318a19188f54bd21cab3c783e2cb45e13b132e97e268e` | changed/new                |
| `scripts/ci/native-commerce-ci.test.mjs`                                      | 84401 LF bytes        | `cb828f2d8a72c9ec8111e03705b215cccddc952f6c0e65389d2e8213f4d5042c` | changed/new                |
| `src/data/features-catalog.ts`                                                | 88051 LF bytes        | `af2da3cd77c57ffd2b695053cd4acc3af757582f509a91dc589d518696d247be` | retained whole LF identity |
| `src/routes/_authenticated/route.tsx`                                         | 4213 LF bytes         | `535ab4c6cb0d043f692a930c5d47c7406d996e3892b304a71f8e00232b7012ca` | retained whole LF identity |
| `src/routes/_authenticated/workspace.tsx`                                     | 262 LF bytes          | `9819ff75e5a46f334d006d8bd8d3401bf5aa2fd9c39f35a77804a697e6545458` | retained whole LF identity |
| `src/lib/shop-manager/db.ts`                                                  | 763 LF bytes          | `3ca5aa5a40b5393aa9cbe8c1a16ea7a1cf265ac19d3c5590e78b005d72ac41df` | retained whole LF identity |
| `src/components/ui/tabs.tsx`                                                  | 1891 LF bytes         | `0c0d6eccf3298cd2f356d47dc14efed4885ef9f8616bb10e1e95e9181e6a2fb8` | retained whole LF identity |
| `src/hooks/use-shop-realtime.ts`                                              | 1780 LF bytes         | `0427786046ecbb9c1926790147f538b6353b465b4a586fe6f4b2006a74ff883c` | retained whole LF identity |
| `docs/evidence/UI_AUDIT_2026_10_18.md`                                        | 21477 LF bytes        | `12a728f6c2f6695f62e42def914f2aded93ee03ef2a26505dab5fe9cfbe6c3c8` | retained whole LF identity |
| `supabase/migrations/20260713062739_e0144043-a7a4-43b7-8fc6-050ea0304634.sql` | 37833 LF bytes        | `2d70f03ea5b89882d5f0c9288f621d2b376e30a071d0bd8ac1746c4dc6dd5848` | retained whole LF identity |
| `supabase/migrations/20260713063318_90b3f5d4-5173-4f8a-b355-7634671276fe.sql` | 37708 LF bytes        | `f958d20e3b1ce5472cf292288f4710aab0ea858e5fd4f701bd0680cc0b039e71` | retained whole LF identity |
| `supabase/migrations/20260713070436_a4f482f9-5657-4142-88e7-047bd0e90a42.sql` | 25923 LF bytes        | `b06be51908df335850c5132d8d5403d1918164bb2faded5195867e21b0a41a68` | retained whole LF identity |
| `supabase/migrations/20260714040242_e2995194-583b-4ca7-9f5e-a8456e9af42f.sql` | 5864 LF bytes         | `ac5c2febc12a0cf5fed7dfdca9e319f20eb35d7bd10f583f46baf3a9e3b8e13c` | retained whole LF identity |
| `supabase/migrations/20260714041231_2a64059b-ef9b-4388-b34d-dcae0ab40cd2.sql` | 1536 LF bytes         | `1870b7d36a801e2861fe1bd0bd86988ceb5bf98ace77e8706c8f798c66671ee4` | retained whole LF identity |
| `src/routes/_authenticated/workspace.hr.integration.test.tsx`                 | 26577 LF bytes        | `ae33dc25b62f11f2b24b4d63d913030a61606540fea00a22dc56a8797be875a6` | changed/new                |
