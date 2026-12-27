# Refactoring after each milestone

The owner decided on 2026-12-26 that the whole project is checked against one [checklist](refactoring-checklist.md) after every milestone, while he tries the product, so that the code does not degrade as it grows. [WORKFLOW.md](../../WORKFLOW.md#route-refactoring-task) holds the route; this file holds the steps and the limits.

A refactoring is a Task of the [map](../../.scratch/dsh-learn-roadmap/map.md#order-of-work), numbers 71–76. It is blocked by every Task of its milestone, like the acceptance, and runs beside it. The acceptance closes last, so nothing of the next milestone starts before both are done.

**Two stages** (owner, 2026-12-27), from Task 72 on: one Task finds and plans, then several Tasks correct at the same time, each in its own Session with its own review and merge. Task 71 did everything in one Session: its second group had its last ticket ready at 19:11 and the third began at 20:06, because review, corrections and merging of the whole group stood between them, and tickets whose blockers were ready at 18:13 waited as well. Task 71 itself finishes in its one Session.

## Steps

Steps 1 to 5 are the first stage, step 6 is the second, and steps 7 to 9 close both.

1. **Claim** it together with the acceptance Task, by step 1 of the larger route. These two are the only Task runs until the division is merged.
2. **Survey** with `/improve-codebase-architecture` and the [text](#texts) below. Follow the [survey operating steps](#survey-operating-steps) at every milestone. Keep the [record](#record) at `.scratch/dsh-learn-roadmap-<NN>/checklist.md`. The survey is complete only after independent coverage review closes every gap.
3. **Choose.** While any coverage gap is open, keep ticket selection pending and return only the affected work to Survey. Once the independent review is complete, Dot reads the record and assigns a correction and observable proof to every confirmed finding, regardless of severity. Group common causes, keep every original ID traceable, and apply the [disposition rules](#what-a-finding-is) before approving the specification.
4. **`/to-spec`**, then **`/to-tickets`**, with the texts of the larger route. The spec names, for each change, the files today, the shape afterwards, the interface that stays, and the tests that prove it.
5. **Divide** the tickets into parallel refactoring Tasks, as [Division](#division) says, and publish the plan in a pull request with `Refs #<issue>`. Dot reads the division before the merge. After the merge the new Tasks get their issues, cards and blockers, and this Task waits.
6. **Correct** in the parallel Tasks, each by [its own route](#parallel-tasks). When all are merged, this Task goes on from the new `origin/main`.
7. **Second pass.** Other fresh subagents answer the items with findings again and groups A to C for the changed files; run `pnpm run measure` again. Independently recheck [test pruning](#prune-low-value-tests) for lost obligations or unaddressed redundancy. Done when no confirmed finding of any severity remains open, corrections and evidence-supported reclassifications are verified, and the record has both columns of numbers. A number that got worse has its reason there. Send newly found issues through the same disposition rules before the product check. What it finds is corrected as tickets of this Task.
8. **Product check** of every scenario merged so far, and the whole script of the acceptance of this milestone, on the disposable stand of this Task.
9. **`/pr`** and merge. Then the acceptance goes on with its [step 6](acceptance.md#steps).

What the owner says meanwhile reaches these Tasks at once: code that one of his remarks will change or remove leaves the refactoring.

## Division

- **By what is written.** Every file that a ticket changes, tests and fixtures included, belongs to exactly one Task. Findings with one cause stay together, and so do tickets that block each other. A change that several Tasks need, such as a shared rule or tool, is made in this Task before the plan is published.
- **Three Tasks** of about equal work, because `max_active_tasks` is 5 and the acceptance and this Task hold two places. Fewer if the files do not divide cleanly. The planning number of 3–6 tickets does not apply to them. More Tasks at once are not faster: with ten implementers in Task 71 more than half of their time went into waiting for checks on the eight cores.
- **Between the Tasks no blockers.** If one is needed, the division is wrong: move the ticket.
- **Description** by the [template](task-description-template.md), with the next free numbers, `**Route:** refactoring, parallel`, the finding IDs, the tickets in order and the list of files it may write. `**Blocked by:**` names the acceptance and the refactoring of the milestone before, which are done. The map lists the Tasks in the milestone, and this Task and the acceptance get them as blockers, so that neither closes early.
- Every finding ID stands in exactly one Task, and the record says in which.

## Parallel Tasks

1. **Claim** all of them at once, each with its own Session, worktree and branch, by step 1 of the larger route. Survey, specification and tickets exist already.
2. **`/implement-spec`** with [behaviour kept](#behaviour-stays), without waves: a ticket starts as soon as its own blockers are `resolved`, and an implementer that is done makes room for the next ticket. The Session merges each finished ticket at once.
3. **One review** of the whole Task at its end by fresh `reviewer` subagents, then corrections and one recheck. No review per group.
4. **`/pr`** and merge as [the workflow](../../WORKFLOW.md#pull-request-and-merge) says, in the order in which they are ready: merge `origin/main`, repeat the checks, merge. No product check here; the closing steps do it once for all.

A Task writes only its own files. When it needs another one, its Session asks Dot, who gives the file to one of the two Tasks. A new finding goes to the survey Task, and is corrected at once only inside the own files.

## Survey operating steps

1. **Pin.** Record the full Git commit ID of the source and the full commit ID that supplies `docs/agents/refactoring-checklist.md`, with its blob ID. The checklist can come from the source commit or a separate recorded commit. Resolve any starting ref with `git rev-parse --verify "$ref^{commit}"` and the checklist blob with `git rev-parse "$checklist:docs/agents/refactoring-checklist.md"`, where `checklist` is the recorded checklist commit. Read pinned files with `git show "$commit:$path"` using the relevant commit and repository-relative path, not files from a moving working tree. For a rule or shared boundary the evidence relies on, cite its pinned path and lines too.
2. **Classify.** From the repository, enumerate the full source tree with `git ls-tree -r -z --full-tree "$source"`, where `source` is the recorded source commit. Preserve exact repository-relative paths: split entries at NUL and separate path from mode, type and object ID at the first tab. Account for each entry exactly once as included, excluded with a reason, or unresolved. Include all scoped authored product code, tests and authored fixtures, tooling, CI/build/lint/stand code and configuration, and authored probes and prototypes, changed or not. Classify mixed directories by path. For each excluded path, cite the pinned provenance or role that makes it generated output or a capture, a vendor original, a non-code asset or reference material. For example, check the [tracked type-check shim](../../packages/learn/generated-remote.d.ts) as authored input despite its name, and distinguish [authored experiment inputs from runner reports](../../.scratch/experiments/README.md#exercism) and [RPC generator captures](../../.scratch/experiments/README.md#rpc) using the pinned files. Git tracking, ignore or lint rules, names and the diff do not establish provenance. Keep unknown classifications visible as unresolved; they block completion.
3. **Assign.** List exact included paths in disjoint named area shards, with one named primary owner per shard and exactly one primary owner per path. Use feature, shared storage, Client and tooling areas where useful; split large areas by explicit path lists. Compare the classified paths against the pinned tree, and the union of shard paths against the included set; look for omissions, duplicates and extra paths, not just unequal counts. Use `dsh-orchestration` and native `subagent` calls to start fresh owners in parallel within available capacity. Supply both pins, the exact shard paths, applicable procedure and required evidence. While waiting, the parent [stays in the turn](../../AGENTS.md#end-of-a-turn-in-a-task-session) with `wait_agent` (`timeout_ms: 3600000`), handles each arrival and waits again as needed. See [the Task's installed tool-catalog citations](../../.scratch/dsh-learn-roadmap/issues/78-refactoring-survey-and-patterns.md#L81).
4. **Read and compare.** Each owner reads every assigned path and records what was examined. In one pass, assess every checklist item across the shard, not just at the locations cited for individual results. Record `clean` or a finding ID only with exact pinned locations and reasoning, or `n/a` with a specific reason. Mark missing, stale or unsupported results `incomplete`, including unjustified `n/a`. For the milestone Survey, these evidence rules take precedence over the checklist's general **One pass** shorthand: a search alone or bare `n/a` is not enough. Have a separate subagent compare areas for items 6–11 and for item 42 candidates that cross ownership boundaries, citing all relevant areas, pinned locations and reasoning without assigning any path twice. For item 42 use [the pinned checklist](refactoring-checklist.md#b-dry-and-yagni) and the [design pattern catalog](design-pattern-catalog.md) to compare the candidate with applicable simpler alternatives; a supported choice of no pattern is valid. Merge findings only when evidence shows a common root cause, and retain every location and item reference, with original finding IDs traceable to the merged ID. Similar symptoms alone do not establish a common cause. The diff, CodeGraph and measurement results can guide reading order, never inclusion, evidence or completion.
5. **Verify before Choose.** Give a fresh independent reviewer (not a shard owner or the cross-area reader) both pins and the record. The reviewer re-derives the inventory from the source tree, checks each exclusion and reconciles exact primary assignments for omissions, duplicates and extra paths. They read the actual pinned paths, checklist items, item evidence and cross-area evidence, checking applicability, coverage and reasoning rather than accepting a report or search result. Record the reviewer's conclusions and open gaps at these pins. Send gaps back to Survey and have the reviewer check their resolution before choosing any tickets. Supported findings can coexist with complete coverage. Set checks, counts, searches and filled cells do not prove semantic coverage. This review does not replace the [second pass](#steps) after implementation.

**Before measurement.** At milestone 1, collect the `pnpm run measure` baseline immediately when the [first implementation ticket of Task 71](../../.scratch/dsh-learn-roadmap/issues/71-refactor-milestone-1.md#L32) makes the command available. Measure the pinned pre-refactor source before changing any measured code, using the tool from its own revision if the pin does not contain it. At later milestones, collect the baseline against the source pin as soon as it is recorded, before changing any measured code. Record the measured source commit and, if different, the commit that supplies the tool. This baseline is diagnostic, not a gate for Survey or Choose.

### Resume

At the same pins, retain supported work and reassign only missing or stale paths, item results or cross-area comparisons in the affected shards. On a repin, record old and new pins, reconcile added, removed and reclassified paths and any change of primary assignment, then check changed source, rules, shared dependencies and cross-area evidence for affected results. Check consumers of a changed boundary even in shards with no local changes. Keep an earlier result only when its applicability to the new pins is established; record why and cite its applicable locations at the new pins. Otherwise mark it stale, assign just the affected work, and repeat independent coverage review at the current pins before Choose.

## What a finding is

It names the item of the checklist, file and line, and the harm: which future change has to touch several places, what can go wrong, or how many files one has to open to understand one behaviour. Taste is no finding.

For milestone refactoring Tasks 71–76, including Task 71, the owner's decision of 2026-12-27 16:13 Moscow time requires correcting every confirmed finding, including a minor in a file not otherwise touched. Severity orders corrections; it does not excuse one. This overrides the general [review severity gate](../../WORKFLOW.md#review) only for this route and does not change pinned Survey criteria or reopen verified coverage.

| Severity | Meaning | Treatment |
| --- | --- | --- |
| Critical | A rule of the product, data or security is already broken | Corrected first, as a [defect](#behaviour-stays) |
| Major | The next change will probably break something, or has to be made in more than one place | Corrected with the other findings of the same cause or seam |
| Minor | Reads worse than it could | Corrected with the smallest preserving change, even outside the files already touched |

Use the smallest correction that addresses the harm. Close an owned evidence gap with a targeted own-code check or a precise correction of what the documentation claims; record an external certification limit as a limit, not a product defect or a reason to run vendor tests. Authored historical examples can be corrected while retaining dated results and generated captures unchanged and preserving the original observation; cite the original pin. If evidence shows a candidate is not a real finding, the reviewer who last checked it confirms the reclassification and records why. If a necessary correction risks stored data, security or an approved behaviour, or is hard to undo, take that decision to Dot and keep the finding open until resolved.

## Behaviour stays

- Contracts, stored records, texts, error codes and the order of writes stay as they are. Move tests without changing expected values. [Approved test pruning](#prune-low-value-tests) can remove or replace a low-value test, never a unique expected behaviour.
- Code without a test for the behaviour that is about to move gets that test first, against the old code.
- A defect gets its own ticket with a failing test and its own `fix` commit. If the owner can see its effect, it is added to his list of remarks.
- Moving and changing are separate commits.
- Every ticket leaves less than it found: fewer files, exports, lines, states or ways to do the same thing. Otherwise it says why. New functions, dependencies and options belong to other Tasks.

## Prune low-value tests

For milestone refactoring Tasks 71–76 only (owner, 2026-12-27 16:56 Moscow time), actively prune low-value tests across the **whole authored test suite**, including otherwise untouched files. This is checklist item 43, not a change to ordinary Task review. Use the Survey pin and prior evidence; classify tests by owned seam without redoing unrelated Survey items. For Task 71 add this targeted inventory after the measurement-only first group and before Dot approves group 2. In later Tasks do it before the plan is approved.

1. **Inventory.** Assign disjoint test ownership groups, including mounted, native, offline, end-to-end and authored historical tests. Account for manual checks and fixtures by role. Inspect actual assertions and parameter rows; similar names and counts are not proof of duplication. Deduplicate proposals across groups before choosing.
2. **Choose the smallest sufficient proof.** Delete tests of vendor behavior unless they witness a unique owned adapter contract. Keep one ordinary actual integration per owned connection and substitute for its edges, asserting our arguments, results and error translation. Retain the meaningful end-to-end path for facts that cannot be observed at a simpler reliable seam. Delete or merge exact duplicate risks; retain separate branches, boundary values, regressions, authorization, data safety, recovery and cancellation. Parameterize only where case readability improves.
3. **Reject empty or self-fulfilling assertions.** Remove a test that just copies implementation, follows a mock's own answer, or pins snapshots, call counts or ordering without an observable obligation. Keep interactions that are requirements, such as a single confirmed write or no dispatch for invalid input. If the test holds a unique owned risk, keep it or establish a precise, independently expected behavioral replacement first. Slow or flaky is not a deletion reason; diagnose separately. No weaker checks, lower coverage or timeout gates, reduction quota, or vendor tests.
4. **Show the preservation proof.** Before each removal or merge record exact file/test, the owned behavior at risk, why there is no owned obligation or the named surviving equivalent, and which original regression or distinct condition remains. An independent reviewer verifies the classification and absence of lost obligations; keep uncertain cases until evidence resolves them. After implementation recheck confirmed redundancies and report before/after counts by affected test group, removed/merged/replaced categories, preserved checks and known limits.

The rationale comes from Google’s [behavior tests](https://testing.googleblog.com/2013/08/testing-on-toilet-test-behavior-not.html), [change detector tests](https://testing.googleblog.com/2015/01/testing-on-toilet-change-detector-tests.html), [end-to-end scope](https://testing.googleblog.com/2016/09/testing-on-toilet-what-makes-good-end.html) and [ownership of test doubles](https://testing.googleblog.com/2020/07/testing-on-toilet-dont-mock-types-you.html), and Microsoft’s [unit testing guidance](https://learn.microsoft.com/en-us/dotnet/core/testing/unit-testing-best-practices): independently check observable results, keep larger checks for obligations smaller seams cannot see, and avoid substitutes that mirror a vendor interface throughout the suite. The inventory, one ordinary real integration per connection and unchanged gates are this project's rules.

## Record

Keep one `.scratch/dsh-learn-roadmap-<NN>/checklist.md` on the refactoring Task branch. Use these sections in that record:

| Section | Contents |
| --- | --- |
| Pins | Full source and checklist commit IDs and checklist blob ID; use these for all citations unless a different input pin is given. |
| Inventory and assignments | One entry per exact path in the source tree: inclusion, justified exclusion or unresolved with reason. Included paths name their primary shard; list each shard's named primary owner and exact paths. |
| Path evidence | For each included path, record whether it was read, the pinned path and relevant lines or whole-file scope, and what was checked; leave missing or stale work visible. |
| Item answers | One row per checklist item and one column per shard. Keep each cell to one line, linking to details in this record as needed: `clean` with locations and reasoning, finding IDs backed by locations and reasoning, reasoned `n/a`, or `incomplete` with the gap. |
| Cross-area comparisons | Results for items 6–11 and cross-owner item 42 candidates, with compared shards, locations, reasoning and any gaps. Record why a comparison does not apply instead of leaving it out. |
| Findings | ID, item references, exact pinned locations, concrete harm, severity and decision; preserve original IDs when merging. For pattern candidates include the item 42 decision, net gain and costs, and tests at observable interfaces for proposed refactors. |
| Independent verification | Reviewer, pins, inventory and assignment reconciliation, findings about evidence coverage, and open gaps or their verified resolutions. Record whether coverage is complete or Choose is pending. |
| Resume | Retained, missing and stale work, what makes evidence reusable or not, and targeted assignments; on repin record input and boundary changes, reconciled paths and current applicability. |
| Measurements and second pass | Keep the `pnpm run measure` before and after columns, their measured source revisions and any separate tool revision, and the later second-pass results. |
| Test pruning | Keep the pinned authored-test inventory, independently verified candidate dispositions and exact surviving evidence, planned overlaps, and actual before/after test counts, affected groups and limits. |

The numbers show where to look. They are no goals and no gates: a file is merged or split because a reader gains, not because a number moves.

## Texts

`/improve-codebase-architecture` (step 2):

> In `docs/agents/refactoring.md`, follow the [survey operating steps](#survey-operating-steps) at this milestone. Pin source and checklist, classify the full tracked tree, and give every included path one primary owner in an explicit shard; the diff and numbers only order reading. Run native parallel DSH subagents within capacity and stay in the turn using `wait_agent` with `timeout_ms: 3600000`. Record path and item evidence for each shard, cross-area comparisons for items 6–11 and cross-owner item 42 candidates, and root-cause findings without losing locations or item references. On resume, keep supported results and reassign only missing or stale evidence after reconciling any changed pins and shared boundaries. Have a fresh reviewer re-derive the inventory and read the pinned evidence before Choose; any open gap keeps Choose pending. Instead of the skill's HTML report and question, use the [existing record](#record). Change no code, start no server, commit and push the record on the Task branch, and report findings by severity. Dot chooses after coverage is verified.
