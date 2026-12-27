# 08: Interpret the native question answer

**What to build:** Present the server's deletion consequences in the plugin's native DSH question and distinguish the exact consent button from every other answer, without doing any write or cleanup in the adapter.

**Blocked by:** None (can start immediately).

**Status:** resolved

**Screens, state IDs, snapshots:** None. Pending, consent, declined, no-answer, aborted and unavailable are Host outcomes, not design states. [Task](../../dsh-learn-roadmap/issues/13-agent-course-tools.md) line 13.

## Inputs

- [Spec D5 and T4](../spec.md#d5-deletion-admission-exact-answer-and-recheck), lines 68–73, 95–97; [Task Preparation](../../dsh-learn-roadmap/issues/13-agent-course-tools.md#preparation), lines 167–174, 183–186.
- [DSH question and answer table](../../../docs/contracts/conventions.md#вопрос-dsh), lines 516–546; [AGENT-23–29, 31](../../../docs/business-logic/plan-and-modules.md#действия-агента-с-курсами), lines 579–603; [deletion preview and outcomes](../../../docs/contracts/creation-course.md#learn_discardcourse), lines 3995–4015; [Task 01 native evidence](../../dsh-learn/technical-design.md#пробы-задачи-01-на-одноразовом-стенде), lines 190, 199, 208–216.
- Code inputs: installed `dsh-user-questions/src/types.ts:55–86` and `src/index.ts:157–169,361–415,440–454`, already identified in Preparation. This adapter does not depend on the inventory or write implementation.

## Expected changes and tests

- `host/authoring/tools/course-question.ts` owns label binding, `ask` arguments and answer/error interpretation. `tests/host/authoring/course-question.test.ts` covers the table with substituted `ctx.userQuestions`, including malformed and wrong-question answers. A failure changes `course-question.ts`, not the question backend. Pass a validated native outcome to 10 through the typed port already approved.
- Estimate: 18–25 KB of documents, 2–4 code inputs; 250–310 lines across about 2–3 files. The later one real native question run is the Task product path, not a second answer matrix.

## Acceptance criteria

- [x] Use the provided server preview to make one main consent/refusal question and a separate optional archive part only where supported, with unique labels, no preselection, no current conversation, shared choices marked and the history-preservation wording. Never accept labels or descriptions supplied by the tool caller.
- [x] Call native `ask` for the live non-delegated calling agent with its signal and no timer/detached wait. Bind questions and answer labels to the exact invocation and conversation. Main approval requires the sole exact consent option with no custom text; archive takes only explicitly selected known IDs with valid main approval.
- [x] Refusal, skipped or closed questions, custom/mixed text, abort, forged or stale question identity and caller/provider errors are distinct non-consent outcomes with the documented mapping. Closed browser alone does not mean no provider. This adapter writes nothing; a skipped second part keeps all conversations.

## Comments

- 2026-12-26 — Accepted implementation `ca9a8e63a2be9f28dab842ef25abfecb9559d816`; no review finding required changes. The test matrix substitutes native question outcomes; the ordinary live question remains an approved later product check. The adapter does not authorize or perform storage effects. Final group checks are recorded in the [map](../map.md#group-1-outcome).

- 2026-12-26 — Implementer self-check. Code: [`course-question.ts`](../../../packages/learn/src/host/authoring/tools/course-question.ts); evidence: [`course-question.test.ts`](../../../tests/host/authoring/course-question.test.ts), at the approved native-service substitute seam.

| Rule | Code | Evidence |
| --- | --- | --- |
| D5/T4, AGENT-23/24, deletion preview: the server supplies the shown consequences; only two main buttons; tool caller cannot supply wording or consent | `CourseDeletionPreview`, `makeQuestions`, `askCourseDeletion` | `asks the exact calling agent once and binds its sole consent to the displayed course` inspects the full request, server disclosure and bound answer |
| D5, deletion contract and DSH question steps 3–5: separate optional archive; numbered unique labels, date in description, shared mark, no recommendation or current conversation; keep history; unsupported means list only | `makeQuestions`, `conversationTitle`, `sharedLabel` | `offers archive separately...` checks exact labels, date, multi-select, absence of the current chat and history text; `lists conversations...` and `omits archive...` cover unsupported and no eligible options |
| Preparation lines 173–174, AGENT-23/27/29, DSH question step 6: exact live caller, same native signal, no timed or detached wait, no window inference | `askCourseDeletion` awaits native `ask({ agent, questions, signal })`, delegating live/delegated admission to DSH; no window input | Exact native request keys, agent object and signal in `asks the exact calling agent once...`; missing caller/service and native caller errors tested with substitutes |
| AGENT-23/25/28/31, D5/T4 and installed answer types: matching question IDs and labels, one exact main consent, no custom text; reject malformed, foreign, stale, duplicate or mixed answers | Fresh IDs and scoped call in `askCourseDeletion`; snapshots, `readBatch`, `interpretAnswer` | `rejects stale consent...`, `a provider cannot add a recognized answer...`, malformed reply and `interprets $name` tables |
| AGENT-25/26/31 and DSH answer table: refusal distinct from skip, dismissal and free text; skip optional part keeps all; only explicit known targets with valid consent | `interpretAnswer`, `nativeFailure`, `selectedSessions` | `interprets $name` includes refusal with archive, skips, omitted archive, only/mixed text and forged archive; `ASK_CANCELLED` maps to no-answer |
| AGENT-27/29 and DSH answer table: abort/caller/provider failures distinct, no diagnostic leakage; late answer cannot override abort | `nativeFailure`, `askCourseDeletion` | Native code table, uncoded error, missing agent/service, `gives abort priority...`, `does not open a question...` |
| Preparation lines 183–186 and Task 01 evidence: no write, queue, archive, or recovery in this adapter; no second live answer matrix | `askCourseDeletion` only calls the native question service and returns typed evidence; 09 supplies verified preview, 10 rechecks and decides, 11 owns cleanup | Typed substitute receives only the question call; skips, refusal, malformed and stale answers have no archive IDs; the one normal native route remains T6 |

Installed DSH `0.3.0-rc.4` read-only evidence: `dsh-user-questions/src/types.ts:55–86` (answer shape), `src/index.ts:43–62,157–169,361–415,440–463` (blocking wait, scoped live caller and errors). Task 01's closed-window observation is reused; there is no browser-state heuristic or live question run in this ticket.

Local check evidence in `.local/task-runs/dsh-learn-roadmap-13/08/`: red runs failed first for the missing adapter, then the missing archive disclosure and error mapping; the focused rerun passed all 34 cases and focused lint was clean. The isolated coverage run hit the repository-wide floor for untested files; the aggregate run is the coverage gate.

Handoff for 09/10/13: supply `preview.shown` with the verified disclosure, including damage/irreversibility when applicable, plus `conversationRemoval` and verified candidates. `askCourseDeletion` returns `approved` with `{ courseId, sessionId, questionId }` and explicit `archiveSessionIds`, or `declined` with the binding. Other results are `no-answer` (with optional learner text), `aborted` and `confirmation-unavailable` with the documented reason. The result is not deletion authority.
