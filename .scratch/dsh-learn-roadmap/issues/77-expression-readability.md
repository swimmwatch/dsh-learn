# 77: Make complex source expressions readable

**Stage:** Stage 1: milestone 1 tooling

**Blocked by:** 05

**Issue:** #123

**Status:** resolved

**Route:** larger Task ([steps](../../../WORKFLOW.md#route-larger-task)); tooling and behaviour-preserving refactoring, not a document Task or the milestone-wide refactoring route.

**Sources:** [AGENTS.md: Architecture and programming style](../../../AGENTS.md#architecture-and-programming-style), [Linting: tool configuration](../../../docs/LINTING.md#tool-configuration), [Architecture: code rules and enforcement](../../../docs/ARCHITECTURE.md#code-rules-and-enforcement), [refactoring checklist](../../../docs/agents/refactoring-checklist.md); GPT Assistant reference read by Dot at the owner's request: `swimmwatch/gpt-assistant`, home laptop, working branch `build/backend-foundation`, HEAD `e72804c`; `AGENTS.md` §Expressions, conditions and constants; `Makefile` targets `readability-check` and `script-readability`; `docs/engineering/development.md` §Verification commands; `scripts/ci/check-js-readability.py` and `scripts/ci/test_js_readability.py`.

**Designs:** none: this Task has no panel screen.

**Owns:**

**Shares:**

**Tickets:** about 3: document the rule, add the AST gate and fixtures, refactor actual violations with regression evidence.

## Context

DSH Learn already asks authors to name complex expressions without changing evaluation order, count or lifetime. It has no focused gate for nested work and chained lookups inside logical expressions. Dot read the GPT Assistant reference on 2026-12-26 at the owner's request. The relevant changes are local, including unstaged and untracked files, and are not published at the cited HEAD. Before implementation, reread the current reference where authorised or obtain the relevant content from Dot. Do not copy secrets, change GPT Assistant or treat the commit as evidence that the files are published.

## Goal

Developers can read the decisions made by compound conditions and see named intermediate results where they matter. The existing lint gate detects the agreed structural violations without enforcing a line length or changing product behaviour.

## Scope

- **Rules.** Document the distinction in `AGENTS.md` and `docs/LINTING.md`: name meaningful intermediate stages and results; separate retrieval, parsing, validation, normalization and use where they are distinct. Keep straightforward guards, dotted properties, a single read-only lookup, short builder chains and deferred callbacks when they are clear. Naming an intermediate does not require a helper, singleton or new layer.
- **Gate.** Use the existing ESLint stack and TypeScript ESTree for a local AST rule, following the local import-rule regression-test pattern. Check nested calls and constructor calls, and chained lookups on a call result or a computed lookup, within compound `&&` and `||` expressions, including initializers and returns, not just `if`. Recognize negation and optional chaining; a deferred callback body is not evaluated as part of its enclosing operand. Use the existing parser if sufficient; do not add Python, another parser, a regex scan or a second lint pipeline.
- **Files.** Apply to authored TS, TSX and JavaScript in Host, Client and shared code, tests and scripts. Preserve existing generated and vendor exclusions. Refactor only demonstrated violations; prefer existing shared mechanisms with a real common responsibility. Follow the soft 300–400-line file guide, without automatic splitting, line or character limits, or compression to fit a number.
- **Preserve semantics.** Keep short-circuiting, evaluation order and count, null-safety, side effects, cancellation and deferred execution. A named lookup that was guarded must still be guarded; never hoist it eagerly to silence the rule.

## Business logic

None: this Task changes how repository code is written and checked, not product rules, state transitions or user-visible behaviour.

## Data

None: no data, persisted records or formats change. Fixtures are authored source snippets and expected lint diagnostics, not user data.

## Contract

This Task owns no operation and changes no public or internal application contract. The local rule reports the source expression and a useful diagnostic through the existing lint command, and leaves behavioural refactors to the author; it does not automatically rewrite expressions.

## Dependencies

- Blocking: [See the course library in the panel](05-course-library.md) (#16) supplies the merged baseline. Do not start against its working branches or delay its current implementation.
- Consumers: [Accept milestone 1: open and read a course](64-accept-reading.md) (#100) and [Refactor the project after milestone 1](71-refactor-milestone-1.md) (#115) start after this Task as part of their existing milestone boundary. This Task adds no acceptance scenario and does not replace the milestone-wide survey. No new dependency on this Task is added to the ordinary milestone cards.

## Acceptance Criteria

- [x] The two engineering guides explain what to name, what may stay inline and how to preserve evaluation. They distinguish actual source readability from UI wrapping, formatting and file length.
- [x] The project's AST gate rejects `ready && accepts(read())`, `ready || !accepts(read())`, `ready && read().status`, `ready && rows[index]?.valid` and `ready && read()[index]`, and rejects nested constructor work. Positive fixtures accept `ready && !validator.isValid(value)`, `session?.user && entries[index]`, `accepts(read())` as a standalone guard, and `ready && register(() => accepts(read()))`. The same rule works in a logical initializer as in a condition.
- [x] The existing lint pipeline applies the rule to authored Host, Client and shared TS/TSX, tests, scripts and authored JS without inspecting generated or vendor code. No new parser, format gate, line count or separate check is added.
- [x] Only actual violations are refactored. Focused before/after cases show the same results, short-circuit paths, side-effect order and count, null handling, cancellation and deferred execution where affected. No existing product contract, UI or stored data changes.

## Testing

- Use the existing local-rule tooling seam for positive and negative fixtures; assert the project's diagnostic and allowance decisions, not ESLint or the parser itself. Cover both operators, optional access, TSX and authored JS, expression context, deferred callbacks and configuration exclusions.
- Use existing regression seams for changed code and add focused tests only where behaviour preservation needs proof. Run the required repository checks. No browser, live stand or product check is needed for tooling and behaviour-preserving changes with no product surface change.

## Out of Scope

UI soft wrapping, replacing Prettier, blanket reformatting, mechanical extraction of every subexpression, artificial splits, unrelated refactoring, changes to GPT Assistant and implementation of other roadmap Tasks.

## Preparation

### Facts from the project

- [Task 05](05-course-library.md#05-see-the-course-library-in-the-panel) is `resolved` on the claim base (`05-course-library.md:9`). Task 77 changes tooling and source readability, not product behaviour, data or contracts (Scope through Contract above).
- [Design package](../../design-remaining-2084/coding-agent-current/README.md#что-читать), lines 7–13, identifies the inputs for screen work. [Screen groups and components](../screens.md#screen-groups), lines 14–62, assign none to Task 77, consistent with `Designs: none` above. There are no applicable snapshots, `DESIGN.md` components or [PRD §11 scenarios](../../dsh-learn/prd.md#11-ключевые-сценарии-приёмки-согласованной-части) (lines 425–458). The [glossary](../../../GLOSSARY.md#language) and [technical design](../../dsh-learn/technical-design.md#1-принятое-направление-и-границы) cover product concepts and contracts, not source expression style.
- [AGENTS.md](../../../AGENTS.md#architecture-and-programming-style), lines 96–109, already calls for naming complex expressions without changing evaluation order, count or lifetime, and requires the matching [checklist item C17](../../../docs/agents/refactoring-checklist.md#c-objects-functions-and-names) to change in the same commit as the rule. [Architecture](../../../docs/ARCHITECTURE.md#code-rules-and-enforcement), lines 125–129, treats 300–400 lines as a responsibility review prompt, not a gate. [Linting](../../../docs/LINTING.md#tool-configuration), lines 40–56, keeps exclusions narrow and already uses virtual source regressions.
- [`package.json`](../../../package.json#L12-L26) runs ESLint in `lint` and lint in `check`; lines 49 and 67 pin ESLint and `typescript-eslint`. [`eslint.config.js`](../../../eslint.config.js#L87-L147) holds the global ignores, existing TypeScript lint configuration and the source-only `learn/import-boundaries` registration. The [local rule](../../../eslint.import-boundaries.js#L152-L175) reports syntax findings. The [lint regression suite](../../../tests/tooling/lint-config.test.ts#L10-L22) uses virtual paths without type services and already checks maintained paths and exclusions (lines 494–518). The import rule's registration scope alone would not cover scripts and tests.
- Dot's handoff from the unpublished GPT Assistant changes confirms the distinction between meaningful stages (retrieve, parse, validate, normalize, use) and formatting. The reference is guidance, not independently verified at the cited HEAD, not a dependency, and not a rule or test to copy.

### Decided by Dot

- Keep the general readability rule in [AGENTS.md](../../../AGENTS.md#architecture-and-programming-style) with its matching checklist item; describe the narrower detectable subset in [Linting](../../../docs/LINTING.md#tool-configuration). This keeps a review judgment separate from the mechanical rule, without turning wrapping, file length, or every inline builder into a violation.
- Reuse the local rule and virtual-path test pattern in the existing lint pipeline. Cover authored Host, Client and shared TS/TSX, tests, scripts and authored JS without enlarging the exclusions. No new parser, standalone pipeline, autofix or blanket exceptions: the agreed AST shape is sufficient. Standalone guards, plain dotted paths and terminal single lookups remain allowed; no blanket exemption for builder-looking names inside a compound operand. Unwrap negation and optional chaining for classification; do not enter a deferred callback body as part of its enclosing operand.
- Refactor only reported expressions and preserve the original operand value as well as short-circuiting, order, count, null handling, cancellation and lifetime. Keep extraction inside its original guard or callback as needed. For affected paths, use the existing regression seam: `0 && accepts(read())` returns `0` with no read; `'cached' || accepts(read())` returns `'cached'` with no read; a taken path reads then validates once. Test the project's diagnostic, scope and changed behaviour, not the parser or runtime.
- No glossary or ADR edit: no product term changes and no hard-to-reverse architectural choice is being made. No browser, product check or lasting stand for behaviour-preserving tooling; the required local gates remain in force for the later route.

### Owner answers

- None needed for preparation. The handoff resolves the reference; no material owner decision or missing design blocks the next step.

## Comments

- 2026-12-26 — Claimed on `task-dsh-learn-roadmap-77` from `f01a1e4c5de6e2c054e90de53cb630ff1571d2a5`.

### Outcome

- 2026-12-26 — [PR #127](https://github.com/swimmwatch/dsh-learn/pull/127), base `f01a1e4c5de6e2c054e90de53cb630ff1571d2a5`. Resolved all three tickets. Ordinary ESLint enforces the local rule; 58 initial findings in 38 of 307 authored files account for the repairs. The regular Unreleased changelog entry records the behaviour-preserving package changes; the optional skip label was not present in the repository.
- 2026-12-26 — [Final Standards and Spec review](../../dsh-learn-roadmap-77/map.md#final-task-review): checklist A–C covered; the same reviewers closed both major findings and both Standards minors on correction `b7543a8394309a2cd2ca77c4b6622c9e340c154c`. No blocking findings. Spec's retained minor is one fewer read of an own field on a fresh plain record, with no observable effect.
- 2026-12-26 — Linux pre-PR gates at `95c7a0e2703021407c56920abeac219ab8f2cdcb`: frozen install, `pnpm run check`, `pnpm run check:package`, range commit lint and `git diff --check` all exited 0. Check: 109 lint configuration regressions, 1,389 tests passed, 3 skipped, branches 2,509/2,509, and 47 offline stand regressions passed. The PR merge gate reruns the published HEAD with this outcome committed, using the actual PR metadata. GitHub CI remains off; macOS and Windows: not run
- 2026-12-26 — Product check and lasting stand do not apply under this Task's Testing scope: product behaviour, interface, data and mount wiring are unchanged. No browser or live stand was run. Nothing new is visible to the learner; maintainers can see the new diagnostic in ordinary lint.
