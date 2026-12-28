# 05: Apply shared semantic roles and control states

**Status:** resolved

**Blocked by:** 04. Group 5.

## Inputs and ownership

- [Spec D4 and review](../spec.md#L52-L54), [Task theme and criteria](../../dsh-learn-roadmap/issues/79-stabilize-panel-loading.md#L74-L84), [native design roles and interaction evidence](../../../docs/agents/design-acceptance.md#L7-L31).
- [C sheets](../../dsh-learn-roadmap/screens.md#L49-L57), [DESIGN roles](../../../DESIGN.md#L217-L237), [current panel/style boundary](../../../docs/ARCHITECTURE.md#L131-L157), and the [DSL-86 ownership handoff](../../dsh-learn-roadmap/issues/86-panel-theme-acceptance.md#L58-L72).
- [Existing theme harness](../../../tests/e2e/library-appearance.ts#L718-L741) and [contrast helper](../../../tests/e2e/library-appearance.ts#L8-L52).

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

- [x] Theme roles distinguish the rail, lesson strip, material, summary and status even when base Light layer fills coincide. Keep the approved hierarchy; no theme-specific selectors.
- [x] Empty progress track is a muted solid fill, with the accent on top when populated. Readable card/button borders remain soft; check focus, input, and meaningful state/scale contrast at 3:1 in 06 on the actual candidate, not on the source evidence here.
- [x] Locally styled selected and pressed controls use distinct paint without changing geometry. Existing keyboard and disabled behavior remains; observe pointer and keyboard states on the candidate in 06. No speculative override of native pointer-focus behavior.
- [x] Keep shimmer reduced-motion behavior and preserve DSL-83, existing SDK behavior and the screen work assigned to 80–86.

## Comments

### G5 completion receipt

- 2026-12-28 — Dot confirmed G4 `77e6793`. Fetched and merged `main 5a5547d23215209146aa221188025f54175ede5f` (DSL-89) before edits, fixing the G5 review baseline at `7d8e457`. Style and existing contrast-helper changes were authored on disjoint worktrees. Initial reviewed `84556ed`; both targeted review fixes and integrated gates at `6008e70c1dcfa04e98c70064de50ad8e682792fd`.

| Rule | Implemented behavior | Evidence |
| --- | --- | --- |
| T5, LIB-59, D4 — semantic surfaces | [One scoped palette](../../../packages/learn/src/client/library/panel-palette-styles.ts) maps active native theme roles to distinct rail, strip, material, summary and status tones even when root layer fills coincide. The CSS keeps the agreed layout and hierarchy without theme-specific selectors. | Six exact source PNGs opened and checked against the artifact registry: C-01/02/05 plus library, About and text. Installed rc.4 role and control sources checked. This is source evidence, not a loaded-theme or paired-image result. |
| D4 — measurable scale and meaningful states | Course, outline segment and module scales use muted solid tracks under the accent, not text-colored outlines. Decorative buttons/cards keep soft native borders. About «Описание» gets an explicit 2 px semantic selection underline separate from its soft tint. | The existing [contrast helper](../../../tests/e2e/library-appearance.ts#L74-L130) checks computed track versus adjacent surface, fill versus track and the actual About selection cue at 3:1, separately from text/focus. It does not impose 3:1 on the decorative About button edge. 06 must still run this on actual themes, including a populated track. |
| T10, NAV-27/28, reduced motion | Locally styled selected/expanded controls use a distinct pressed tone, with no geometry change or native variant rewrite. About Retry still has its owned disabled state without removing focus. Focus and inputs keep meaningful semantic edges. G3's reduced-motion shimmer rule is unchanged. | CSS matching and existing mounted state/Retry assertions; mouse/keyboard, disabled, hover/press, accessibility and reduced motion require candidate observation in 06. |

- **Review and checks:** Standards found one major (same press and hover paint); Spec found one major (About selection cue). The same reviewers closed both in one targeted recheck; no critical/major open. The ticket check initially hit the source-folder gate, fixed without changing it. The first corrected integrated `pnpm run check` exited 1 when the unchanged archive test hit 5 s; an unchanged-revision rerun passed it in 3.129 s. Final `pnpm run check` and `check:package` both exited 0: 2,578 passed, 3 skipped, 135 offline stand tests, 100% measured branches (7,173/7,173). Task evidence `g5-integrated-check.*`, `g5-integrated-rerun.*`, `g5-integrated-package.*`. Model: `openai-codex/gpt-6.2-sol` high ×3 implementers, xhigh ×2 reviewers including targeted rechecks.
- **Still open at 06 and final acceptance:** actual Base Light/Dark and approved Claude Style comparisons, 3:1 on meaningful cues, scale and inputs, real hover/press/focus and geometry, axe and reduced motion. All ten deferred 1440 px boards still require exact final comparisons. No live stand/browser, theme install, Penpot export/design edit, fixture, Host mount, glyph or downstream screen work in G5. 06 implementation not started.
