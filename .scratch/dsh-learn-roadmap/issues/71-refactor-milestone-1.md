# 71: Refactor the project after milestone 1

**Stage:** Milestone 1: refactoring beside the acceptance

**Blocked by:** 01, 02, 03, 04, 05, 06, 07, 08, 13, 45, 54, 56, 60, 61, 63, 77, 78

**Issue:** #115

**Status:** resolved

**Route:** refactoring ([steps](../../../docs/agents/refactoring.md#steps)).

**Sources:** the [checklist](../../../docs/agents/refactoring-checklist.md); [AGENTS.md](../../../AGENTS.md#architecture-and-programming-style); [architecture](../../../docs/ARCHITECTURE.md); the Tasks of this milestone in the [map](../map.md#order-of-work)

**Designs:** none: this Task has no panel screen.

**Owns:**

**Tickets:** decided by the survey.

## Context

Milestone 1 added the foundation: storage, publication and recovery of courses, the check of code, the library, reading and the tools of the agent. Each Task was reviewed against its own change only, so nobody has yet compared the Tasks with each other.

## Goal

The code after milestone 1 is simpler than before it, every item of the checklist has an answer with evidence, and the product behaves exactly as the owner sees it in the acceptance.

## Scope

- **All code is read,** because this is the first refactoring and everything later stands on it.
- **First ticket: `pnpm run measure`,** one Node script without a new dependency. It prints the files and lines of the source and of the tests, the median and the largest file, folders over 20 files, files with one importer in the same folder, exports with one user, types derived with `Parameters<` and `ReturnType<`, functions with more than four parameters, empty `catch` blocks and helpers with the same name in several files. It has no threshold and stands outside `check`.
- **Known on 2026-12-26, on `65d166e`,** to be verified first:
  - The cap of 69 lines split the code into 151 files with a median of 57 lines; 27 stand at exactly 69, and 60 files have one importer. The cap is gone; merge what is read together (item 5).
  - `practice/service/runner/` holds 51 files in one folder (item 5).
  - 142 types are derived with `Parameters<` or `ReturnType<` in 65 files, 46 of them by index, for example `ReturnType<Assemble>['steps'][6]` in `bind-course-leftovers.ts`; the steps of the recovery are numbers (item 16).
  - `isRecord` stands in three files, the result `damaged` in three, `closeFile`, `readBytes` and the strict UTF-8 decoder in two each (item 9). Copied blocks do not exist: `jscpd` finds 0 %.
  - 162 of 335 exports have one user, and 109 of these do not even appear in a test (item 16).
- Everything else as the [steps](../../../docs/agents/refactoring.md#steps) say: survey, choice of findings, tickets, second pass, product check.

## Business logic

No rule of the product changes. [Behaviour stays](../../../docs/agents/refactoring.md#behaviour-stays) holds the limits, [what a finding is](../../../docs/agents/refactoring.md#what-a-finding-is) decides what becomes a ticket.

## Data

No record, file or format changes. The record of this Task is `.scratch/dsh-learn-roadmap-71/checklist.md`.

## Contract

This Task owns no operation.

## Dependencies

- Blocking: every Task of milestone 1; the checklist compares them.
- Beside it: the [acceptance](64-accept-reading.md). It closes after this Task, and code that a remark of the owner will change leaves the refactoring.
- Consumers: every Task of the next milestone builds on the simplified code.

## Acceptance Criteria

- [ ] The record answers every item in every area with read/search evidence and before/after numbers. The [authored test-value review](../../../docs/agents/refactoring.md#prune-low-value-tests) covers the whole suite; independently verified pruning preserves every distinct owned obligation and reports before/after counts, affected groups and limits without weakening gates.
- [ ] No confirmed finding of any severity is open after the second pass by other subagents; each correction or evidence-supported reclassification is verified.
- [ ] Contracts, stored records, texts, error codes and expected values of the tests are unchanged, except in `fix` commits with a failing test of their own.
- [ ] All scenarios of the merged Tasks and the whole script of the acceptance pass on the disposable stand with the refactored build.
- [ ] A cause behind three equal findings is changed, and a finding that came back has a guard (item 41).

## Testing

- The existing tests prove that behaviour stayed. Code without one gets it before it is moved.
- `pnpm run check` for every ticket; `pnpm run check:package` and the product check before the pull request.

## Out of Scope

New features, dependencies and settings; changes that only follow taste; remarks of the owner, which belong to the acceptance.

## Outcome

[#147](https://github.com/swimmwatch/dsh-learn/pull/147), base `2b6920405626fab28bdfb07d873dd14d3017e1b5`. The base update affected workflow communication text only; both sides were preserved without a manual conflict resolution. All 43 implementation/review tickets are resolved; [ticket 44](../../dsh-learn-roadmap-71/issues/44-restore-owned-disposable-stop.md) is owner-accepted operational scope, not a confirmed code defect. The independent second pass, rechecks and comparable measurement are in the [record](../../dsh-learn-roadmap-71/checklist.md#independent-milestone-second-pass).

On the integrated code candidate `69f3ee6d4aee9c83199f78c703f7f88844611a8c`, Linux dependency install, full `check`, `check:package`, commit policy and diff checks passed with GitHub CI off. Check: 2,250 passed, 3 existing skips, 121 offline stand-helper tests passed. Two initial default-worker runs timed out in the unchanged storage-generation test; that test passed alone and the entire check passed with two Vitest workers without changing tests, timeouts or thresholds. macOS and Windows: not run. The merge gate is run on the final PR head, including title and changelog.

The [owner's decision](../../dsh-learn-roadmap-71/checklist.md#owner-approval-for-merge) accepted the installed functional evidence. Page two was not observed, and ordinary stop/reset and key absence were not established; neither is marked as a pass. The isolated 43180 stand, disposable data, port and Task worktree remain reserved and untouched until safe reclamation.

**What the owner can try:** the library, course About, outline and saved sources behave as before; in native chat, find a course by name and manage only the selected course. No new learner controls or data migration.

## Comments

- 2026-12-27 — Claimed on branch `task-dsh-learn-roadmap-71`. Reserved disposable stand port 43180.
- 2026-12-27 — Pinned the source and checklist and recorded the exact inventory and primary assignments in the [Survey record](../../dsh-learn-roadmap-71/checklist.md). Reading, comparisons and independent verification are still in progress; Choose is pending.
- 2026-12-27 — All 616 included paths were read and all seven cross-area comparisons were independently rechecked. The [Survey record](../../dsh-learn-roadmap-71/checklist.md#independent-verification) retains seven open item answers: dependency evidence in five areas and platform equivalence in Authoring and Reading. Coverage is not closed; Choose stays pending. No code change, stand run or ticket selection.
- 2026-12-27 — The same independent reviewer accepted the [seven-cell follow-up](../../dsh-learn-roadmap-71/checklist.md#independent-verification) at unchanged pins: five owned dependency choices and two source-level portability answers, including AU-4 (minor). No own-code evidence gaps remain in those answers. macOS and Windows were not run; upstream maintenance is not certified. Choose awaits Dot's reading of this record; no code or ticket selection.
- 2026-12-27 — [Choose, owner override](../../dsh-learn-roadmap-71/checklist.md#choose-disposition), 16:13 Moscow time: correct every confirmed milestone refactoring finding, including minor findings outside already touched files. The [specification](../../dsh-learn-roadmap-71/spec.md) accounts for all 35 original IDs and starts with measurement. Survey pins and evidence are unchanged. No tickets, implementation, stand or runtime checks in this step. Dot reads the spec and rules before approval and the ticket step.
- 2026-12-27 — Dot read and accepted the specification, the 35 dispositions and the milestone-only rule. For PR-1 retain existing typed outcomes with the [narrow Docker adapter compatibility decision](../../dsh-learn-roadmap-71/map.md#accepted-decisions). The [ticket map](../../dsh-learn-roadmap-71/map.md) covers all 35 findings; group 1 contains only measurement against the pinned source. Aligned only the second-pass acceptance criterion in Tasks 72–76 with Task 71; no change to their scope, dependencies or status. No implementation authorized until Dot reads the map and all tickets.
- 2026-12-27 — [Group 1 measurement](../../dsh-learn-roadmap-71/issues/01-measure-pinned-baseline.md#comments) resolved and published as `bc13cd41dccbf2632ed63c1c96769834202bccea`. The owner's 16:56 Moscow-time rule adds milestone-only test pruning. [Inventory](../../dsh-learn-roadmap-71/checklist.md#test-value-inventory) and independent review cover 168 pinned paths and 49 proposals. The [revised plan](../../dsh-learn-roadmap-71/map.md#test-pruning-plan) retains all 35 original findings, records unique preserved checks and sequences shared write sets. Added the same test-value criterion to Tasks 72–76; no branch, scope, dependencies or tracker changes there. Dot reads the revised material before group 2. No pruning changes or product checks ran.
- 2026-12-27 — Closed Group 2 tickets 02–17 (17 of 37 resolved; Task stays claimed). Reviewed from `dc0e9f9cbe9d0d116a9d7c195fd1d60e920f8e00`; candidate `bfd0e10971c4a6802c8284dbb743c22a27d545b4` initially passed 2,240 tests + 65 offline with three existing skips; final checked correction `c7c07e394589affddf47e9fb642928281d63183d` passed 2,242 tests + 90 offline with 3 existing skips and `check:package`. Retained initial failure receipts. Same Standards and Spec reviewers closed all confirmed issues, including minor. Tests, gates, thresholds and timeouts were not weakened. No plugin mounting change, live stand, PR, later group or vendor experiment. Dot reads this result before authorizing Group 3.
- 2026-12-27 — Closed Group 3 tickets 18–23 (23 of 37 resolved; Task stays claimed). Reviewed from `44ec0d1d2a0f874427aee8e3c21b76a64b577e00`; independent Standards/Spec verified all confirmed findings including minor. Final checked candidate `f8bf4d6c3b3ec53031d325b204dc7ef721ade378` passed 2,244 Node/Client tests, 3 existing skips, 118 offline stand-helper tests and `check:package`. Retained initial failure receipts. Tests, gates, thresholds and timeouts were not weakened. No plugin mounting change, live stand, PR, later group or vendor experiment. Dot reads this result before authorizing Group 4.
- 2026-12-27 — Closed combined groups 4–5, tickets 24–37 (37 of 37 resolved; Task stays claimed). Preserved both parents of approved rules merge `50d8e29a964104039547e1856554c0d07b5bf6ee`, including the current acceptance plan and all earlier Task 71 fixes. Integrated each checked ticket by its blockers. Combined review from `81f4915cd2b81483632980d452f57c922a6c0eb8` only: Standards: one minor (24), closed. Spec: one minor (35), closed. No major or critical findings; the same reviewers verified only the two corrections. Final candidate `fdaaa365e6bf899722b5649334c681c9af0784d5` passed 2,250 Node/Client tests, 3 existing skips, 121 offline stand-helper tests and `check:package`; original failure receipts retained. Mounting unchanged, no live stand, vendor experiment, extra whole-Task group review, PR or future Task. The distinct fresh A–C/second pass, comparable measurement and product check are later steps.
- 2026-12-27 — Completed the independent second pass and same-reviewer targeted rechecks. Accounted for all 35 Survey IDs (34 fixed; LC-2 reclassified to the verified boundary between owned mounted evidence and pending installed checks), seven cross-area comparisons, all 49 test-value candidates and A–C on 127 initial changed executable/config paths plus four affected runner/Reading paths. All nine confirmed second-pass findings (one major maintenance finding and eight minor findings) closed in six bounded tickets (43 of 43 total resolved; this Task remains claimed). Measured exact final source `c0cdf3a93499752d3dda7e732ed38de6de18e044` with the same baseline tool `b4d57659a8a5d2f0c2e15506b5968591605aeb12` (no baseline replay) and recorded the product-only distribution and specific checklist item 5 decisions. Integrated `check` and `check:package` exit 0: 2,250 passed, 3 unchanged skips, 121 offline stand-helper tests. Future two-stage wording observations recorded for Dot only; approved text and Task 71 route unchanged. No product step, live stand, PR or merge.
- 2026-12-27 — [Initial product check](../../dsh-learn-roadmap-71/checklist.md#initial-product-check-attempt) on exactly `ef37c15b911a47d90d19bb9f17c6bd8657564969`: own fresh disposable 43180 ready, HTTP 401, all 18 installed payload files match the checked archive, ordinary native Playwright panel Light/Dark passed. The supported stop refused ownership before the supplementary seven-step fixture was prepared. [Ticket 44](../../dsh-learn-roadmap-71/issues/44-restore-owned-disposable-stop.md) records the first failure. No model submission, retry, forced cleanup, runtime correction, PR or merge. At last observation the disposable stand and key file remained; final reset and key removal were not confirmed. Waiting for Dot to read the initial evidence and coordinate safe cleanup and continuation.
- 2026-12-27 — [Ticket 44 read-only follow-up](../../dsh-learn-roadmap-71/checklist.md#ticket-44-bounded-diagnosis-and-fixture-preparation) corroborated current own launcher markers, record, session/group and listener, but the retained generic refusal cannot identify the original failing predicate or establish a private request attempt. No correction or independent code review was justified; ticket 44 needs a phase-specific sanitized receipt. Prepared eight-course fixture data and ordinary proof steps locally, without installing them. Disposable cleanup and the seven-step product gate remain pending; no stop, reset, credentials access or PR.
- 2026-12-28 (Moscow time) — The five-course [installed product evidence](../../dsh-learn-roadmap-71/checklist.md#independent-product-continuation-on-the-five-installed-synthetic-courses) is accepted, including native search/describe, rename, refusal and exact deletion. Only the real page-two run and safe lifecycle cleanup remain before final gates. The [recovery and pagination decision](../../dsh-learn-roadmap-71/checklist.md#ticket-44-owner-decision-recovery-and-the-remaining-page-two-check) proposes an owner-authorized maintenance operation because no already verified owner-UID context with adequate visibility is known. Ticket 44 remains `needs-info`, this Task remains `claimed`. No repeat, cleanup, runtime change or PR.
- 2026-12-28 00:36:42 Moscow time — [Owner approval for merge](../../dsh-learn-roadmap-71/checklist.md#owner-approval-for-merge) accepts the installed evidence and waives page two and disposable cleanup as merge blockers. Neither passed. Ticket 44 is resolved as an accepted operational limitation; the other 43 tickets are resolved with their existing independent reviews. The exact 43180 stand, disposable data and worktree remain reserved and untouched. No recovery or owner deployment was authorized.
