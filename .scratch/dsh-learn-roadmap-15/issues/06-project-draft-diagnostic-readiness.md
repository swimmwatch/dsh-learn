# 06: Project what still blocks the draft's diagnostic step

**What to build:** The existing `learn_course_read:course` answer tells the agent whether a draft still needs its required diagnostic. It distinguishes missing, unfinished, unreadable and finished evidence without changing the existing material or knowledge-base decision.

**Blocked by:** 03 (confirmed diagnostic authority and unsettled-record classification).

**Status:** ready-for-agent

**Screens and states:** No screen, component, board or asset. `draft` + absent or `required`/`in-progress` → `missingForPlan` ends with `diagnostic`; `required`/`finished` removes it. Unreadable remains classified; `optional` and `active` do not add the marker.

**Plan:** ~11 KB of documents; 9 code/test inputs including the established port; ~160–230 changed lines. Two production files and focused fixture updates, aiming for 6 files; adjust the additional existing exact-list consumers only where the new result actually changes them.

## Inputs

- [Spec D7–D8](../spec.md#L61-L74), [course detail and readiness](../../../docs/contracts/creation-course.md#L203-L213), [Task confirmed vs unreadable decision](../../dsh-learn-roadmap/issues/15-start-diagnostic.md#L269-L279), [shared-file reservation](../map.md#shared-changes-and-parallel-ownership).
- [Draft snapshot admission and facts](../../../packages/learn/src/host/reading/storage/agent-course-snapshot.ts#L243-L317), [existing projection](../../../packages/learn/src/host/reading/service/read-agent-course.ts#L153-L178) and [assembly seam](../../../packages/learn/src/host/reading/service/read-agent-course.ts#L203-L222), 03's confirmed diagnostic-read boundary, and [snapshot test seam](../../../tests/integration/agent-course-snapshot.test.ts#L495-L533), [readiness fixture](../../../tests/host/reading/read-agent-course.test.ts#L170-L217), [existing public consumer](../../../tests/integration/course-agent-create.test.ts#L230-L250).

## Expected changes

- [Agent course snapshot](../../../packages/learn/src/host/reading/storage/agent-course-snapshot.ts#L243-L317): capture one classified diagnostic fact for a draft in the same settled course opening. Reuse 03's acknowledgement guard and the existing classified reader; no separate course lookup or scan of conversations.
- [Agent course view](../../../packages/learn/src/host/reading/service/read-agent-course.ts#L203-L222): compose the diagnostic-only result **after** the existing draft readiness result. Preserve DSL-47's material and knowledge-base work and the existing imports and fields. Dot reserves this slot as in [the map](../map.md#shared-changes-and-parallel-ownership); do not change the body of the material/KB projection to add this marker.
- Primary tests: [agent course snapshot](../../../tests/integration/agent-course-snapshot.test.ts#L495-L533), [read agent course](../../../tests/host/reading/read-agent-course.test.ts#L170-L217), and the [draft creation consumer](../../../tests/integration/course-agent-create.test.ts#L230-L250). Other existing exact-list expectations to reconcile only when affected: [material chat workflow](../../../tests/integration/material-chat-workflow.test.ts#L759-L846), [material updates](../../../tests/host/materials/update-material.test.ts#L397-L416), [native course Host](../../../tests/integration/course-agent-host.test.ts#L382-L413), and [course wiring](../../../tests/host/library/course-agent-wiring.test.ts#L1309-L1327). Keep independent literal lists and any interleaved DSL-47 fields; no refactor or separate ticket just to adjust a fixture.

## Acceptance Criteria

- [ ] A readable draft with no required block, or one still `in-progress`, has `diagnostic` last in `missingForPlan`. Material absence or unreadability and earlier readiness branches cannot hide this independent fact.
- [ ] A confirmed `required`/`finished` removes only `diagnostic` even when every premise is `unverified`, whether optional is absent, open or finished. An active/recipient view does not gain draft readiness requirements.
- [ ] An unreadable or unsettled required record cannot be reported as missing or finished, and cannot imply plan readiness even if there are no other missing reasons. Keep the existing typed unreadable outcome or metadata and all independently established reasons; no content, model/session information or learner text in diagnostics.
- [ ] The assembled course result preserves existing learner/material/KB fields and order, omits no prior field, and reads only the needed diagnostic status; no event, write, progress calculation, knowledge search or plan approval is added.

## Focused check

The snapshot and course projection are failure owners. Use the existing node course snapshot and draft-detail consumer tests to assert exact lists and classification on missing/open/finished/unreadable states with ordinary and unreadable material, plus optional non-blocking. Use the pure read seam only for gaps not observed in the composed snapshot. Do not remove independent literal assertions; run only affected consumer cases when settling expectations.
