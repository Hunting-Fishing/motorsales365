# A14 operational masthead layout

Recorded18 October2026, Asia/Manila. Parent `26f6f52b3b6554cea6f4e98e476979fe2ac86f93`.
Subject `Keep operational pages focused with compact masthead layout`.
Same completion/365-seven-day-integration and [draft PR68](https://github.com/Hunting-Fishing/motorsales365/pull/68).
LOCAL implementation/test/review only, not published/integrated/browser/device/
owner/release/live accepted. **Fully closed0/16.**

Original A14 requirement remains verbatim:

> Full-width masthead consumes operational first screen.

The [sixteen-row completion record](../365_A01_A16_COMPLETION_RECORD.md) preserves
all original requirements and the other fifteen rows. The original audit's593px
banner and heading752px at1440x1000 are historical, not current-device proof.
No audit content read/change/reassignment or old stopped review is resumed here.

## Source basis and bounded scope

Root completely read actual SiteLayout125-line parent before editing. It renders
PaymentTestModeBanner, unconditional full-width image+home/eight tile hotspots,
then sticky SiteHeader and main. The h-auto/w-full/object-contain image uses its
natural aspect ratio. Hotspot percentage positions depend on that full image:
cropping only the image would misalign links.

Independent source-family inspection establishes Dashboard, Workspace and Admin
as operational shells. Dashboard route ID /dashboard, pathless Auth workspace
ID /\_authenticated/workspace and its index map to pathname /workspace; Admin
route /admin wraps its access/MFA/console states with the same SiteLayout.
Source inventory found68 Dashboard,50 Workspace and77 Admin declared full paths.
These are static path-family observations, not runtime tests of every caller,
exhaustive operational classification, effective permissions or device coverage.
The compact existing Header already provides branding/navigation; it is not
rewritten, replaced or newly accepted. Public branding/shortcuts stay available.

## Exact implementation boundary

The new9-line pure isOperationalLayoutPath helper recognizes only exact
/dashboard, /workspace, /admin or a root followed by /. No startsWith collision
such as /dashboardx, /workspaces or /administrator is included. Case-sensitive
literal pathname matching is deliberate; there is no URL decode/case folding/
Auth/role/policy inference. useRouterState already supplies pathname; no new hook
or caller prop/route rewrite is added. Every other path retains public default.

One import and one conditional wrap the WHOLE marketing image+all9links in its
existing JSX sibling slot. They are omitted, not image-cropped or CSS-hidden, for
these operational families. Underlying browsing/business workflows are not
disabled or redirected. Public image attributes/alt/classes/eager loading,
hotspot data/to/params/labels/titles/percentage styles/map callbacks remain exact.

Whole SiteLayout LF equals parent after reversing only the new import and
conditional wrapper plus common two-space banner indentation. The original
1589LF-byte banner block is retained. Payment-test banner/sticky Header/main
reference/children/rootsafe-area classes/footer/cookies/help/mobile/listener are
unchanged. The existing cleanBg startsWith(/workspace) behavior, including its
/workspaces collision, remains separate and unchanged; no unrelated background
policy repair. The complete path/hash scroll effect remains exact, including
initial/same-path/hash-jump suppression, main position minus4 clamped at0 and
fallback when ref is absent. Fallback is source-preserved, not runtime asserted.
Seven chrome files are whole-parent LF-identical; they are not current-head
re-executed privacy/Auth/role acceptance.

The existing JSX slot is important: removing the banner must not restructure
or key the shared header/private listeners into fresh instances. New synthetic
tests exercise observed instance retention, not queued React intent, real
subscriptions, native sessions or all lifecycle behavior. This source LF custody
is not the separately STOPPED compiled-output/static-markup comparison.

## Exact verification

FIRST focused runtime39/39 in1file2.10s/tests314ms, actualexit0,
zero failures/skips/cancellations.39=37parameterized+2plain:

- 20 pure pathname vectors:9operational exact/trailing/deep paths and11public/
  collision/case/empty boundaries.
- 8 public DOM vectors retain image plus exact9home/category/business link props,
  to/params/href, accessible labels/titles and percentage geometry/style contracts.
- 9 operational DOM vectors omit the whole image+allhotspots/wrapper, retaining
  main/children, sticky header and seven chrome boundaries with original bg policy.
- 1 observed public→Dashboard→Workspace→Admin→public transition preserves committed
  state/effect/DOM instances of all seven chrome sentinels plus a main child.
- 1 deterministic scroll case retains initial/same-path/hash-only/new-path behavior
  and max(0,mainTop+scrollY-4), including lower-bound clamp.

Actual helper/SiteLayout execute. Router useRouterState/Link and all seven chrome
modules are synthetic. Stateful boundary sentinels are not real Header/Auth/
notification/private-read functionality. The banner asset import and image DOM
props are checked, not actual asset loading. Geometry/scrollY/spies are synthetic
and restored; no viewport resize, screenshot, pixel/first-screen measurement,
real browser/device, native authority, access-control, Auth/provider/API/private
page or owner acceptance. Default test deadlines unchanged, no fake timers.
The source-preserved no-main-ref fallback and actual browser scroll are not
runtime-proved. No executable source/test behavior changes after39, and no old
unchanged A15/A13/A16/MyRequests or historical cohorts rerun.

FIRST selected parsed-YAML guard1/1 actual0 in110.553ms/sub5.7593 BEFORE runtime,
separate, not combined40 runtime acceptance. New unconditional2min/maxWorkers1
Operational masthead layout step follows Feature capability identity. Whole CI
outside4 lines and guard outside47 lines equals parent. All six jobs/existing
budgets/quarantine/native/manual/realOCR/noDocker retained. No own-head Linux/
full-head headroom/build/artifact/Preview/live acceptance follows.

FIRST four-file installed ESLint uses SAME config/rules/existing fatal-or-changed-
line policy. Actual0: source42/helper9/newtest366/guard47 changed lines included,
all new helper/test lines required, exact results/paths and no zero fallback.
Zero changed errors/warnings/fatal;8errors OUTSIDE remain. This is not whole-file
lint/format clean or parent attribution. FIRST normal full TypeScript actual0/no
diagnostics; original running process19380 fully awaited. Heavy validations
serialized through actual exits. No runtime/lint/type/SQL alternative consumed.

## Preparation failures, stops and review custody

Root auxiliary selected dashboard-reader command builder repeated known nested
V8 SyntaxError before nested exec or file edits. Its previous representation
alternative was already consumed: affected reader STOPPED, no corrected reread,
fallback/reassignment/new budget. Independent family review was already assigned
before that failure and is not a takeover or closure. Root's complete actual
SiteLayout read remains distinct.

A NEW selected JSX formatter guard refused before patch: raw CRLF source did
not match LF-only markers. ONE diagnostic actual0 observed both marker counts0
and repo printWidth100; first nested stderr was not retained in outer output, so
no exact first error-text claim is made. ONE LF-normalized selected-fragment
alternative completed and is CONSUMED. Mechanical129CRLF→LF retained whole
normalized source. The generated fragment contained one unwanted leading JSX
whitespace expression; ONE observed exact-line PRETRIAL source correction removed
it before runtime, CONSUMED. No further formatter attempt or failed-runtime repair.

Independent NEW source-custody comparison initially refused an unanchored close
marker also matching the deeper map callback closing. ONE diagnosis selected the
observed final wrapper line; ONE newline+exact-indent alternative completed actual0/
CONSUMED. No source/test edit or accepted initial comparison; this is not the old
compiled-output proof. Recurrences stop affected actions, not new budgets.
No new owner help/schedule impact from these bounded preparations; all older
stops/alternatives and no-repeat-unchanged notices remain in force.

Complete new production/helper,39-case assertions and CI source reviews are
independently clear. New documentation deltas/record and root whole-history/
pin/link/owned-file checks are bounded custody, not older PARTIAL acceptance.
Board read FIRST; other four current prefixes+preambles read separately/complete
under strict markers/full actual metadata. AGENTS inventory nohits; unrelated
memory registry matches unused. OpenAI Docs actual official fetch preceded
automation snapshot. Sites skill's local-only path retained the existing checkout
and public branding; no Site registration/manifest/provisioning/publication.
No new SDK, hosted request, stopped changelog or diagnostic route used.

Prior whole-compiled-output STOP/failed alternative remains OPEN with no third
comparison/markup attempt.05069bulk/eae635auditDIFF/twoA07reader/aggregate/oldledger/
whole-candidate PARTIAL reviews remain unclosed. Audit untouched/not content-read/
reassigned; its LF pin is metadata only. Published577c unit117292126712 terminal
UNKNOWN: NO PUSH/cancel/elapsed inference/unchanged CodeReview/status/log/CLI/
dashboard/connector fallback. MyRequests FIRST71/72 plus failed isolated
alternative, native/manual label/final pin, Auth-source, hosting/recovery,A12policy
and all older stops persist. This heartbeat is not new access/direction.

## Acceptance and next dependency

A14 source is locally implemented/tested/reviewed, not published/integrated,
independently real-role/privacy/browser/device verified, owner/release accepted,
main ready or deployed/live verified. Original desktop and representative phone/
tablet first-screen layout/owner acceptance remain, under shared security/
publication gates. No viewport/mock/local pass counts as fully closed.
Fully closed0/16; all original requirements/other fifteen rows/fix order retained.

Next independent A11: reconcile remaining source-absent destinations against
actual workflow definitions before any target repair; no guessed alias/generic
landing substitute or unapproved A12module/role policy. Broader18+N1–N3 remain
project scope, scheduled only for concrete A01–A16 dependencies.22October2026
21:00Manila remains a target at risk, not a verified forecast or smaller MVP.

No Auth/server/role/permission/writer/SQL/schema/grant/migration/generated/
dependency/Storage/hosted/Buddy/366 or real private/customer/notification/money/
stock mutation. Unknown money/stock/Storage outcomes require DURABLE reconciliation.
Same chat/cadence/existing automation; disable only genuine16/16.

## LF metadata pins

Five changed and eight retained whole LF files. Retained identity is custody,
not current runtime/content/authority acceptance; audit pin is metadata only.

| File                                                     | Size           | SHA256                                                           |
| -------------------------------------------------------- | -------------- | ---------------------------------------------------------------- |
| src/components/site-layout.tsx                           | 5550 LF bytes  | 2e3a6403bfcd5f417c83b065fd12f1c84d3b84e04eeb3ed7721ce5641033f670 |
| src/lib/operational-layout.ts                            | 409 LF bytes   | dff4faf45cd6573e7af189cd1021dd6fcd3975b6c6b49e5c07736095d2e7fc62 |
| src/components/site-layout.operational-masthead.test.tsx | 11980 LF bytes | c18952924e7c5c7dc11c0af843dd11cafbff5638f778d0eb1ba3afcb7117abc3 |
| .github/workflows/ci.yml                                 | 39153 LF bytes | 4716c2732d4235869744dee701a4e5a42f2d1fe1150b92d65514a3205ac74335 |
| scripts/ci/native-commerce-ci.test.mjs                   | 82492 LF bytes | f7606f1b191d579aaf7695f2ceff60920e482295a880fc5861989bb2830010e5 |
| src/components/site-header.tsx                           | 56105 LF bytes | 11a7507c086c7387efb6c747d971bc42d864d25ac07fe50d963fab882fe600a0 |
| src/components/site-footer.tsx                           | 7217 LF bytes  | 1dfa421a70e2b2c77ba6fdfe8c4e50b6ba777a6186aca32256fadfcbe9b108b9 |
| src/components/cookie-banner.tsx                         | 2391 LF bytes  | 759f750ca5a002587d5dceb350a598abf1675bd3129b2a7a5e9a621859089e54 |
| src/components/PaymentTestModeBanner.tsx                 | 512 LF bytes   | 56b6c71f07eebe5062a1386f099aab479b304fc44bb12d5e48a88ea6f3af5bdd |
| src/components/mobile-tab-bar.tsx                        | 2921 LF bytes  | 76845700b1048eb3892dd6232ea18a9100e7bf9e5872fb87e301f87c6c346b60 |
| src/components/support/floating-help-widget.tsx          | 5253 LF bytes  | 22a59445187f60a983dbfdc790541171af6b260c065b0dc9ba25a7950bf3f6f9 |
| src/components/notifications-listener.tsx                | 6626 LF bytes  | d3ec943e5158451d715bb342f69e8f94c77b82f4d016fea953aa6689faed1cbf |
| docs/evidence/UI_AUDIT_2026_10_18.md                     | 21477 LF bytes | 12a728f6c2f6695f62e42def914f2aded93ee03ef2a26505dab5fe9cfbe6c3c8 |
