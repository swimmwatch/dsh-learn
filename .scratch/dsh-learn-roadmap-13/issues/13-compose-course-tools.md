# 13: Compose the course tools and refresh the library

**What to build:** Connect the completed agent operations to the existing ready Host/store and show acknowledged updates and removals in the unchanged library, even when a notice was lost.

**Blocked by:** 04 — Find courses in the current profile; 06 — Change exact course details; 07 — Link a conversation explicitly; 11 — Finish only confirmed course cleanup; 12 — Deliver tools and the bundled skill.

**Status:** ready-for-agent

**Screens, state IDs, snapshots:** None owned by Task 13. The existing Task 05 library is an observer; no board or snapshot applies. [Task](../../dsh-learn-roadmap/issues/13-agent-course-tools.md) lines 13, 129–140.

## Inputs

- [Spec D7, checks and scenario trace](../spec.md#d7-existing-library-invalidations), lines 82–97, 107–126; [Task events and acceptance](../../dsh-learn-roadmap/issues/13-agent-course-tools.md#contract), lines 123–149, 176–177.
- [Host composition and window ownership](../../../docs/ARCHITECTURE.md#worked-example-listcourses), lines 93–101, 105–123, 131–135; [event sequence](../../../docs/contracts/reading.md#watchchanges), lines 19–57; [notification topics](../../../docs/contracts/conventions.md#потоки), lines 592–630; [startup order](../../../docs/contracts/entities/persistence.md#порядок-при-старте), lines 278–300; [What to test](../../../AGENTS.md#what-to-test), lines 68–76.
- Code inputs: `host/index.ts:28–117`, `host/library/events/index.ts`, `host/rpc.ts:61–79`, `packages/learn/src/client/watch-changes.ts`, `packages/learn/src/client/library/window.ts` and 04–12's completed ports. Reuse existing archive/build and composed test facilities. The later Playwright run uses [stand safety](../../../docs/TEST-STAND.md#live-acceptance), lines 62–77.

## Expected changes and tests

- Own `host/index.ts` for single Host composition, optionally `host/authoring/index.ts` for the public assembled boundary, and `docs/ARCHITECTURE.md` plus `README.md` for actual documented interfaces. Do not edit common machinery, panel markup or add a new Remote endpoint. Use native `LibraryChanges.publish` and the existing window; no Client change expected.
- `tests/integration/course-agent-host.test.ts`: one ordinary composed `apply(ctx)` route proves native registration and dispatch against the actual store, one installed lifecycle, and acknowledged topics versus no-event outcomes. A wiring or topic failure changes `host/index.ts`; a form/frame or persistence failure returns to its owning ticket's file. `tests/client/library/window.test.tsx`: extend the existing controlled window test only as needed for a saved edit, removal and lost-notice baseline; failed rereads change existing `packages/learn/src/client/library/window.ts` only if a real regression is found.
- Estimate: 22–30 KB of documents, 6–9 code inputs; 250–330 lines across about 5–6 files. Product Playwright remains the next workflow step per the map, including the single real question proof; no additional native question runner.

## Acceptance criteria

- [ ] Compose the three native tools once using the existing ready private store and checked caller, and wire step 1 before readiness through Task 60. Pass the same pending decision fact to both agent and panel reads and guarded course writers, including the damaged branch. Keep current-profile boundaries and preserve the existing RPC/panel behavior. Disable withdraws this integration without changing course or history data.
- [ ] After a durable active metadata update publish `course`; after a durable deletion decision publish `course-removed` followed by the existing `library` invalidation specified by `watchChanges`. Publish outside the write queue; silence reads, draft-only edits, links, refused and unknown outcomes. No duplicate transport, no learner content in events, no success reversal on observer failure.
- [ ] The existing window refreshes a saved title, removes a deleted course without reopening it on restart, and rereads after a lost notice on a fresh baseline without repeating the write. Use existing coalescing, and notify actual `getCourse`/`getProgram` consumers only once present. Scenario 13 keeps its selected chat independent and adds no panel edit/confirmation controls.

## Comments

Plan only; no implementation started.
