# 01: Remember the step actually shown

**What to build:** When the learner actually sees a current step, Learn records its place for that personal course. A failed transition, historical edition, background refresh or About read cannot move the saved place. If recording fails, the step stays readable. This is the ordinary displayed-step → owner RPC → durable readback path, before adding the Continue action.

**Blocked by:** None within DSL-12 (roadmap Tasks 07 and 11 are resolved).

**Status:** resolved

## Inputs and states

- [Spec D2/D4](../spec.md#L63-L79), [Task state and edges](../../dsh-learn-roadmap/issues/12-continue-where-left.md#L49-L72) and [saveLastPlace](../../../docs/contracts/reading.md#L1006-L1037); [native scope](../../../docs/ARCHITECTURE.md#L185-L189) and [preservation](../../../docs/contracts/entities/persistence.md#L90-L108). Use the existing [last-place service](../../../packages/learn/src/host/reading/service/last-place.ts#L1-L37), [guarded writer](../../../packages/learn/src/host/reading/storage/last-place-write.ts#L18-L74) and [ready binding](../../../packages/learn/src/host/index.ts#L519-L576).
- **`TEXT-READY`, `TEXT-READY-HIDDEN`, `TEXT-PENDING`, `TEXT-REFUSAL`**: use the exact [READING IDs and original paths](../map.md#existing-state-ids-and-original-paths). The ordinary shown material is the write trigger; the pending/error regions are not. No new UI or `NAV-RESTORE` board. Reuse the existing visible-copy/window acknowledgement path, not one write per mounted copy or per RPC response.

## Expected file writes

- Host: `packages/learn/src/host/reading/service/last-place.ts`, `packages/learn/src/host/reading/index.ts`, `packages/learn/src/host/index.ts`, `packages/learn/src/host/rpc.ts`, `packages/learn/src/host/types.ts` (only save-place contract and binding). Keep `last-place-write.ts`, key layout and shared scope behavior unless the existing owned adapter needs a narrow fix. No generation change.
- Client: `packages/learn/src/client/library/window.ts` (shown edition and coalescing), `packages/learn/src/client/panel.tsx` (visible display acknowledgement), `packages/learn/src/client/host-types.ts` and `packages/learn/src/client/reading/api.ts` (thin call binding only). Existing UI owners remain unchanged.
- Focused witnesses: `tests/host/reading/last-place-service.test.ts`, `tests/client/step-window.test.tsx`, `tests/integration/library/native-rpc.test.ts`. Reuse `tests/integration/storage-last-place.test.ts` for already proven low-level writer cases; no repeat of the storage/vendor matrix. Target ≈270–330 changed lines including tests and registration glue.

## Acceptance criteria

- [x] A real owner `saveLastPlace` stores the confirmed current step, one `last_places` slot per course with server `openedAt`. A real repeat advances the opening time without changing course version, marks, points or events. The address and slot survive native reopen.
- [x] Invalid, missing/deleting, unprepared and diagnostic-blocked courses and steps removed from the addressed course use their documented refusals/details. Check admission inside the existing course scope. Known damaged replacement preserves the previous raw record first; newer or unknown state neither overwrites nor publishes success.
- [x] Showing a current step writes once per actual opening across copies. Failed load, old selection, historic view, About and background read do not write. An accepted visible opening in a second window does not switch the first.
- [x] During a slow write, later openings coalesce to the last shown target. A known `write-failed` retries once only while that same target remains open; a `record-newer` or unknown acknowledgement does not authorize a retry. The reading surface remains usable on refusal.

| Rule / owner if it fails | Smallest focused evidence |
| --- | --- |
| D2, POS-21/23/24; `host/reading/service/last-place.ts` | Existing service seam with ordered read/write ports: refusal literals, server time, exactly one deciding write, no pre-confirmation result. Reuse existing native preservation cases; add only any new behavior at this admission boundary. |
| D4 / T2–T3; `host/rpc.ts` and ready binding | Extend the ordinary generated RPC path to write and reread the exact slot across the existing native reopen seam. Check no invalidation/metric change; no alternative writer or duplicate native path. |
| D2 / T4; `client/library/window.ts`, display binding | Mounted one/two-copy held-response cases with independent ordered request counts, invalidation/reread, no write on failure/history, and retry versus newer selection. |

## Comments

- Planned only. Start only after the published split is read and G1 is explicitly initiated.

### G1/01 implementation self-check — 2026-12-30

| Rule | Owner if it fails | Focused evidence |
| --- | --- | --- |
| D2 / POS-01, POS-05, POS-09, POS-21: one course slot, server time, real repeat advances time, confirmation survives reopening. | [LastPlace service](../../../packages/learn/src/host/reading/service/last-place.ts), [ready binding](../../../packages/learn/src/host/index.ts) and [RPC](../../../packages/learn/src/host/rpc.ts). | [Typed service](../../../tests/host/reading/last-place-service.test.ts): `admits a repeat opening inside the course scope and returns only the acknowledged later time` holds the deciding write and checks ordering against a regressing clock. [Generated Client test](../../../tests/integration/library/native-rpc.test.ts) checks real repeats and the sole exact slot after native reopen. Workspace/chat independence and product restart stay with T5, not a G1 stand run. |
| D4 / T2–T3: owner RPC with the generated native transport and typed validation before accessing the course. | [DTOs](../../../packages/learn/src/host/types.ts), [RPC](../../../packages/learn/src/host/rpc.ts), [LastPlace service](../../../packages/learn/src/host/reading/service/last-place.ts). | [Generated Client test](../../../tests/integration/library/native-rpc.test.ts): wrong wire type returns `gateway/input-invalid`, invalid typed ID returns `dsh-learn/invalid-input` with `stepId` issue, unknown addressed step returns `dsh-learn/entity-not-found`. Typed validation checks both paths and no admission call. |
| `saveLastPlace` admission: missing/draft, deleting, unprepared, removed, and diagnostic-blocked subjects never replace the place; no unsettled diagnostic facts grant permission. | [LastPlace service](../../../packages/learn/src/host/reading/service/last-place.ts), reusing [current publication proof](../../../packages/learn/src/host/reading/storage/step-snapshot.ts#L394-L421) and [settled course and diagnostic facts](../../../packages/learn/src/host/reading/storage/course-read-facts.ts#L25-L88). | [Typed service](../../../tests/host/reading/last-place-service.test.ts): `leaves the place untouched on …` and `refuses … without entering the deciding write`. The existing publication subject handles draft/missing/deleting, unprepared and removed addresses; the new service applies its diagnostic callback even on a repeat before writing. |
| Native write scope / preservation: one deciding acknowledgement, known damaged whole replacement preserves first; newer, unproven, cancelled and unknown cases do not grant success or a retry. | [LastPlace service](../../../packages/learn/src/host/reading/service/last-place.ts), [storage adapter](../../../packages/learn/src/host/reading/storage/last-place-write.ts). No change to native dispatch, generation, key layout, shared queue or DSL-15 guard. | [Typed service](../../../tests/host/reading/last-place-service.test.ts) checks preservation time is passed only for whole replacement, ordered admission, no pre-ACK success, and no write on newer/unavailable prior state. Existing [native preservation cases](../../../tests/integration/storage-last-place.test.ts#L139-L284) and [known refusal vs unknown outcome cases](../../../tests/integration/storage-last-place.test.ts#L500-L578) remain the low-level witnesses; not rerun or duplicated. |
| D2 / T3: no place event, score, mark or course version change. | [Ready binding](../../../packages/learn/src/host/index.ts), [LastPlace service](../../../packages/learn/src/host/reading/service/last-place.ts). | [Generated Client test](../../../tests/integration/library/native-rpc.test.ts) checks the unchanged step and program facts and exact progression of the existing stream cursor from publication to the separately requested mark, without a place event. |
| D2 / POS-21, POS-24 / T4: visible current material only; no save from About, historic edition, failed transition, obsolete completion, background read or automatic recovery; copies share an opening, windows remain independent. | [Display binding](../../../packages/learn/src/client/panel.tsx), [window](../../../packages/learn/src/client/library/window.ts). | [Mounted step window](../../../tests/client/step-window.test.tsx): `lesson and marker selection …`, `a failed marker selection …`, `About and historic material …`, and `coalesces visible openings …` check exact ordered place calls and independent renders through the actual `apply(ctx)` slot, including a hidden tab and an exposed tab with hidden material. Study-version recovery rereads automatically but cannot earn a new place write. |
| D2 / POS-23 / T4: one unresolved save, latest shown wins, one retry only for a still-open known failure; newer/unknown do not retry and material stays readable. | [Window](../../../packages/learn/src/client/library/window.ts) and [typed refusal mapping](../../../packages/learn/src/client/reading/api.ts). | [Mounted step window](../../../tests/client/step-window.test.tsx): `coalesces visible openings …` holds the first write through later openings, then checks the target sequence, one retry cap, newer and unknown refusals, and retained readable material. |
| `TEXT-READY`, `TEXT-READY-HIDDEN`, `TEXT-PENDING`, `TEXT-REFUSAL`: retain the marker strip, material scope, outline, and existing single pending/refusal region and controls. | [Panel](../../../packages/learn/src/client/panel.tsx) now observes its existing visible-region acknowledgement; no JSX, style, text, controls, focus management or layout changed. | Read archived 1440 originals `56dfeee2-bda7-806c-8008-f105dc76d4eb`, `56dfeee2-bda7-806c-8008-f105dc7728ee`, `bb65c48f-7d07-8089-8008-f30e14cb564a`, `56dfeee2-bda7-806c-8008-f105dc7727fd` via the [archive map](../map.md#existing-state-ids-and-original-paths). No new visual delta or live comparison; mounted controls, visibility, pending region and refusal/retry supply behavioral evidence. |

Host entry diff is method wiring under the existing service and ready store; no change to how the entry mounts. No stand, dependency, transport, generation, board, Continue action or activity projection was added. [Architecture](../../../docs/ARCHITECTURE.md#published-program-read) records the display and write owners.

Focused receipt: integration base and checked worktree HEAD before commit `654cc35b8f3131b8c5f7ba7d6050c3dc7c918734`; checked input is the implementation diff in this ticket commit, with locked dependencies and the normally generated contribution. Raw logs and separate exit files are under `.local/task-runs/dsh-learn-roadmap-12/g1-01/` in the standalone ticket worktree.

| Receipt prefix | Exact scope | Result |
| --- | --- | --- |
| `service-red` | `pnpm exec vitest run --project node tests/host/reading/last-place-service.test.ts` | Exit 1, 6 pass / 1 fail: write service not yet bound. |
| `native-red` | `pnpm run build`, then `pnpm exec vitest run --project node tests/integration/library/native-rpc.test.ts` | Build exit 0; test exit 1, 1 fail: method absent from the native contribution. |
| `native-green`, `native-fixed` | Same native scope, separate builds and output. | Initial implementation exit 1: native test exposed queue reacquisition. Bind the underlying writer before exposing the scoped compatibility replacement; rerun exit 0, 1 pass. |
| `mounted-red`, `mounted-green` | `pnpm exec vitest run --project client tests/client/step-window.test.tsx` | Exit 1, 31 pass / 2 fail without display binding; first green exit 0, 33 pass. |
| `mounted-recovery-red` | `pnpm exec vitest run --project client tests/client/step-window.test.tsx -t 'About and historic material'` | Exit 1, 1 fail: automatic study recovery falsely counted as a new opening. |
| `mounted-final`, `mounted-handoff` | Same mounted file without a name filter. | Earlier run exit 1 during the build's generated-output replacement; sequenced after build exit 0, 36 pass. Later intent regression checked in `focused-ready`. |
| `build-ready`, `focused-ready` | `pnpm run build`, then `pnpm exec vitest run --project node --project client tests/host/reading/last-place-service.test.ts tests/integration/library/native-rpc.test.ts tests/client/step-window.test.tsx` | Both exit 0: 15 typed service, 1 native generated RPC/reopen, 36 mounted, 52 total. Only a JSDoc comment was added to source afterward, for the explicit retry boundary. |
| `typecheck-ready` | `pnpm run typecheck` | Exit 0; 99.82% and 100.00% for the two projects. |
| `format-ticket`, `lint-ticket`, `whitespace-ticket`, `commit-message` | `pnpm exec prettier --check` and `pnpm exec eslint --max-warnings 0` on changed TypeScript files, `git diff --check`, `pnpm run lint:commit` on the Conventional Commit message. | All exit 0. Earlier lint findings and reruns retained under `lint-initial`, `lint-handoff`, `lint-verified`, and `lint-ready`. |

No ticket aggregate or extra suite was run. Existing typed and archive fixtures were updated only to account for the new native method; their suites remain at the coordinator's aggregate gate. Ticket status is left for the coordinator.

### G1/01 correction self-check — 2026-12-30

The implementation rows above still apply except for the strengthened acknowledgement and mounted refusal witnesses. The correction does not change `TEXT-READY`, `TEXT-READY-HIDDEN`, `TEXT-PENDING` or `TEXT-REFUSAL` layout, controls, pending regions or focus behavior. It uses the existing lesson/program notice and read-only material warning; verification here is mounted, not a stand or visual acceptance run.

| Rule / finding | Owner if it fails | Focused evidence |
| --- | --- | --- |
| D2 / POS-23, [preservation](../../../docs/contracts/entities/persistence.md#L108): a newer place record must show the update warning, retain readable material and permit neither marking nor a retry. Old replies do not repaint a newer opening or clear the current warning with a same-edition read. | [Window](../../../packages/learn/src/client/library/window.ts), using the existing [material state](../../../packages/learn/src/client/reading/step-read.ts) and [localized warning](../../../packages/learn/src/client/reading/lesson-copy.ts). | [Mounted step window](../../../tests/client/step-window.test.tsx): `coalesces visible openings …` delivers an obsolete refusal before the current response, then verifies the literal scoped warning, no mark, retained material, exact save count and survival of an already-dispatched successful reread. Known refusal and unknown acknowledgement do not show the update warning. |
| D2 / [NAV-10](../../../docs/business-logic/library-and-navigation.md#L262) and [saveLastPlace](../../../docs/contracts/reading.md#L1030): explain chat preparation for `module-not-prepared`, not generic removal; reread the program without replacing readable material. | [Window](../../../packages/learn/src/client/library/window.ts) and [existing lesson copy mapping](../../../packages/learn/src/client/reading/lesson-copy.ts). | [Mounted step window](../../../tests/client/step-window.test.tsx): `a refused place in an unprepared module …` keeps the outline closed, checks the exact chat hint after the program reread has no target, and checks the retained material and single save. |
| D2 / POS-21, POS-23 / T4: a known refusal from a hidden copy or an exited step must not retry even when there is no replacement target. | [Window](../../../packages/learn/src/client/library/window.ts). No production retry change was needed. | [Mounted step window](../../../tests/client/step-window.test.tsx): `does not retry a known refusal after …` holds the write across each transition, then checks the exact sole request after the refusal (and after re-show for hide). The coalescing witness still checks one retry while open and none on unknown acknowledgement. |
| D4 / [native write scope](../../../docs/ARCHITECTURE.md#L187-L191): the return is pending after deciding dispatch, including on the path to rejection. | [LastPlace service](../../../packages/learn/src/host/reading/service/last-place.ts). | [Typed service](../../../tests/host/reading/last-place-service.test.ts): `admits a repeat opening …` observes entry, waits a full event-loop tick and checks no settlement before the held ACK; it then checks confirmed server time or propagation of the rejected ACK. The existing replacement test now also observes entry and a full tick. Both repeat cases caught a temporary early-return mutation, which was reverted. |
| Standards: classified write failures have one reading-feature mapper; the changed arrival hook groups related inputs. | [Reading writer](../../../packages/learn/src/host/reading/storage/course-writer.ts), [feature binding](../../../packages/learn/src/host/reading/index.ts), [panel hook](../../../packages/learn/src/client/panel.tsx). | [Host studied-write tests](../../../tests/host/reading/mark-studied.test.ts) preserve known/unknown outcomes and ordering; [native RPC](../../../tests/integration/library/native-rpc.test.ts) still uses the real built contribution and reopen; the mounted lesson, study, program and window suites cover the hook consumers. No Host entry, registration or mount changes. |

Kept the shared address predicate at both boundaries: [Host root](../../../packages/learn/src/host/index.ts#L680) validates before store readiness, while [bound service](../../../packages/learn/src/host/reading/service/last-place.ts#L70) checks independently before course admission. Removing either would drop one guarantee or require a broader composition change; no duplicated validation rule was added. The other existing long positional signatures in the guarded writer and shared Host composition are untouched because a signature change would widen the correction to low-level or unrelated callers. `MarkStudiedQueue` is an existing type-only port; renaming its shared declaration and study callers would not change the behavior under review.

Receipts use clean base/HEAD `ade5edf6ac88272b0d5c4526ef1817865b76afd8` plus the correction diff and locked dependencies in the standalone ticket worktree. Full stdout, stderr and actual exit files are in `.local/task-runs/dsh-learn-roadmap-12/g1-01-corrections/`. The command below for each mounted red/green receipt is limited by the noted `-t` filter.

| Receipt prefix | Exact scope | Result |
| --- | --- | --- |
| `mounted-newer-red`, `mounted-newer-witness-red`, `mounted-newer-green` | `pnpm exec vitest run --project client tests/client/step-window.test.tsx -t 'coalesces visible openings'` | Exit 1 for an unsupported test matcher; corrected witness exit 1 for missing alert; first green exit 0. |
| `mounted-preparation-red`, `mounted-preparation-green` | Same mounted file, `-t 'a refused place in an unprepared module'`. | Exit 1 for generic removal text; exit 0 with chat preparation hint. |
| `mounted-late`, `mounted-late-green` | Same mounted file, `-t 'does not retry a known refusal\|coalesces visible openings'`. | Exit 1 for a test locator's casing; exit 0 after correcting the locator. |
| `mounted-old-read-red`, `mounted-old-read-green` | Same mounted file, `-t 'coalesces visible openings'`. | Exit 1: the successful reread erased the warning. Exit 0 after preserving the current refusal. |
| `service-ack-mutation-red`, `service-ack-green` | `pnpm exec vitest run --project node tests/host/reading/last-place-service.test.ts`; mutation run adds `-t 'admits a repeat opening'`. | Temporary mutation exit 1 (both cases caught premature success); unchanged service with strengthened cases exit 0. |
| `build-final`, `focused-final` | `pnpm run build`, then `pnpm exec vitest run --project node --project client tests/host/reading/last-place-service.test.ts tests/host/reading/mark-studied.test.ts tests/integration/library/native-rpc.test.ts tests/client/step-window.test.tsx tests/client/program-refresh.test.tsx tests/client/mark-studied.test.tsx tests/client/lesson-frame.test.tsx`. | Both exit 0; seven files, 161 tests passed. |
| `typecheck-final`, `lint-focused`, `format-final`, `whitespace-final`, `commit-message` | `pnpm run typecheck`; `pnpm exec eslint --max-warnings 0` and `pnpm exec prettier --check` on the ten changed TypeScript files; `git diff --check`; `pnpm run lint:commit` on the correction message. | All exit 0; type coverage 99.82% and 100.00%. `lint-initial` recorded complexity, JSDoc and void-type findings before the focused rerun. |

No aggregate, stand, profile or remote operation; coordinator retains ticket status and the corrected group gate.

### G1/01 aggregate failure correction — 2026-12-30

The lesson's copy becomes eligible to acknowledge material while its loading region is still
animating. Adding that copy identity to the arrival effect's dependencies ran the animation
cleanup without a new route or read transition. Restore the original arrival dependencies and
give shown-step acknowledgement its own layout effect with no animation cleanup.

| Rule / owner if it fails | Smallest focused evidence |
| --- | --- |
| Preserve Program and lesson arrival paint, including `TEXT-PENDING`, retire paint on accepted reads, and paint only cross-lesson Next. [Panel](../../../packages/learn/src/client/panel.tsx#L271). | The existing [mounted arrival case](../../../tests/client/step-material.test.tsx#L463-L497) caught the missing arrival marker on the pending lesson; the same case covers accepted reads and both Next paths. A temporary mutation adding only `placeCopy` to the restored arrival effect reproduced the same failure and was reverted. No duplicate test or change to the original witness. |
| D2 / POS-21, POS-23, POS-24: save only exposed ready material, once per opening, with no change to refusal or retry. [Display binding](../../../packages/learn/src/client/panel.tsx#L335) and unchanged [window admission](../../../packages/learn/src/client/library/window.ts#L533). | [Mounted step window](../../../tests/client/step-window.test.tsx#L731) checks exact calls across copies and independent windows; its refusal, hidden tab and hidden material, failed selection, historic and automatic reread cases still pass. No JSX, styles, focus, RPC or persistence changes; the previous witnesses for `TEXT-READY`, `TEXT-READY-HIDDEN`, `TEXT-REFUSAL` and D4 still apply. |

Receipts are in the standalone ticket worktree under `.local/task-runs/dsh-learn-roadmap-12/g1-01-gate-fix/`,
each with separate stdout, stderr and actual exit status. First red checked
`5bee81121be66b0365603bcfe89f347796ef5326`; subsequent runs used the fast-forwarded
`c9b78bb9583be36bb3e2a204a9482b4a3cc72aff` with locked dependencies and the existing generated contribution.

| Receipt prefix | Exact scope | Result |
| --- | --- | --- |
| `red`, `red-integration-base`, `green-case`, `red-place-copy-only` | `pnpm exec vitest run --project client tests/client/step-material.test.tsx -t 'paints Program and lesson arrivals, retires accepted reads and paints only cross-lesson Next'` | Both bases and the temporary mutation: exit 1, missing arrival marker at line 494. With the correction: exit 0, 1 passed. |
| `green`, `green-final` | `pnpm exec vitest run --project client tests/client/step-material.test.tsx tests/client/step-window.test.tsx` | Correction before and after the reverted mutation: both exit 0, 63 passed. |
| `format`, `lint`, `whitespace`, `commit-message` | `pnpm exec prettier --check packages/learn/src/client/panel.tsx`; `pnpm exec eslint --max-warnings 0 packages/learn/src/client/panel.tsx`; `git diff --cached --check`; `pnpm run lint:commit` on the correction message. | All exit 0. |

No build, stand, aggregate rerun, profile or remote operation in this ticket. The coordinator owns
the affected review recheck and corrected integration gate.

### G1/01 coverage correction — 2026-12-30

The acceptance and design rows above still apply. The only production change passes the ready
material already admitted by the window into refusal recovery, instead of checking again whether
it exists. The mounted copy check, arrival animation, known retry, unknown acknowledgement, wire
validation, diagnostic order, native fence, slot layout and publication are unchanged.

| Rule / owner if it fails | Independent evidence and focused LCOV |
| --- | --- |
| D2 / POS-21, POS-24, `TEXT-READY-HIDDEN`: do not save hidden material despite an active copy. [Panel](../../../packages/learn/src/client/panel.tsx#L334). | [Mounted native slot](../../../tests/client/step-window.test.tsx#L819): hold the first read, commit it under a hidden ancestor, then open a second step in the exposed slot. The first call is absent and the second address is exact. `338:73/0` hit once. Temporarily removing only the hidden check allowed the first write and failed this witness. |
| D2 / POS-23, `TEXT-REFUSAL`: recovery respects currently readable material and rechecks the right boundary. [Window](../../../packages/learn/src/client/library/window.ts#L545). | [Mounted refusals](../../../tests/client/step-window.test.tsx#L874): missing course and missing step reread the program, while diagnostic refusal rereads the addressed step. Only the authoritative missing-course read returns to the library; removed step stays readable. These exercise former `583:72/0`, `585:74/1` and `/3` (now `588:73/0`, `590:75/1` and `/3`, each one hit). The impossible second missing-step check (`589:75/1`) is gone; the existing newer-record test still checks retained, read-only material. [Withdrawal during the write](../../../tests/client/step-window.test.tsx#L978) proves a newly removed target cannot retry (false branch at `551:65/1`, two hits). Existing paint and coalescing tests passed. |
| D4 / `saveLastPlace`: invalid input is rejected before readiness; a valid request cannot enter an unopened store; when admitted, forward the caller signal and return the confirmed view. [Host composition](../../../packages/learn/src/host/index.ts#L680) and [RPC adapter](../../../packages/learn/src/host/rpc.ts#L244). | [Direct mounted Host](../../../tests/host/library/rpc-errors.test.ts#L686) checks independent wire error literals and the exact addressed result. Both arms at `683:11` and `248:9` hit. The existing generated Gateway test still owns native decoding, repeat, no event or metric mutation, and native reopen; it was not rerun here. |
| D4 / native scope and preservation: unreadable diagnosis is not permission to read or replace the place; cancelling before acknowledgement is not success. [Typed last-place service](../../../packages/learn/src/host/reading/service/last-place.ts#L70). | [Typed diagnostic and cancellation witnesses](../../../tests/host/reading/last-place-service.test.ts#L165): damaged diagnostic gives the exact refusal without a repository read; cancelled native write and closed queue return unavailable, and a caller abort retains the original reason. `83:4/0`, `97:9/1` and `101:10/1` hit. Existing ordered preservation and held/rejected acknowledgement witnesses passed. |
| D4 / native fence: recovery refusal protects a readable slot; permission allows only a confirmed replacement. [Last-place admission](../../../packages/learn/src/host/reading/storage/last-place-write.ts#L17). | [Native slot](../../../tests/integration/storage-last-place.test.ts#L97) checks `not-open`, exact old bytes, no preservation row, and the new confirmed bytes after SQLite reopen. Both outcomes at `22:0` hit. Existing unknown-outcome and diagnostic witnesses passed. |

Checked base `1bf211fe86c1f373f7f87e2409c747e415d5483b` plus this correction, with the locked
dependencies and generated distribution. Under `.local/task-runs/dsh-learn-roadmap-12/g1-01-coverage/`
in the standalone ticket worktree, `commands.txt` gives the exact commands; stdout, stderr and
exit codes are separate. The first `witness` run exited 1 (145 pass, 1 fail due to a wrong expected
English notice; fixed). `hidden-mutation` exited 1 for the unintended place save; mutation reverted.
`owners` ran 146 assertions successfully, but exited 1 on scoped coverage floors. `owners-final`
ran 147 assertions successfully, but exited 1 on unchanged repository-wide floors applied to this
subset (73.97% branches); `final-owner-coverage/lcov.info` closes all 14 original zero-hit entries
(13 hit, one removed), with no new uncovered decision in the edited place flow. `build`,
`format-final`, `lint-final`, `whitespace-final` and `commit-message` exited 0.
Context7 could not retrieve documentation (quota); the installed Vitest help supplies the CLI flags.
No aggregate, stand, profile or remote operation; the coordinator owns the review recheck and gate.

### G1 independent review and gate corrections — 2026-12-30

- **Standards:** reviewed `654cc35b…ade5edf6`; the major ACK evidence finding closed on `5bee8112`.
  The test observes native dispatch before testing that success is still pending. The error mapping
  and panel inputs were consolidated; distinct validation boundaries and existing adapter and test
  signatures remain. The arrival correction `1bf211fe` and coverage correction `5ffe0e06` have no
  blocker. The direct RPC stub compares its response object to the supplied fixture; it witnesses
  readiness and forwarding, not independent server time. The
  [generated native round trip](../../../tests/integration/library/native-rpc.test.ts#L361-L371)
  separately checks the actual server time, advancement on repeat and exact address.
- **Spec:** reviewed the same initial range against D2, D4 and T2–T4. The newer-record notice,
  NAV-10 explanation, ACK witness and hidden/exit retry case closed on `5bee8112`. The separate
  display effect and the admitted-material/coverage correction retain the behavior; no blocker.
- **Activation:** ordinary no-model run on `ade5edf6ac88272b0d5c4526ef1817865b76afd8`, new owned
  root, port 43180. Start, status and stop exited 0; unauthenticated HTTP was 401; subsequent status
  showed no namespace init and the port had no listener. Corrections did not change entry registration
  or stand inputs. This is entry activation, not browser acceptance or T5.
- **Failed aggregates retained:** `5bee8112` exited 1 with two failed tests (lesson arrival marker
  cleanup and the Task rule on stable document anchors). Both had focused passes after their fixes;
  `1bf211fe` then passed 3,350 tests (3 skipped) but exited 1 at the unchanged branch floor
  (99.87% vs 100%). `5ffe0e06` addresses all 14 original misses with no threshold, ignore or mount
  change; the two reviewers rechecked only that correction on DT Gateway. Separate logs and exit
  files are under `.local/task-runs/dsh-learn-roadmap-12/g1/` in the Task worktree.

### G1 resolved — 2026-12-30

- The coordinator ran the locked `pnpm run check` on integrated commit
  `af7a741c5cb6d78039f2e783f93e182e0d92cef3` (11:31:07–11:34:59 UTC): exit 0. Typecheck, lint,
  format and build passed; 3,359 unit/integration/component tests passed, three skipped, branch
  coverage 100% (11,139/11,139); 174 offline stand tests passed. Separate stdout, stderr, exit
  and command receipt: `.local/task-runs/dsh-learn-roadmap-12/g1/aggregate/full-coverage-fixed.*`.
- Only this closeout documentation follows the checked commit. The entry smoke and native reopen
  do not replace T5. G2 and tickets 02–07 were not started.
