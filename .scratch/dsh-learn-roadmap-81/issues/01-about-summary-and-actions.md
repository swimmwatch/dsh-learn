# 01: Restore About summary and actions

**What to build:** On «О курсе», a learner sees the course summary, prose and ordered topics as distinct blocks and can enter the same program from any of its three actions, including from a known summary when the description could not be read. This slice owns About content and navigation-control treatment, not the course identity rail or return placement.

**Blocked by:** None within DSL-81 (can start immediately; DSL-79 is merged).

**Status:** ready-for-agent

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
- [ ] The prepared counts, read-only threshold, earned points, formal result and material progress remain distinct and unchanged; a passed course with unfinished material does not display 100% by reason of passing.
- [ ] First pending/error and failed refresh retain matching known About facts and available actions. Short reads do not flash; one long-wait skeleton or a local failure occupies the description region; transient Retry addresses the same course. No absence message for a read failure or displacement of retained summary/navigation.
- [ ] Owned About navigation/actions respond visibly to hover and press without moving neighbors. Keyboard focus is visible; a real pointer interaction does not leave an intrusive keyboard ring. Measure meaning-bearing contrast and check axe on the scoped final candidate, not on the old review pairs.

## Verification plan

| Obligation | Smallest owned witness |
| --- | --- |
| Summary, prose, topics and values (criteria 2–3) | Use the [mounted content cases](../../../tests/client/library/about-content.test.tsx#L90-L177) and [existing formal-result case](../../../tests/client/library/about-content.test.tsx#L236-L287). On failure inspect `about-content.tsx` before the shared fixture or projection. Assert independently expected headings, captions and facts; do not duplicate state cases. |
| Program actions and read boundaries (criteria 1, 4) | Reuse the [mounted actions](../../../tests/client/library/about-actions.test.tsx#L39-L106) and [retained read visibility](../../../tests/client/library/about-read-states.test.tsx#L308-L377); `about-page.tsx` owns the changed render. Use exact address and available actions, not component internals. Do not add a new read harness. |
| Composition and modalities (criteria 1–2, 4–5) | `about-styles.ts` is the appearance owner; use the [existing About capture and Retry path](../../../tests/e2e/russian-design-about-program.ts#L378-L461) for actual scoped comparisons and real input. Reuse G2's rail/return geometry on the same captured states; do not add a second geometry suite or assert CSS strings as evidence of actual appearance. |
