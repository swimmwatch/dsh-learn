# Task 78: Ticket map

[Task](../dsh-learn-roadmap/issues/78-refactoring-survey-and-patterns.md) · [Approved specification](spec.md). Dot read and approved the published specification at `267e8f4a377f7773cb4a2c3a55611e3e3861f6a7` on 2026-12-27. D1–D7 and T1–T5 are unchanged. On the same UTC date, Dot read and approved this map and all four tickets at `e06374da7a519505bbd871d77fd4b2e0a35f57ae`, and authorized group 1. Dot later read the published group 1 result at `8db77c647d4a67afb6272c422673e9c515a407d8` and authorized group 2 only.

## Groups and coverage

| Group | Ticket | Blocked by | Spec coverage | Planned document input / code input / change |
| --- | --- | --- | --- | --- |
| 1 — parallel | [01: Decide on a pattern from evidence](issues/01-pattern-decision.md) | None | D1, T1; AC 1 | ≤15 KB / 0 files / ~30 lines in 2 files |
| 1 — parallel | [02: Publish the practical pattern catalog](issues/02-pattern-catalog.md) | None | D2, T2; AC 2 | ≤30 KB / 0 files / ~180 lines in 1 file |
| 2 | [03: Make the pinned survey complete and resumable](issues/03-pinned-survey.md) | 01, 02 | D3–D6; procedure for T3–T5 and AC 3–5 | ≤25 KB / 0 files / ~130 lines in 2 files |
| 3 | [04: Verify the procedure with a bounded synthetic record](issues/04-synthetic-survey-evidence.md) | 03 | D7, T3–T5; evidence for AC 3–5 | ≤25 KB / up to 3 files / ~140 lines in 1 file; ≤280 lines in up to 3 files if a helper is justified |

Group 1 tickets have disjoint write sets and neither requires the other's output. Group 2 needs the new rule and actual catalog to integrate them into the route. Group 3 exercises the documented procedure rather than inventing a second one. Run only the authorized group with native DSH subagents as in the [implementation route](../../docs/agents/larger-task-texts.md#implement-spec-step-5); the parent waits in-turn with `wait_agent` (`timeout_ms: 3600000`). Integrate and verify the current group before starting the next. The survey subagents described by ticket 03 are for a later milestone, not a live Task 78 survey.

2026-12-27 — Group 1 resolved: [01](issues/01-pattern-decision.md#comments) and [02](issues/02-pattern-catalog.md#comments). Initial review fixed point `1c2feac62801e87599a405285e4d2ae487004c41`, reviewed commit `388d7f01c94b1def7958d605e2cc5338bc70f534`. Standards found one major and three minor issues; Spec found one major and one minor, both overlapping Standards findings. The same reviewers closed all findings on the targeted recheck at `2784f7a8496aa2fcadd718f967b882d293b62230`. Local aggregate and correction checks passed.

2026-12-27 — Group 2 resolved: [03](issues/03-pinned-survey.md#comments). Fixed point `8db77c647d4a67afb6272c422673e9c515a407d8`, reviewed commit `1e972df3ee90cb35f70c27c3fa2b238997f0098e`. Standards found one major and three minor issues; Spec found one minor that overlapped Standards. The same reviewers closed all four distinct findings at `843701c6e5f3386a866e103e30259b4b64af59de`. Final local checks passed on an unchanged rerun after an initial branch-coverage failure; both results are recorded in ticket 03. No live survey was run.

2026-12-27 — Dot directly read the group 2 result at `ba2e118c53f01b997181eaf7c40052d722510783` and authorized group 3. Group 3 resolved: [04](issues/04-synthetic-survey-evidence.md#comments). The fixed point was the same group 2 commit; the reviewed commit was `3b5e5fd33695cb027ef6fdf5a619b0b55830f210`. Standards found one major and one minor; Spec found one major. The same reviewers closed all three points at `3c4b87470edcf17b82d49237c315bd39a7f89201`. The [worked example](../../docs/agents/refactoring-survey-example.md) records the positive independent check and isolated faults and repins; no helper was needed and no tickets were chosen in the exercise.

## Final review

2026-12-27 — Whole-Task review used the fetched `origin/main` at `5813485f219c7c5422ede58f4208e3ae35d065a3` and reviewed `f95a209cf74cf9a15eeeb6cf9d18caf5d9b90d3e`. Standards found one minor issue: the [ticket 01](issues/01-pattern-decision.md#comments) evidence linked to stale procedure line numbers. Spec found one minor issue: the [ticket 04](issues/04-synthetic-survey-evidence.md#comments) fixture input did not exercise a real tooling setting. Corrections `490a3735846bde3c407ba40dbc2b04f4dcfe6ca7` and `baad11e04548e2bdec40edec0d865d7f0e2a812e` replaced the links with section anchors and made the fixture consume `maxLabels`, with fresh pins and independent evidence. Both reviewers returned their targeted closure with exact locations; the Spec result arrived before a reviewer-runtime exit error. No finding remains open.

Standards answers for [checklist groups A–C](../../docs/agents/refactoring-checklist.md#a-architecture), scoped to the changed files:

- **A:** 1, 3 and 4 clean — the [examples](../../docs/agents/design-pattern-catalog.md#illustrative-typescript) respect Host, queue and Client boundaries. 2 `n/a` — no entry point changed. 5 clean — the rule, catalog, procedure and example have separate purposes and use one survey record.
- **B:** 6, 7 and 9 clean — the [fixture's duplicated predicate](../../docs/agents/refactoring-survey-example.md#findings) is intentional, traced to one root cause; the expected test literal is independent. 8 and 10 clean — native mechanisms and existing tools suffice. 11 and 42 clean — the [paired rule](../../AGENTS.md#pattern-decisions) compares alternatives without a quota and names unchanged behaviour. 12 `n/a` — no dependency change. 13 clean — the examples and evidence are used; no product path was added.
- **C:** 14 and 15 clean — narrow collaborators own effects and the fixture calculations are pure. 16 and 17 clean — typed boundaries, named intermediate values and preserved evaluation order. 18 and 19 clean — comments explain behaviour and terminology respects the existing boundaries. No heuristic finding remained.

The Task-worktree aggregate at the reviewed commit passed. After the final corrections, the first aggregate run failed with a nonstandard temporary path (socket and root discovery errors); an intermediate retry was cancelled. The standard-environment rerun passed: 1,515 tests passed, 3 skipped, then 47 offline tests passed. Full stdout, stderr and exit evidence is under `.local/task-runs/dsh-learn-roadmap-78/` in `task-final-check.*` and `final-correction/`. No product check, stand start or pull request was applicable to this step.

## Verification and handoff

- The approved seam is the written procedure and record, with the existing tooling-test seam only if ticket 04 establishes a concrete gap. Keep checks aimed at our own rules, evidence and diagnostics ([What to test](../../AGENTS.md#what-to-test)); use only synthetic data. Record checks and results in ticket Comments, including the first failure and rerun if applicable. Retain the `ticket-self-check`, fresh review and correction check from the [review route](../../WORKFLOW.md#review).
- During implementation run `pnpm run check` for each ticket and integrated group as required; no stand startup or product check. Before each push lint full messages and check whitespace. While CI is off, run the [documented local CI substitutes](https://github.com/swimmwatch/dsh-learn/blob/779709de9d49b71c31171606154ed9b720e22c66/docs/agents/task-runs.md#checks-while-ci-is-off) on the final merge candidate before merge; record actual results and `macOS and Windows: not run`. This planning step does not run later implementation or merge checks.

## Not in this Task

- Product changes, APIs, schemas, learner state or UI, application of the catalog, and product review scope. PRD §11 scenarios, screen groups, state IDs, snapshots and design components are not applicable (see [specification mapping](spec.md#prd-and-screen-mapping)). No model, browser, stand or product scenarios.
- A live repository-wide survey, selection and implementation of its findings, and milestone acceptance: the later milestone Tasks retain them. Task 71 retains `pnpm run measure`; numbers can prioritize reading but not establish scope or completion.
- Changes to the active-Task cap or milestone gates. No second coordinator, automatic edits, mandatory pattern quota, new dependency or lint gate. No helper unless the bounded exercise demonstrates a gap within the existing seam.
