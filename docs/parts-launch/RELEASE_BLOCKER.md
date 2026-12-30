# Release hold: concurrent legacy-builder commits on main
Observed through GitHub only, 2026-12-30. Read this before the implementation/release checklist.

## What changed during the work
The starting main baseline was bf5928910df09a6158a6b9386b7bccd84190a5c9. A final GitHub comparison found main at 76f733d95789f65710b51a1fee057ef35c3ae3e2, four commits ahead of that baseline. The GitHub API attributes the commits to lovable-dev[bot] / gpt-engineer-app[bot]:

| Commit | UTC timestamp | Asia/Manila timestamp | Recorded subject |
|---|---|---|---|
| aaa746a19054d734a449f452c4c278959050155f | 2026-12-30 06:44:45 | 2026-12-30 14:44:45 | Update @lovable.dev/vite-tanstack-config to 2.28.0 |
| 177d6abf226c197850b66c1a1695b846416ef93c | 2026-12-30 07:00:45 | 2026-12-30 15:00:45 | Parts supplier-readiness pilot |
| 7e4fc4d11f7f8f355c18519ad4fdbdbb3adfbebe | 2026-12-30 07:01:27 | 2026-12-30 15:01:27 | Sync platform-managed environment file |
| 76f733d95789f65710b51a1fee057ef35c3ae3e2 | 2026-12-30 07:02:16 | 2026-12-30 15:02:16 | Fix shop redirect query selecting non-existent columns |

Source: https://api.github.com/repos/Hunting-Fishing/motorsales365/commits?sha=76f733d95789f65710b51a1fee057ef35c3ae3e2&per_page=4

These are not commits created by the current direct-GitHub implementation. No Lovable connector call was made during this execution. They may be delayed output from the earlier mistakenly issued build request, but GitHub alone does not establish the originating job. No claim is made that canceling a ChatGPT turn canceled that external job.

The current work is isolated on feature/parts-distributor-readiness. GitHub reports PR #81 as draft, unmerged and merge-conflicted. Do NOT merge, force-update main or deploy either implementation without reviewing the competing changes. The main-side changes include .env, dependency/lockfile, authentication storage and overlapping parts screens. The environment file was not reproduced in this packet and no secret values were inspected or exported.

## Required owner/access action
Inspect the installed GitHub App's repository permissions and remove access to motorsales365 or suspend/uninstall the legacy builder. Removing a ChatGPT connector is not verification that GitHub installation access has been revoked. GitHub's documented location for a personal account is Settings → Applications → Installed GitHub Apps → Configure. Also review Authorized GitHub Apps where applicable.

Official instructions: https://docs.github.com/en/apps/using-github-apps/reviewing-and-modifying-installed-github-apps

The current connector cannot administer GitHub App installations. No access revocation or repository protection change has been performed here. Consider branch protection that requires pull requests/review and disallows unreviewed bot writes.

## Reconciliation, without losing work
After app access is controlled, use the approved Antigravity/GitHub environment to inspect the four commits against the last authorized baseline and preserve an audit copy. Review environment/authentication/dependency changes separately; do not accept or discard them blindly. Resolve duplicate catalog/demo/import implementations intentionally rather than merge two parallel systems. Retain only one approved buyer journey and one authoritative importer/offer model.

The direct-GitHub commit 113d4108adf4e4f90ce14e286dac71df130b967c contains the new implementation and locally passing focused tests. Subsequent release-hold documentation changes do not certify the other main-side code. Re-run whole-app tests/build/browser checks after reconciliation. No new production inventory, checkout, supplier accounts or shipment routes were activated by this work.

## CI status
At the first post-commit check, GitHub had no workflow run for the implementation commit. Pull-request workflows do not run while merge conflicts exist (GitHub documentation: https://docs.github.com/en/actions/how-tos/troubleshoot-workflows). The focused-check workflow also supports pushes to this feature branch so its isolated logic checks can be evaluated independently. That workflow does not resolve the conflict or replace a full application build. Report observed run results only; do not assume CI passed.
