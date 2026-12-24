# 44: Review the coverage of the PRD and the technical design

**Stage:** Stage 6: export, import, quoting and the rest

**Blocked by:** 05, 06, 07, 08, 09, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60

**Issue:** #70

**Status:** needs-triage

**Route:** document Task ([WORKFLOW.md](../../../WORKFLOW.md#route-larger-task)).

**Sources:** [PRD](../../dsh-learn/prd.md) §1 (lines 8–20), §2 (lines 21–53), §2.1 (lines 23–32), §2.2 (lines 33–44), §2.3 (lines 45–53), §11 (lines 422–456), §12 (lines 457–468), §14 (lines 483–571); [technical design](../../dsh-learn/technical-design.md), all sections; [business logic](../../../docs/business-logic/README.md) with the [decisions of the owner](../../../docs/business-logic/README.md#решения-владельца), the [Tasks and their rules](../../../docs/business-logic/README.md#задачи-и-правила) and the [open questions](../../../docs/business-logic/owner-questions.md); [catalogue of operations](../../../docs/contracts/operations.md) and [checks on a running DSH](../../../docs/contracts/README.md#что-проверить-на-работающем-dsh); [map](../map.md), [screens](../screens.md); the merged Tasks with their pull requests

**Designs:** none: this Task has no panel screen.

**Owns:** PRD §1, §2, §2.1, §2.2, §2.3, §11, §12, §14

**Tickets:** about 3.

## Context

The automated roadmap check proves that sections, scenarios and screen states have owners; it does not prove that the claimed behavior was delivered. This is a document task.

## Goal

Give the owner a requirement-by-requirement account of delivery and a named follow-up for each uncovered requirement.

## Scope

- **Write one account of delivery,** `.scratch/dsh-learn-roadmap/coverage.md`. It compares what was agreed with what was merged and with the evidence for it. It runs no product and no stand, and it repeats no check of another Task.
- **What gets a row:**

  | Source | One row for |
  | --- | --- |
  | [PRD](../../dsh-learn/prd.md) | every section, every decision of §14 and every scenario of §11 |
  | [Technical design](../../dsh-learn/technical-design.md) | every section and every point of §10 |
  | [Rules](../../../docs/business-logic/README.md) | every rule; the account shows a rule group as one row and names each rule that differs from the row |
  | [Decisions of the owner](../../../docs/business-logic/README.md#решения-владельца) | every decision |
  | [Operations](../../../docs/contracts/operations.md#операции-по-задачам) | every operation, with the internal actions of the server and the [actions without an operation](../../../docs/contracts/operations.md#действия-без-операции) |
  | [Checks on a running DSH](../../../docs/contracts/README.md#что-проверить-на-работающем-dsh) | every entry |
  | [Screens](../screens.md) | every group, and every requirement that has no screen |

- **A row says:** the source, the delivering Task and its pull request, the evidence, the state from the table below, and the follow-up when the state is not "proved".
- **Which Task owns what** comes from the `Owns` lines and from the [map](../map.md), read by the functions of `scripts/roadmap`. The list of rules and Tasks is generated, not typed, so that a rule added later cannot be missed. A Task that only mentions a rule has not delivered it: read its table of rules and its criteria.
- **Evidence** is a named test in the merged code, an output or a result recorded in the Task or its pull request, with version and date. A ticked criterion without such a record is not evidence. When a later Task changed the same behaviour, the evidence must be from then or later; otherwise the row is "delivered, not proved".
- **Contracts against the product, without starting it:** compare the methods in the generated `./remote` contribution, the registered tools with their kinds, the HTTP routes and the error codes in the merged code with the catalogue. Each difference is a row.
- **Themes and shared rules of the panel** are checked across all panel Tasks: evidence in base Light and Dark and in `dsh-claude-style` Light and Dark, contrast of at least 3:1 for essential borders and focus, one loading indicator per request (NAV-46).
- **A gap** leads to a follow-up. If a Task already owns it, link that Task. If none does, write a new Task by the [template](../../../docs/agents/task-description-template.md) with the next free number and `needs-triage`; the owner decides whether and when it is done. The new Task names the requirement in `Shares`; its owner does not change. The audit repairs nothing, neither code nor a rule: a defect that is found on the way gets its own Task too. An error in a document is reported in the account and corrected by its own change.
- **Requirements are not invented.** What no agreed source demands is no gap. A wish that comes up goes to the owner as a question.

**Local and cloud processing** are judged apart, each by its own evidence: the local parts by Tasks 46, 47, 49, 53 and 38, the cloud services by [Task 55](55-cloud-processing.md). "Deferred" is only what the owner has decided to leave out.

## Business logic

None: an audit implements no rule, it accounts for all of them.

**Actors.** The author of the review compares and writes. A second reader checks the rows against their evidence. The owner receives the result and decides about follow-ups and open proposals.

**States of a row.**

| State | When | Follow-up |
| --- | --- | --- |
| Proved | Merged, and the evidence shows the required behaviour | None |
| Partly proved | A part, a system or a case has no evidence; the row names it | Yes |
| Delivered, not proved | Merged, but the evidence is missing, older than a later change, or shows something else | Yes |
| Blocked | The check needs a computer, a service or an access that was not there; the row names what is missing | Yes, with the condition |
| Not delivered | No merged Task delivers it | Yes |
| Deferred | The owner has decided to leave it out for now or for good; the row names his decision | None |

"Blocked", "partly proved" and "delivered, not proved" are never counted as proved in a total.

**Status of the requirement.** The account keeps apart what was approved, what comes from the design and what is a proposal. A delivered proposal that the owner has not confirmed is listed for him with its question number or with "no question asked". A deliberate difference from Stepik is no gap when the document names its reason.

**Where the evidence of the wide checks is.** The audit reads these Tasks and does not repeat them:

| Promise | Evidence to read |
| --- | --- |
| Scenarios of PRD §11 | The Task that names the scenario in `Owns`; its last product check, which repeats the scenarios of the Tasks merged before |
| macOS, Linux and Windows (scenario 30; TD §10, points 13 and 14) | The matrix of [Task 37](37-platforms-updates.md#acceptance-criteria), cell by cell. A pair of system and architecture without a computer stays "blocked" in the account and is named in the summary. CI on three systems proves the offline code only. The systems of the [processing environment](46-processing-environment.md#acceptance-criteria) and of its parts have their own evidence |
| Checked solutions before a generated exercise is ready (TD §10, point 12) | [Task 34](34-executable-generation.md#acceptance-criteria); a passing matrix does not replace it |
| Import after a saved refusal of the practice (TD §10, point 9; scenario 29) | [Task 43](43-import-course.md#acceptance-criteria), beside the matrix of Task 37 |
| Closed container for code (TD §10, points 6 and 7) | [Task 56](56-closed-container.md#acceptance-criteria), on each system again Task 37 |
| Update, return to an older version and removal without loss | [Task 54](54-safe-storage.md#acceptance-criteria) for the store and the storage of others, [Task 60](60-write-and-recover.md#acceptance-criteria) for the files, Task 37 and Task 46 for the two environments |
| Licences and notices (TD §9) | Task 37 for the file in the package; compare it with the shipped libraries, images and models that the Tasks name |

**Edge cases.** Two Tasks claim one rule, or each points at the other: the row is "not delivered" until one shows it. A rule was changed after its Task was merged. A Task was split, and its pull request covers only a part. The evidence lies on another computer or in a folder that Git ignores: cite the record in the pull request; without one the row is "delivered, not proved". A scenario passes in parts in several Tasks, and nobody ran it as a whole: "partly proved".

## Data

None: the product stores nothing for this Task. Its results are the account in the repository, the new Task files and their rows in the map. Neither holds personal data, course texts of the owner, session identifiers or keys.

## Contract

None: an audit owns no operation and calls none. The operations and error codes of the other Tasks are compared with the [catalogue](../../../docs/contracts/operations.md) as Scope says.

## Dependencies

- Blocking: the Tasks in `Blocked by`; their titles, order and results are in the [map](../map.md) and are not repeated here, so that this file does not go stale. From each the audit takes the merged pull request, the result recorded in the Task file and the ticked criteria.
- Inherited: the document Tasks of stage 0 with their decisions on interfaces, storage, the execution server and materials.

## Acceptance Criteria

- [ ] Every item of the source table in Scope has a row with source, Task, pull request, evidence and one of the six states; a generated comparison finds no section, scenario, rule, decision or operation without a row.
- [ ] Every row that is "proved" leads to evidence that a second reader found and that shows the stated behaviour; no row rests on ownership or on a ticked criterion alone.
- [ ] Every other row except a deferred one links a follow-up Task with an own scope; a new Task was written only where none existed, and nothing was repaired in this review.
- [ ] Blocked systems, services and accesses stand by name in the summary, each with what is missing, and are not counted as proved.
- [ ] The owner receives a short report in Russian: what is proved, what is not, the list of follow-ups in a proposed order, and the delivered proposals that he has not confirmed yet.

## Testing

- `pnpm exec vitest run --project node tests/tooling/roadmap.test.ts` for the structure of the roadmap, with the new Tasks in it. It proves ownership, not behaviour.
- The generated comparison is run once with a removed row and once with an unknown rule and reports both.
- The second reader opens the evidence of all rows of the scenarios and of every tenth other proved row; one wrong row in a group means that the whole group is read again.
- Check the links and `pnpm run check`. No stand, model or other computer is needed; the product check of [WORKFLOW.md](../../../WORKFLOW.md) does not apply to a document Task.

## Out of Scope

Acceptance runs of the packaged plugin, repairs, new features, the release and the installation into the owner's DSH. Missing evidence is not produced here: the follow-up Task does that. Requirements beyond the agreed PRD, technical design, rules and contracts are not part of the review.
