# Task 77 implementation map

**Plan:** [Approved specification](spec.md) at `a45bdfa4e7f804df8d216fbc37df7c0daaa16e69`; [Task and preparation](../dsh-learn-roadmap/issues/77-expression-readability.md#preparation). Wait for approval of this map and its tickets before implementation.

## Groups and blocking edges

| Group | Ticket | Direct prerequisites | Result and edit ownership |
| --- | --- | --- | --- |
| 1 | [01 — Document readable compound expressions](issues/01-document-expression-readability.md) | None | Author guidance, lint boundary and matching checklist item; documentation only. Spec D1, criterion 1. |
| 1 | [02 — Diagnose complex logical operands](issues/02-diagnose-logical-operands.md) | None | Local AST rule and maintained-file registration scope, verified through the existing virtual-source seam; implementation and tooling fixtures only. Spec D2–D3, criteria 2–3. |
| 2 | [03 — Repair reported expressions and enforce the rule](issues/03-repair-reported-expressions.md) | 02 | Repair only findings and switch on the gate in ordinary lint; owns the affected sources and tests, the severity switch and removal of temporary fixture activation. Spec D3–D4, criteria 3–4. |

01 and 02 use the same approved spec and edit disjoint files. 03 needs the real diagnostic from 02, not the prose in 01; the group review boundary completes both before 03 starts. The broader guideline may be documented before rollout, but must not claim ordinary lint already enforces it at that point.

### Decided by Dot

- Stage enforcement rather than land a knowingly failing intermediate group. In 02 register the rule for its intended paths but leave its ordinary severity off; the existing virtual-source suite enables it for fixtures and exercises the registered scope. In 03 take an inventory with that same rule explicitly enabled, make the repairs, then enable it as an error in the existing lint command and make fixtures use that ordinary setting. This requires neither a second lint pipeline nor an exclusion, allowlist, rollout flag or lasting configuration switch.
- The repair file list is a forecast, not an inventory. Before editing, group the actual diagnostics by owner and identify each touched source file, its affected line range and its existing regression seam in 03. Forecasts use [planning guidance](../../docs/agents/task-size.md#size); counts do not stop implementation. If the inventory reveals a separately testable behaviour with different criteria, bring that back to Dot rather than silently expanding this ticket.

## Verification handoff

- [What to test](../../AGENTS.md#what-to-test): each planned check owns a repository file that could be corrected on failure. Use the existing lint configuration and behavioural seams, not tests of ESLint, TypeScript ESTree or the language runtime. Do not mark an unexecuted check as passed.
- The [implementation route](../../docs/agents/larger-task-texts.md#implement-spec-step-5) requires review and `pnpm run check` at the applicable ticket and group boundaries. Later use the [local PR gates while CI is off](https://github.com/swimmwatch/dsh-learn/blob/779709de9d49b71c31171606154ed9b720e22c66/docs/agents/task-runs.md#checks-while-ci-is-off) on the final candidate. This plan neither runs those gates nor authorizes a PR or merge.

## Not in this Task

- Product scenarios in PRD §11, design groups, state names and IDs, snapshots, UI wrapping and other product changes: N/A. No product check, browser, live or lasting stand, or mount-wiring check is planned for these changes.
- No changes to contracts or stored data, parser or dependency changes, new format or length gate, autofix, blanket extraction, generated or vendor edits, or evidence-only ticket proving a dependency.
- No work on GPT Assistant, other roadmap Tasks or the milestone-wide acceptance and refactoring.

## Final Task review

- 2026-12-26 — The final whole-Task Standards and Spec review used `origin/main` at `f01a1e4c5de6e2c054e90de53cb630ff1571d2a5` and Task HEAD `2c415f0cf3cc1d79b51f766733df136b4b398a28`. Standards found two minors: undocumented async boundary and historical staging references that did not pin the old configuration. Spec found two majors: immediate work before or in the first `await`, and the difference between setting up a class literal and directly constructing it. The same reviewers checked only the correction `b7543a8394309a2cd2ca77c4b6622c9e340c154c` and closed all four findings. No critical or major findings remain, and there was no second full review.
- Standards checklist A–C after recheck: A1 and A3–A5 clean (responsibilities stay with the feature and layer); A2 N/A (composition unchanged). B6–B11 and B13 clean (existing mechanism and lint stack retained, with scope unchanged); B12 N/A (no dependency change). C14–C19 clean (existing owners, typed boundaries, and named work preserve original guards). The existing name `list` in the runner change-state codec remains a non-blocking naming heuristic. Spec retains one minor: one fewer read of the `owner` field of the fresh plain result from `classifyRecord`, with no observable effect; see the [03 correction self-check](issues/03-repair-reported-expressions.md#group-2-correction-self-check).
- On exact corrected code `b7543a8394309a2cd2ca77c4b6622c9e340c154c`, ordinary `pnpm run check` and `pnpm run check:package` both exited 0. Check: 109 lint configuration regressions, 1,389 tests passed, 3 skipped, 2,509/2,509 branches, and 47 offline stand regressions passed. Full stdout, stderr and exits: `.local/task-runs/dsh-learn-roadmap-77/final-b7543a8/`. Package and aggregate also passed before the final correction; earlier failures remain in their corresponding ticket evidence.
- All three tickets resolved; the Task stays claimed. No product scenario, browser or live stand run; no PR, merge to main, GitHub CI, or deployment. The PR route remains a separate step. macOS and Windows: not run.
