# 02: Settle the current read region

**What to build:** Show the accepted content of the list, description, standalone program or text
step as soon as its current read settles. A real long wait may turn into content once; a fast result
does not flash. A failed target can be retried without covering unaffected confirmed content.

**Blocked by:** [01 — Acknowledge a new panel destination](01-acknowledge-view-arrival.md) supplies the
shared view/region paint policy and reduced-motion behavior.

**Status:** resolved

## Inputs

- [Spec US05 and US11–US17](../spec.md#L32-L44), [D1/D3/D4](../spec.md#L52-L95) and
  [read-region state mapping](../spec.md#L151-L159). [Task read requirements](../../dsh-learn-roadmap/issues/85-panel-transitions.md#L29-L55).
- [LIB-24/LIB-28](../../../docs/business-logic/library-and-navigation.md#L79-L98),
  [NAV-46](../../../docs/business-logic/library-and-navigation.md#L286-L299),
  [NAV-30/31](../../../docs/business-logic/library-and-navigation.md#L305-L326), and
  [STEP-19–21](../../../docs/business-logic/lesson-steps.md#L48-L65). The
  [existing delay and cancel](../../../packages/learn/src/client/library/read-delay.ts#L1-L26) and
  [step edition/acceptance rules](../../../packages/learn/src/client/reading/step-read.ts#L32-L101) are read-only.
- [List ready/retained/failure region](../../../packages/learn/src/client/library/list-state.tsx#L99-L155),
  [About body and separate summary](../../../packages/learn/src/client/library/about-page.tsx#L202-L222),
  [Program structure](../../../packages/learn/src/client/reading/program-page.tsx#L246-L304) and
  [StepMaterial](../../../packages/learn/src/client/reading/step-material.tsx#L273-L317).

## Boards and states

- `LIB-LOAD`: `LOAD-MY`, `LOAD-ALL`, `LOAD-IP` 1/2 and `LOAD-DONE-1` at all widths, with `LIB-LIST`
  ready page families as the accepted results. [Exact IDs and PNG paths](../map.md#board-paths-and-state-registry).
  The two wide All waiting PNGs `A79/bb65c48f-7d07-8089-8008-f30ebdee1c22.png` and
  `A79/bb65c48f-7d07-8089-8008-f30ee2817cc7.png` show the same skeleton; current same-view rereads
  retain confirmed rows, not a replay of the prototype wait. An existing list read refusal stays local.
- `LIB-ABOUT`: ready, `Loading / about / <w> / page1` and `Error / about / description`; `NAV-LOAD`:
  `Loading / syllabus / <w> / page1` into standalone `NAV-PROGRAM` ready or `NAV-ERROR` `syllabus / load`.
  [Exact state tables and paths](../map.md#board-paths-and-state-registry). For example,
  `A79/bb65c48f-7d07-8089-8008-f30e7f45a928.png` shows description placeholders and the separate rail;
  preserve the known summary per the product rule. `A81/56dfeee2-bda7-806c-8008-f105dc775049.png`
  shows a local Program failure and Retry while retaining the course rail.
- `TEXT-STEP`: exact `Loading / text / <w> / page1`, `Error / text / load` and ready states, including
  the wide hidden-outline variants. [Exact IDs and paths](../map.md#board-paths-and-state-registry).
  `A79/56dfeee2-bda7-806c-8008-f105dc774eba.png` is a requested-step material error with hidden outline,
  not `navigation-only` (03). `A79/e24280e9-9035-8039-8008-eaad05365601.png` (C-05) is a regional loading,
  empty and recovery reference, not a new popup or status-check view.

## Change boundary and tests

- Expected writes: `packages/learn/src/client/library/list-state.tsx` and `about-page.tsx` (only
  list/description regions), `packages/learn/src/client/reading/program-page.tsx` and
  `step-material.tsx` (only standalone structure/material region), `tests/client/step-material.test.tsx`
  and `tests/e2e/russian-design-library-pending.ts` (local pending/settlement witness only). About
  210–280 changed lines in six files. Reuse 01's policy without editing it; coalesce simultaneous
  arrival and readiness rather than stacking effects in the same region. Do not change request state
  producers, existing skeleton or live-announcement owners, action controls, track styles or DSL-11
  status/mark behavior.
- Observe the [existing library retained/refused page](../../../tests/client/library/list-states.test.tsx#L430-L497),
  [Program Retry/indicator](../../../tests/client/program-page.test.tsx#L290-L380), and
  [mounted material Retry/Back and delayed Next](../../../tests/client/step-material.test.tsx#L369-L572)
  through the shipping projection. Only add an independent missing case to the owned material test:
  latest addressed result wins and a surviving current action does not need an animation event.
  Failures at the rendered seam belong to the corresponding existing region, not a new timer/router.
- Reuse [typed fixture hold/refusal](../../../tests/e2e/russian-reading-route.ts#L150-L237),
  [library pending state checks](../../../tests/e2e/russian-design-library-pending.ts#L65-L128),
  [About/Program Retry geometry](../../../tests/e2e/russian-design-about-program.ts#L363-L549) and
  [existing cached/held Next checks](../../../tests/e2e/stand.spec.ts#L1850-L1968). Attach before/during/after
  evidence for affected read regions in the authorized integrated stand check. Keep one indicator
  observation per real read; do not replay vendor behavior, claim new fill/outline coverage, or run
  the entire visual matrix inside the ticket.

## Acceptance criteria

- [ ] Fast first/new reads show no skeleton flash. A genuinely long missing region uses the one existing delayed indicator and settles to ready or local failure once, without an extra timer, status or wait.
- [ ] Confirmed same-view list rows, known About/Program facts and a reread's same shown edition remain available where already retained. Unaffected material stays readable on an isolated block failure.
- [ ] A new step never shows old material under its heading. Existing retryable errors stay local, Retry addresses the same target, and actions that need missing material stay unavailable until the read permits them.
- [ ] Rapid Next, competing reads and Back while pending cannot paint or focus an obsolete result. One current effect may acknowledge the accepted region; reduced motion uses the same content and eligibility without that effect. Shared geometry does not move because of motion.

## Comments

### Ticket self-check — 2026-12-29 UTC

The approved substitution is one private hunk at [`usePanelArrival`](../../../packages/learn/src/client/panel.tsx#L159-L267)
instead of four per-region effects: the frame already knows the rendered destination and visible copy.
The same layout effect selects arrival **or** settlement on the existing region. It observes a committed
wait or same-region Retry/step selection, not a read callback. No component is re-keyed. Read, focus,
scroll, announcement, actions, progress, outline, and `client/library/panel-motion.ts` are unchanged.

| Rule and boundary | Owner on failure | Smallest witness and independent outcome |
| --- | --- | --- |
| US11–12, D3, NAV-46: fast reads do not flash; one real delayed wait, then the current content or local failure, with no new timer or announce owner | [`panel.tsx`](../../../packages/learn/src/client/panel.tsx#L166-L212) | [Fast arrival/accepted projection](../../../tests/client/step-material.test.tsx#L463-L497) still clears the original paint without adding another. [New mounted witness](../../../tests/client/step-material.test.tsx#L581) sees no initial skeleton, exactly one after the existing delay, then only current material painted. [About single announcement](../../../tests/client/library/about-read-states.test.tsx#L47-L136) and [Program copy ownership](../../../tests/client/program-page.test.tsx#L358-L383) cover the existing single wait/live channel. |
| US13, LIB-24/28: confirmed list rows, count, pager, view and search stay available during a retained read; failed page Retry keeps its address; obsolete result cannot replace the current page | [`panel.tsx`](../../../packages/learn/src/client/panel.tsx#L197-L212), unchanged [list region](../../../packages/learn/src/client/library/list-state.tsx#L130-L156) | Mounted [retained list and exact refused-page Retry](../../../tests/client/library/list-states.test.tsx#L293) and [late page reply](../../../tests/client/library/window.test.tsx#L692). The [existing browser hold](../../../tests/e2e/russian-design-library-pending.ts#L93-L116) still distinguishes missing from retained rows; its [settlement extension](../../../tests/e2e/russian-design-library-pending.ts#L156-L209) observes one local paint and records stable heading/scroll across held, painting and final states. Installed execution deferred. |
| US14, D3, NAV-30: About description and standalone Program failures and Retry are local. Known summary/rail and actions remain; no lesson can open against missing structure | [`panel.tsx`](../../../packages/learn/src/client/panel.tsx#L159-L186), unchanged [About summary/body](../../../packages/learn/src/client/library/about-page.tsx#L202-L222) and [Program structure](../../../packages/learn/src/client/reading/program-page.tsx#L246-L304) | Mounted [About](../../../tests/client/library/about-read-states.test.tsx#L69-L136) keeps the independent facts and sends the same read on Retry. Mounted [Program refusal and recovery](../../../tests/client/program-page.test.tsx#L290-L315) keeps the known metrics, focuses the existing heading and enables the returned lesson. Existing [About/Program geometry and Retry receipts](../../../tests/e2e/russian-design-about-program.ts#L366-L548) are separate installed witnesses, not rerun here. |
| US05/14/16, NAV-30/31, STEP-19–21: a new target never shows old text or an action requiring it; failure Retry addresses the same step; an open edition and readable blocks survive an unrelated reread/block failure | [`panel.tsx`](../../../packages/learn/src/client/panel.tsx#L219-L266), unchanged [material slots](../../../packages/learn/src/client/reading/step-material.tsx#L273-L317) and [edition acceptance](../../../packages/learn/src/client/reading/step-read.ts#L39-L101) | [Material retry and Back](../../../tests/client/step-material.test.tsx#L395-L459) proves exact addresses, familiar heading/actions and local refusal. [Retained edition](../../../tests/client/step-material.test.tsx#L787), [unavailable image](../../../tests/client/step-source-image.test.tsx#L469) and [outline-only recovery](../../../tests/client/lesson-frame.test.tsx#L326) keep unaffected material and the marker. No new outline witness. |
| US17/19, D1/D4, DESIGN: one effect on the current accepted region, rapid competing input and Back retire it, next eligible action never waits, same states with reduced motion | [`panel.tsx`](../../../packages/learn/src/client/panel.tsx#L197-L266), unchanged [shared policy](../../../packages/learn/src/client/library/panel-motion.ts#L1-L75) | [Mounted first and second step](../../../tests/client/step-material.test.tsx#L581) proves reordered replies do not move focus, repaint or supply stale text; another Next dispatches during the current paint and Back ignores its later reply. [Preference cancellation](../../../tests/client/library/about-navigation.test.tsx#L147) exercises the shared policy used by settlement. [Held Next with geometry/reduced motion](../../../tests/e2e/stand.spec.ts#L1931-L1968) and the static list witness remain for installed execution. |

**Design comparison.** Opened 22 exact approved originals before code, spanning all widths and the
in-scope families: the byte-identical wide All pair, representative My Learning/In Progress/Completed
holds, the approved wide All ready pager, About ready/pending/refusal, standalone Program ready/pending/
local Retry, wide text with and without outline in ready/pending/refusal, the 640 text hold, and C-05.
The [prepared full registry readback](../../dsh-learn-roadmap/issues/85-panel-transitions.md#visual-evidence-and-source-receipts)
covers the remaining exact inventory; it is not a new inspection or installed test. The previous
[accepted Program error comparisons](../../dsh-learn-roadmap-81/map.md#final-two-program-error-pairs)
use the same 640/1440 originals and establish the settled rail, description/recovery order and the
accepted wide text wrap difference only. No matching installed DSL-85 pair was inspected or produced.

| Board detail/control/transition | Comparison with this ticket |
| --- | --- |
| `LIB-LOAD` / `LIB-LIST`: tabs, heading, search, pager and rows; pending bars then accepted list or refusal | Same view frame and order. The approved ready pager precedes rows. Retained pages do not replay the pictured prototype bars or change page ownership; shared heading/scroll and one painted settlement are the browser witness. |
| `LIB-ABOUT`: title, Back, Description/Content, summary, placeholders and Retry | Description body alone receives paint. Known summary remains separate even though the older pending board omits it; available actions use their existing owner. |
| `NAV-LOAD` → standalone `NAV-PROGRAM` / `NAV-ERROR`: course rail, heading, structure and local Retry | No changed structure, rail, metrics or buttons. Ready modules replace only the same structure region, and recovery still addresses the same course. Narrow outline boards are not used as Program references. |
| `TEXT-STEP` / C-05: markers/current state, lesson facts, beside/hidden outline, local material wait/Retry, text/code and Next/Back | Paint is in existing material only. In the hidden-outline failure the material itself is missing, unlike `navigation-only` (03). No C-05 dialog, popover or status-check view. Content, controls, focus/scroll and geometry have no animation dependency. |

**Focused receipts.** Commands ran in the ticket root after `PATH=/home/harness/.local/bin:/opt/dsh-worker/current/app/node_modules/.bin:$PATH`.
Split sanitized output and exit status: `.local/task-runs/dsh-learn-roadmap-85/<receipt>.stdout`,
`.stderr`, `.exit`. The local Task head/base `a8bc869eee370792ada9e4e4b4d9c668a37b7959` was already
integrated (`02-task-merge`, `git merge --no-edit task-dsh-learn-roadmap-85`, 0). The final tested
three-code-file binary diff hash (excludes this comment) is `0e894d3770ac13c3949a6e0cf29869c2a00cb990`.

- `02-install`: `pnpm install --frozen-lockfile`, 0. `02-red`: the mounted command below failed to
  collect (`dsh-learn/remote` not built, 1); `02-build-fixture`: `pnpm run build`, 0, unblocked the
  public mounted seam. `02-red-built`: 1, needed the existing asynchronous navigation admission.
- `02-red-committed`, `02-green`: `pnpm exec vitest run --project client tests/client/step-material.test.tsx -t 'paints the current material'`.
  Meaningful red 1: the addressed content was visible with no settlement paint after a competing read;
  green 0. The final mounted case also proves a genuinely held first read and Back during the next read.
- `02-coverage-first`: `pnpm exec vitest run --project client tests/client/library/list-states.test.tsx tests/client/library/about-navigation.test.tsx tests/client/program-page.test.tsx tests/client/step-material.test.tsx tests/client/lesson-frame.test.tsx --coverage --coverage.include=packages/learn/src/client/panel.tsx --coverage.reportsDirectory=.local/task-runs/dsh-learn-roadmap-85/02-coverage-first-report`,
  75 passed, but the panel branch floor failed (258/265, 97.35%, exit 1). `02-coverage-mounted`: same
  command as the final coverage below, with the `02-coverage-mounted-report` directory, exit 1 because
  the amended fixture had not awaited the ready Program row. `02-coverage-current`: same final command
  with `02-coverage-current-report`, 270 passed, branches 272/272, exit 0; superseded by the typed final
  projection, which also normalizes the existing Program failure kinds. `02-coverage-final`:
  `VITEST_MAX_WORKERS=2 pnpm exec vitest run --project client --coverage --coverage.include=packages/learn/src/client/panel.tsx --coverage.reportsDirectory=.local/task-runs/dsh-learn-roadmap-85/02-coverage-final-report`,
  16 files and 270 tests passed, panel branches **274/274**, exit 0. Broader mounted-client scope was
  needed for inherited frame branches; floors and exclusions unchanged. The ordinary jsdom canvas
  diagnostic was retained and was not a failure of the final gate.
- `02-lint-first`: exit 1 (complexity and void shorthand), corrected. `02-typecheck-current`: exit 2
  (projection literal widening), corrected. `02-lint-final`: `pnpm exec eslint --max-warnings 0` and
  `pnpm exec prettier --check` on the three changed code files, plus `git diff --check`, 0.
- `02-build-final`: `pnpm run build`, 0. `02-typecheck-final`: `pnpm run typecheck`, 0, includes the
  browser witness as source only. No actual browser, stand, Penpot/re-export, package install into a
  running host, or aggregate. The coordinator owns corrected G2 aggregate and the authorized installed
  check, including frames, theme contrast, axe, and keyboard/pointer behavior at the affected widths.

### G2 independent review — 2026-12-29 UTC

Fixed point `a8bc869eee370792ada9e4e4b4d9c668a37b7959`, initial integrated review
`3e331f6333a0c2898e05f945a64da2cadec00b69`, correction `8aaaf8dc9c6cfbd3267b72afabd4a8e80219519f`.
Standards found a major race in the inherited About witness; Spec found a major stale-About paint
and minor missing retained-Program feedback. The same reviewers closed all three on the correction:
isolate reduced Back from settlement, do not paint a rejected older description, and acknowledge
changes to the local failure/recovery without replacing confirmed Program rows. The correction's
271 mounted passes and static checks were matched, not repeated; the installed witnesses were not run.
Split receipts are retained under `.local/task-runs/dsh-learn-roadmap-85/g2/ticket-02/` and `g2/correction/`
in the Task worktree. No open review finding for 02.

- 2026-12-29 UTC — Resolved with the [corrected G2 check](../map.md#group-two-check). Installed
  settlement paint and interaction remain for the separate product check.

### G2 review correction self-check — 2026-12-29 UTC

| Finding and applicable rule | Owner and witness |
| --- | --- |
| Major, D1/D3/D4 and US13–14/17: a retained About error is not a missing description during Retry. A v7 reply rejected against v8 must not repaint the same description/error; the current recovery can paint once. | [Private read-frame projection](../../../packages/learn/src/client/panel.tsx#L159-L291) separates a missing read from a retained refusal. [Mounted About](../../../tests/client/library/about-read-states.test.tsx#L310) sees the unchanged v8 heading and alert without paint after Retry, then the accepted equal-number result with only the description body painted. |
| Minor, D1/D3/D4 and US14/17: a standalone Program refresh can refuse or recover locally without replacing confirmed lessons, treating Retry as a wait, or repainting on an obsolete or unchanged result. | The same frame compares the visible retained failure, including the unreadable reason that determines its guidance, independently of pending. [Mounted Program](../../../tests/client/program-refresh.test.tsx#L703) covers changed refusals, rejected v7 and successful standalone Retry while keeping the original lesson row. The [existing held read plus lesson intent](../../../tests/client/program-refresh.test.tsx#L759) keeps its pending control and focus checks; settlement leaves no paint behind on the old structure. |
| D2/D4 and US06/17/19: switching motion back on does not replay the same About arrival. A delayed accepted read is a different event. | The [original G1 witness](../../../tests/e2e/russian-design-about-program.ts#L1040) checks the strict two-effect history on the same held About. It switches back to reduced motion **before** releasing that read, so its original reduced Back, focus, scroll and no-replay checks are independent of legitimate G2 settlement timing. No new browser phase. Static collection is not execution. |

This changes only private paint eligibility in the existing frame and leaves the D3 skeleton timer,
announcer, pending controls, accepted replies, route, geometry and focus owners alone. The unchanged
read-surface and board rows above still apply; no new installed comparison was made.

**Correction receipts.** Checked over exact local Task `3e331f6333a0c2898e05f945a64da2cadec00b69`
(`task-merge`, 0) in the correction worktree. `handoff.inputs` records checked code diff
`4386f6952fb8526246083f65ef9e65adee96fea1` and the unchanged frozen lockfile. Split `.command`,
`.stdout`, `.stderr`, `.exit` under `.local/task-runs/dsh-learn-roadmap-85/g2-correction/`.
Worker PATH as above; Node `24.22.3`, pnpm `11.9.0`.

- `02-about-first`, `02-about-green`: `pnpm exec vitest run --project client tests/client/library/about-read-states.test.tsx -t 'preserves confirmed facts across failures'`, 1 (stale body painted), then 0.
- `02-program-first`, `02-program-green`: `pnpm exec vitest run --project client tests/client/program-refresh.test.tsx -t 'refresh and retry retain confirmed structure'`, 1 (no local refusal paint), then 0.
- `mounted-coverage-first`: 271 passed, exit 1 (panel 99.64% branches; unreachable empty settled About projection). `mounted-coverage-final`: 271 passed, exit 1 (coverage fallthrough after an outline helper extraction; see 03). The final focused command below measured 16 files, 271 passing tests, and unchanged gates with 282/282 panel and 68/68 outline branches, exit 0. Existing jsdom canvas diagnostics are not paint evidence.

```bash
env VITEST_MAX_WORKERS=2 pnpm exec vitest run --project client --coverage \
  --coverage.include=packages/learn/src/client/panel.tsx \
  --coverage.include=packages/learn/src/client/reading/lesson-frame.tsx \
  --coverage.reporter=text --coverage.reporter=json \
  --coverage.reportsDirectory=.local/task-runs/dsh-learn-roadmap-85/g2-correction/mounted-coverage-handoff-report
```

- `lint-first`, `typecheck-first`: 1 and 2, respectively (typing, complexity and witness lint); corrected. `build-handoff`: `pnpm run build`, 0. `typecheck-handoff`: `pnpm run typecheck`, 0 (99.81% and 100%). `lint-handoff`, `format-handoff`: `pnpm exec eslint --max-warnings 0` and `pnpm exec prettier --check`, 0 on all seven changed code files only; format also passed first. `commit-message` and `git diff --check` passed.
- `browser-list-first`, `browser-list-handoff`: `DSH_LEARN_STEP6_CONTINUE_READING=russian-design-batch pnpm exec playwright test --list --grep 'placeholder Russian design capture batch.*(About|outline and material)'`, 0, two cases collected. Browser execution, stand, Penpot/re-export and the aggregate were not run here. The coordinator owns the installed and corrected-group checks.

### Final whole-Task review correction — 2026-12-29 UTC

| Rule and review finding | Owner and witness |
| --- | --- |
| D3, US11–13, LIB-24/28 and NAV-46: only a visibly committed wait can qualify as delayed. A confirmed page stays quiet through 180 ms and its accepted successor does not get speed-dependent paint. | [The frame](../../../packages/learn/src/client/panel.tsx#L198-L212) uses the already displayed `listPage` projection, with no change to the reader, timer, announcer or rows. [Mounted slow page 2](../../../tests/client/library/list-states.test.tsx#L293-L355) keeps the original pager, rows, menu/search, count, focus and silent wait, then shows `Numerical methods` on page 2 with no paint. The [installed pending/settlement witness](../../../tests/e2e/russian-design-library-pending.ts#L93-L116) requires a visible skeleton for a missing first page; its [settlement receipt](../../../tests/e2e/russian-design-library-pending.ts#L156-L209) expects one start only from that wait with motion enabled, none for retained page 2 or reduced motion, and the same ready-page and heading/scroll assertions. No extra capture phase. |
| D1/D4, US16–17 and NAV-31: an unrelated outline acceptance or hidden library selection clone must not cancel the active material or About paint. A new accepted current projection or competing active input still can. | [Active read identity and effect dependencies](../../../packages/learn/src/client/panel.tsx#L241-L314) follow the current region, preserve the material's removal state, and keep list selection identity only in the visible list. [Mounted current material](../../../tests/client/step-material.test.tsx#L581-L655) survives the outline-only preparation refresh with one painted region; the same case still checks superseded step replies and immediate Next/Back. Existing [About accepted facts](../../../tests/client/library/about-navigation.test.tsx#L84) and [copy-local Back/competing search](../../../tests/client/library/about-navigation.test.tsx#L471) cover the preserved behavior; hidden list selection isolation is verified by source, not a second mounted case. |

Board boundary: the wide All loading original shows a list skeleton with shared heading and search
outside it; page-2 boards do not override LIB-24. The About waiting original places placeholders in
the description, not the rail. No board structure, native control, geometry owner or read/retry
semantics changed. Earlier board and unaffected rule rows still apply; no new installed comparison.

**Correction receipts.** Checked over published `2c4b82064e0521f7957c7814fbf9d5fb9aeff622` with the
same local Task tip (merge already up to date, exit 0), unchanged locked dependencies, and final
code/test binary diff `35342f45b6722ef54db4318a49ed6af464ddd49b`. Split `.command`, `.stdout`,
`.stderr` and `.exit` under `.local/task-runs/dsh-learn-roadmap-85/final-correction/` in this ticket
worktree, not the Task worktree. Worker PATH as above.

- `list-red` → `list-green`: `pnpm exec vitest run --project client tests/client/library/list-states.test.tsx -t 'keeps the confirmed list with its original controls'`, exit 1 (accepted page wrongly painted) → 0.
- `outline-red` → `outline-green`: `pnpm exec vitest run --project client tests/client/step-material.test.tsx -t 'paints the current material'`, exit 1 (accepted outline canceled the current material paint) → 0.
- `coverage` and `coverage-final` passed on the first and complexity-corrected projections,
  respectively, before final formatting. `coverage-handoff` below exited 0: 16 files, 271 passed,
  284/284 panel and 20/20 shared-motion branches. Coverage floors and exclusions are unchanged.

```bash
env VITEST_MAX_WORKERS=2 pnpm exec vitest run --project client --coverage \
  --coverage.include=packages/learn/src/client/panel.tsx \
  --coverage.include=packages/learn/src/client/library/panel-motion.ts \
  --coverage.reporter=text --coverage.reporter=json \
  --coverage.reportsDirectory=.local/task-runs/dsh-learn-roadmap-85/final-correction/coverage-handoff-report
```

- `browser-list`: `DSH_LEARN_STEP6_CONTINUE_READING=russian-design-batch pnpm exec playwright test --list --grep 'placeholder Russian design capture batch.*(pending library|About and pending program)'`, exit 0, two cases collected. No browser case, stand, full check, Penpot/re-export or dependency installation ran here.
- `lint` exited 1 for effect complexity. The named region projection fixed it; `format-final`
  then exited 1 for the helper's signature wrapping. Final `lint-handoff` (`pnpm exec eslint
  --max-warnings 0`) and `format-handoff` (`pnpm exec prettier --check`) exited 0 over the seven
  changed source/test files. `typecheck-handoff` (`pnpm run typecheck`) exited 0 (99.81% / 100%).
  `whitespace` (`git diff --cached --check`) and `commit-message` (`pnpm run lint:commit` on the
  Conventional Commit subject) exited 0. No fresh package build was needed for the mounted source
  regression or static browser collection.
