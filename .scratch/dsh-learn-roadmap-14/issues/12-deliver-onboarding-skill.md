# 12: Guide the learner through onboarding in chat

**What to build:** In the learner's chosen chat, the bundled onboarding skill guides first set-up, draft discovery, saving and resuming answers, and one-time directions to the learning panel when it is available.

**Blocked by:** [11](11-change-active-preferences.md) (consumes the earlier mounted draft, practice, facts and notice paths through the group chain).

**Status:** ready-for-agent

**Screens, design state IDs and boards:** None. Observable chat flow: first set-up, vague-interest `draft`, resumed `draft`, taken `main`/`additional`, absent/untried/available panel. No form, button, board or component.

## Inputs

- [Spec dialogue and delivery](../spec.md#d5-agent-delivery-and-panel-information), 50–60, 64–68, 77–99; [Task Scope and criteria](../../dsh-learn-roadmap/issues/14-onboarding-profile.md#scope), 29–42, 46–68, 155–168, 190–200.
- [Onboarding O1–O14](../../dsh-learn/onboarding.md), 11–13, 30–48, 52–77; [ONB/DIAG-36](../../../docs/business-logic/onboarding-and-diagnostic.md#три-разных-сценария), 22–52, 107–145, 212–223, 348–367; [LIB-58](../../../docs/business-logic/library-and-navigation.md#12-правила), 30–38; [AGENT-32, compatibility text](../../../docs/contracts/tools.md#когда-нет-панели), 165–181; [PRD scenario 13](../../dsh-learn/prd.md#L445) and [23](../../dsh-learn/prd.md#L455).
- Code inputs: `host/library/agent/course-management.ts:9–105`, `host/library/tools/register-course-tools.ts:227–306`, `host/index.ts:441–485`; prior art `tests/host/library/course-agent-wiring.test.ts:509–553` and `tests/integration/course-agent-host.test.ts:484–525` (existing mounted native path).

## Expected changes and tests

- `host/authoring/agent/course-onboarding.ts` for skill content, `host/library/agent/course-management.ts` for the established provider/discovery and concise prompt text, `host/library/tools/register-course-tools.ts` only for the existing activation/gating handoff. No new loader, preset, manifest dependency, confirmation form or tool. Keep knowledge/approval/storage rules in the services.
- `tests/host/library/course-agent-wiring.test.ts` and `tests/integration/course-onboarding-skill.test.ts` in the existing fixture seam: one normal mounted bundled-skill discovery/load, with controlled dialogue fixtures and substitutes for hidden capabilities, restart/continuation, first use, unanswered/refusal and the two panel cases. A wrong dialogue boundary changes `course-onboarding.ts`; wrong registration or permission changes `course-management.ts`/`register-course-tools.ts`. No model here; later product check owns actual dialogue evidence. Estimate: 21–32 KB of documents, 5–6 code inputs; 200–300 lines across 4–5 files.

## Acceptance criteria

- [ ] The bundled skill is discoverable and loadable through Task 13's existing provider and concise prompt section in a permitted current chat. Existing management still works; hidden capability is named, not bypassed or reported as successful.
- [ ] First use asks only about formats needing the engine and distinguishes asked-but-unanswered, yes and no; ordinary quizzes/open work stay. It never creates a course without a request, repeats first set-up in another chat without cause, infers consent, runs diagnosis or claims installation.
- [ ] For a vague interest, look for a matching draft first; offer disambiguation or continued work, then clarify goal/scope and ask only missing things in blocks of two or three. No automatic deduplication/deletion or panel draft. On a taken main chat, offer a new one without moving the learner.
- [ ] Read dated applicable context, ask if scope/language/feasible practice is unclear, and save each block without a second confirmation. No guessing, extra private data or repeated questions when a durable or same-chat answer exists. Read authoritative state before filling gaps after interruption, and resume the stored draft in any named chat.
- [ ] Use the compatibility line once as learner-facing context, respecting chat history after restart. On the first course request with an available panel give the right sidebar start-page/«More» directions; when missing, omit directions and keep working in chat. Never open the tab or add a screen.
