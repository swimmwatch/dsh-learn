# 02: Publish the practical pattern catalog

**What to build:** A maintainer can look up an original pattern summary, compare when it helps or hurts, and recognize how GoF patterns differ from architecture and mechanisms used in DSH Learn. Covers D2, T2 and AC 2.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

**Screens, state IDs and snapshots:** None; the Client examples are illustrative, not screens.

## Inputs

- Specification: [D2](../spec.md#L37), [T2](../spec.md#L49) and [AC 2](../spec.md#L59). Task: [catalog scope](../../dsh-learn-roadmap/issues/78-refactoring-survey-and-patterns.md#L34) and [preparation's public sources and catalog decision](../../dsh-learn-roadmap/issues/78-refactoring-survey-and-patterns.md#L82-L88). Use only the relevant entries from those public references; the GoF book details and access limits are recorded there. Refactoring.Guru is secondary and not the whole 23-entry set.
- Architecture: [Host and Client owners](../../../docs/ARCHITECTURE.md#L9-L24), [shared mechanisms](../../../docs/ARCHITECTURE.md#L66-L86) and [native write scopes](../../../docs/ARCHITECTURE.md#L148-L152). ADR 0001: [publication and recovery](../../../docs/adr/0001-course-storage-and-recovery.md#L5-L13). Agent guide: [composition and abstraction](../../../AGENTS.md#L96-L109).

## Expected changes and evidence

- New `docs/agents/design-pattern-catalog.md`. This ticket owns the catalog only and does not change the guide, checklist or survey procedure. Ticket 03 links to it from the route.
- T2 review: reconcile the list against the 23-entry reference set, check each entry's fields and public source link, and read the illustrative TypeScript against the documented owners and native write boundary. Record the group and example coverage, actual source access, and any source limits. If an example misrepresents a boundary or a pattern entry is missing, correct the catalog; do not test the underlying framework itself.

## Acceptance criteria

- [ ] The catalog contains all 23 GoF patterns in the creational, structural and behavioural groups, including Interpreter. Each entry states intent, when to use and avoid it, trade-offs and a public source.
- [ ] A separate section covers ports and adapters, dependency injection, services and repositories, transaction management versus Unit of Work, event streams and React hooks. It distinguishes Learn's native confirmed-write and invalidation boundaries from a general transaction manager or durable event log, and reusable hook logic from shared state.
- [ ] Short original TypeScript examples with synthetic data cover a Host service using a narrow injected repository port, confirmed writing and post-confirmation invalidation, and a Client hook reading and subscribing to window-owned state. They favour simple functions or composition and do not copy source code or whole pages, or propose product changes.
- [ ] T2 evidence identifies the reference set, applies the catalog checks to every entry, and verifies the examples against the actual Host and Client contracts without a browser, stand, live model or learner data.
