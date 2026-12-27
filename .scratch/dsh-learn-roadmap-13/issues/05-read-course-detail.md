# 05: Read course program and points

**What to build:** Read one explicitly named course, its current program and summary, and only the lessons and markers of the selected module, without exposing exercise or conversation contents.

**Blocked by:** 03 — Store course links, overrides and answers (classified links and status records).

**Status:** resolved

**Screens, state IDs, snapshots:** None. `draft`, `active` and `deleting` are record states; [Task](../../dsh-learn-roadmap/issues/13-agent-course-tools.md) line 13.

## Inputs

- [Spec D3 and T1](../spec.md#d3-course-reads-and-shared-projection), lines 55–59, 92; [Task contract and merge handoff](../../dsh-learn-roadmap/issues/13-agent-course-tools.md#contract), lines 109–126, 135–145; [Task 07 Data and Contract](../../dsh-learn-roadmap/issues/07-course-program.md#data), lines 93–121.
- [Course read contract](../../../docs/contracts/creation-course.md#learn_course_readcourse), lines 184–230; [course and conversation views](../../../docs/contracts/entities/course.md#agentcourseview), lines 1082–1146; [module, lesson and markers](../../../docs/contracts/entities/course.md#moduleview), lines 730–790; [unreadable rows](../../../docs/contracts/entities/persistence.md#что-видно-если-запись-не-читается), lines 89–108.
- Code inputs: `host/library/storage/course-record.ts:10–57`, `host/reading/storage/course-inventory.ts:27–74`, `host/reading/storage/read-authored-module.ts`, `host/authoring/storage/course-inventory.ts` and the public Reading/Authoring modules. Consume typed conversation facts through a port; native lookup belongs to 07.

## Expected changes and tests

- `host/reading/service/read-agent-course.ts`, `host/reading/storage/agent-course-snapshot.ts`, `host/reading/model/module-view.ts`, `host/reading/index.ts`; if 07 is already merged use its actual projection path rather than add `module-view.ts`. Reuse Task 05 summary facts where compatible without editing 04's selector. Accept 10's typed pending status at composition rather than import deletion logic.
- `tests/host/reading/read-agent-course.test.ts` uses a typed snapshot and conversation port; output/scope failures change `read-agent-course.ts` or `module-view.ts`. `tests/integration/agent-course-snapshot.test.ts` proves one normal plan/composition read over temporary storage; mismatched pointers/status change `agent-course-snapshot.ts`.
- Estimate: 24–32 KB of documents, 5–8 code inputs; 280–340 lines across about 6 files, less if 07's projection is already available.

## Acceptance criteria

- [ ] Return the canonical view from one `changeNumber`, with program, progress and points, supported empty/null placeholders, and no expanded lessons without a module ID. A valid unprepared module has no lessons; foreign/outdated module IDs get `entity-not-found`.
- [ ] Reuse the same `ModuleView` owner as 07 by merge order. Read only the current plan/composition, not step bodies, hidden data, attempts or chat messages. Use up to ten conversation views (main then additional, newest additional first), with total/offset and native availability facts.
- [ ] Readable, damaged, newer, missing and pending-deletion states remain distinct, including mixed unreadable data. Return `course-deleting` for an acknowledged pending deletion, not a view or an invented missing course. No write or event on read.

## Comments

- 2026-12-27 — Group 2 accepted `fee1f2261c2c12230706eba82676bdfb9544e48a`, corrected in `c986bde745ab9646f60610798752f18ed4835998`. Targeted review verified mixed-record classification, redacted link slots and safe unreadable history metadata. Recheck `ModuleView` ownership against the then-current main before merge; the second Task to merge reuses the first projection. See [group checks](../map.md#group-2-outcome).

Plan only; no implementation started.

- 2026-12-26 — Implemented the Reading detail service and the classified snapshot adapter. The status stays `ready-for-agent` for group review. Focused red/green runs and separated command output are under `.local/task-runs/dsh-learn-roadmap-13/05/resume/`.

| Rule | Code | Test |
| --- | --- | --- |
| Spec D3/T1; Task 13 read contract: explicit course, optional current-plan module, one captured `changeNumber` | `readAgentCourse` and `capture`/`program` in `agent-course-snapshot.ts`; request shape validation belongs to the tool adapter | `reads an explicitly named draft with empty public placeholders and no hidden fields`; `only expands a requested current module, including an unprepared one`; `projects the addressed plan and composition from one acknowledged temporary store` |
| Creation contract: foreign or outdated module yields `entity-not-found` with `entity: 'module'` and its `id` | `program` and the draft branch in `capture` | `only expands a requested current module, including an unprepared one` |
| Task 13 empty values; `AgentCourseView` and creation contract: draft fields are null/empty, pending features remain placeholders and unknown provider is null | `capture` and public view in `readAgentCourse` | `reads an explicitly named draft with empty public placeholders and no hidden fields`; `projects one selected module and looks up only the requested conversation page` |
| D3 and Task 07 Data: ordered current plan/current composition, prepared/unprepared, decimal outline numbers, one-based marker positions, placeholder progress and score | `program`, `courseMetrics` (reuse Task 05 summary), `projectModuleItem`/`projectModuleView` | `projects the addressed plan and composition from one acknowledged temporary store`; `only expands a requested current module, including an unprepared one`; `projects one selected module and looks up only the requested conversation page` |
| Task 07 / Task 13 merge contract: one shared `ModuleView` owner; no lessons in overview and no expansion unless selected | Reading export `projectModuleView`, `readAgentCourse` | `exposes the shared module view for an unprepared module in program order`; `projects one selected module and looks up only the requested conversation page`; `only expands a requested current module, including an unprepared one` |
| D3/T1; creation contract and Task 07: no step bodies, hidden grading data, attempts, or conversation messages; no writes, linking or events on read | Allowlisted `program` storage access, narrow `ReadPorts` and the public view projections | `projects the addressed plan and composition from one acknowledged temporary store`; `reads an explicitly named draft with empty public placeholders and no hidden fields`; `projects one selected module and looks up only the requested conversation page` |
| `ConversationView` and Task 13: up to ten links with total, offset default zero, main first, newer additional first, beyond-end empty; native title and availability come only from the metadata port | `conversationPage` in `read-agent-course.ts` | `projects one selected module and looks up only the requested conversation page` |
| `ConversationView` / `AgentCourseView`: include shared course titles and indicate when a course without its own main needs a separate conversation; do not treat pending deletion as an available course | `conversationFacts`, `captureConversations` and `readAgentCourse` | `excludes acknowledged-deleting courses from shared conversation metadata`; `keeps main-link diagnostics separate from readable last place and shared titles`; `reads an explicitly named draft with empty public placeholders and no hidden fields` |
| Persistence unreadable rows: missing course distinct from damaged/newer course/plan/current-composition; a newer current composition is not masked by damaged current data | `capture`, `program` and `currentCompositions` | `distinguishes missing, deleting, damaged and newer course authority`; `does not render a partial program from damaged or newer current pointers` |
| Persistence unreadable rows: retain readable course view with scoped metadata diagnostics from classified links and the last place; do not report other courses or attempt contents | `lastPlaceDiagnostics` and `conversationFacts`; feature records not yet stored remain later owners' responsibility | `excludes acknowledged-deleting courses from shared conversation metadata`; `projects one selected module and looks up only the requested conversation page` |
| Task 13 deletion during read: acknowledged deletion precedes missing; retain `lastFailure`; no view | `capture` checks typed pending status and course authority; ticket 10 supplies its pending-status port | `distinguishes missing, deleting, damaged and newer course authority` |
| Task 07 contract: a failed or unavailable snapshot is not an empty program; future exercise metadata is not inferred from step versions or bodies | `bindAgentCourseSnapshot` and `program` | `reads drafts without a plan and does not treat an unavailable store as empty`; `returns typed read failures without consulting native conversation metadata`; `declines unsupported exercise metadata only when that module is expanded` |

Composition handoff: wire `bindAgentCourseSnapshot` with classified Authoring link entries and the acknowledged-deletion status, and call `readAgentCourse` using the native conversation metadata and cancellation port. This ticket does not change Host composition, the tool wire adapter or panel files. Task 07 can reuse Reading's `projectModuleView`; practice records and exercise-marker support remain with their later owners.

- 2026-12-26 — The first aggregate run stopped at the repository branch-coverage floor (99.41%, all 17 uncovered branches in the new Reading code). The supplemental port tests pass 12/12 with 109/109 branches across the three detail modules; the threshold and repository scope are unchanged. Aggregate rerun evidence: `final-check-rerun` in the same evidence directory.

### Group 2 review correction

| Rule | Code | Test |
| --- | --- | --- |
| D3/T1 and the Task mixed-record case: readable authority identifies current compositions even when the plan itself is damaged; return `record-newer` if one of those records is newer. Do not return a partial view. | `program` delegates to Library's `readCurrentCourseProgram`; only the addressed plan and composition metadata participate. | `list and detail prioritize a newer current composition over damage`; `does not render a partial program from damaged or newer current pointers`. |
| Persistence 89–108, read contract and diagnostic boundary: include owned unreadable history metadata; never disclose a reversible link address when a link is missing or unreadable. | `conversationFacts` and `changeDiagnostics` use Library's `safeProfileKey`; existing Authoring classification supplies `course_changes`. | `keeps main-link diagnostics separate from readable last place and shared titles`; `excludes acknowledged-deleting courses from shared conversation metadata`. |
