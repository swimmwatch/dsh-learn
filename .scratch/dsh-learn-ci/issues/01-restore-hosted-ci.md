# Restore hosted CI verification

**Issue:** [#170](https://github.com/swimmwatch/dsh-learn/issues/170)

**Status:** resolved

**Route:** [Small Task](../../../WORKFLOW.md#route-small-task)

**Blocked by:** none

## Acceptance criteria

- Confirm the repository is public and enable only the existing `check` workflow; read back `active` without dispatching old commits or changing other settings.
- Remove the temporary local substitute from the current workflow and command guide. Preserve the shared lock for required local group checks and the five existing hosted gates.
- Verify the documentation diff and links, get one independent review, and merge only after Linux, macOS, Windows, `package` and `commits` pass on the final head with a fresh base. Check `main` after merging.

## Comments

- 2026-12-28 — Owner decision at 2026-12-29 01:30 MSK: restore `check` once the repository is confirmed public. GitHub reported `public`, Actions already enabled and `check` manually disabled; the targeted enable returned HTTP 204 and readback reported `active`. No other settings changed.
- 2026-12-28 — Claimed on `task-dsh-learn-ci-01` from `779709de`. Two active Task branches at preflight; 46 and 48 continue, and preflight 80–82 remains independent. Documentation and tracker only: no product or stand check applies.

| Rule | Owner | Focused evidence |
| --- | --- | --- |
| Remove the temporary merge substitute only | [Workflow](../../../WORKFLOW.md#pull-request-and-merge), [merge commands](../../../docs/agents/task-runs.md#merge) | No live reference to the removed section; 15 historical links point to the existing section at the pinned base. |
| Keep the worker-local lock and all five hosted gates | [Local aggregate](../../../docs/agents/task-runs.md#full-local-check), [hosted workflow](../../../.github/workflows/check.yml) | Compared the lock recipe byte for byte and verified the workflow definition has no diff. Hosted results are verified separately on the final PR head. |
| Limit verification to the changed documentation before hosted CI | This Task and the two workflow guides | Markdown lint, link and lock checks, merge block syntax and `git diff --check` exited 0 on the documentation candidate. No local product, stand or aggregate run. |

- 2026-12-28 — [PR #171](https://github.com/swimmwatch/dsh-learn/pull/171). Recount after claim: three active Tasks out of five. One independent review by `openai-codex/gpt-6.2-sol` (`xhigh`) found no critical or major issues. Minor: the CI-on command does not itself pin the PR target. The coordinator will verify the PR still targets `main` before this merge; no new documented gate. Final hosted receipts belong in the PR comment on the exact checked head and base.
