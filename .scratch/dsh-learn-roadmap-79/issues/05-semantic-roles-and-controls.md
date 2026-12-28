# 05: Apply shared semantic roles and control states

**Status:** ready-for-agent

**Blocked by:** 04. Group 5.

## Inputs and ownership

- [Spec D4 and review](../spec.md#L52-L54), [Task theme and criteria](../../dsh-learn-roadmap/issues/79-stabilize-panel-loading.md#L74-L84), [native design roles and interaction evidence](../../../docs/agents/design-acceptance.md#L7-L31).
- [C sheets](../../dsh-learn-roadmap/screens.md#L49-L57), [DESIGN roles](../../../DESIGN.md#L217-L237), [current panel/style boundary](../../../docs/ARCHITECTURE.md#L131-L157), and the [DSL-86 ownership handoff](../../dsh-learn-roadmap/issues/86-panel-theme-acceptance.md#L58-L72).
- [Existing theme harness](../../../tests/e2e/library-appearance.ts#L719-L742) and [contrast helper](../../../tests/e2e/library-appearance.ts#L8-L52).

| Rule | Work |
| --- | --- |
| T5, LIB-59 | Use theme semantic surfaces, ink, focus and accent; preserve hierarchy and softness. |
| T10, NAV-27/28 | Hover, keyboard focus, press, selected, disabled and rest do not move neighbors or lose access. |
| Design acceptance contrast/reduced motion | Meaningful cues at least 3:1, no rounded pass; static with reduced motion. |

## States and board files

Use the [map paths](../map.md#evidence-paths-and-board-ownership). `C-01` `585ce1b5-f426-8075-8008-ea6578962a9c`, `C-02` `e24280e9-9035-8039-8008-ea7c612156f9`, `C-05` `e24280e9-9035-8039-8008-eaad05365601`. Inspect `LIB-LIST` wide `f8154918-27cf-80ee-8008-f1980f3efdee` for card and scale, `LIB-ABOUT` ready wide `f8154918-27cf-80ee-8008-f1980f3efcbe` for the summary, and `TEXT-STEP` wide `56dfeee2-bda7-806c-8008-f105dc76d4eb` for the strip/outline. Compare roles, tonality and stable controls, not exact colors, new screen artwork, glyph or vendor component styling.

## Expected files and checks

Own Learn's style assignments only: the shared frame/presentation styles resulting from 02–04, `library/view-styles.ts`, `library/course-items-style.ts`, `library/about-styles.ts`, `reading/lesson-styles.ts` or `reading/program-style.ts` where the common assignments belong. Prefer one shared mapping and narrow changes actually needed; no splitting just to stay under a file limit. Do not edit `client/index.ts`, SDK CSS, host DOM, theme packages or file-wide formatting. Extend existing component cases only if an owned focus/disabled state needs a regression assertion; the runtime evidence in 06 observes actual Learn appearance, contrast, controls and interaction on base Light/Dark and approved Claude Style Light/Dark. Do not duplicate glyph/theme vendor checks.

## Acceptance criteria

- [ ] Theme roles distinguish the rail, lesson strip, material, summary and status even when base Light layer fills coincide. Keep the approved hierarchy; no theme-specific selectors.
- [ ] Empty progress track is a muted solid fill, with the accent on top when populated. Readable card/button borders remain soft; focus, input and meaningful state/scale contrast meet 3:1 in the actual evidence.
- [ ] Pointer, keyboard, selected, disabled and pressed Learn controls respond without shifting layout. Correct pointer-only focus ring or missing press response only if reproduced and Learn-owned.
- [ ] Keep shimmer reduced-motion behavior and preserve DSL-83, existing SDK behavior and the screen work assigned to 80–86.
