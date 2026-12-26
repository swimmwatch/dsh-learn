# Refactoring after each milestone

The owner decided on 2026-12-26 that the whole project is checked against one checklist after every milestone, while he tries the product, so that the code does not degrade as it grows. [WORKFLOW.md](../../WORKFLOW.md#route-refactoring-task) holds the route; this file holds the steps, the checklist and the limits.

A refactoring is a Task of the [map](../../.scratch/dsh-learn-roadmap/map.md#order-of-work), numbers 71–76. It is blocked by every Task of its milestone, like the acceptance, and runs beside it. The acceptance closes last, so nothing of the next milestone starts before both are done.

## Steps

1. **Claim** it together with the acceptance Task, by step 1 of the larger route. These two are the only Task runs.
2. **Survey** with `/improve-codebase-architecture` and the [text](#texts) below. `pnpm run measure`, which Task 71 adds, gives the numbers; one fresh subagent per area answers every item of the [checklist](#checklist) for its area, and one more answers R06–R14 across the areas. The areas are the feature folders, the shared storage, the client, and scripts with tests. The result is `.scratch/dsh-learn-roadmap-<NN>/checklist.md` in the form of the [record](#record). Done when every cell of the table is filled.
3. **Choose.** Dot reads the record itself and decides which findings become tickets ([limits](#what-a-finding-is)). The others stay in the record with their reason.
4. **`/to-spec`**, then **`/to-tickets`**, with the texts of the larger route. The spec names, for each change, the files today, the shape afterwards, the interface that stays, and the tests that prove it.
5. **`/implement-spec`** once per ticket group, as in the larger route, with [behaviour kept](#behaviour-stays).
6. **Second pass.** Other fresh subagents go through the checklist again on the changed code, and `pnpm run measure` runs again. Done when no critical or major finding is open and the record has both columns of numbers. A number that got worse has its reason there.
7. **Product check** of every scenario merged so far, and the whole script of the acceptance of this milestone, on the disposable stand of this Task.
8. **`/pr`** and merge. Then the acceptance goes on with its [step 6](acceptance.md#steps).

What the owner says meanwhile reaches this Task at once: code that one of his remarks will change or remove leaves the refactoring.

## What a finding is

It names the item, file and line, and the harm: which future change has to touch several places, what can go wrong, or how many files one has to open to understand one behaviour. Taste is no finding.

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

## Checklist

Every item gets an answer for every area: `clean` with what was read or searched, the numbers of its findings, or `not applicable` with the reason. The words module, interface, depth, seam and the deletion test are those of the skill `codebase-design`.

### Shape

| Item | Must hold | How it is checked |
| --- | --- | --- |
| R01 | One behaviour is understood in one place | Trace the three main flows of the area from entry to storage and list the files opened. A file with one importer gets the deletion test; if the reader gains, it is merged into that importer |
| R02 | A file has one reason to change and its name says which; a folder groups by responsibility | Read every file over 200 lines, every folder over 20 files and every name that says how instead of what, such as `bind`, `handle`, `utils` |
| R03 | Our interfaces have names | Search `Parameters<`, `ReturnType<`, types taken by index and numbered keys such as `steps[6]`. Ours become named types and named keys beside their owner. Only a foreign type without an exported name stays derived |
| R04 | Values that travel together are one value | List functions with more than four parameters, and groups of parameters that stand in three signatures |
| R05 | A module exports what others need | Every export with one user, or with tests as its only user, is hidden, merged, or has its second user named |

### Reuse

| Item | Must hold | How it is checked |
| --- | --- | --- |
| R06 | Every shared mechanism has one owner in [Shared mechanisms](../ARCHITECTURE.md#shared-mechanisms) and is used by all | For each row, search code that does the same in its own way: a write past the course queue, an own retry, temporary file, lock, error mapping or change event. New mechanisms of the milestone are in the table |
| R07 | A small helper exists once | Search helpers with the same name or the same body: guards, promisified calls, decoders, fixed results, formatting. One meaning, one owner; equal values with different meanings stay apart |
| R08 | The platform comes first | Compare own code over 30 lines without a rule of ours with DSH, Node, the browser and the installed dependencies |
| R09 | The panel is built from one set of parts | One component per element, tokens of `DESIGN.md`, one way to load, retry, show an error and an empty state |

### Boundaries

| Item | Must hold | How it is checked |
| --- | --- | --- |
| R10 | Dependencies follow the [architecture](../ARCHITECTURE.md#folder-map-and-imports), also where ESLint cannot see it | Look for composition that decides, a service that knows the transport or a stored envelope, a feature that reaches into another past its `index.ts`, a type that carries a storage record outwards |
| R11 | Every rule of the product is decided in one place | For each status, threshold, limit, order and permission find where it is decided. Panel, tools and RPC call that place |
| R12 | Every constant, code and state has one owner, and unions derive from it | Search repeated literals of limits, codes, routes, states and keys |
| R13 | Calculation and effect are apart | Transformations are pure functions; changing state has one object as owner; a class exists for state, lifecycle or the order of operations |
| R14 | Every abstraction is earned | List interfaces, factories, options and generics with one use. They need two real users, a real substitute in tests, or a lifecycle; otherwise they are inlined. A shape repeated three times without a name gets the fitting pattern |

### Reliability

| Item | Must hold | How it is checked |
| --- | --- | --- |
| R15 | An error keeps its type and cause and is translated once, at the transport | Read every `catch`. An empty one has its reason in the code and hides no unknown outcome |
| R16 | What is opened is released, in reverse order, after success, failure and cancellation | List files, processes, timers, listeners, subscriptions and temporary files with the line that releases each |
| R17 | A write decides on the current state inside the course queue; a late or repeated answer changes nothing | Follow every write and every reply in the panel |
| R18 | Input is checked where trust ends; logs hold no learner content, key or foreign path | Read every entry point and every log call |

### Leftovers

| Item | Must hold | How it is checked |
| --- | --- | --- |
| R19 | Nothing is dead | Look past `knip`: branches, options, fields, fixtures and texts of behaviour that was removed or never used |
| R20 | Comments say why and are true; documents describe the code of today | Remove history, Task numbers and experiments from comments; compare `docs/ARCHITECTURE.md` and the README with the code |
| R21 | One word per concept, the one of `GLOSSARY.md` | Compare the names of the area with the glossary |

### Tests

| Item | Must hold | How it is checked |
| --- | --- | --- |
| R22 | A test goes through the interface and would survive a rewrite | Look for tests that read source text, count calls or import a private file |
| R23 | A rule is tested at one level, plus one path through the composed plugin | Compare the tests of a rule across levels; merge copies and share fixtures. [What to test](../../AGENTS.md#what-to-test) applies |

### Rules

| Item | Must hold | How it is checked |
| --- | --- | --- |
| R24 | No rule, limit or prompt of ours forces worse code | For each finding seen three times, ask what produced it. The cause is changed in this Task |
| R25 | A finding that came back gets a guard | A finding of an earlier record that appears again becomes a lint rule, a test or one line of `AGENTS.md` |

## Record

`.scratch/dsh-learn-roadmap-<NN>/checklist.md` holds three tables: the numbers of `pnpm run measure` before and after, the answers (one row per item, one column per area), and the findings.

| Finding | Item | Place | Harm | Severity | Decision |
| --- | --- | --- | --- | --- | --- |
| 1 | R07 | `docker-check-adapter.ts:45`, `status-validation.ts:5`, `runner-report.ts:1` | A stricter guard has to be made in three files | Major | Ticket 02 |

The numbers show where to look. They are no goals and no gates: a file is merged or split because a reader gains, not because a number moves.

## Texts

`/improve-codebase-architecture` (step 2):

> Survey the whole repository as [Refactoring after each milestone](docs/agents/refactoring.md#steps) says. Read all code that changed since the last refactoring, the code it calls, and the places that the numbers name; for Tasks 71 and 76 read all code. This replaces the HTML report and the question of your skill: write the record instead, change no code, start no server, commit and push the record, and report the findings by severity. Dot chooses.
