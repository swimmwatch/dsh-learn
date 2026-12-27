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

## Preparation

### Facts from the project

Repository line ranges refer to `4f9775846576dd33c037df27eca0cc4cba599004`.

- **No product or design delta.** The [roadmap row](../map.md#L69) assigns no screen or product requirement to Task 78. The [design package](../../design-remaining-2084/coding-agent-current/README.md#L3-L13) is revision 2295; the [screen and component ownership tables](../screens.md#L14-L62) give Task 78 no group or sheet. [PRD §11](../../dsh-learn/prd.md#11-ключевые-сценарии-приёмки-согласованной-части) (lines 425–458) covers learner scenarios, none changed here. No snapshot or `DESIGN.md` component applies; this is not a missing design.
- **Existing rule and gap.** [AGENTS.md](../../../AGENTS.md#L96-L109) requires demonstrated variation, lifecycle or responsibility, narrow collaborators and reuse, and pairs changed rules with checklist items in the same commit. The [checklist](../../../docs/agents/refactoring-checklist.md#L3-L29) currently has 41 numbered items (`git grep -c -E '^\| [0-9]+ \|'`); items 6–11 already cover ownership, duplication, mechanisms, reuse and justified abstraction, not a separate candidate-versus-alternative decision (item 41 is the current last item). The [survey steps and record](../../../docs/agents/refactoring.md#L7-L14) count filled cells and compare areas for items 6–11; the [survey prompt](../../../docs/agents/refactoring.md#L38-L52) limits full reading to Tasks 71 and 76 and otherwise prioritizes changed code, callees and metrics. The [finding and behaviour rules](../../../docs/agents/refactoring.md#L20-L36) already require concrete harm and preserve contracts, records, messages, errors and write order. `pnpm run measure` is not in the [current scripts](../../../package.json#L12-L28); [Task 71](71-refactor-milestone-1.md#L32) owns it, for triage rather than coverage.
- **Inventory baseline, not a survey result.** At `4f9775846576dd33c037df27eca0cc4cba599004`, `git ls-tree -r --name-only` returned 1,507 tracked paths: 197 under `packages/learn/src/`, 18 in `scripts/`, 122 in `tests/` (20 in `tests/fixtures/`), and 24 in `.scratch/experiments/rpc/` alone. These are counts of paths, not counts of authored code or review evidence. [Repository layout](../../../README.md#L38-L54) places product composition, locale, tests and operational tooling outside feature source too. [Ignore and allowlist rules](../../../.gitignore#L131-L172) distinguish vendor design assets, tracked prototype/experiment sources and untracked build/cache output. [Experiment notes](../../experiments/README.md#L18-L33) distinguish authored probes and fixtures from captured runner output; [the RPC experiment](../../experiments/README.md#L85-L93) similarly separates its own source from generator output. The [tracked `generated-remote.d.ts` shim](../../../packages/learn/generated-remote.d.ts#L1-L5) is a type-check input despite its name, not the emitted artifact. Path suffixes, Git tracking and lint exclusions alone do not decide authorship.
- **Orchestration and tooling.** [Refactoring step 2](../../../docs/agents/refactoring.md#L7-L14) already delegates areas in parallel; [Task turn rules](../../../AGENTS.md#L60-L66) require waiting in the same turn. Installed `@deepseek-ai/dsh` 0.3.0-rc.4, `docs/tool-catalog.md:2544–2574, 2640–2656`, documents native `subagent` and `wait_agent`, which receives messages and completion notices with a maximum `timeout_ms` of `3600000`. The [existing tooling project](../../../vitest.config.ts#L33-L39) runs `tests/tooling/`; the [roadmap test](../../../tests/tooling/roadmap.test.ts#L61-L105) exercises single ownership with a synthetic universe, and [the source-folder test](../../../tests/tooling/source-folders.test.ts#L45-L89) uses a temporary path fixture. Neither establishes milestone survey coverage. [Linting](../../../docs/LINTING.md#L40-L48) already excludes outputs, dependencies and installed skill bundles; do not broaden or repurpose lint gates.
- **Project seams for examples.** The [architecture map](../../../docs/ARCHITECTURE.md#L9-L24) places service and repository ports on the Host, composition outside the workflow, and shared request state in a Client window controller that hooks subscribe to. The [shared mechanisms](../../../docs/ARCHITECTURE.md#L66-L86) already own queueing, storage and invalidation. The [native write scope](../../../docs/ARCHITECTURE.md#L148-L152) is for one supported deciding-record write, not a general transaction manager. [ADR 0001](../../../docs/adr/0001-course-storage-and-recovery.md#L5-L13) separates durable confirmation from in-memory invalidation and recovery by rereading. Neither an event-sourced store nor a durable broker is implied. [Integration ownership](../../../docs/INTEGRATIONS.md#L3-L10) likewise favours native facilities and a narrow boundary. No learner-domain definition in the [glossary](../../../GLOSSARY.md#language) or existing storage, material-processing or execution ADR is changed.
- **Public catalog references.** The [GoF book's bibliographic record and publisher description](https://books.google.ru/books/about/Design_Patterns.html?id=5iV5HgAACAAJ) establish the four authors and 23 entries; [Refactoring.Guru](https://refactoring.guru/design-patterns) is a secondary orientation with 22 entries, not the canonical list. Direct Pearson, InformIT and O'Reilly access returned HTTP 403, so the complete book was not inspected. Use the original [Ports and Adapters](https://alistair.cockburn.us/hexagonal-architecture) article, [Repository](https://martinfowler.com/eaaCatalog/repository.html), [Service Layer](https://martinfowler.com/eaaCatalog/serviceLayer.html), [Dependency Injection](https://martinfowler.com/articles/injection.html) and [Unit of Work](https://martinfowler.com/eaaCatalog/unitOfWork.html) to distinguish the architectural entries. Unit of Work tracks affected objects; a transaction boundary alone does not. Use [React's custom-hooks guide](https://react.dev/learn/reusing-logic-with-custom-hooks) for sharing subscription logic, not for asserting shared state, and [Apache Kafka's terminology](https://kafka.apache.org/20/design/design/#message-delivery-semantics) only to distinguish delivery guarantees, not to attribute them to Learn. Context7 was unavailable; the public React guide was checked directly, not a version-specific API lookup.

### Decided by Dot

- **Make the pattern decision a separate check, not a quota.** Keep the general abstraction check and its reuse rules. In the later implementation, align its wording so repetition does not compel a named pattern; add the distinct item and its matching source rule together. For a real candidate, record exact location, demonstrated harm or variation, the simplest viable alternative (including no pattern, native DSH and existing shared owners), the expected net gain and costs, and the behaviour-preserving test. Reject a speculative proposal; record a reasoned decision to use no pattern as a valid result. This directly supports the Task without rewarding extra layers.
- **Keep the catalog complete but concise.** Cover the original GoF creational, structural and behavioural set (including Interpreter), not one class hierarchy per entry. Give intent, use and avoid conditions, trade-offs and a public reference for each. Put ports and adapters, dependency injection, service and repository, transaction management versus Unit of Work, event streams and React hooks in a separate architectural/mechanisms section. A few independent TypeScript examples can connect a narrow service port to a repository, contrast a generic transaction boundary with Learn's confirmed-write rule, and show a hook subscribing to existing window-owned state. Use synthetic data, describe examples as illustrative, and prefer functions or direct composition where sufficient. No new framework, broker, container or product change.
- **Start from the pinned tracked tree, not the milestone diff.** Pin the source commit and checklist revision; keep exact repository-relative paths, including untouched authored code, tests, fixtures, CI/build/lint/stand code and configuration, and authored probes/prototypes. Record exclusions against that tree with paths and justification, e.g. vendor originals, generated declarations or captures, and non-code assets or reference material; do not silently omit an entire mixed directory. Record any unclear path as unresolved until classified. Assign each included path to one named primary shard owner; cross-area readers may inspect it without acquiring a second ownership. Keep feature, shared storage, Client, and tooling areas where useful; split oversized areas by explicit paths and run independent shards in parallel within available capacity. Diff, CodeGraph and measurement may guide read order, not membership or evidence.
- **Treat complete as an independently checked result.** Extend the existing `checklist.md` record: pinned inputs, exact inventory/exclusions and shard owners, item-by-area outcomes with path/line evidence and reasoning, justified `n/a`, and visible missing/stale cells. Review each applicable item across the shard, not just at the places cited as evidence. Keep cross-area comparisons (including existing items 6–11 and candidate patterns that cross an ownership boundary) and deduplicate by root cause without dropping locations or item references. Before selecting tickets, a fresh reviewer re-derives the inventory, checks assignments for omissions and duplicates, and reads the evidence and reasons against the pinned paths and items. A filled table or successful set comparison alone cannot establish semantic coverage. Keep that pass distinct from the existing second pass after implementation.
- **Resume only what needs work.** At the same pin, keep complete, identifiable evidence and reassign missing or unsupported work. If the source or checklist is repinned, compare exact owned paths and affected rules, shared dependencies and cross-area evidence; revalidate only affected entries and shard assignments. If unchanged applicability cannot be established, leave the affected evidence stale rather than inheriting a clean result. A synthetic interruption should distinguish an untouched shard from one invalidated only by a shared boundary or changed rule.
- **Prefer the documented procedure and a bounded fixture.** Start with the existing record and reproducible Git inventory/set comparisons. Exercise the clean case, omitted untouched path, duplicate owner, absent cell or evidence, unjustified `n/a`, cross-area duplicate with all locations retained, and selective resume on stale evidence. Use the established tooling fixture seam only if the exercise exposes a concrete verification need a small deterministic helper can address; test positive and negative structural cases without dependencies, a new coordinator or a lint gate. The fixture tests our rules and evidence, not Git or DSH. Product, browser and stand checks are inapplicable. These are developer-procedure choices, not new domain terms or hard-to-reverse architectural decisions; no Glossary or ADR edits are needed.

### Owner answers

- 2026-12-27 — Use patterns only where useful. The deliverable is a practical checklist and internal catalog, not pattern adoption in the product. The survey procedure must cover all scoped authored paths; Task 78 does not execute the milestone survey itself. No additional decision is needed for preparation.

## Comments

- 2026-12-27 — Claimed on branch `task-dsh-learn-roadmap-78`.
- 2026-12-27 — Recorded preparation; no product design, Glossary or ADR change applies.
- 2026-12-27 — Dot read and approved the published [specification](../../dsh-learn-roadmap-78/spec.md) at `267e8f4a377f7773cb4a2c3a55611e3e3861f6a7`. The [ticket plan](../../dsh-learn-roadmap-78/map.md) is published for direct review before implementation.
