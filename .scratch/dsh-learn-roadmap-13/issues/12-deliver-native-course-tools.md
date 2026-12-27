# 12: Deliver tools and the bundled skill

**What to build:** Surface the agreed operations and the full bundled course-management skill in the learner's current chat, respect native restrictions and remove the contributions on disable without mutating data.

**Blocked by:** 01 — Reject invalid tool requests; 02 — Frame and continue tool answers.

**Status:** resolved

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

- [x] Only the three approved DSH Learn definitions and their Task 13 variants are registered using the native registry and 01/02's adapter. No new preset, loader, dispatcher, Web RPC, instruction-file rewrite or unrelated tools.
- [x] Initially expose read only; after a successful read, loading a DSH Learn skill or a current course link, add the other implemented tools. Restore using supported saved Host evidence, or use the documented fallback if staging/restoration is unviable. Never override native restrictions; an unavailable capability is explained, not bypassed.
- [x] The native provider serves the full bundled skill and one short instruction section. The skill finds a named course without guessing, uses pagination and names unavailable content, asks before changing unclear values and never claims chat text is consent. Disable removes registrations, prompt, skill and private cursors, not course data or chat history.

## Comments

- 2026-12-27 — Group 2 accepted `2e91a8789d24bb541afe3476631caa313d226fe2` with the native typed error correction ending at `441ec65bb8d83705d6b2d014fe2fe7201a351921`. The scope is a registered adapter with supplied callbacks, not Host composition. The remaining typed result and linked-other-live-chat staging minors stay at the 13 boundary: use the actual projections and acknowledged target there rather than activate tools from arbitrary request data. The ordinary package activation smoke exposed no entry failure. See [group checks](../map.md#group-2-outcome).

- 2026-12-26 — Implementer self-check at the native registration seam with typed operation and lifecycle substitutes. The status stays `ready-for-agent`; independent review is next.

| Rule | Code | Test or approved evidence |
| --- | --- | --- |
| Spec D1/T1, Task Scope and tool grouping: three definitions, closed Task 13 variants, current chat and typed calls; no alternate dispatcher or future operations | [registerCourseTools](../../../packages/learn/src/host/library/tools/register-course-tools.ts) registers `learn_course_read` and includes an `AgentToolRegistry` for `learn_course_write` and `learn_discard`; it consumes 01's schemas and pre-dispatch validation and 02's answers. | `a successful course read offers only the approved course tools to that chat`; `invalid inputs do not unlock operations and cannot smuggle consent`; 01's schema and variant checks. |
| Group 1 handoff, tool input/error/result: exact field diagnostics precede dispatch; render only framed text; snapshot is bound to the calling Session, not a supplied identity; cancelled or unknown writes are not reported as undone | The same adapter wraps checked failures as native errors and delegates result lifetime and cursor lookup to `CourseToolAnswers` using `exec.agent.session.id`. | `invalid inputs do not unlock operations and cannot smuggle consent`; `a framed course answer can be continued only in the calling conversation`; `the adapter preserves caller cancellation and hides unexpected failure details`; 01/02's inherited limits and failure cases. |
| Visibility contract and §4.3: read only initially, grow after final success, successful bundled skill load or native committed invocation, and preserve native restrictions | `registerCourseTools` observes final `tools/result`; [registerCourseManagement](../../../packages/learn/src/host/library/agent/course-management.ts) checks skill results and committed user invocations. The tools are inherited, not added directly to an Agent's scope. | `a successful course read offers only the approved course tools to that chat`; `only loading the bundled course skill advances the calling agent`; `a committed user skill invocation activates only its owning conversation`; `a chat restriction stays in force after stage activation`. |
| Restoration: use an earlier Task 13 mutation-tool declaration or verified link; `run_code` alone is not evidence; an unavailable link must not stop ordinary chat | `wasCourseAware` and the typed `hasCourseLink` callback run on `agent/created` or for existing Agents. No extra Session journal. Staging is supported through these sources, so no all-visible fallback is applied. | `only saved course declarations or an authoritative link restore the stage`; `unavailable link evidence does not stop the chat or expand its tools`; `a late link lookup cannot restore tools after disable`. This is not a live program-mode or restart proof; T6 belongs to the later Task check. |
| PRD §8.1/scenario 13 and D1: full on-demand bundled guidance, one short instruction, no bypass; no panel controls, automatic switch or separate preset | `registerCourseManagement` contributes the virtual bundled skill and one section; body includes title disambiguation, paging, unavailable content, exact changes, new-chat/additional-role choice, native consent and archive boundaries. | `the bundled course-management instructions are served in full and withdrawn on disable`; native `ctx.skills` lookup checks our returned body. No model or stand was used. |
| §4.3/AGENT-22: disable withdraws contributions and private cursors, without deleting courses/history or claiming to roll back in-flight work | Registration and prompt lifetimes belong to Cordis; adapter teardown aborts new framing and disposes 02's cursor owner. No data mutator is called by teardown. | `the bundled course-management instructions are served in full and withdrawn on disable`; `a framed course answer can be continued only in the calling conversation`; T6 still checks retained durable data after actual product disable. |
| Packaging and ownership: use the installed public RC.4 contract; no stub operations, new patch row, Host entry or owner profile mutation | [Learn manifest](../../../packages/learn/package.json) and lock pin native error, skill and tools peers. The skill body is embedded in the Host source; the existing build and archive owners are unchanged. Ticket 13 supplies operations and the Host mount. | Frozen installs, targeted native seam, existing `check:package`. Normal integrated activation remains for the coordinator's authorized smoke. |

Evidence is local to this ticket under `.local/task-runs/dsh-learn-roadmap-13/12/`, with separate stdout, stderr and status. Retained first failures include missing registration/skill, fixture corrections, typing/lint and targeted coverage; the later runs do not overwrite them. Final gate evidence uses the `check-final` prefix.

### Group 2 review correction

| Rule | Code | Test |
| --- | --- | --- |
| D1/D2 and the tool error contract: adapt recognized link port failures to canonical native tool codes and safe next steps. Never say a known refusal is unknown or an unconfirmed write is safe to repeat. | `courseFailure` and `nativeFailure` in `register-course-tools.ts`; `CourseOperationFailure` contains only typed facts, with no tool import into storage or storage import into tools. | `reports a typed link refusal via native tools`; inherited `the adapter preserves caller cancellation and hides unexpected failure details`. |

Keep the current result callbacks compatible until 13 binds the real workflow projections. That owner can narrow success shapes and attest the actual acknowledged target of a link. Do not stage a second live agent from request input or an unspecified callback result. Existing native saved-link restoration, staged visibility and restriction behavior are unchanged; immediate staging of a newly linked second live conversation is deferred to 13.
