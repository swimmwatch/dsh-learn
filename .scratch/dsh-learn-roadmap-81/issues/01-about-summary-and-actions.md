# 01: Restore About summary and actions

**What to build:** On «О курсе», a learner sees the course summary, prose and ordered topics as distinct blocks and can enter the same program from any of its three actions, including from a known summary when the description could not be read. This slice owns About content and navigation-control treatment, not the course identity rail or return placement.

**Blocked by:** None within DSL-81 (can start immediately; DSL-79 is merged).

**Status:** resolved

## Input sections

- [Spec stories 1–6](../spec.md#L17-L22), [stories 13–17](../spec.md#L29-L33), [D1](../spec.md#L38-L42), [About parts of D4–D5](../spec.md#L54-L62) and [About test decisions](../spec.md#L99). Task [A1/A4/A5 and state criteria](../../dsh-learn-roadmap/issues/81-polish-about-program.md#L70-L74).
- [ABOUT-01–15 and states](../../../docs/business-logic/library-and-navigation.md#L181-L205), [getCourse response and read states](../../../docs/contracts/reading.md#L286-L321) and [DSL-06's accepted caption, description and result treatment](../../dsh-learn-roadmap/issues/06-course-about.md#L166-L169). [Fixture and About visual facts](../../dsh-learn-roadmap/issues/81-polish-about-program.md#L90-L91); no learner data or fixture change.
- [DESIGN buttons](../../../DESIGN.md#L298-L302) and [tabs](../../../DESIGN.md#L314-L316), [design acceptance: comparison and interactions](../../../docs/agents/design-acceptance.md#L7-L31), and [What to test](../../../AGENTS.md#L68-L76).

## Screen states and boards

`LIB-ABOUT`: ready is `01 Normal / Course {w} / About / Full content`; pending is `Loading / about / {w} / page1`; error is `02 Errors / Error / about / description / {w} / Full content`. Read `.local/task-runs/dsh-learn-roadmap-81/design/<board ID>.png` from the owning Task worktree. Partial and absent description are contract variants of ready, not additional board IDs.

| Pane width | Ready | Pending | Description error |
| --- | --- | --- | --- |
| 300 | `cce83b1c-a731-8066-8008-f1042ed81b2c` | `f66d7d1d-7e5f-802a-8008-f3095a3fd23a` | `cce83b1c-a731-8066-8008-f1042ed81b6e` |
| 480 | `6355b972-e08b-8059-8008-f104ef885052` | `f66d7d1d-7e5f-802a-8008-f30a5755283b` | `6355b972-e08b-8059-8008-f104ef885094` |
| 640 | `6355b972-e08b-8059-8008-f1051e8c6755` | `f66d7d1d-7e5f-802a-8008-f30b265b4dc2` | `6355b972-e08b-8059-8008-f1051e8c6797` |
| 1440 | `f8154918-27cf-80ee-8008-f1980f3efcbe` | `bb65c48f-7d07-8089-8008-f30e7f45a928` | `f8154918-27cf-80ee-8008-f1980f3efd14` |

- Narrow: selected «Описание» over a separately toned «В курс входят», then prose, topics and «Подробная программа». Wide: summary to the right of the prose; 03 owns header/rail arrangement. Keep the quiet prose/summary separation and soften the two program buttons. The pending boards omit a known summary; the contract's retained summary wins. A transient failure places the error and Retry only in the description region.
- Component references in the same design directory: `C-01` `585ce1b5-f426-8075-8008-ea6578962a9c` (quiet resting control), `C-02` `e24280e9-9035-8039-8008-ea7c612156f9` (hover, pointer press, keyboard focus, disabled) and `C-10` `e24280e9-9035-8039-8008-eaad03e5b2df` (current/hover/focus page-navigation appearance). No fake local tabpanel.

## Expected changes

- About [page](../../../packages/learn/src/client/library/about-page.tsx#L74-L159), [content](../../../packages/learn/src/client/library/about-content.tsx#L55-L158) and [styles](../../../packages/learn/src/client/library/about-styles.ts#L15-L60): content, navigation and read-region appearance only. Use existing theme roles and SDK controls. Do not change the rail or router here.
- [About content tests](../../../tests/client/library/about-content.test.tsx#L90-L177) or [About action tests](../../../tests/client/library/about-actions.test.tsx#L39-L106) only where the changed rendered outcome needs a witness. Up to five changed source/test files, about 150–220 lines. The [mounted read-state cases](../../../tests/client/library/about-read-states.test.tsx#L280-L377) and [browser capture](../../../tests/e2e/russian-design-about-program.ts#L121-L169) are reuse, not extra writable files in G1.

## Acceptance criteria

- [ ] At all four widths the summary has its own toned surface, «Описание» is recognisably current and «Содержание курса»/«Подробная программа» have soft borders. All three program actions keep their accessible names and open the same course program without a chat action.
- [ ] The actual Russian fixture displays the five complete prose sections and the ordered «Темы курса». Empty prose sections are omitted, and genuinely absent prose keeps the existing absence copy, summary, ordered topics and program actions. Unprepared topic titles and captions are both visually secondary and readable, with the canonical «Не подготовлен» caption for unstarted work.
- [x] The prepared counts, read-only threshold, earned points, formal result and material progress remain distinct and unchanged; a passed course with unfinished material does not display 100% by reason of passing.
- [ ] First pending/error and failed refresh retain matching known About facts and available actions. Short reads do not flash; one long-wait skeleton or a local failure occupies the description region; transient Retry addresses the same course. No absence message for a read failure or displacement of retained summary/navigation.
- [ ] Owned About navigation/actions respond visibly to hover and press without moving neighbors. Keyboard focus is visible; a real pointer interaction does not leave an intrusive keyboard ring. Measure meaning-bearing contrast and check axe on the scoped final candidate, not on the old review pairs.

## Verification plan

| Obligation | Smallest owned witness |
| --- | --- |
| Summary, prose, topics and values (criteria 2–3) | Use the [mounted content cases](../../../tests/client/library/about-content.test.tsx#L90-L177) and [existing formal-result case](../../../tests/client/library/about-content.test.tsx#L236-L287). On failure inspect `about-content.tsx` before the shared fixture or projection. Assert independently expected headings, captions and facts; do not duplicate state cases. |
| Program actions and read boundaries (criteria 1, 4) | Reuse the [mounted actions](../../../tests/client/library/about-actions.test.tsx#L39-L106) and [retained read visibility](../../../tests/client/library/about-read-states.test.tsx#L308-L377); `about-page.tsx` owns the changed render. Use exact address and available actions, not component internals. Do not add a new read harness. |
| Composition and modalities (criteria 1–2, 4–5) | `about-styles.ts` is the appearance owner; use the [existing About capture and Retry path](../../../tests/e2e/russian-design-about-program.ts#L378-L461) for actual scoped comparisons and real input. Reuse G2's rail/return geometry on the same captured states; do not add a second geometry suite or assert CSS strings as evidence of actual appearance. |

## Comments

- 2026-12-28 — G1 self-check, code `db1072a3440fec6751ed6a38da98ceeca265ef64` after merging local integration `ec001f2368fda2d173dcf6491e3965a350ac5cd7` (already up to date), official base `779709de9d49b71c31171606154ed9b720e22c66`. The 12 exact About PNGs above and C-01/C-02/C-10 were opened before changes. No change to fixture, projections, rail, router, shared styles or SDK. Installed DSH and the locked public primitives both resolve to `0.3.0-rc.4`; verified the installed `Button` and `StateDot` contracts and the native outline/ghost styles.

| Rule | Owner and focused proof |
| --- | --- |
| ABOUT-01–02, D1: title, navigation and three ways to the same program; unavailable choices not fabricated | `about-page.tsx` and `about-content.tsx`: mounted `about-actions.test.tsx`, same-course request from each named action and the retained summary after refusal; no local tabpanel. |
| ABOUT-03–05, D4: preserve origin, chat and last place; ignore cancelled, superseded or foreign reads | Presentation only; `about-navigation.test.tsx` preserves query, page, scroll and initiating focus and rejects stale replies. `about-read-states.test.tsx` keeps the exact read address and unchanged call list on Retry. No new read, chat or study-state operation. |
| ABOUT-06–11, ABOUT-15: prepared totals, plan threshold read-only, independent points, material and result; no draft display or diagnostic bypass | `about-content.tsx`: mounted `about-content.test.tsx` absent/full and independent-result cases include pass with unfinished material, full material below threshold, PASS-13 and diagnostic guidance without an action. |
| ABOUT-12–14, D1: five prose sections, ordered topics/captions, partial and true absence distinct | `about-content.tsx`: mounted ordered prose/Markdown and caption cases, blank-field omission and absent prose with its named summary region, ordered topics and actions. `sample-course.test.ts` independently confirms the unchanged Russian fixture's full stored text, six ordered topics, 4 prepared modules, 18 lessons, 108 steps, 60/100 and native 0%/0 points. This is native readback, not visual overlay evidence. |
| Pending at 300/480/640/1440, D4: retained summary, no early skeleton; one local long-wait skeleton | `about-page.tsx`: mounted `about-read-states.test.tsx` delayed announcement, visual wait, retained facts and same-course Retry; placement and reduced motion on the final candidate remain pending. No prototype footer or lost summary copied from the boards. |
| Description failure at 300/480/640/1440, D4: local error marker, copy and Retry; no missing-prose message | `about-page.tsx`/`about-styles.ts`: mounted initial storage refusal, in-flight disabled/focused Retry, confirmed refresh retention, removed/damaged/newer outcomes and refusal without an applicable Retry in `about-read-states.test.tsx`. Final positions and visual treatment remain pending. |
| Ready at 300/480/640/1440, D1/D5: tonal summary and selected page, prose/list hierarchy, quiet topic labels, soft program controls | `about-styles.ts`: separate summary and body slots use existing pane tracks; readiness tones the entire topic row. Ready, partial and absence are covered by mounted content cases; exact ready pairs, tonal separation and density remain pending. |
| C-01/C-02/C-10 and D5: hover, press, current, keyboard focus, pointer and disabled | `about-styles.ts`: native ghost/outline controls, soft outline stroke, active fill without layout changes and existing focus roles. Same-destination and disabled Retry component behavior passed; mounted axe has no violations. Real input, contrast and theme proof remain pending. |

Evidence in ignored `.local/task-runs/dsh-learn-roadmap-81/ticket-01/`; every receipt stem has separate `.stdout`, `.stderr` and `.exit`. The final scoped receipts also have `.command` and `.head`:

- `install` (`pnpm install --frozen-lockfile`) and `runtime`: exit 0. First `summary-red` ran before Remote generation: exit 1, missing `dsh-learn/remote`. `setup-build` (`pnpm run build`): exit 0. `summary-red-after-build` (`pnpm exec vitest run --project client tests/client/library/about-content.test.tsx -t 'a confirmed missing description'`): exit 1, expected missing accessible summary region. Same command `summary-green`: exit 0, 1 passed.
- `about-client`: `pnpm exec vitest run --project client tests/client/library/about-{content,actions,read-states,navigation}.test.tsx`: exit 0, 45 passed across four files. `fixture-readback`: `pnpm exec vitest run --project node tests/integration/reading/sample-course.test.ts -t 'reads the Russian design sample'`: exit 0, 1 passed, 6 outside the filter.
- `build` (`pnpm run build`), `lint` (targeted ESLint, zero warnings), `candidate-format` (targeted Prettier), local integration merge, `git diff --check` and Conventional Commit lint: exit 0. No ticket aggregate.
- Pending for the coordinator on the authorized final candidate: 12 same-state, full-height base Light About pairs, base Dark and Claude Style Light/Dark, actual theme loading, meaningful 3:1 contrast, live axe, hover/press/keyboard/real pointer and disabled states, and no movement/flash through quick/long waits, refusal, Retry, Back, fast use and resize. Keep native readback and the synthetic 16%/18 visual overlay distinct. No current candidate pairs were available; no stand, port, or Penpot/export operation ran in G1.

- 2026-12-28 — G1 correction self-check on review head `396b08effca0e0b43da892d0297e8b8a05dc4cf4` plus the scoped correction (final four-file diff blob `5f56cc5e4479c408c89a25d88d35eb9c235c677d`), Task base `779709de9d49b71c31171606154ed9b720e22c66`. The earlier obligation rows still apply to unchanged content, actions, read decisions and fixture. Status remains `ready-for-agent`.

| Affected rule | Correction and smallest witness |
| --- | --- |
| A1, D1/D5, ABOUT-01: summary remains a separate toned surface with its existing inset | [About styles](../../../packages/learn/src/client/library/about-styles.ts#L43-L47) use `--dsh-learn-summary` directly: the [existing shared role](../../../packages/learn/src/client/library/panel-palette-styles.ts#L5-L9) already tones the fill. The retained 300 px ready board confirms the intended separate block; [mounted content](../../../tests/client/library/about-content.test.tsx) preserves the named region, contents and actions. Actual surface/contrast at 300/480/640/1440 requires candidate pairs, not CSS-string assertions. |
| D4, ABOUT states and `getCourse`: reuse that same summary through the delayed wait, refusal and refresh | The [mounted read states](../../../tests/client/library/about-read-states.test.tsx) observe retained facts, one delayed wait and same-course Retry without treating failure as missing prose. Neither the alert/Retry nor its markup or behavior changed. |

Focused receipts: `.local/task-runs/dsh-learn-roadmap-81/g1-fix/` in the correction worktree (separate `.command`, `.head`, `.stdout`, `.stderr`, `.exit` where applicable). On the unchanged About slice, `pnpm exec vitest run --project client tests/client/library/about-content.test.tsx tests/client/library/about-read-states.test.tsx` (`about`) exited 0 with 23 passing; `pnpm run build` was the generated Remote prerequisite (exit 0). Final zero-warning ESLint and Prettier on the four edited source/capture files and `git diff --check` exited 0 (`lint-final`, `format-final`, `diff-code-final`). The first lint failure was in Program only (recorded in 02).

Still pending for the coordinator: all 12 exact same-state candidate pairs and the live theme, contrast, axe and input/transition evidence above. No aggregate, stand, browser or Penpot run in the correction.

- 2026-12-28 — G1 review on `396b08effca0e0b43da892d0297e8b8a05dc4cf4` from `ec001f2368fda2d173dcf6491e3965a350ac5cd7`. Standards reported one judgement-call minor for re-tinting the shared summary role; Spec found no About issue. Standards verified the direct role on correction `be45570f10e7d9c3e65c1d93d9563983c6c5605c`, closing the finding without a new full review. No open About finding. Real panel evidence remains pending.
- 2026-12-28 — G1 implementation resolved after the [corrected locked aggregate](../map.md#group-1-receipt) exited 0 on `23364143ceda925b00c2289ca195bebd571bf4f9`, base `42d3c50653cdda8dabb4706650019987d09f81bd`. The remaining checklist items need the actual panel and are not credited here. No G2 work or stand start.
- 2026-12-29 — [Whole-Task review](../map.md#final-whole-task-code-review): no blocking About finding. For its wide selected label/underline, record contrast against the actual painted rail behind the translucent selection during the required live theme check; the ancestor-only result is insufficient. Product contrast is unmeasured, not known to fail.

- 2026-12-29 — [First product check correction](../map.md#first-product-check--failed-evidence-retained), on Task head `16d9c29bf6bab28564155eacfdfa138abef87fa5`, base `42d3c50653cdda8dabb4706650019987d09f81bd`. The unchanged-rule witnesses above still apply. The actual About pairs and `about-retry-300.json` in the archived `playwright-yb826H` run are evidence of the original defects, not a pass on the correction.

| Affected rule | Correction and smallest witness |
| --- | --- |
| D4/D5, ABOUT-01 and read states: Retry keeps its place, focus and known facts while one local wait is shown | [About page](../../../packages/learn/src/client/library/about-page.tsx) retains the wrapped alert to size the slot, but hides it visually and from assistive technology while the retry skeleton occupies that slot. [Mounted read-state cases](../../../tests/client/library/about-read-states.test.tsx) with and without a short description observe one local wait, the same disabled/focused Retry and exactly one repeated read of `course-a`, followed by recovery. Prior 300 px receipt measured Retry y=904.28 → 1059.09 while the common regions and scroll stayed put; remeasure and inspect the focus ring on the corrected candidate. |
| D1 and ABOUT-13: full description has readable text and list rhythm at 300/480/640/1440 | [About styles](../../../packages/learn/src/client/library/about-styles.ts) give the native Markdown body the same text scale and line height as the introduction and restore prose-list spacing, without changing headings, content, topic order, counts or routes. [Mounted About content](../../../tests/client/library/about-content.test.tsx) preserves full, partial and absent content. Compare fresh ready pairs for wrapping and hierarchy; DOM tests do not establish painted text. |
| D5: the description error marker is an exclamation sign, with the localized heading still providing the meaning | The locked DSH primitives `0.3.0-rc.4` public icon declaration and shipped artwork confirm `IconWarningOutlineMedium` is a circled exclamation. [About page](../../../packages/learn/src/client/library/about-page.tsx) uses it decoratively with the native error role for color. The retryable and nonretryable mounted cases keep the accessible alert headings; fresh error pairs must confirm the marker's paint. |

Receipts are in the correction worktree's ignored `.local/task-runs/dsh-learn-roadmap-81/correct-01/` with separate stdout, stderr and exits. Node `24.22.3`, pnpm `11.9.0`; frozen install and Remote prerequisite build exited 0.

- `retry-red`: `pnpm exec vitest run --project client tests/client/library/about-read-states.test.tsx -t 'retains the row and retries unavailable storage'` on the uncorrected About code and extended witness exited 1 in both variants because the previous message was unmounted when the skeleton appeared.
- `lint-final`: scoped ESLint exited 1 at the complexity limit on the intermediate change; `lint-rerun` exited 0 after simplifying the waiting guard. On scoped diff blob `cccd54713946e14fce742a3f076169b45e567cab`, `format-code-rerun` (targeted Prettier), `build-candidate` (`pnpm run build`), and `about-client-candidate` (`pnpm exec vitest run --project client tests/client/library/about-{content,actions,read-states,navigation}.test.tsx`, 45 passed) exited 0. `pnpm run lint:commit` passed for the planned Conventional Commit message.

The coordinator owns the next authorized live check of About geometry, hierarchy, marker and themes. No stand, browser or Penpot operation, broad test, or change to the unresolved axe contrast observations was made here.
