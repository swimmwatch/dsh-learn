# 14: Show when the plan waits for the base

**What to build:** Course creation starts an eligible first local build once the material and tools are both ready, displays the true base/operation status, and explains when and why planning can continue without waiting.

**Blocked by:** 12.

**Status:** resolved

**Scope:** D2/D4/D5, US-01/03–06/14/18/20/28, T2/T3; KB-02/09/10/16, PLAN-49/50, OP-06, MENV-09. Reuse the admission, commands and projections; no plan proposal or `withoutFullBase` write.

**Screen/state IDs and boards:** None. Native chat `none`, `building`, `failed`, `outdated`, `partly-ready`, `ready`, and `missingForPlan: knowledge-base`. No bespoke widget, state board or SDK gap.

## Inputs

- [Spec plan behavior](../spec.md#d4-build-eligibility-progress-and-plan-readiness) 127–150, 173–181; [PLAN-49/50](../../../docs/business-logic/plan-and-modules.md#правила-plan) 49–50; [KB lifecycle](../../../docs/business-logic/materials.md#правила-построения) 399–415, 448–450; [base views](../../../docs/contracts/entities/materials.md#knowledgebaseview) 1139–1165; [material list](../../../docs/contracts/creation-materials.md#learn_material_readlist) 179–218, [course read](../../../docs/contracts/creation-course.md#learn_course_readcourse) 186–231.
- [Draft readiness/operations placeholder](../../../packages/learn/src/host/reading/service/read-agent-course.ts#L152-L178) 152–178, 181–235; [material list placeholder](../../../packages/learn/src/host/materials/service/list-materials.ts#L59-L75) 59–75, 82–98; [course skill](../../../packages/learn/src/host/authoring/agent/course-onboarding.md#materials-in-the-same-draft) 107–139 plus accepted 02/09/10 ranges. Read accepted result/view boundary in 10/12 and operation view in 07; do not create a second reducer.
- [Existing addressed course snapshot](../../../tests/integration/agent-course-snapshot.test.ts#L434-L530) 434–530, 791–829; [material list tests](../../../tests/host/materials/list-materials.test.ts#L52-L75) 52–75, 158–189; [native skill test](../../../tests/integration/course-onboarding-skill.test.ts#L104-L116) 104–116, 140–142.

## Expected files

- [Draft course read](../../../packages/learn/src/host/reading/service/read-agent-course.ts), [material list](../../../packages/learn/src/host/materials/service/list-materials.ts), [Host ready projection wiring](../../../packages/learn/src/host/index.ts), [course onboarding Markdown](../../../packages/learn/src/host/authoring/agent/course-onboarding.md), [course snapshot integration](../../../tests/integration/agent-course-snapshot.test.ts) and existing [skill exposure test](../../../tests/integration/course-onboarding-skill.test.ts) only if its changed observable text warrants it. Reuse 10/12's base view and 07's operation DTO. Estimate: 5–6 files, about 240–300 lines plus short Markdown changes. No change to a later plan record or panel.

## Acceptance criteria

- [x] In the existing course creation flow, whichever arrives last—read eligible input or a ready local pair—admits the first draft build without another learner request. For an active course with `withoutFullBase` and no earlier build, allow its eligible first build; otherwise offer a first build only on request. Content arriving after stop/failure cannot restart it. All starts use 06/08–09 rules, not a background trigger or readiness manager.
- [x] Material list and addressed course read show actual derived base and unfinished operation state. Retain the priority of `none`, `building`, `failed`, `outdated`, `partly-ready`, `ready`. `missingForPlan` names the base only while verified readiness lets the required build start or that build is underway. It must not hold for ready, stopped, failed, refused, missing or unusable tools or additions already covered by continuing without those places. It does not report installation.
- [x] Chat explains the wait once, including actual local setup under existing permissions. It gives observed loading volume during setup and an estimate only when supported, shows known counts without invented percentages and states that waiting is optional. An already qualified pair needs no separate check or approval. Not waiting uses available content/fallback and changes neither confirmed sources nor existing operation authority. No installation tracker, panel events or new approval on already-configured providers.

**Smallest check:** observe the established `missingForPlan`, list and operation results on the native temporary-store flow; use controlled tool readiness/results for both input orders and the wait/choice cases. The native disposable-stand product scenario reuses these outcomes with one ordinary configured real model. No separate vendor or UI test.

## Comments

- 2026-12-30 — G12 implementation and self-check on `b852917760fb2eab49f1bec527022ecf63363e79`,
  tree `e0bf5ff0a9402365abcec354520953a26befc9f0`, from published G11
  `f63b0163284d0868eb3cabb0c4a3c16340ef0409`, containing `main`
  `6e768778237332b002b53be9e52ad3632b7439da`. Status remains unchanged.

| Rule | Owner and smallest evidence |
| --- | --- |
| AC25 / D2/D4/D5 / KB-02, KB-16 / US-01, US-05–06: either order, use only existing first-build authority | [Addressed preview](../../../packages/learn/src/host/materials/tools/knowledge-base-requests.ts) and the [confirmed source and plan read](../../../packages/learn/src/host/materials/storage/material-search-snapshot.ts) issue a trusted next instruction only after actual readiness and while no build has begun. [Mounted draft snapshot](../../../tests/integration/agent-course-snapshot.test.ts), `projects an admitted draft build and removes the plan wait on an addressed stop`, saves text before qualification. [Mounted command fixture](../../../tests/integration/knowledge-base-native-command.test.ts), `admit the draft first build when the pair was ready first`, requalifies the changed basis and uses the existing preview/start handoff. Its two active first-build cases distinguish an existing first-plan choice even after plan replacement, ordinary active course, unavailable historical proof and imported origin; no silent start or extra confirmation is written. |
| AC25 / D5 / KB-10 / US-18, US-20: no revival, same authority and recovery | The same [admission](../../../packages/learn/src/host/materials/service/start-knowledge-base.ts) owns starts and exact remainder replays. The draft witness adds a source after stop, observes one still-stopped operation, no wait and a real word result. Controlled native embedding failures show `failed` operations and no plan wait; the existing start, stop, publication, restart, reconciliation and replacement tests still run. |
| AC26 / D4 / KB-09 / creation-materials 179–218, creation-course 186–231, material view 1139–1165: whole-course base and actual unfinished operations | The [shared base view](../../../packages/learn/src/host/materials/model/knowledge-base-view.ts) and [acknowledged operation summary](../../../packages/learn/src/host/materials/service/read-build-operations.ts) feed the addressed native reads. The draft witness checks the ordered wait, other-chat executor, counts, stop reason, a filtered empty page and damaged operation inventory. `meaning search after publication` checks the same base's real `outdated` projection and exact counts independent of list filters; database acknowledgement is not proof of present Qdrant coverage for search. The material chat witness preserves transcript refusal and refuses a list that cannot substantiate the source-backed view after loss of its exact result file. |
| AC26 / PLAN-49/50, MAT-155 / US-03–04, US-14: wait only for required, pending material | [Materials read](../../../packages/learn/src/host/materials/index.ts) consumes the same session/workspace/course/model/saved-result qualification as preview; [course read](../../../packages/learn/src/host/reading/service/read-agent-course.ts) adds the existing reason before diagnostic. The draft test checks no wait before qualification, after workspace withdrawal, or in a different chat without pre-start qualification; a confirmed build projects in the second chat. [Native material chat](../../../tests/integration/material-chat-workflow.test.ts), `waits only for newly readable places outside the choice to continue`, saves the actual gap decision, uses distinct confirmed results and compares page 2 (covered), page 1 (not covered), another material, and material outside the running scope. No plan, environment or source decision is written by these reads. |
| AC26/27 / MENV-09 / PLAN-50 / OP-06 / US-03–06, US-28: setup, explanation, optional wait and fallback | [Onboarding](../../../packages/learn/src/host/authoring/agent/course-onboarding.md) uses existing chat consent and the current setup, observed loading volume, known counts, measured estimates only and a once-only optional wait; fallback preserves confirmed sources and existing work authority and adds no widget, plan proposal, provider approval or background job. [Skill exposure](../../../tests/integration/course-onboarding-skill.test.ts) checks these instructions as mounted content; [preview](../../../tests/integration/knowledge-base-preview.test.ts) independently distinguishes an observed estimate from absent/unusable observations. The owner confirmed that the current agent explains actual setup in chat. `missingForPlan` reports neither installation nor consent inferred from commands or incomplete probes. |

Private receipts: `.local/task-runs/dsh-learn-roadmap-47/g12-ticket-14/` in this ticket worktree.
Each final receipt records the exact command, code head/tree, G11 base, stdout, stderr and actual exit.

- `commit-coverage`: `pnpm exec vitest run --project node --maxWorkers=2 --coverage` over the 12
  changed Reading and Materials owners; exact includes and test paths in its `.meta`, V8 LCOV in
  `commit-coverage/lcov.info`. 24 files, 732 tests passed, exit 0. Branches 785/785 (100%), statements
  98.97%, functions 98.20%, lines 99.26%. Host composition is exercised by these mounted native
  integrations, not substituted for its required separate activation.
- `commit-types`, `commit-lint` (including Knip and Markdown), `commit-format`, `commit-build`,
  `commit-message`: `pnpm run typecheck`, `lint`, `format:check`, `build`, and `lint:commit` respectively,
  all exit 0; Host and Client type coverage 99.83% and 100.00% at unchanged floors.
- `red-draft` and `red-eligible-wait` preserve the two original assertions, both exited 1 before
  implementation. Earlier fixtures, lint, Typert build, coverage and the contended coverage timeout
  are retained separately; the final scoped run passed without changing a timeout, threshold or
  configuration. No aggregate, stand, vendor, real model, T4 or UI check ran in the ticket branch.

### G12 review corrections

The pair-first evidence above is superseded: the owner's 2026-12-31 00:57:08 MSK decision treats
the already qualified local pair as available without another qualification, control check or
approval. A refreshed preview validates and binds the current saved content before admission.
Only actual setup is mentioned in the current chat; no setup tracking or API was added.

| Rule checked again | Owner and smallest evidence |
| --- | --- |
| D4, AC26, addressed course detail: one ordered authority and operation snapshot; nothing released after confirmed deletion | [Reading](../../../packages/learn/src/host/reading/service/read-agent-course.ts) captures the draft or active course, readiness and history inside the existing course order. Known unsettled deciding writes still refuse promptly; metadata readback already in scope does not rejoin the order. [Native operation integration](../../../tests/integration/knowledge-base-operations.test.ts): `admits course authority after a prior queued deletion decision` and the metadata lookup races prove the actual deletion ACK and confirmed rename cannot release the old view. No duplicate dependent diagnostics. |
| D4, AC26, addressed continuation: exact course authority and originating chat | The [native answer adapter](../../../packages/learn/src/host/library/tools/register-course-tools.ts) releases only after reproof and uses the existing operation release scope for an operation-bearing addressed cursor. `refuses operation-bearing course continuation after confirmed deletion` observes an original operation in a bounded same-chat continuation before approval and no value or operation after it; ordinary continuation and direct operation page tests remain in the scoped selection. |
| D4, PLAN-49/50, MAT-155, AC26: wait only for unfinished and still-eligible admitted places | [Materials](../../../packages/learn/src/host/materials/index.ts) uses the execution pin guard and exact saved result before examining pending ranges and gap choices. `read the original pin when preparing the next portion` proves that a newer compatible result does not drop the wait, unreadable original bytes do drop it, and the next portion still reads the original numbered result once restored. The existing material-chat gap-choice witness distinguishes the previously accepted places. |
| D2/D4/D5, KB-02/16, MENV-09, AC25/27: pair-first and input-first, with no new authority or lease | [Native qualification](../../../packages/learn/src/host/materials/tools/native-local-search.ts) retains the original verified endpoint receipt, turn, workspace, course, model and age; only the refreshed exact preview can bind new content for a start. [Native command tests](../../../tests/integration/knowledge-base-native-command.test.ts): actual pair-first control sequence followed by saved input, plan wait, fresh preview and start with no new commands or confirmation; original lease expires after rebind; the first guarded same-base coverage handoff remains usable without repeating probes. The scope/replacement, cancellation, stale request and post-ACK witnesses remain in the selection. [Mounted onboarding](../../../tests/integration/course-onboarding-skill.test.ts) checks the conditional qualification and fallback, no extra consent, explicit first-draft/admission instructions, and once-only optional wait. |
| D4, KB-09/10, AC25/26: stopped first build with confirmed indexed passages is partly ready; readable text is not indexed | [Shared state projection](../../../packages/learn/src/host/materials/model/knowledge-base-view.ts) keeps stopped-first indexed coverage ahead of the unrelated-new-input condition; `show confirmed partial first build after adding input and stopping` acknowledges 64 of 65 original fragments, adds one readable but unindexed fragment, confirms a learner stop and checks `partly-ready`, original counts, and no plan wait. The zero-index, failure and replacement witnesses remain scoped. |

Private receipts: `.local/task-runs/dsh-learn-roadmap-47/g12-ticket-14-review-fixes/` in this
ticket worktree. `red-release` (2 expected assertions), `red-materials` (the original pin and
pair-first wait assertions), `red-stopped` (`outdated` instead of `partly-ready`), and
`red-rebind-coverage` (the first same-base coverage handoff could not settle) each exited 1.
The focused follow-up ran the original pin, lease, same-base coverage and four release cases:
7 passed, exit 0. First attempt failures and reruns are retained separately. The `commit-*`
receipts record the exact final command, head, tree, parent, stdout, stderr and actual exit;
`commit-original` preserves the original 12-owner scope and test selection, adding the existing
Host wiring suite for synchronous refusal of known unsettled course/profile decisions.
`commit-expanded` adds the changed Library, Reading and native command owners. Scope and branch
evidence are in their LCOV reports.
No aggregate, activation, real model, stand, vendor or UI run was performed here. Status unchanged.

Standards recheck, addressed write readbacks, based on `c081e140570bc89b78a8fd0f043506b0b8fb4db7`:

| Rechecked release rule | Owned proof |
| --- | --- |
| A repeated create can return the existing draft and its newly admitted operations; retaining an overflow response does not retain course authority | [Native repeated create](../../../tests/integration/course-agent-create.test.ts) admits a real operation through the mounted material/preview/start path, creates a bounded readback from the same claimed opener, finds a continuation containing the operation before deletion, confirms discard, and refuses that exact same-chat continuation afterward. [Course write framing](../../../packages/learn/src/host/library/tools/course-tool-answer.ts) uses the existing operation release scope; a create cursor without operations still uses ordinary conversation-bound continuation. |
| Create and update can release operation-bearing course views only under the existing addressed release fence; optional readback refusal cannot turn a deciding ACK into a failed write | [Native write registration](../../../packages/learn/src/host/library/tools/register-course-tools.ts) reuses the addressed fence and returns only the established bounded acknowledgement when a readback is missing or revoked, without retaining its bytes. The native create fixture withdraws metadata after deciding admission; [native active update](../../../tests/integration/course-agent-host.test.ts) keeps the persisted title and exactly one invalidation despite the failed optional projection, and [framing](../../../tests/host/library/course-tool-visibility.test.ts) proves that neither write leaks an operation or issues a cursor after release is refused. No Host entry, request, schema or unrelated cursor change. |

Separate private receipts: `.local/task-runs/dsh-learn-roadmap-47/g12-ticket-14-write-release/`.
`red-create-exact` exited 1 at the post-deletion continuation assertion on the stated parent;
`green-create-exact` passed it. `commit-coverage` covers the four affected owners and their native
and bounded readbacks; each `commit-*` receipt records the exact head, tree, command and actual
exit, with separate stdout/stderr and the LCOV report. No scope or gate changed, and ticket status
remains unchanged.

### G12 resolution

- Both native input orders use the ordinary first-build admission. An already qualified pair
  requires no repeat probe or approval; its unchanged lease binds the refreshed exact content.
  The first-plan choice is read but never written. Stop or failure does not revive work.
- Addressed course reads and operation-bearing continuations and write readbacks retain their
  release fence. Acknowledged writes remain acknowledged when optional readback is withdrawn.
  Waiting uses exact eligible unfinished ranges; a stopped first build with confirmed indexed
  remnants is `partly-ready`. Actual setup is explained only in the current chat.
- Both independent review axes and targeted rechecks closed. The test-only final amendment
  verifies that unexpected readback errors neither disclose private detail nor return course data.
  The [full locked group gate](../map.md#group-12-check-receipts) passed at `d75fe3a1`: 3,696 tests
  passed, 3 skipped, 13,842/13,842 branches and 174 offline stand tests. The corrected Host also
  passed isolated no-model activation and retirement. T4 and its Astra review were not run.
