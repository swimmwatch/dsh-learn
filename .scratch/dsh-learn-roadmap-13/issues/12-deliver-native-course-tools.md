# 12: Deliver tools and the bundled skill

**What to build:** Surface the agreed operations and the full bundled course-management skill in the learner's current chat, respect native restrictions and remove the contributions on disable without mutating data.

**Blocked by:** 01 — Reject invalid tool requests; 02 — Frame and continue tool answers.

**Status:** ready-for-agent

**Screens, state IDs, snapshots:** None. Initial, course-aware, hidden and disabled are chat capability conditions, not panel designs. [Task](../../dsh-learn-roadmap/issues/13-agent-course-tools.md) line 13.

## Inputs

- [Spec D1, T1 and T6](../spec.md#d1-native-chat-delivery-and-visibility), lines 44–47, 92, 97; [Task Scope/Preparation](../../dsh-learn-roadmap/issues/13-agent-course-tools.md#scope), lines 29–38, 145–149, 166–169, 181–182.
- [Technical design §4.3](../../dsh-learn/technical-design.md#43-агентские-возможности-инструменты-скиллы-и-инструкции), lines 157–182, 191, 199–200; [tool class and visibility](../../../docs/contracts/tools.md#размер-и-видимость), lines 5–11, 27–54, 1124–1159; [product chat boundary](../../dsh-learn/prd.md#81-библиотека-и-беседа), lines 242–259, 441.
- Code inputs: `packages/learn/package.json:12–55,64–68`, `packages/learn/cordis.patch.yml:1–22`, and installed DSH source/README references in Task Preparation line 168 for tool, skill and prompt registration. Use the existing package build and archive owner.

## Expected changes and tests

- `host/library/tools/register-course-tools.ts`, `host/library/agent/course-management.ts` and, if the native provider needs a packaged resource, `host/library/agent/SKILL.md`. Own any necessary scoped changes to `packages/learn/package.json`, `packages/learn/cordis.patch.yml` and the lockfile only if dependency alignment requires it. Take typed operation callbacks, no stubs on the shipped profile and no edit to `host/index.ts`; 13 is the only composition owner.
- `tests/host/library/course-tool-visibility.test.ts` uses registered endpoints with typed substitutes for operation and lifecycle outcomes; a wrong contribution or stale visibility changes `register-course-tools.ts`, missing guidance or disposal changes `course-management.ts`. The assembled normal Host run is 13; measured live model behavior belongs to the later Task check.
- Estimate: 22–30 KB of documents, 4–7 code inputs; 255–330 lines across about 4–6 files before any necessary mechanical lockfile update.

## Acceptance criteria

- [ ] Only the three approved DSH Learn definitions and their Task 13 variants are registered using the native registry and 01/02's adapter. No new preset, loader, dispatcher, Web RPC, instruction-file rewrite or unrelated tools.
- [ ] Initially expose read only; after a successful read, loading a DSH Learn skill or a current course link, add the other implemented tools. Restore using supported saved Host evidence, or use the documented fallback if staging/restoration is unviable. Never override native restrictions; an unavailable capability is explained, not bypassed.
- [ ] The native provider serves the full bundled skill and one short instruction section. The skill finds a named course without guessing, uses pagination and names unavailable content, asks before changing unclear values and never claims chat text is consent. Disable removes registrations, prompt, skill and private cursors, not course data or chat history.

## Comments

Plan only; no implementation started.
