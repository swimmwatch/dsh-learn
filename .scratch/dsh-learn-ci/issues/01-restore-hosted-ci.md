# Restore hosted CI verification

**Issue:** [#170](https://github.com/swimmwatch/dsh-learn/issues/170)

**Status:** resolved

**Route:** [Small Task](../../../WORKFLOW.md#route-small-task)

**Blocked by:** none

## Acceptance criteria

- Confirm the repository is public and enable only the existing `check` workflow; read back `active` without dispatching old commits or changing other settings.
- Remove the temporary local substitute from the current workflow and command guide. Preserve the shared lock for required local group checks and the five existing hosted gates.
- Limit the initial corrections to the proven Linux branch-coverage misses, macOS test storage paths and Windows packed-library test resolution from run 52401042856. Use existing test boundaries; preserve product behavior, ownership checks, package contracts, runner settings, test selection and the 100% branch floor.
- Identify the remaining Windows branch from run 52403935278 using an actual Windows LCOV report and fix only its test seam. The existing workflow may publish only `coverage/lcov.info` after Windows failure, with one-day retention and no new gate.
- Make the DSL-83 offline observation path fixture portable without changing the ownership guard or its positive and negative assertions.
- Verify the documentation and focused corrections, get one independent review of the corrections, and merge only after Linux, macOS, Windows, `package` and `commits` pass on the final head with a fresh base. Check `main` after merging.

## Comments

- 2026-12-28 — Owner decision at 2026-12-29 01:30 MSK: restore `check` once the repository is confirmed public. GitHub reported `public`, Actions already enabled and `check` manually disabled; the targeted enable returned HTTP 204 and readback reported `active`. No other settings changed.
- 2026-12-28 — Claimed on `task-dsh-learn-ci-01` from `779709de`. Two active Task branches at preflight; 46 and 48 continue, and preflight 80–82 remains independent. Documentation and tracker only: no product or stand check applies.

| Rule | Owner | Focused evidence |
| --- | --- | --- |
| Remove the temporary merge substitute only | [Workflow](../../../WORKFLOW.md#pull-request-and-merge), [merge commands](../../../docs/agents/task-runs.md#merge) | No live reference to the removed section; 15 historical links point to the existing section at the pinned base. |
| Keep the worker-local lock and all five hosted gates | [Local aggregate](../../../docs/agents/task-runs.md#full-local-check), [hosted workflow](../../../.github/workflows/check.yml) | Compared the lock recipe byte for byte and verified the workflow definition has no diff. Hosted results are verified separately on the final PR head. |
| Limit verification to the changed documentation before hosted CI | This Task and the two workflow guides | Markdown lint, link and lock checks, merge block syntax and `git diff --check` exited 0 on the documentation candidate. No local product, stand or aggregate run. |

- 2026-12-28 — [PR #171](https://github.com/swimmwatch/dsh-learn/pull/171). Recount after claim: three active Tasks out of five. One independent review by `openai-codex/gpt-6.2-sol` (`xhigh`) found no critical or major issues. Minor: the CI-on command does not itself pin the PR target. The coordinator will verify the PR still targets `main` before this merge; no new documented gate. Final hosted receipts belong in the PR comment on the exact checked head and base.
- 2026-12-28 — Decided by Dot, following the owner's continuation request: keep #170 and PR #171. The active workflow exposed three failures on the unchanged test and product tree in [run 52401042856](https://github.com/swimmwatch/dsh-learn/actions/runs/52401042856): Linux 99.83% branch coverage, seven macOS storage-ownership errors, and a Windows `zod` resolution error in the archive test; `package` and `commits` passed. Minimal test/CI corrections are in scope because enabling a workflow without passing its existing gates does not restore working CI. No skip, threshold reduction, runner change, or change to a product contract or security boundary is allowed.

| Failure | Owned boundary and correction | Evidence before final hosted run |
| --- | --- | --- |
| Linux: eight missing branches for acknowledged course edits | `update-course.ts` and `course-update.ts`: the successful description/icon path had relied on a native-caller integration scenario unavailable in CI. The existing update-store fixture now verifies exact fields, write order, history and an identical edit that does not write. The native integration test is unchanged. | CI-like `pnpm run test` reproduced 7,163/7,175 branches, exit 1. The targeted authoring tests passed (21/21); their restricted coverage command exited 1 for three branches already covered in the full baseline. LCOV shows each of the eight target branches now hit. |
| Linux: four missing branches for title-sort locale | `course-tool-operations.ts`: the mounted Host fixture now supplies the loader's native volatile preference and verifies the selected locale and page order for Swedish, an unsupported locale and an invalid locale. | The focused Host/creation selection went from 41/45 branches and exit 1 to 45/45, 86/86 tests, exit 0. No production changes. |
| macOS: seven ownership errors | Three existing course deletion/update fixtures now create directories under the canonical temporary parent. The managed directory proof still rejects aliased ancestors. | With a symlinked `TMPDIR` the existing selection reproduced all seven errors, exit 1; after the correction it passed 107/107, exit 0. |
| Windows: archived runtime could not resolve `zod` | `tests/tooling/package.test.ts` now links the installed packages declared by the archive directly into its isolated consumer fixture, rather than routing pnpm's dependency links through a `node_modules` junction. The packed runtime and type imports remain real. | The existing archive case passed on Linux with the corrected fixture, exit 0. Windows behavior still needs hosted evidence. |

- 2026-12-28 — Compared incoming work on the remote refs of DSL-46, DSL-48, DSL-81 and DSL-82 without touching their worktrees. DSL-48 shares two deletion test files and the archive test file, but the edits are in separate hunks. All five Task slots are occupied; no new Task was started.
- 2026-12-28 — One independent correction review by `openai-codex/gpt-6.2-sol` (`xhigh`) covered `0780cf9` and `ff44320`; no findings. Focused checks covered the 12 target branches and the affected fixtures. Only the exact hosted run can confirm Windows and macOS. No package contents, production code, CI definitions or product behavior changed; no product check or stand update applies.
- 2026-12-28 — Decided by Dot, following the owner's continuation request: [run 52403935278](https://github.com/swimmwatch/dsh-learn/actions/runs/52403935278) confirmed the three initial corrections. Four gates passed; Windows passed all 2,575 executed tests but covered 7,174/7,175 branches. The existing artifact is Linux-only. [Diagnostic run 52405710063](https://github.com/swimmwatch/dsh-learn/actions/runs/52405710063) adds only a failure-only Windows LCOV upload to obtain the exact branch before changing a test.
- 2026-12-28 — The diagnostic Windows artifact contained exactly one miss: `change-state.ts:13`, `BRDA:13,1,0,0`. This is the journal lookup refusal for an error other than `ENOENT`. The existing test now also supplies an `EACCES` lookup error with a real directory as the home, so no OS-specific error is required to exercise that refusal. The restricted V8 report for `runner-change-state.test.ts` showed 41/41 tests and 27/27 branches, exit 0, including the target counter; focused lint, formatting and whitespace checks passed. The failure-only LCOV step is retained without changing any gate.
- 2026-12-28 — Targeted `openai-codex/gpt-6.2-sol` (`xhigh`) review on `52adfcb` and `166874a` found no issues. The failure report is restricted to that one generated file, and the test asserts that a denied lookup is unreadable rather than missing. The existing five hosted gates remain the merge condition.
- 2026-12-28 — Decided by Dot, following the owner's continuation request: [run 52406967147](https://github.com/swimmwatch/dsh-learn/actions/runs/52406967147) confirmed Windows coverage at 7,175/7,175 and four green gates, then Windows failed two DSL-83 offline cases during their matched-listener preflight. The fixture supplied POSIX paths where the unchanged guard compares host-native paths. Correct only the synthetic workspace and launcher inputs, including the deliberate mismatch cases, as needed to restore the existing Windows gate. No production, stand runtime, workflow or threshold change for this correction. `pnpm exec vitest run --project stand tests/stand/browser-safety.test.ts` passed 20/20; focused lint, formatting and `git diff --check` exited 0.
- 2026-12-28 — Targeted `openai-codex/gpt-6.2-sol` (`xhigh`) review on `7f79c8d` found no issues. Both deliberate path mismatches still exercise distinct refusals; the positive and post-preflight replacement assertions are unchanged.
