# Refactoring after each milestone

The owner decided on 2026-12-26 that the whole project is checked against one [checklist](refactoring-checklist.md) after every milestone, while he tries the product, so that the code does not degrade as it grows. [WORKFLOW.md](../../WORKFLOW.md#route-refactoring-task) holds the route; this file holds the steps and the limits.

A refactoring is a Task of the [map](../../.scratch/dsh-learn-roadmap/map.md#order-of-work), numbers 71–76. It is blocked by every Task of its milestone, like the acceptance, and runs beside it. The acceptance closes last, so nothing of the next milestone starts before both are done.

## Steps

1. **Claim** it together with the acceptance Task, by step 1 of the larger route. These two are the only Task runs.
2. **Survey**, complex, with `/improve-codebase-architecture` and the [text](#texts) below. `pnpm run measure`, which Task 71 adds, gives the numbers; one fresh `reviewer` subagent per area answers the [checklist](refactoring-checklist.md) in one pass, all of them in parallel, and one more compares the areas for items 6 to 11. The areas are the feature folders, the shared storage, the client, and scripts with tests. The result is `.scratch/dsh-learn-roadmap-<NN>/checklist.md` in the form of the [record](#record). Done when every cell of the table is filled.
3. **Choose.** Dot reads the record itself and decides which findings become tickets ([limits](#what-a-finding-is)). The others stay in the record with their reason.
4. **`/to-spec`**, then **`/to-tickets`**, both complex, with the texts of the larger route. The spec names, for each change, the files today, the shape afterwards, the interface that stays, and the tests that prove it.
5. **`/implement-spec`** once per ticket group, as in the larger route, with [behaviour kept](#behaviour-stays).
6. **Second pass.** Other fresh `reviewer` subagents answer the items with findings again, and groups A to C for the changed files, and `pnpm run measure` runs again. Done when no critical or major finding is open and the record has both columns of numbers. A number that got worse has its reason there.
7. **Product check** of every scenario merged so far, and the whole script of the acceptance of this milestone, on the disposable stand of this Task.
8. **`/pr`** and merge. Then the acceptance goes on with its [step 6](acceptance.md#steps).

What the owner says meanwhile reaches this Task at once: code that one of his remarks will change or remove leaves the refactoring.

## What a finding is

It names the item of the checklist, file and line, and the harm: which future change has to touch several places, what can go wrong, or how many files one has to open to understand one behaviour. Taste is no finding.

| Severity | Meaning | Decision |
| --- | --- | --- |
| Critical | A rule of the product, data or security is already broken | Corrected first, as a [defect](#behaviour-stays) |
| Major | The next change will probably break something, or has to be made in more than one place | A ticket |
| Minor | Reads worse than it could | Done only in a file that a ticket changes anyway |

## Behaviour stays

- Contracts, stored records, texts, error codes and the order of writes stay as they are. Expected values of existing tests stay; tests change only in imports, set-up and place.
- Code without a test for the behaviour that is about to move gets that test first, against the old code.
- A defect gets its own ticket with a failing test and its own `fix` commit. If the owner can see its effect, it is added to his list of remarks.
- Moving and changing are separate commits.
- Every ticket leaves less than it found: fewer files, exports, lines, states or ways to do the same thing. Otherwise it says why. New functions, dependencies and options belong to other Tasks.

## Record

`.scratch/dsh-learn-roadmap-<NN>/checklist.md` holds three tables: the numbers of `pnpm run measure` before and after, the answers (one row per item, one column per area, at most one line per cell), and the findings.

| Finding | Item | Place | Harm | Severity | Decision |
| --- | --- | --- | --- | --- | --- |
| 1 | 9 | `docker-check-adapter.ts:45`, `status-validation.ts:5`, `runner-report.ts:1` | A stricter guard has to be made in three files | Major | Ticket 02 |

The numbers show where to look. They are no goals and no gates: a file is merged or split because a reader gains, not because a number moves.

## Texts

`/improve-codebase-architecture` (step 2):

> Survey the whole repository as [Refactoring after each milestone](docs/agents/refactoring.md#steps) says. Read all code that changed since the last refactoring, the code it calls, and the places that the numbers name; for Tasks 71 and 76 read all code. This replaces the HTML report and the question of your skill: write the record instead, change no code, start no server, commit and push the record, and report the findings by severity. Dot chooses.
