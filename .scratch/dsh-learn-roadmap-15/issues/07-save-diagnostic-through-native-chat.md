# 07: Save and finish the diagnostic through native chat tools

**What to build:** The eligible native chat writes the first question and the learner's actual reply through `learn_learner_write`, then reads the confirmed diagnostic and draft readiness using the existing tool path. Make the actual wire boundary usable without replacing course tool authorization or introducing a panel action.

**Blocked by:** 04, 05, 06 (native read and composition, durable lifecycle, readiness witness).

**Status:** ready-for-agent

**Screens and states:** No screen, component, board or asset. `required`/`in-progress` → `required`/`finished`, independent `optional` lifecycle; acknowledged result, invalid input, and unknown outcome are distinct native results.

**Plan:** ~17 KB of documents; 9–10 existing or integrated code/test inputs; ~260–320 changed lines in 6–8 files, including localized union/dispatch/error changes. No duplicate read registration or generic adapter refactor.

## Inputs

- [Spec D2–D5 and D7–D8](../spec.md#L51-L63), [start contract](../../../docs/contracts/creation-course.md#L945-L984), [update contract](../../../docs/contracts/creation-course.md#L1063-L1105), [wire DTOs](../../../docs/contracts/tools.md#L497-L542), [bounded ordinary result](../../../docs/contracts/tools.md#L123-L149). Read the integrated 04 native diagnostic answer slot and 05's service outcomes.
- [Existing learner-write request preparation](../../../packages/learn/src/host/library/tools/profile-tool-requests.ts#L328-L345), [course request branch/path boundary](../../../packages/learn/src/host/library/tools/course-requests.ts#L110-L155), [scoped native operations](../../../packages/learn/src/host/library/tools/course-tool-operations.ts#L84-L113) and [learner-write dispatch](../../../packages/learn/src/host/library/tools/course-tool-operations.ts#L149-L172), [registration](../../../packages/learn/src/host/library/tools/register-course-tools.ts#L380-L406), [typed tool errors](../../../packages/learn/src/host/library/tools/course-tool-error.ts#L42-L87), [Host composition](../../../packages/learn/src/host/index.ts#L421-L455), [existing native call fixture](../../../tests/integration/course-agent-host.test.ts#L77-L94).

## Expected changes

- The single native owner from 04 extends [learner-write validation](../../../packages/learn/src/host/library/tools/profile-tool-requests.ts#L328-L345), [course request paths](../../../packages/learn/src/host/library/tools/course-requests.ts#L110-L155), [registration](../../../packages/learn/src/host/library/tools/register-course-tools.ts#L394-L406), [operation dispatch](../../../packages/learn/src/host/library/tools/course-tool-operations.ts#L149-L172), [error mapping](../../../packages/learn/src/host/library/tools/course-tool-error.ts#L42-L87) as needed and [Host binding](../../../packages/learn/src/host/index.ts#L421-L455). Use the canonical answer method from 04. Keep `facts`/`practice` branches and shared imports; do not modify material consent or create separate tools, wire shape or authorization. Dot sequences common registration/Host hunks as in [the map](../map.md#shared-changes-and-parallel-ownership).
- [Native course Host integration](../../../tests/integration/course-agent-host.test.ts#L77-L94) adds the ordinary applied start/update/read path. Use [the existing request test seam](../../../tests/host/library/course-tool-requests.test.ts#L25-L55) only for distinct malformed DTO/path cases not observed in that path. No new framework, production stand or provider call.

## Acceptance Criteria

- [ ] Existing `learn_learner_write` executes both `diagnostic-start` and `diagnostic-update` under the normal live, profile and course scope. Require at least one update, validate local IDs (1–64 Latin letters, digits, `-` or `_`), text limits (1–2,000 characters per contracted field) and the `correct`/`with-error`/`do-not-know` enum with literal nested issue paths. Invalid requests do not reach writes or fall through to `facts` or `practice`.
- [ ] One ordinary native run sees the started record, finishes with the learner's exact text, reads it back and sees only the `diagnostic` readiness marker removed. Return the existing canonical `DiagnosticView` with native tool framing. An unacknowledged result cannot be presented as saved.
- [ ] Preserve contracted precondition, entity-not-found and invalid-input details, including `request.diagnosticKind`/`unknown-value`; do not log arbitrary learner payload text in errors. Keep existing facts, practice and material variants intact.
- [ ] The ordinary native scenario leaves course number, points, attempts, marks and progress unchanged and publishes no diagnostic panel event. No new provider consent, confirmation dialog, first-use action, search dependency or repeat of DSL-47's correction.

## Focused check

The native schema, dispatch and composition own failures. Run the existing node Host test focused on the diagnostic native write-to-read case; use the existing request seam for exact negative wire codes/paths. Keep durable restart at 05, read `more` at 04, and shipped-skill controls at 02 instead of duplicating them here. The later real-model disposable-stand restart is product acceptance, not this ticket's check.
