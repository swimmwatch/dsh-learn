# 04: Animate the confirmed progress fill

**What to build:** When the learner's already displayed progress track receives a different
confirmed value, acknowledge it by changing the fill smoothly without moving the track, labels or
surrounding controls. Text and accessible values reflect the accepted result immediately.

**Blocked by:** [01 — Acknowledge a new panel destination](01-acknowledge-view-arrival.md) provides the
scoped theme-motion stylesheet and reduced-motion policy. No dependency on DSL-11 introducing a mark.

**Status:** resolved

## Inputs

- [Spec US18–US20](../spec.md#L45-L47), [D1](../spec.md#L52-L61), [D5–D6](../spec.md#L97-L115), and
  [PRD scenarios 5/14/17/18 mapping](../spec.md#L125-L137). [NAV-18/19](../../../docs/business-logic/library-and-navigation.md#L275-L280)
  and [solid tracks and contrast](../../../docs/agents/design-acceptance.md#L9-L19).
- [Library fill projection](../../../packages/learn/src/client/library/course-items.tsx#L146-L163)
  and [its current styles](../../../packages/learn/src/client/library/course-items-style.ts#L214-L223);
  [outline module fill](../../../packages/learn/src/client/reading/outline.tsx#L79-L103),
  [outline horizontal meter](../../../packages/learn/src/client/reading/outline.tsx#L190-L204)
  and [track box/paint rules](../../../packages/learn/src/client/reading/lesson-styles.ts#L235-L257).
  These existing owners are read-only; the new CSS targets their existing fill selectors.

## Boards and states

- `LIB-LIST`: exact `All`, `InProgress` and `Completed` ready families and the `All`/`InProgress`
  second-page states where course cards have a track. [Exact IDs and roots](../map.md#board-paths-and-state-registry).
  `A80/f8154918-27cf-80ee-8008-f1980f3efdee.png` and
  `A79/6694e711-09ae-8097-8008-f1af1fc3ac26.png` show separate points, labels, and populated and zero
  fills. My Learning's text-only metric rows do not gain a track or text animation.
- `NAV-PROGRAM`: six ready `Program 2.1/2.2` outline originals; `TEXT-STEP`: wide beside ready
  `A79/56dfeee2-bda7-806c-8008-f105dc76d4eb.png`. [Exact states and paths](../map.md#board-paths-and-state-registry).
  Animate only the horizontal course segment fills and vertical module fills already present. Do not
  create a fill for the standalone program or for the hidden outline.
- C-13 `L2295/C-13/e24280e9-9035-8039-8008-eaad05c12691.png` shows the solid zero, intermediate
  and full fills and separate score/threshold labels. [Verified sheet and path legend](../map.md#board-paths-and-state-registry).
  Threshold, attempt, preparation and feedback examples do not add behavior here.

## Change boundary and tests

- Expected writes: `packages/learn/src/client/library/panel-motion.ts` (only the dedicated fill CSS block),
  `tests/e2e/stand.spec.ts` (only the existing library scale witness),
  `tests/e2e/russian-design-reading.ts` (only populated-outline scale evidence, disjoint from 03), and
  `tests/e2e/russian-reading-route.ts` only if a narrow extension of an existing test-only projection
  is needed to deliver different confirmed values to the same visible track. About 160–240 lines in
  four files at most. Do not introduce a fixture feed, edit production `course-items.tsx`, `outline.tsx`
  or native controls, or take ownership of reads, data projection or progress calculation.
- Reuse the existing mounted [library separate metrics](../../../tests/client/library/course-items.test.tsx#L50-L110)
  and [outline supplied meter/segment witness](../../../tests/client/lesson-frame.test.tsx#L210-L228).
  They establish values, not actual motion. The rule that could fail in the owned CSS is measured on
  real fill dimensions/paint and stable track, label and neighbour boxes. The two existing installed
  witnesses are [library scale](../../../tests/e2e/stand.spec.ts#L2082-L2113) and
  [populated outline](../../../tests/e2e/russian-design-reading.ts#L918-L972).
- Let the normal fixture establish native zero first. Drive an already-mounted track through a
  controlled accepted update, not a remount or injected style. Reuse the existing guarded
  [outline projection](../../../tests/e2e/russian-reading-route.ts#L352-L407) and
  [library projection](../../../tests/e2e/russian-reading-route.ts#L500-L548); if extending them,
  limit it to the same observed identities and acknowledged native read envelope. Preserve separate
  receipts for native values and test-only paint. Keep normal and reduced-motion outcomes inside the
  scoped witnesses; no DSL-11 write, duplicate arithmetic check or measurement of vendor timing alone.

## Acceptance criteria

- [ ] Only the existing library fill and outline course/module fill extents can animate after a confirmed change for the same track. No mount, read attempt, stale response, label, track size, row or native control animates as a progress change.
- [ ] Confirmed zero, full, increase or decrease projects the supplied value without arithmetic or a new operation. Text, the accessible meter, points and actions are current at once; the surrounding layout and muted track stay stable.
- [ ] Rapid accepted updates settle to the latest fill. Reduced motion renders that same fill immediately, including if enabled mid-transition. The scoped witnesses distinguish actual fill paint from labels, keep meaningful contrast at least 3:1, and retain separate native/synthetic receipts.

## Comments

- 2026-12-29 — Implementation at `97d60f1fa873309fed164b4a923b79fb7ae80ff0` over local Task
  `a8bc869eee370792ada9e4e4b4d9c668a37b7959` (`git merge --no-edit`: already up to date).
  Only the fill-specific CSS and the populated-outline witness changed. The shared G1 policy, G2
  outline toggle/Retry witness, mounted value tests, library scale witness and guarded projections
  are unchanged. `Status` stays `ready-for-agent` for review.

### Rule-to-witness self-check

| Rule or board detail | Owner and observable witness | Result and limit |
| --- | --- | --- |
| US18, D5, PRD 5/14/18: only an already-mounted fill moves toward a newly confirmed value, in either direction, without a write or new arithmetic. | [Fill CSS](../../../packages/learn/src/client/library/panel-motion.ts#L16-L25) transitions horizontal `inline-size` and vertical `block-size` only. [Populated outline](../../../tests/e2e/russian-design-reading.ts#L918-L1122) uses Next's existing same-course verification with the [unchanged guarded projection](../../../tests/e2e/russian-reading-route.ts#L352-L407): native zero → synthetic 5% course/50% module → unmodified zero. It records mounted node identity and actual before/intermediate/after extents. | Source and type checks passed. Browser witness not run; rapid accepted retargeting and accepted full on the same track are not proved by this sequence. |
| First mount, read attempt, stale reply or unchanged value must not animate as progress. | [Fill CSS](../../../packages/learn/src/client/library/panel-motion.ts#L16-L25) has no entry keyframes or start style. It observes neither attempts nor revisions; [read acceptance](../../../packages/learn/src/client/library/window.ts#L1205-L1267) and the existing direct projections remain unchanged. The outline witness checks no active effect before the update and requires the same rendered nodes during it. | Inspected, browser witness not run; no new stale-reply injection. |
| NAV-18/19, D5, PRD 5/17/18: course label, accessible meters, selected lesson, points, formal status and actions stay independent and current. | Unchanged [course projection](../../../packages/learn/src/client/library/course-items.tsx#L146-L163) and [outline projection](../../../packages/learn/src/client/reading/outline.tsx#L190-L204). [Library facts](../../../tests/client/library/course-items.test.tsx#L52-L91) asserts literal materials, points, passing and actions across a rerender. [Mounted outline](../../../tests/client/lesson-frame.test.tsx#L210-L228) asserts supplied label, `aria-valuenow` and one filled/empty segment per orientation. The browser witness checks label and both meter values while the fill is still between endpoints. | Both focused client suites passed; they do not prove paint or motion. |
| `LIB-LIST` and C-13: solid muted track, steady box, accent at zero/intermediate/full, and separate points and thresholds; text-only My Learning gains no track. | [Full-row fill markup](../../../packages/learn/src/client/library/course-items.tsx#L146-L163) excludes compact rows. [Track style](../../../packages/learn/src/client/library/course-items-style.ts#L214-L223) and the [library scale witness](../../../tests/e2e/stand.spec.ts#L2082-L2113) are unchanged; the latter checks the projected 16% extent, separate points and contrast, not same-track motion. | Opened all approved card states at 300/480/640/1440, including All/InProgress page 2 and My Learning primary/second pages, and archived C-13. Installed library motion on a reused row is a scope gap; no library witness or reply changes were authorized. |
| `NAV-PROGRAM` and `TEXT-STEP`, US20, D6, design acceptance: preserve course segment weights, module rail, muted track/3:1 fill contrast, nearby label and controls; no new meter in standalone Program or when the outline is hidden. | [Track boxes and colors](../../../packages/learn/src/client/reading/lesson-styles.ts#L235-L257) and [outline mounting](../../../packages/learn/src/client/reading/lesson-frame.tsx#L248-L273) are unchanged. The populated witness checks stable track/label/selected-row boxes and stable track color on both axes, then uses the existing 640 px raster contrast witness. | Opened the six approved 2.1/2.2 originals and the wide beside text-step original; no new installed pairs, raster result or 3:1 claim. |
| US19 and D1/D5: inherited theme duration/easing, same accepted extent without motion under reduced preference, including a change during animation. | [Fill CSS](../../../packages/learn/src/client/library/panel-motion.ts#L16-L25) uses the existing theme roles and defines transitions only under `no-preference`. The [existing browser seam](../../../tests/e2e/russian-design-reading.ts#L985-L1122) seeks real generated transitions for stable sampling (no value/style injection), flips preference during the decreasing fill, and checks final zero without an active effect. | Static checks passed. The browser sequence, pre-enabled reduced motion and final comparison in supported themes have not been run here. |
| Ownership and evidence: no DSL-11 write, native control effect, extra fixture/feed, new public export, or combined native/synthetic claims. | The diff adds a single scoped stylesheet block and extends only the existing populated-outline witness. The existing native-zero receipt and 640 px synthetic paint remain separate; the restored native-zero values and mixed-source decrease geometry also get distinct receipts. | Diff inspected. No stand, browser, export or Penpot run in this ticket. |

### Focused checks

Node `24.22.3`, pnpm `11.9.0`, frozen dependencies. Split `.command`, `.stdout`, `.stderr`, `.exit`
and input records are under `.local/task-runs/dsh-learn-roadmap-85/ticket-04/` in this ticket worktree.

| Receipt | Exact scope and command | Actual result |
| --- | --- | --- |
| `focused-0i1N05` | Initial code over `a8bc869e`. Same focused commands below, without the build. | Both `tsc` projects and whitespace 0. Values 1: 4 course-item tests passed, mounted lesson suite failed resolving generated `dsh-learn/remote`. ESLint 1: complexity and 2 void-return shorthand errors; Prettier 1: witness layout. |
| `focused-KzyWVv` | First correction over `a8bc869e`; `pnpm run build`, then both client suites and static checks below. | Local build, 12 value tests, both `tsc` projects, Prettier and whitespace 0. ESLint 1: remaining witness complexity; corrected before final focused run. |
| `focused-6TpxSI` | Code of `97d60f1f`: `pnpm exec vitest run --project client tests/client/library/course-items.test.tsx tests/client/lesson-frame.test.tsx`. Local build inputs unchanged from `focused-KzyWVv`. | 0; 2 files and 12 tests passed. Canvas is not implemented in the component environment; this is not paint evidence. |
| `focused-6TpxSI` | `pnpm exec tsc -p tsconfig.json`; `pnpm exec tsc -p tsconfig.client.json`. | Both 0; includes the browser witness source, not a browser run. |
| `focused-6TpxSI` | `pnpm exec eslint packages/learn/src/client/library/panel-motion.ts tests/e2e/russian-design-reading.ts --max-warnings 0`; `pnpm exec prettier --check packages/learn/src/client/library/panel-motion.ts tests/e2e/russian-design-reading.ts`. | Both 0. |
| `focused-6TpxSI` | `git diff --check`; `git diff --cached --check`; `pnpm run lint:commit` with the full implementation message. | All 0. |

The focused checks are not an aggregate or a live design acceptance. The Task coordinator owns the
corrected-group aggregate and authorization of the later product check. That check still needs real
fill/picture evidence, including same-track library motion and any uncovered interruption/full cases;
extending a library feed/witness requires separate scope confirmation.

### G2 independent review — 2026-12-29 UTC

Fixed point `a8bc869eee370792ada9e4e4b4d9c668a37b7959`, initial integrated review
`3e331f6333a0c2898e05f945a64da2cadec00b69`, correction `8aaaf8dc9c6cfbd3267b72afabd4a8e80219519f`.
Standards closed the major non-discriminating library binding witness after the same reviewer
verified that removing the fill selector now invalidates the expectation. Spec had no 04 defect;
its targeted follow-up kept the scope to the existing scale witness and unchanged fill CSS.
This verifies the witness source, not its execution. Actual mounted library interpolation cannot
be observed with the one confirmed value in the existing fixture; it is not counted as passed.
Split receipts are retained under `.local/task-runs/dsh-learn-roadmap-85/g2/ticket-04/` and `g2/correction/`
in the Task worktree.

- 2026-12-29 UTC — Resolved with the [corrected G2 check](../map.md#group-two-check). Actual
  installed paint and the remaining same-track library evidence limitation are unchanged.

### G2 review correction self-check — 2026-12-29 UTC

| Finding and rule | Owner and discriminating witness |
| --- | --- |
| D1/D5/D6 and US18–20: the separate native-value/16% receipt is unchanged and cannot tell whether the library fill selector was deleted. | The [existing populated-scale phase](../../../tests/e2e/russian-design-reading.ts#L1037) now reads computed styles on the specific native course card that the existing navigation opens. It requires the mounted fill to have `inline-size` with the inherited nonzero duration, the track and labels to have zero duration, and no active effect on mounting. Deleting the library selector leaves no such computed binding; the observer reads live nodes, not stylesheet text, and does not change DOM, feed, replies or navigation. [Fill CSS](../../../packages/learn/src/client/library/panel-motion.ts#L16-L25) is unchanged. |

The installed witness was not run. Even if its native binding measurement passes, it does not prove
actual interpolation, ordinary or mid-flight reduced motion, or stable neighbouring geometry for a
changing same-mounted **library** fill. The unchanged fixture does not deliver a second confirmed
value to that track on this path. The earlier outline increase/decrease witness remains separate;
its runtime, raster and theme acceptance also remain unrun here. No CSS-string check, synthetic
DOM, fixture variation, extra phase, DSL-84 change or DSL-11 operation was added.

**Correction receipts.** [Exact shared inputs and commands](02-settle-read-region.md#g2-review-correction-self-check--2026-12-29-utc).
Split `.command`, `.stdout`, `.stderr`, `.exit` under `.local/task-runs/dsh-learn-roadmap-85/g2-correction/`
in the correction worktree over the merged Task `3e331f6333a0c2898e05f945a64da2cadec00b69`.
`lint-first` was 1 (the binding probe's redundant chain and void shorthand), `lint-handoff` 0.
`format-first` and `format-handoff` passed. `typecheck-handoff` and `browser-list-handoff` passed;
the latter listed the existing `outline and material` case as one of two collected. The unchanged
mounted value suites passed within `mounted-coverage-handoff` (271/271 overall, exit 0), not a
runtime CSS test. The coordinator owns authorized installed evidence; the same-track library
  interpolation gap is not a pass and needs a separately authorized accepted update on that track.

- 2026-12-29 UTC — The [authorized product correction](../map.md#product-check-correction-continuation)
  supplied that accepted update through the existing guarded reply path, not through a progress
  write. On installed `27d6cd61` with runner `0a271e30`, `library-02` exited 0: six independent
  native zero reads and three explicitly projected 16% responses, actual changing extents and
  accepted rapid reversal on one mounted library track, then mid-flight reduction and stable
  final readback. Native and projected evidence are separate. The established outline fill result
  was retained; no broader acceptance or change to progress semantics is implied.
