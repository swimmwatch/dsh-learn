# 08: Interpret the native question answer

**What to build:** Present the server's deletion consequences in the plugin's native DSH question and distinguish the exact consent button from every other answer, without doing any write or cleanup in the adapter.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

**Screens, state IDs, snapshots:** None. Pending, consent, declined, no-answer, aborted and unavailable are Host outcomes, not design states. [Task](../../dsh-learn-roadmap/issues/13-agent-course-tools.md) line 13.

## Inputs

- [Spec D5 and T4](../spec.md#d5-deletion-admission-exact-answer-and-recheck), lines 68–73, 95–97; [Task Preparation](../../dsh-learn-roadmap/issues/13-agent-course-tools.md#preparation), lines 167–174, 183–186.
- [DSH question and answer table](../../../docs/contracts/conventions.md#вопрос-dsh), lines 516–546; [AGENT-23–29, 31](../../../docs/business-logic/plan-and-modules.md#действия-агента-с-курсами), lines 579–603; [deletion preview and outcomes](../../../docs/contracts/creation-course.md#learn_discardcourse), lines 3995–4015; [Task 01 native evidence](../../dsh-learn/technical-design.md#пробы-задачи-01-на-одноразовом-стенде), lines 190, 199, 208–216.
- Code inputs: installed `dsh-user-questions/src/types.ts:55–86` and `src/index.ts:157–169,361–415,440–454`, already identified in Preparation. This adapter does not depend on the inventory or write implementation.

## Expected changes and tests

- `host/authoring/tools/course-question.ts` owns label binding, `ask` arguments and answer/error interpretation. `tests/host/authoring/course-question.test.ts` covers the table with substituted `ctx.userQuestions`, including malformed and wrong-question answers. A failure changes `course-question.ts`, not the question backend. Pass a validated native outcome to 10 through the typed port already approved.
- Estimate: 18–25 KB of documents, 2–4 code inputs; 250–310 lines across about 2–3 files. The later one real native question run is the Task product path, not a second answer matrix.

## Acceptance criteria

- [ ] Use the provided server preview to make one main consent/refusal question and a separate optional archive part only where supported, with unique labels, no preselection, no current conversation, shared choices marked and the history-preservation wording. Never accept labels or descriptions supplied by the tool caller.
- [ ] Call native `ask` for the live non-delegated calling agent with its signal and no timer/detached wait. Bind questions and answer labels to the exact invocation and conversation. Main approval requires the sole exact consent option with no custom text; archive takes only explicitly selected known IDs with valid main approval.
- [ ] Refusal, skipped or closed questions, custom/mixed text, abort, forged or stale question identity and caller/provider errors are distinct non-consent outcomes with the documented mapping. Closed browser alone does not mean no provider. This adapter writes nothing; a skipped second part keeps all conversations.

## Comments

Plan only; no implementation started.
