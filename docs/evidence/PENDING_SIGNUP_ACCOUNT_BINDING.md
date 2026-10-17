# Pending signup account binding: local client privacy guard

17 October 2026, Asia/Manila. Local implementation based on published
`577c4610befe9246c1ccca0b2c8bfaf6042e2f97`; implementation commit subject
`Bind pending signup details to the signed-in account`. Target remains the same
draft [PR68](https://github.com/Hunting-Fishing/motorsales365/pull/68), but this
slice is **LOCAL ONLY, not published, deployed or live verified**. Publication
must not cancel the published head's unit job whose completion is unknown.

## Named defect and bounded implementation

The existing `maybeApplyPendingSignup` in `src/hooks/use-auth.tsx` parsed a
leftover `signup.pending` form and queried/updated the current user's profile
without binding the form's email to that user's email. The modern
`applyPendingIfAny` in `src/lib/signup-pending.ts` refused some mismatches but
allowed absent or blank identities through. This is a client handoff privacy
defect, not evidence of a hosted exploit or an account/tenant authorization fix.

Both paths now call the shared `matchesPendingSignupEmail` **before** pending
profile reads, writes, payload conversion, transport or the modern in-flight
guard. The pure helper requires two non-empty trimmed, case-folded strings:

- An own data `email` is canonical whenever present. Empty, wrong-type,
  mismatching or accessor-valued canonical email cannot be rescued by an alias.
- An own data `personal_email` is allowed only when canonical `email` is absent,
  preserving the historical form shape. Inherited/accessor identities are not
  read; arrays and primitives are refused without coercion.
- Plus tags and dots remain literal. There is no provider-specific alias
  rewriting, email-format validation, server verification or role inference.

Mismatched, missing and malformed identities leave the original stash intact and
perform neither pending-profile path. Ordinary role/profile-name loading and the
independent existing welcome flow remain unchanged. Matching-account legacy
missing-field behavior, verification-before-clear and modern successful-ACK
clearing remain unchanged. No production storage is read or modified by tests.

The old hook and modern helper changes are only imports and the early identity
guard. Server function, Auth middleware, SDK, dependencies, schema/migrations,
roles/grants, refresh/retry policy, email adapters and all stock writers are
unchanged. Existing welcome-mail behavior is not newly activated or certified
production-safe by this test. No customer mail was sent.

## Evidence and CI

First actual focused trial:

`npx vitest run src/lib/signup-pending-identity.test.ts src/__tests__/auth-pending-signup-account-binding.test.tsx --maxWorkers=1`

**74/74 in two files, 37.46s**, exit0; transform211ms/setup4.29s/import6.23s/
tests111ms/environment25.63s. No failed runtime trial or runtime alternative.
An independent pre-execution review corrected a brittle final-clock timestamp
assertion to use an observed synthetic mail-acknowledgment witness.

The actual `AuthProvider` and modern `applyPendingIfAny` execute against synthetic
SDK/session/transport/mail and reserved `.invalid` addresses. Tests classify the
pending-specific reads separately from ordinary role/welcome reads. Negative
cases require byte-identical stash preservation and no pending read/update/server
call; positives hold the modern call so legacy missing-field updates and required
field verification must actually run before clearing. Direct modern tests cover
ACK timing, in-flight exclusion and one bounded synthetic transport refusal with
explicit later recovery. This is not durable financial/stock retry evidence.

The existing OCR runner receives one unconditional, never-quarantined two-minute
step for these two suites, with one worker after the manual memory gate and
before Chromium setup/real OCR. Six required jobs, unit/native25-minute and
OCR15-minute budgets, normal test timeouts, quarantine and real browser/native
coverage are retained. Changed parsed-YAML guard: **4/4 in107.6619ms**, exit0,
zero failures, skips or cancellations. This is offline wiring evidence, not a
Linux Actions run or browser/device acceptance.

Related `AuthProvider` recovery regressions were rerun because this hook changed,
not as an unchanged whole-Windows suite: overlapping refresh, refresh-failure
toast, explicit retry, stale refresh token and unexpected sign-out. **5/5 tests
in five files,25.22s**, exit0; transform338ms/setup379ms/import10.60s/tests9.72s/
environment3.85s. Full `npx tsc --noEmit -p tsconfig.json` exits0 with no
diagnostics. No timeout or quarantine changes.

First working-change ESLint identified9 changed-line errors, all CRLF-only in the
two existing consumers. ONE mechanical CRLF-to-LF correction preserved both exact
LF hashes below and all source/behavior. The same six-file, repository changed-line
policy then reports **0 blocking errors/0 changed warnings**,19 pre-existing
problems elsewhere ignored by the unchanged repository policy; all three new
files linted in full. This lint alternative is **consumed**: recurrence stops the
affected lint action pending new cause/configuration/direction, not another
guessed correction. No runtime/SQL test alternative was consumed. Source tests
and TypeScript are not repeated for the identical LF source. Independent full
14-file read-only review is clear; final format/diff and local commit checkpoint
remain separate from CI/publication acceptance.

The first final-documentation patch was rejected atomically by an exact-line
anchor mismatch; no file changed. ONE correction uses the observed current
wrapped lines. That documentation-edit alternative is consumed too; recurrence
stops that affected edit rather than further guessed replacement.

Final12-file Prettier check and `git diff --check` pass. The two legacy consumers
retain unrelated formatting/source; their changed lines satisfy the existing
lint policy and both tested LF hashes are unchanged. Local implementation and
its exact commit checkpoint do not count as published/head-CI/main/live evidence.

LF-normalized UTF-8 source pins (all source tests above run after formatting):

| File                                                         | LF bytes | SHA256                                                             |
| ------------------------------------------------------------ | -------: | ------------------------------------------------------------------ |
| `src/lib/signup-pending-identity.ts`                         |     1406 | `2d7775f93b1f86ff4432fc82e9fab4ec16f8c7cdafb48f9b6b87e72fbfb2d248` |
| `src/lib/signup-pending-identity.test.ts`                    |     7776 | `a0dc9999ce08af1d55803c11ca4b0a5c7fbf58afcc40b9a2f71bf3ae732d9a43` |
| `src/__tests__/auth-pending-signup-account-binding.test.tsx` |    18965 | `d4efe5c079bc766b9daafaad75e5faed4acb57b3025322efe100516fdac21df4` |
| `src/hooks/use-auth.tsx`                                     |    35676 | `86b0645b254c4d3ffb235a0c57dd7af0e49fdec3db09457674ac0c8278127065` |
| `src/lib/signup-pending.ts`                                  |     5743 | `783a6940ac99f5e2a0dad5c00505b8f4d121690d9613f473d3d698743fee9806` |
| `.github/workflows/ci.yml`                                   |    30971 | `97846056e8dc4377ad10023a839f153dc38fdc60b2321e2f8521abe87756e569` |
| `scripts/ci/native-commerce-ci.test.mjs`                     |    19478 | `58403147d6fff86bfb2d2044215a50b3ed9a6a135d7d3dcef262a14a10f3ff9a` |

Removing only the new legacy hook import and early guard reconstructs that file
exactly to published577c after LF normalization. The modern diff likewise only
replaces its weaker identity conditional and adds the shared import. Existing
profile-field behavior is deliberately not rewritten or presented as a server
authorization guarantee.

## Acceptance and next dependency

Owner-completed login is independently visible at the existing365 `/dashboard`
at20:58 Manila. Listings/test-business navigation and an Admin menu link do not
prove effective admin permission, dedicated QA identity, ordinary native pilot
membership or fresh server authority. No CRM/customer list was opened and no
profile/permission/Terms/Auth/stock/financial form was submitted in that check.
Do not repeat the completed login request or ask for credentials.

This guard cannot fence session changes after its initial client check, prove
original-human token custody, enforce server identity against a tampered caller,
or close native role/tenant/revocation/TTL/offboarding/API/private-Storage/full
recovery/device/owner gates. Those remain separate acceptance work. No workflow
ID, main-readiness or release/live gate is marked complete.

Code Review diagnostic STOP03:06UTC/11:06 Manila and its consumed alternative are
unchanged. Published577c unit117292126712 remains last observed running; elapsed
time is not completion evidence. No unchanged status/log call, CLI/dashboard
fallback, cancellation or push. Restore authenticated Code Review access or new
permitted evidence before exact-head acceptance/publication. Auth-upstream and
hosting stops persist. Independent native PG17 manual/mixed waits/CAS/COMMIT/
ROLLBACK/deletion/FK/full-graph proof remains the next stock source lane, not
completed by these client tests. All18+N1–N3/47 replay/12 historical/5 unapplied/
2 recorded/device/owner/main/live gates remain;22 October is at risk, not a
supported full-scope forecast. Migration/deployment impact: **none**.
