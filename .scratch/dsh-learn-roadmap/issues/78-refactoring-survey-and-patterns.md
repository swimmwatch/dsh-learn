# 78: Make the refactoring survey complete and use design patterns deliberately

**Stage:** Stage 1: milestone 1 tooling

**Blocked by:** None (can start immediately).

**Issue:** #130

**Status:** claimed

**Route:** larger Task ([steps](../../../WORKFLOW.md#route-larger-task)); workflow documentation and optional focused coverage tooling, not the milestone-wide refactoring route.

**Sources:** [AGENTS.md: Architecture and programming style](../../../AGENTS.md#architecture-and-programming-style), [refactoring route](../../../WORKFLOW.md#route-refactoring-task), [refactoring steps and record](../../../docs/agents/refactoring.md#steps), [refactoring checklist](../../../docs/agents/refactoring-checklist.md), [Shared mechanisms](../../../docs/ARCHITECTURE.md#shared-mechanisms); [Refactoring.Guru: Design Patterns](https://refactoring.guru/design-patterns) and other authoritative public references for the catalog.

**Designs:** none: this Task has no panel screen.

**Owns:**

**Shares:**

**Tickets:** about 3: pattern decision rule and catalog, survey coverage and resumption, bounded evidence and fixtures.

## Context

The refactoring procedure already assigns areas to parallel subagents and records checklist answers by item and area. Its reading instructions let most milestones start with changed files and their callers. That is useful for prioritization, but it does not establish that every authored path and applicable item was reviewed. The programming rules already require demonstrated grounds for an abstraction; the checklist needs a separate item for deciding whether a named pattern addresses a concrete problem.

## Goal

Dot can tell whether a full-repository refactoring survey at a fixed revision is complete before choosing tickets, and can decide from evidence whether an established design pattern would help more than a simpler change.

## Scope

- **Pattern decisions.** Add a distinct checklist item and the corresponding rule in `AGENTS.md` in the same commit, and use it in the refactoring route. Treat patterns as candidates only for demonstrated recurring variation, responsibility, coupling or a concrete future-change problem. Record the actual file and line, current harm, candidate pattern, simpler alternative including reuse of native DSH or [Shared mechanisms](../../../docs/ARCHITECTURE.md#shared-mechanisms), expected effect and tests that would prove behaviour stays unchanged. A well-supported decision to use no pattern is a valid result. No blanket class or factory, abstraction for imagined future use, lint gate or automatic source edits.
- **Internal catalog.** Write a concise, original guide from public references. Separate GoF creational, structural and behavioural patterns from relevant architectural patterns and mechanisms. Give intent, when to use or avoid each entry, trade-offs and links. Write short independent TypeScript examples appropriate to DSH Learn Host and Client: ports, services, repositories, transaction management, event streams and React hooks. Do not copy protected examples or entire source pages, or use real learner data.
- **Complete survey.** At every milestone, pin an exact source revision and derive the full in-scope tracked authored code inventory, including tests and tooling. Record and justify any generated or vendor exclusions, rather than silently dropping paths. Partition exact paths into disjoint area shards with named owners; every in-scope path has one primary owner. Use established DSH orchestration with native parallel subagents and wait inside the turn with `wait_agent`. Changes since the previous milestone may guide the order of reading, never the scope.
- **Evidence and resumption.** Keep the existing item-by-area record. Every applicable item has a factual result with evidence and reasoning for each shard; a reason is required for `n/a`, and missing evidence remains explicitly incomplete. Preserve the cross-area comparisons, deduplicate findings by common root cause without dropping their locations, and have an independent pass verify the inventory, assignment and completed evidence before tickets are chosen. On interruption resume only missing or stale shards; establish which evidence still applies to the pinned source and checklist. Never infer semantic coverage from a keyword scan or from filled cells alone.
- **Smallest sufficient workflow.** Extend the existing record and procedure, not a second coordinator or parallel workflow. Add a deterministic inventory or coverage artifact only if it resolves a concrete verification need, using existing tooling without new packages unless necessary. Document the evidence and operator steps either way.

## Business logic

None: this Task changes the developer survey and evidence rules, not product behaviour or learner state.

## Data

No product data or persisted schemas change. The existing survey record holds the pinned source revision, reviewed scope and exclusions, exact assignments, item results and their evidence, cross-area comparisons, findings, and independent verification. A fixture uses authored synthetic paths and evidence, not learner records.

## Contract

This Task owns no application operation, stream, event or public interface. If the existing tooling needs a deterministic coverage check, specify what it consumes, how it reports missing or stale evidence, and which procedural judgments remain human or agent review. It does not claim semantic completeness from structural checks.

## Dependencies

- No blocking Task: the required [refactoring procedure](../../../docs/agents/refactoring.md), [checklist](../../../docs/agents/refactoring-checklist.md) and shared-mechanisms table are already merged through [PR #121](https://github.com/swimmwatch/dsh-learn/pull/121).
- Consumers: [Accept milestone 1: open and read a course](64-accept-reading.md) (#100) and [Refactor the project after milestone 1](71-refactor-milestone-1.md) (#115) wait for this tooling and documentation. Tasks 08 and 13 do not depend on it. Tasks 71–76 retain ownership of the actual refactorings.

## Acceptance Criteria

- [ ] The checklist and its matching source rule require a concrete code location, demonstrated harm, candidate pattern, simpler alternative or reuse, expected effect and behaviour-preserving tests. An unsupported pattern proposal is rejected and an evidence-backed decision not to use a pattern is accepted.
- [ ] The original internal catalog separates the three GoF categories from architectural patterns and mechanisms; each entry has intent, applicable and unsuitable cases, trade-offs and a public source link. Independent TypeScript examples illustrate the Host and Client seams without publishing learner data or copying protected text or code.
- [ ] On a bounded synthetic repository, the procedure accounts for every in-scope path exactly once and every applicable item in each shard, including untouched files and cross-area comparisons. An omitted or duplicate path, missing cell, unjustified `n/a` or missing evidence is shown as incomplete, never as clean.
- [ ] After a synthetic interruption, only missing or stale shards are reassigned, repeated findings are joined by root cause with locations retained, and an independent coverage check detects omissions before ticket selection.
- [ ] Any new structural check has focused positive and negative fixtures and reports only what it proves. The existing record and workflow contain the procedure and evidence; no extra coordinator, automatic edit or new lint gate is introduced.

## Testing

Exercise the procedure on a bounded synthetic repository or inventory. Record the fixed revision, expected partition, evidence, cross-area findings and independent verification, with a successful case and deliberate omissions, duplication and stale evidence. If a deterministic check is added, use focused fixtures in the existing tooling tests and assert the check's own results. Run the required repository checks. No live model, stand, browser or product check is needed.

## Out of Scope

Applying patterns to product code, executing a whole-project refactoring, new product features, revising product contracts, testing dependencies or SDK internals, and promising that structural checks prove reasoning or semantic completeness. Actual application-wide refactoring belongs to Tasks 71–76.

## Comments

- 2026-12-27 — Claimed on branch `task-dsh-learn-roadmap-78`.
