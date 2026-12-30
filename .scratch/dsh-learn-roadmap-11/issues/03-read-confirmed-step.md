# 03: Read the confirmed mark for the exact step version

**What to build:** The existing native Client `getStep` route shows the saved mark for the
current step, while a former edition stays read-only and a removed step retains only permitted
historical content. A mounted reader can recheck the original addressed step without pinning
the clicked version. This is the authoritative read after an uncertain save.

**Blocked by:** 01 (the ready classified mark reader, including unsettled-slot protection).

**Status:** resolved

## Inputs and scope

- [Spec D1 and D3](../spec.md#L60-L82), [reading projection](../spec.md#L111-L134),
  [getStep inputs and cases](../../../docs/contracts/reading.md#L531-L565),
  [read/refresh refusal and side effects](../../../docs/contracts/reading.md#L599-L633),
  [Step and Studied views](../../../docs/contracts/entities/course.md#L815-L860).
- [Step snapshot binder](../../../packages/learn/src/host/reading/storage/step-snapshot.ts#L294-L418),
  [public step shape](../../../packages/learn/src/host/types.ts#L103-L124), and
  [read service tests](../../../tests/host/reading/step.test.ts#L172-L221).
  Only confirmed facts are captured along with the owning step; do not serialize raw storage
  details or widen native current content to video/exercise here.
- No screen edit. Contract underpinning for `STUDIED`/`REQ-STATUS` in 06; no independent screenshot.
  Plan ≈220–280 lines. Publish the exact browser-safe `MarkStudiedRequest`, `StudiedView` and
  `StudiedResult` **declarations** at the existing public types entry for 05 and 06. No runtime
  registration or fake success. The types describe one approved contract; no competing DTO.

## Expected file writes

```text
packages/learn/src/host/types.ts (getStep studied field and the study request/result declarations only)
packages/learn/src/host/reading/storage/step-snapshot.ts (confirmed mark fact for the addressed step)
packages/learn/src/host/reading/service/step.ts (current/history projection only)
tests/host/reading/step-snapshot.test.ts (typed confirmed or unavailable readbacks)
tests/host/reading/step.test.ts (observable current/old/removed response)
```

No changes to the store schema, program/list snapshots, source-file loading, real mark action or
stream. The mounted/transport write path is not a prerequisite for observing stored mark facts.

## Acceptance criteria

- [ ] Current unmarked theory has `studied: null`, `completed: false`; current marked theory returns the original `stepVersion` and `studiedAt`, `completed: true`, including after a new meaning, formatting edit or move without changing the address. It uses no provisional mark.
- [ ] A request with only course/step reads the effective published edition; explicitly requested read-only history never receives a current mark/action. A removed step without the historical version is not found; allowed removed history keeps no current lesson or position, with previous stored mark bytes untouched.
- [ ] Damaged/unknown/newer readback respects 01 and the typed read rules. Ordinary reading and recheck do not write marks, change last place, emit events or silently convert a refused read into confirmed absence.
- [ ] The approved request/result declarations are shared by Client and Host, with the exact field and type names and no partial runtime route. Existing non-theory read contracts stay unchanged.

| Rule / owner if it fails | Smallest evidence |
| --- | --- |
| STUDY-04/10/12/13; COURSE-28/31/79; STEP-31: step-snapshot, public types and step projection | [Snapshot seam](../../../tests/host/reading/step-snapshot.test.ts) tests classification of an existing stored mark; [service seam](../../../tests/host/reading/step.test.ts#L172-L221) asserts literal version, time and flags plus history/refusal, without another store, viewer or duplicate writer test. The generated Client path is checked once in 05. |

## Comments

- 2026-12-29 UTC — Implementer self-check. Tested code tree
  `bd9b8f6bc48379ca0a2e5afe9628059fc33adae8`, on Task base and current integration tip
  `576ac03f6a1b637b6e1da0d2e833004d747408f2`. Status left ready for coordinator review.

| Rule | Owner if it fails | Smallest observable evidence |
| --- | --- | --- |
| D1/D3, STUDY-04/10/12/13, COURSE-28/79, STEP-31: ordinary recheck takes course/step only, reads the effective presentation, and shows the original version/time after a move, new meaning or formatting edit; a confirmed absence does not complete the step. | [Snapshot capture](../../../packages/learn/src/host/reading/storage/step-snapshot.ts#L417-L432), [step projection](../../../packages/learn/src/host/reading/service/step.ts#L145-L170). | [Acting and committed revisions](../../../tests/host/reading/step-snapshot.test.ts#L313) observes unmarked then marked on the same address, checks the literal saved version/time and current lesson and confirms the formatting-only case separately. |
| D3, getStep selection and COURSE-31: only published editions; old content and older formatting have no current mark or continuation; a removed step without a version is not found, and only its published history has a body, with no placement or current navigation. | [Step snapshot](../../../packages/learn/src/host/reading/storage/step-snapshot.ts#L401-L432), [step projection](../../../packages/learn/src/host/reading/service/step.ts#L145-L170). | [Acting and committed revisions](../../../tests/host/reading/step-snapshot.test.ts#L313) includes staged and foreign versions, historical formatting, removed history and unchanged mark rows. [Older formatting](../../../tests/host/reading/step.test.ts#L174) retains the existing meaning of `isCurrentVersion`. |
| G1, persistence, STUDY-04: damaged data is noncounting with native metadata-only diagnostics; a newer needed row is `content-unavailable` / `record-newer`; neither changes storage, and history does not depend on the current mark. | [Classified mark read](../../../packages/learn/src/host/reading/storage/step-snapshot.ts#L52-L67). | [Damaged and newer rows](../../../tests/host/reading/step-snapshot.test.ts#L443) checks a wrong-step payload, exact diagnostics and refusal, unchanged raw values and successful historical reading with a newer mark present. |
| G1 and read refusals: pending or unknown acknowledgement is not evidence of either success or absence. Preserve validation, diagnostic-before-step, scope/version, preparation, body/source refusals and cancellation. | [Snapshot admission](../../../packages/learn/src/host/reading/storage/step-snapshot.ts#L401-L432), [step service admission](../../../packages/learn/src/host/reading/service/step.ts#L173-L193). | [Unsettled recheck](../../../tests/host/reading/step-snapshot.test.ts#L487) uses the same native opening as the writer and checks the typed refusal while pending and after unknown acknowledgement. Existing [course admission](../../../tests/host/reading/step-snapshot.test.ts#L527), [preparation](../../../tests/host/reading/step-snapshot.test.ts#L595), [body refusals](../../../tests/host/reading/step-snapshot.test.ts#L658), [source proof](../../../tests/host/reading/step-snapshot.test.ts#L756) and [abort](../../../tests/host/reading/step.test.ts#L220) cases retain separate coverage. |
| D1 and Step/Studied views: one browser-safe declaration for required course/step/displayed content version and the mark, lesson and metrics result. Do not widen native non-text content or introduce a write RPC. | [Public types](../../../packages/learn/src/host/types.ts#L47-L51), [step and mark](../../../packages/learn/src/host/types.ts#L111-L138), [studied result](../../../packages/learn/src/host/types.ts#L182-L186). | Host and Client TypeScript checks plus declaration/diff inspection; the existing body test preserves the unsupported non-text read path. Generated Client and native write route belong to 05. |
| Read side effects and scope: no writes, course number or last-place changes, events, or new screen. Do not alter source selection. | [Snapshot and source binder](../../../packages/learn/src/host/reading/storage/step-snapshot.ts#L400-L447), [unchanged RPC](../../../packages/learn/src/host/rpc.ts#L212-L218). | [Acting and committed revisions](../../../tests/host/reading/step-snapshot.test.ts#L313) checks unchanged mark/course/last-place data and distinct historical source versions. Diff readback confirms a read-only binder and no event or UI changes. |

Commands use `PATH=$HOME/.local/bin:/opt/dsh-worker/current/app/node_modules/.bin:$PATH`.
Separate stdout, stderr and exit receipts use prefix `03-` under the ticket checkout's ignored
`.local/task-runs/dsh-learn-roadmap-11/`.

- `pnpm install --frozen-lockfile` — exit 0 (`install`). `codegraph init . </dev/null` — exit 0,
  743 files; only an unrelated archived invalid-Python fixture warning.
- On the Task base with the respective test-first slice, ran
  `pnpm exec vitest run --project node tests/host/reading/step-snapshot.test.ts -t <filter>`.
  Filter `'reads only acting and committed revisions'`: first attempt `red-current` failed one test
  (`completed: false`, `studied: null`), exit 1; `green-current` passed one, exit 0.
  Filter `'reports damaged and newer marks'`: `red-unreadable` failed one test (no diagnostic),
  exit 1; `green-unreadable` passed one, exit 0. Both filters skipped the unrelated cases.
- `pnpm exec vitest run --project node tests/host/reading/step-snapshot.test.ts tests/host/reading/step.test.ts tests/host/reading/course-file-http.test.ts`
  — `handoff-tests`: 3 files, 130 passed (11 + 11 + 108), exit 0, on the checked code tree.
- `pnpm exec tsc -p tsconfig.json` and `pnpm exec tsc -p tsconfig.client.json` — exit 0 each
  (`handoff-tsc-host` / `handoff-tsc-client`); no further fixture fallout. Course-file HTTP's
  sole fixture change is the required `studied: null` on a synthetic step snapshot.
- `pnpm exec eslint --max-warnings 0` and `pnpm exec prettier --check`, each scoped to the six
  changed TypeScript files — exit 0 each (`handoff-eslint` / `handoff-prettier`). First lint
  `first-eslint` failed with four errors (import order, two void generics and an unawaited assertion),
  exit 1; all fixed before the handoff run.
- `pnpm run lint:commit` on the complete local commit message and `git diff --cached --check` —
  exit 0. No independent new RPC witness, aggregate, stand, browser capture or model run: outside
  this read-only ticket; the coordinator owns the aggregate and 05 owns the native route witness.

- 2026-12-29 UTC — G2 correction self-check, based on `1aa96f0312e7a9be54cc7f93c85967c86be7b9a7`.
  Checked code/test tree `ce9a5deeca3acc59357e79e9d75afe134e6b4c44`. Status remains ready for review.

| Rule / owner if it fails | Smallest observable evidence |
| --- | --- |
| G1 / STUDY-04 / COURSE-28, 03 diagnostic address: use the same validated slot key in the read and metadata. [Step snapshot](../../../packages/learn/src/host/reading/storage/step-snapshot.ts#L52-L67). | `reports damaged and newer marks without rewriting them or blocking history` in [step-snapshot.test.ts](../../../tests/host/reading/step-snapshot.test.ts#L443) asserts the literal address and refusal. The full file (11 cases) also keeps current/history, unsettled reads and the unchanged refusal ordering. Nothing else in the step, public declarations, files or writes changed. |

The focused command and receipts are recorded in [04 Comments](04-project-confirmed-progress.md#comments).
`focus-final` and `lcov-final` exited 0; the changed diagnostic line was hit. The group's initial
typecheck, ESLint and focused failures were outside this hunk and are recorded separately there.

- 2026-12-29 UTC — The first corrected group gate on `c639206ea20c059dc3eb04fc3cdbd8d310f2e663`
  passed 3165 application tests (3 skipped) but exited 1 at 99.99% branch coverage. The mark
  test fixture now publishes `afterLesson` at presentation revision 1; the existing
  image-authority test still damaged revision 0. Aligned only its corruption key to the
  published revision. The isolated [case](../../../tests/host/reading/step-snapshot.test.ts#L228)
  passed; LCOV `step-snapshot.ts:271`, `BRDA:271,37,0,3` proves the preserved authority branch.
  The partial coverage command still exited 1 because the full floors apply to its one case;
  branch readback exited 0. Logs and first group attempt are separate under
  `.local/task-runs/dsh-learn-roadmap-11/group-2/`. No change to source, gate or activation.

- 2026-12-29 UTC — Coordinator resolved 03 after the same reviewers confirmed the canonical
  diagnostic address and preserved image-authority witness. The current/historical read and
  browser-safe declarations are integrated without exposing a write. The
  [passing Group 2 check](../map.md#group-2-receipt) covers `0cb13215cb2906cfbee5aac870ba6141f3c1a9d6`.
