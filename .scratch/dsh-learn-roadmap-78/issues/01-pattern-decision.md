# 01: Decide on a pattern from evidence

**What to build:** A refactoring reviewer can make and verify a pattern decision using the same requirement in the agent guide and checklist, including a supported decision to keep simpler code. Covers D1, T1 and AC 1.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

**Screens, state IDs and snapshots:** None; developer rule only.

## Inputs

- Specification: [D1](../spec.md#L34-L36), [T1](../spec.md#L44-L48) and [AC 1](../spec.md#L54-L58).
- Task: [pattern scope](../../dsh-learn-roadmap/issues/78-refactoring-survey-and-patterns.md#L31-L33), [preparation decision](../../dsh-learn-roadmap/issues/78-refactoring-survey-and-patterns.md#L85-L87).
- Agent guide: [What to test](../../../AGENTS.md#L68-L76) and [Architecture and programming style](../../../AGENTS.md#L96-L109). Checklist: [instructions and group B](../../../docs/agents/refactoring-checklist.md#L3-L29), especially item 11.
- Architecture: [Shared mechanisms](../../../docs/ARCHITECTURE.md#L66-L86). Refactoring: [findings and preserved behaviour](../../../docs/agents/refactoring.md#L20-L36).

## Expected changes and evidence

- [Agent guide](../../../AGENTS.md) and [refactoring checklist](../../../docs/agents/refactoring-checklist.md): the matching rule and distinct item land in the same commit, with the existing abstraction item's wording aligned. Only this ticket edits those two files. Ticket 03 uses the distinct item in the survey procedure.
- T1 walkthrough: use a supported candidate, a candidate lacking demonstrated harm, and an evidence-backed no-pattern decision. Record the results, the commit containing both files, and the concrete behaviour-preserving tests the supported recommendation names. If the walkthrough cannot classify one of these correctly, correct the guide and checklist; no tool or application test is needed for this walkthrough.

## Acceptance criteria

- [ ] One commit adds the distinct pattern item and its matching source rule; the existing abstraction item retains demonstrated needs but no repetition trigger, mandatory pattern or quota.
- [ ] A candidate requires an exact file and line, concrete harm from demonstrated variation, responsibility, coupling or a future-change need, the pattern and fit, and a simpler alternative including direct code, no change, native DSH or an existing shared mechanism where relevant.
- [ ] The choice records net benefit and costs, and names tests of observable behaviour that will remain unchanged, including any affected contracts, records, messages, errors and write order.
- [ ] The recorded T1 walkthrough accepts a supported recommendation and a supported no-pattern choice, and rejects an unsupported proposal. It changes no product code and adds no gate.

## Comments

### Implementer self-check

Rule commit: `8b0434fb371f9b0b57dda8bc9eb7bf959e3d5246` (`docs: require evidence for pattern decisions`). The parent owns resolution and the later use of item 42 in the survey procedure.

| Rule | Location and finding | Check |
| --- | --- | --- |
| D1 and AC 1: the source rule and a distinct checklist item land together; the survey consumes the distinct ID | [Guide](../../../AGENTS.md#L109-L114) and [item 42](../../../docs/agents/refactoring-checklist.md#L31) have the same decision fields. 42 is in group B for ticket 03; no survey change here. | Inspect the paired rule diff and its commit; compare the requirement fields. |
| D1 and preparation: the general abstraction check keeps demonstrated variation, lifecycle or responsibility, with no repetition trigger, mandatory pattern or quota | [Guide rule](../../../AGENTS.md#L99) and [item 11](../../../docs/agents/refactoring-checklist.md#L28) agree. IDs 1–41 remain unchanged. | Compare the checklist IDs with the base and walk through the unsupported and no-pattern cases below. |
| Task scope, D1 and refactoring findings: require an exact location and demonstrated harm, not taste or speculation | [Guide](../../../AGENTS.md#L113-L114) requires a location and concrete harm from variation, responsibility, coupling or a specific future change. [Item 42](../../../docs/agents/refactoring-checklist.md#L31) rejects repetition or imagined use offered as harm. | The supported case identifies both sites and the extra coordinated edits; the factory case names a line but shows no harm. |
| D1 and preparation: name the candidate and fit, and compare the simpler alternatives | [Guide](../../../AGENTS.md#L113) and [item 42](../../../docs/agents/refactoring-checklist.md#L31) cover unchanged and direct code, native DSH and existing shared mechanisms where relevant. [Items 8 and 10](../../../docs/agents/refactoring-checklist.md#L25-L27) still prefer reuse. | The supported and no-pattern cases explicitly consider existing owners, rather than replacing them. |
| D1 and T1: record net gain and costs, reject weak proposals, accept reasoned no-pattern decisions | [Guide](../../../AGENTS.md#L114) and [item 42](../../../docs/agents/refactoring-checklist.md#L31) make all three judgments explicit. | All three walkthrough outcomes match the expectations stated above. |
| D1, T1 and preserved behaviour: name observable assertions for affected contracts, records, messages, errors and write order | [Guide](../../../AGENTS.md#L114) and [item 42](../../../docs/agents/refactoring-checklist.md#L31) require named tests; [preservation rules](../../../docs/agents/refactoring.md#L30-L36) remain unchanged. | The supported case below names independent expected literals and ordered effects. The assertions are proposed for a future refactor, not executed or added here. |
| T1 and What to test: verify the project rule; no product code, tool test or new gate | The [guide](../../../AGENTS.md#pattern-decisions) and [checklist](../../../docs/agents/refactoring-checklist.md#L31) are the sources to correct if the walkthrough fails; this issue is the only evidence file changed. | Manual fixture judgments, relative link and anchor checks, `git diff --check` and the existing `pnpm run check`. |

### T1 decision walkthrough

The observable seam was the documented decision a reviewer makes using the guide and checklist. All paths and examples in the cases below are synthetic. Before the edits, item 11 required a pattern for three repetitions; it could not reject the factory on the evidence given or accept the direct choice, and no matched decision check could verify all the fields of the supported case. After the edits:

| Case | Evidence and trade-off | Outcome |
| --- | --- | --- |
| Format Strategy | `fixture/export/preview.ts:18` and `fixture/export/publish.ts:42` each choose a renderer and a suffix independently for the same two formats. In the fixture's previous suffix change, two sites required edits and a missed edit made the preview filename disagree with publication. Leaving it unchanged keeps that coupling; a shared suffix function fixes only half the duplicated choice. Select one format strategy with ordinary functions that return the filename and render the content, leaving both workflows direct. Native DSH transport and the existing course write queue and record writer stay in place: none owns export format policy. The gain is one coordinated format decision; the cost is a strategy interface and one indirection at both call sites. | **Accept.** Demonstrated coupling, a fitting choice, cheaper alternatives compared and preservation assertions named below. |
| Factory for three export handlers | `fixture/export/handlers.ts:12` has three constructor calls with similar shape. An imagined fourth handler is the only rationale. The proposed factory centralizes construction at the cost of one indirection, with no demonstrated policy, lifecycle or variation to centralize. Direct calls already use the native dispatcher and shared writer; the same interface assertions would apply. | **Reject.** The repetition count does not demonstrate harm. |
| Keep direct writes | `fixture/preferences/write.ts:22`, `fixture/notes/write.ts:17` and `fixture/flags/write.ts:31` each pass a different typed record into the same shared course queue. The records change for independent reasons; the queue already owns serial order. A common Template Method would add a hook per record type without removing shared policy. Leaving the calls direct preserves the native dispatch and common write mechanism without an extra layer. | **Accept no pattern.** Direct composition has the lower cost; no refactor or new test is proposed. |

Proposed tests for the supported case, through the synthetic export interface with a project-owned fake write boundary:

- **`preview and publish preserve the export contract for both formats`**: for course `c1`, preview returns `c1.json` or `c1.txt` without persisting anything. Publish returns the same respective filename and `Export ready`. The committed records are `{ courseId: 'c1', format: 'json', filename: 'c1.json' }` and `{ courseId: 'c1', format: 'text', filename: 'c1.txt' }`; the respective staged bytes are `{"title":"Trees"}` and `Trees`.
- **`unsupported format is rejected without writes`**: `csv` returns code `export/unsupported-format` and message `Unsupported export format`; no staged file or committed record appears.
- **`only a confirmed export is published`**: the observed effects are staged content, committed record and then notification. If record commit fails, return `export/write-failed` with `Export could not be saved`; no committed record or notification is visible. Observe the order and failure at the owned write boundary, not the strategy's private calls.

Verification in the ticket worktree: integration merge was already up to date (exit 0), frozen install and `pnpm run check` exited 0. Unit, integration and client tests: 1,515 passed, 3 skipped in 87 files. Offline stand tests: 47 passed in 7 files. Full stdout, stderr and exit statuses are in `.local/task-runs/dsh-learn-roadmap-78/01/`.
