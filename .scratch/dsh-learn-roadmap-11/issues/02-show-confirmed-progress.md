# 02: Show confirmed progress without moving the reading surfaces

**What to build:** A learner sees the supplied lesson count, module and course progress and
separate points in the existing library and reading surfaces. Changing the confirmed values
does not shift the panel, outline, current route or controls. Prove the display with already
typed replies at the mounted seam, independent of the later native mark writer.

**Blocked by:** None (can start immediately after Dot starts group 1).

**Status:** resolved

## Inputs and board

- [Spec D3/D6–D7](../spec.md#L111-L134) and [presentation and separation](../spec.md#L180-L215),
  [Task scope](../../dsh-learn-roadmap/issues/11-mark-studied-progress.md#L35-L39),
  [PRD §§8.1 and 9.5](../../dsh-learn/prd.md#L251-L269) and [formula](../../dsh-learn/prd.md#L397-L410).
  The server owns the numeric value. Do not calculate from the visible items or show score,
  preparation or module plan weight as learner progress.
- [DESIGN Progress](../../../DESIGN.md#L344-L350), [acceptance](../../../docs/agents/design-acceptance.md#L7-L31),
  [exact C-13 reference](../map.md#exact-board-evidence-to-read-not-export)
  `e24280e9-9035-8039-8008-eaad05c12691`: MaterialProgress empty/partial/full and separate
  point labels. Preserve approved Courses/My Learning, About/Program, and lesson/outline
  placement. Add no track to textual-only places; no formal-pass/attempt/preparation control
  from sheet C-13. Illustrative values are not defaults. No new board or screenshot.
- Plan ≈200–285 lines. Existing emitters may already pass; edit only where an owned mounted
  regression shows a missing label, track, value or geometry. Preserve existing markup when
  sufficient. Read [lesson summary](../../../packages/learn/src/client/reading/lesson-frame.tsx#L189-L204)
  and [outline scales](../../../packages/learn/src/client/reading/outline.tsx#L84-L101) before touching either.

## Expected file writes

```text
packages/learn/src/client/library/course-items.tsx (metric label/track regions only)
packages/learn/src/client/library/about-content.tsx (existing metric summary only)
packages/learn/src/client/reading/program-page.tsx (metric labels only)
packages/learn/src/client/reading/outline.tsx (existing track values/accessibility only)
packages/learn/src/client/reading/lesson-styles.ts (outline track region only, if needed)
tests/client/library/course-items.test.tsx (library consumer)
tests/client/library/about-navigation.test.tsx (About summary consumer if the existing mounted case needs its own assertion)
tests/client/lesson-frame.test.tsx (summary/outline consumer)
tests/client/program-page.test.tsx (program consumer only if not covered above)
```

Keep the existing pager, search, shared palette, row/tabs/menu, route transition controllers and
motion rules read-only. The lesson header already consumes the supplied counts, so it is an
assertion target, not a required rewrite. Do not claim pixel measurement from a mounted fake;
the actual geometry/contrast witness remains the shared product comparison.

## Acceptance criteria

- [ ] Confirmed fixtures move the reading count from 2/6 to 3/6 with 4/6 points unchanged, and the marker, module tracks and course label use the delivered data, including zero and complete values. No client-side percentage calculation.
- [ ] The affected Courses/My Learning, About/Program and lesson/outline views show progress separately from points, formal passing and preparation. Existing compact label-only rows stay label-only; existing solid tracks show the muted fill and accent in the correct places.
- [ ] A progress reread retains the existing relative layout, selected step/outline, scroll and usable focus; it does not add a spinner, flash, new focus trap or motion. In the later installed check verify the approved geometry and meaningful 3:1 contrast in all four applicable theme modes.

| Rule / owner if it fails | Smallest evidence |
| --- | --- |
| PROG-11/12/16: course-items, about-content and program-page metric regions | Supply independent input percentages and scores at the [library item](../../../tests/client/library/course-items.test.tsx#L53-L92), [mounted About](../../../tests/client/library/about-navigation.test.tsx#L209-L237) and [program](../../../tests/client/program-page.test.tsx#L217-L264) seams; reuse a cross-surface case where it already observes both consumers. |
| D6 and C-13: outline tracks and existing lesson frame summary | Use the [mounted outline evidence](../../../tests/client/lesson-frame.test.tsx#L211-L259) for distinct marker/count/point/track values and unchanged DOM selection. Later installed T5 measures geometry/contrast; do not rerun other routes or native motion tests to prove it. |

## Comments

### Implementation self-check

Checked from `e608a7091ca6b8c25528d9b08182d72bab60c77c` with only the four owned Client test
files changed. The approved mounted seams already show the confirmed fields; no production
change or new seam was needed. Opened C-13 rev 2351 read-only at the exact mapped path, 1200×2887,
SHA-256 `9e302796a402b5764d6aadbfd69d4e976b5259566335e7eacb9ea48ad16fe05b`. Its empty, partial
and full muted tracks, accent fill and separate point rows are the reference, not its sample data.

| Rule / approved board detail | Owner and smallest evidence |
| --- | --- |
| D3, PROG-12/16, PRD §§8.1/9.5: caption and marker follow the confirmed step, not score | `lesson-frame.tsx`: [mounted outline reread](../../../tests/client/lesson-frame.test.tsx#L210) feeds an addressed `getProgram` reply through `apply(ctx)`. The current text marker becomes completed, the header moves 2/6 → 3/6 and the separate 4/6 points node remains. |
| D3, PRD §9.5, C-13 empty/partial/full: course label/scale and module fills are supplied, not a local formula | `outline.tsx`: same case asserts named meter values and inline fills 33/0/100 → 50/0/100, with supplied course 72% → 74%. Rebuilding the initial total from floored module fills would show 71%, not 72%. No Host calculation or wire change; the underlying projection stays with T3. |
| D6, PROG-11, C-13: full Courses rows separate progress, points and formal passing | `course-items.tsx`: [formal passing and points](../../../tests/client/library/course-items.test.tsx#L53) checks the full row's 40% → 100% decorative fill and separate 18/30 score. The [waiting row](../../../tests/client/library/course-items.test.tsx#L98) retains the 0% fill and shows read-only chat guidance, not a diagnostic action. |
| D6, PROG-11/12, C-13: My Learning compact rows and cards stay text-only | `course-items.tsx`: [recent courses and retained rows](../../../tests/client/library/course-items.test.tsx#L167) rerenders the same course, moving 36% → 45% and 2/6 → 3/6 while points and the focused title are retained, with no added track. |
| D6, PROG-11, DESIGN Progress: About/Program metrics do not turn preparation, plan weight, threshold or score into learner progress | `about-content.tsx`: [addressed About read](../../../tests/client/library/about-navigation.test.tsx#L85) replaces 36% with 45% while retaining 4/125 points, the summary anchor and focus; preparation and threshold have their own captions. `program-page.tsx`: [mounted program refresh](../../../tests/client/program-page.test.tsx#L217) updates course/lesson labels without changing points, planned weight or preparation; the focused later lesson remains usable with earlier work unfinished. Both surfaces stay text-only. |
| D6, C-13, design acceptance: existing scales and reading hierarchy remain in their places | Existing Course row and outline DOM/palette kept. The outline case holds the confirmed summary and focused outline selection beyond the loading delay, then asserts the same panel, heading, outline/menu and selected step, retained `scrollTop`, and no status or alert. This proves mounted DOM/state only, not painted positions. |
| D6/D7, Task scope, design acceptance: no new score/attempt/preparation control, theme, geometry or motion | Diff is tests only. No mark writer, new controls, score/passing logic, shared shell/track animation, pager, search, dependency or other ticket changes. The retained visual track rules still use the existing muted/accent theme roles, not C-13 hardcoded colours. |
| T5, design acceptance: observable geometry, density, contrast and controls in the installed panel | Not run at this ticket step. The integrated product check owns position/scroll across actual refresh, no flash, keyboard and focus feedback, shown/hidden outlines, and meaningful ≥3:1 contrast in base Light/Dark and Claude Style Light/Dark. The mark/recheck/restart path is also for integrated T5, not a fake in this ticket. |

Commands used in the ticket worktree with `PATH=$HOME/.local/bin:/opt/dsh-worker/current/app/node_modules/.bin:$PATH`
(Node 24.22.3, pnpm 11.9.0). `pnpm install --frozen-lockfile` and worktree-local `codegraph init . </dev/null`
exited `0`. The first lesson filter failed before any test at import resolution (`dsh-learn/remote`, exit `1`).
`pnpm run build` was required to produce that ignored output; it passed (`0`) without altering any tracked
Host or generation files. The same lesson filter then passed (1 case, 7 filtered out, `0`). The other
initial filters passed (4 cases, 30 filtered out, `0`). Final four-file verification after fixture/assertion
edits passed (42 cases, 4 files, `0`); jsdom logged its missing canvas method twice, not a contrast result.

```bash
pnpm exec vitest run --project client tests/client/lesson-frame.test.tsx -t 'a confirmed reread'
pnpm exec vitest run --project client tests/client/library/course-items.test.tsx tests/client/library/about-navigation.test.tsx tests/client/program-page.test.tsx -t 'section and formal passing|supplied recent courses|one addressed read|the program updates confirmed figures'
files=(tests/client/lesson-frame.test.tsx tests/client/library/course-items.test.tsx tests/client/library/about-navigation.test.tsx tests/client/program-page.test.tsx)
pnpm exec vitest run --project client "${files[@]}"
pnpm exec eslint --max-warnings 0 "${files[@]}"
pnpm exec prettier --check "${files[@]}"
pnpm exec tsc -p tsconfig.json
printf '%s\n' 'test: verify confirmed progress on existing reading surfaces' | pnpm run lint:commit
git diff --check
```

Focused ESLint, Prettier, TypeScript, commit lint and diff check exited `0`. Separate stdout/stderr
are under `.local/task-runs/dsh-learn-roadmap-11/ticket-02-*` in this ticket worktree, including
the import failure and build-assisted rerun. No aggregate, stand, browser or export was run.
Status stays `ready-for-agent` for the coordinator's integration and review.

- 2026-12-29 UTC — Review correction self-check. Checked the Group 1 review base
  `3e72b5047b6a45ae382e9a8efddc0bd0c65aab1e` with just the two mounted Client fixtures below
  changed. The original C-13 and scope rows above still apply; no Client production changes.

| Rule / finding | Owner and focused evidence |
| --- | --- |
| D2/D3/D6, ADR 0001: a progress event has its own cursor; it does not increment the course change number. | `lesson-frame.tsx` / `outline.tsx`: [mounted same-number reread](../../../tests/client/lesson-frame.test.tsx#L294-L355) keeps `changeNumber: 1` from the first fixture. It changes the 2/6 lesson count, marker, and independent track values to the confirmed values, keeps separate 4/6 points and the existing pane, selected outline, scroll and focus, and shows no status or alert. |
| D3/D6–D7, PRD §§8.1 and 9.5, DESIGN Progress/C-13: independent server-supplied values do not move or replace text-only program controls. | `program-page.tsx`: [mounted same-number program refresh](../../../tests/client/program-page.test.tsx#L242-L285) retains `changeNumber: 1`, the same focused actionable row, its points, plan weight, and preparation; it updates the lesson count and course label. The separate Courses/My Learning and About inputs are unchanged. |
| Design acceptance and T5: no new controls, geometry, styling or motion in this correction. | Diff is only the two mounted tests. The original C-13 readback remains the design reference. Actual painted geometry, theme contrast and installed behavior remain with the coordinator's product check; this DOM evidence does not substitute for them. |

```bash
pnpm run build
client=(tests/client/lesson-frame.test.tsx tests/client/program-page.test.tsx)
pnpm exec vitest run --project client "${client[@]}"
pnpm exec tsc -p tsconfig.client.json
pnpm exec eslint --max-warnings 0 "${client[@]}"
pnpm exec prettier --check "${client[@]}"
```

`02-build` supplied the ignored generated Client dependency; `02-build`, `02-client`, `02-types`,
`02-lint` and `02-format` all exited 0. `02-client`: 23 passed across two files; existing jsdom
canvas diagnostic, not contrast evidence. No purposeful Client red: the existing implementation
already accepts a same-number reply. `git diff --check` over both tests and this ticket exited 0
(`02-diff`). Separate stdout, stderr and exit files are under
`.local/task-runs/dsl-11-g1-review-fixes/` in this correction worktree. No aggregate, stand,
browser or export. Status stays `ready-for-agent`.

- 2026-12-29 UTC — Coordinator resolved this ticket in Group 1 after the Spec recheck confirmed
  both mounted progress replies use the unchanged course number. No product-UI edits were needed.
  The [group receipt](../map.md#group-1-receipt) records the passing integrated check; installed
  geometry, keyboard behavior and contrast remain in the existing later T5 product check.
