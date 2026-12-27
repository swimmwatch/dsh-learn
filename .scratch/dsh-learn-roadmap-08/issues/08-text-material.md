# 08: Show safe text in the lesson frame

**What to build:** Read formatted theory and copy code, follow Next, and recover from loading or a failed step without losing the existing lesson controls.

**Blocked by:** 07 and the [merged Task 06 UI gate](../map.md#groups-and-blocking-edges).

**Status:** resolved

## Inputs and boundaries

- [Spec stories 3–8](../spec.md#L19-L24), [12](../spec.md#L28), [19–28](../spec.md#L35-L44), [32](../spec.md#L48) and [D5–D7](../spec.md#L56-L58); [STEP display rules](../../../docs/business-logic/lesson-steps.md#L24-L39), [loading/freshness](../../../docs/business-logic/lesson-steps.md#L48-L65), [NAV-46](../../../docs/business-logic/library-and-navigation.md#L296) and [NAV-30/31](../../../docs/business-logic/library-and-navigation.md#L315-L324).
- [Design package and read order](../../design-remaining-2084/coding-agent-current/README.md#L5-L13), [semantic colors](../../../DESIGN.md#L202-L215), [font role](../../../DESIGN.md#L239-L243), [Primary button](../../../DESIGN.md#L300-L302), [C-04/C-14](../../../DESIGN.md#L323-L329), [loading handoff](../../design-workflow-2026-11-12/final-handoff.md#L248-L255) and [focus, widths and contrast](../../design-workflow-2026-11-12/final-handoff.md#L264-L270). [Current frame connection](../../../packages/learn/src/client/panel.tsx#L104-L126), [lesson material area](../../../packages/learn/src/client/reading/lesson-frame.tsx#L217-L243), [locale](../../../packages/learn/src/client/locale.ts#L1-L32) and [mounted test seam](../../../tests/client/mounted-panel.ts#L134-L150).
- Use the actual merged 06 renderer and native Markdown/CodeBlock/clipboard/controls. Apply the [owner-approved SDK limits](../spec.md#L57-L58); never fork the renderer. 07 provides the route/intents; 09 supplies source details and structured image UI without replacing this text body.

## Screens and snapshot paths

Light paths relative to the [read-only 2295 root](../../dsh-learn-roadmap/screens.md#L7-L12). The table omits the `01 Normal` prefix for Sidebar/S3 and `02 Errors` for Error; both S3 states end in `Full content`. State segments are separated by a spaced slash.

| State and width | Board ID / Light path |
| --- | --- |
| `Sidebar 300 / 03 text / Full content` | `V300-02/cce83b1c-a731-8066-8008-f1042ed5eb60.png` |
| `Loading / text / 300 / page1` | `V300-12/f66d7d1d-7e5f-802a-8008-f30928bc066f.png` |
| `Error / text / load / 300 / Full content` | `V300-05/cce83b1c-a731-8066-8008-f1042ed63c64.png` |
| `Sidebar 480 / 03 text / Full content` | `V480-02/6355b972-e08b-8059-8008-f104ef87953d.png` |
| `Loading / text / 480 / page1` | `V480-06/f66d7d1d-7e5f-802a-8008-f30a31ab2cbc.png` |
| `Error / text / load / 480 / Full content` | `V480-04/6355b972-e08b-8059-8008-f104ef8795a5.png` |
| `Sidebar 640 / 03 text / Full content` | `V640-02/6355b972-e08b-8059-8008-f1051e88fbad.png` |
| `Loading / text / 640 / page1` | `V640-15/f66d7d1d-7e5f-802a-8008-f30aee942922.png` |
| `Error / text / load / 640 / Full content` | `V640-06/6355b972-e08b-8059-8008-f1051e895be4.png` |
| `S3 — Текстовый шаг` 1440 shown | `V1440-02/56dfeee2-bda7-806c-8008-f105dc76d4eb.png` |
| `S3 — Текстовый шаг — Программа скрыта` 1440 | `V1440-02/56dfeee2-bda7-806c-8008-f105dc7728ee.png` |
| `Loading / text / 1440 / page1` | `bb65c48f-7d07-8089-8008-f30e14cb564a` (index only) |
| `Loading / text / 1440 / page1 / program hidden` | `bb65c48f-7d07-8089-8008-f30e1f6038e7` (index only) |
| `Error / text / load / 1440 / Full content` | `V1440-05/56dfeee2-bda7-806c-8008-f105dc7727fd.png` |
| `Error / text / load / 1440 / program hidden / Full content` | `V1440-06/56dfeee2-bda7-806c-8008-f105dc774eba.png` |
| `Error / text / navigation-only / 1440 / Full content` | `V1440-06/56dfeee2-bda7-806c-8008-f105dc772764.png` (keep the 07 outline error) |
| `C-04` code/clipboard/overflow | `C-04/e24280e9-9035-8039-8008-eaad04ad1a0b.png` |
| `C-14` body Markdown/links/attribution | `C-14/e24280e9-9035-8039-8008-eaad045a527f.png` |

For indexed-only 1440 pending use each wide shown/hidden frame and the 640 material skeleton, not a fictional export. No new freshness board, no prototype strip, no Mark placeholder. Widths are actual panel samples, not CSS breakpoints.

## Expected changes

Edit `packages/learn/src/client/panel.tsx`, `packages/learn/src/client/reading/lesson-frame.tsx`, `packages/learn/src/client/reading/lesson-copy.ts`; add `packages/learn/src/client/reading/step-material.tsx` and `tests/client/step-material.test.tsx`; use `packages/learn/src/client/reading/lesson-styles.ts` for layout if needed. The review correction exposes accepted target removal and confirmed Next destination from the existing window owner. No navigation policy, stream or 06 renderer changes.

## Acceptance criteria

- [x] Mounted ready text renders the supported formatting with local code/table overflow and limited wide prose. Raw HTML is inert but visible, interactive links are HTTP(S) only and open outside the panel, and no Markdown-authored image implicitly loads.
- [x] Use native read-only code presentation: highlight supported known languages and show unnamed/unknown code plainly. Leave copy to the native control, with success feedback only on confirmed native success; neither exact copy of `![` from shared Markdown nor universal copy-failure feedback is claimed. Use exact source if an existing structured code block supplies it; do not extract one from Markdown. Mark the contributing block «Из знаний модели» and the step «Теория · 0 баллов».
- [x] Keep header, markers and outline. Pending shows one material skeleton; step error retries the same target, offers navigation away and hides content-dependent actions. An outline-only failure leaves the material visible. Freshness/removal use a notice; replacement is explicit.
- [x] On a current readable step, neutral Primary «Следующий шаг» is 32 px below material and forwards the correct intent with skip explanation; no future controls or writes. Through `apply(ctx)`, verify focus/names, loaded/pending/error behavior and the supported safe rendering at the existing component seam; do not assert unsupported SDK behavior.

## Comments

- 2026-12-27 — Initial SDK capability checkpoint and independent frame at `2abcb2c1c0ecc8759238ffcacd37ae8bf457243a`. The owner subsequently chose «Оставить нативный SDK, ограничения записать» at 10:18 Moscow time (07:18 UTC). The self-check below covers the revised body and the retained frame; status is left for the Task lead to resolve.

| Rule | Code or boundary | Test or evidence |
| --- | --- | --- |
| D5/D7, NAV-46, STEP-19, loading handoff: one foreground material skeleton, no duplicate busy message, 07 lesson title/markers/results and reading frame stay mounted. Independent outline and material reads each retain one indicator. | `panel.tsx` uses existing `primaryCopy` and `LibrarySkeleton` and keeps outline pending independent of material pending; `LessonFrame` places the material area below the summary. No new state owner, stream or test seam. | Mounted `one material skeleton preserves lesson controls; retry reads the same target` and `one material status and one outline status coexist while their own reads wait`; two copies, exact read and stream requests, zero axe violations in the material loading/error regression. Existing 07 `program-refresh.test.tsx` still covers one indicator for one program or outline read. |
| Story 22, NAV-30 and error references: error/empty refusal keeps confirmed results, has retry of the same target and a way to the program. No content-dependent action. | `FailedStep` and existing `LibraryWindow` intents wired from `panel.tsx`; diagnostic refusal uses the existing LIB-56 instruction without launching diagnosis or presenting a retry. | Mounted `one material skeleton…` and `diagnostic refusal uses the course explanation and has no retry or step action`. |
| D5, NAV-31, story 23: outline-only failure keeps the step body and controls, outline retry never rereads material. | Independent frame slots and existing `retryProgram`. | Mounted `outline retry keeps the independent step body and controls`; checks the same visible text element alongside the failed outline and after recovery. |
| D5, STEP-20/31, stories 24–28: freshness keeps the exact shown edition; newer formatting/version can only be loaded explicitly; removal keeps one notice and no stale Next or replacement. | `ReadyStep` passes exact `step.view.blocks` to `StepBody`; navigation alone uses `publishedNavigation ?? view`. `LibraryWindow` marks a retained target known absent from the accepted program; `Panel` projects this fact instead of treating a generic unavailable notice as removal. No mark, changed score, saved place or chat action. | Mounted `offers explicit replacement…`, `shows only the shared removal notice…` and `program removal hides both material actions before getStep answers…`; `Next focuses only a confirmed destination (agreed: false)` keeps actions on a generic refusal. Existing 07 cases compare exact retained `StepView`; inverted-reply conservative refusal is unchanged. |
| D2/D5, STEP-03–06/34 and DESIGN Primary: «Теория · 0 баллов»; neutral native Primary Next follows current navigation/skip titles, end returns to program; 32 px separation; no Mark or other future actions. | `ReadyStep`, `NextStep`, `lesson-styles.ts`; `LibraryWindow.nextStep` validates the target and reports only an accepted destination to the initiating copy. | Mounted `Next describes skips from the published navigation…`, `Next focuses only a confirmed destination…` and `does not offer Next…`; CSS specifies 32 px after the theory metadata. Browser geometry is not claimed. |
| D6/D7, STEP-07/12–13/28–29, C-14: native formatting, literal inert HTML, HTTP(S)-only external activation, no passive images, marker only at the model-supplement block. | `StepBody` keeps the supplied block order and passes `markdown` to the unmodified shared `SafeMarkdown`; footer uses the block's own `modelSupplement`. Structured images and source chips are deferred to 09. | Mounted `shows native lesson Markdown and code with block-level attribution and safe links`: formatted text, current block's Russian attribution, external link/focus and local-link refusal, literal HTML, no image elements, no extra read, zero axe violations. Existing mounted About case still covers its own safe render. No real fetch. |
| Revised D6, STEP-08–11/32–33 and C-04: read-only native code, no custom copy behavior, bounded prose and local overflow. | `StepBody` passes native labels and author Markdown unchanged to the shared path. Wire `ContentBlock` is text Markdown or structured image, never structured code. `lesson-styles.ts` caps prose and keeps code columns; native `pre` and table scrollports own overflow. | Same mounted rich case: tagged, untagged and unknown-language examples, three named native Copy controls, no run/edit, computed prose cap and no-wrap code styles. Known highlighting and unnamed/unknown fallback follow installed native source. No exact affected `![` copy or failure-feedback assertion; sustained browser scrolling belongs to 11. |
| Story 32, design package and focus/width/contrast handoff: keyboard paths, semantic roles, theme roles, responsive shell. | Native named controls, described skip text and heading focus on retry/replacement and accepted Next. Background removal restores the lesson heading only when a disappearing action owned focus in that copy; the outline retains its own focus. | Mounted removal cases cover focus on Next, replacement in the other copy, and the outline; the accepted Next case verifies focus in the initiating copy when fresh navigation returns to the program. Initial body self-check opened all 16 available 2295 PNGs; the two 1440 pending entries are index-only. No browser, theme/contrast measurement, pixel parity or product run; those belong to 11. |

**Installed `0.3.0-rc.4` evidence.** In `@deepseek-ai/dsh-client-ui-primitives/src/client/markdown/MarkdownText.tsx:185–200` there is no authored-image opt-out; `render.tsx:681–717,760–768` creates the native image for both admitted inline and reference destinations. Suppression after mount cannot guarantee no request. The shared `SafeMarkdown` currently inserts U+2060 before every `[` immediately after `!`, changing literal content and copied source as well as preventing image parsing. Removing that transformation without a pre-render opt-out would restore passive authored media.

`MarkdownDelegate.tsx:56–63` and `render.tsx:418–465` route untagged fences straight to the built-in `FenceCodeBlock`; overriding `renderCode` only receives nonempty fences with a language. `CodeBlock.tsx:17–54,232–242` has no outcome prop and silently ignores a false clipboard return. `client/index.ts:81` exports ordinary `writeClipboard`, whose `clipboard.ts:29–58` returns a boolean including fallback failure, but the untagged-fence path does not expose it to this caller. The native plain path for unnamed/unknown code does not solve feedback. Keep the existing safety policy and About. The two possible later SDK improvements are pre-render authored-image opt-out and a native copy outcome for all fences. No SDK work or separate issue is part of this acceptance. Context7 returned a quota error; exact installed source and package declarations supply the contract evidence instead.

**Handoff to 09.** Extend the ordered `StepBody` block loop under `ReadyStep` in `step-material.tsx` with the shown step identity and exact blocks from `step.view`. Keep its existing text renderer and block-local credit. Navigation rules, stream, shared Markdown and wire are unchanged. The SDK guard may alter an example containing `![`, and native failure can leave the copy control unchanged; these are accepted limitations, not implemented fixes. The correction worktree keeps separate red, green and gate logs under `.local/task-runs/dsh-learn-roadmap-08/`.

- 2026-12-27 — Resolved within the owner-approved scope after both Standards and Spec rechecks closed all findings. Corrected code `55908d7ecda77e58bc4fb8e994edf8f24bbe50a8` passed the full and package gates. No installed preview, browser geometry, universal failure feedback or exact copy of affected Markdown is claimed. The [group outcome](../map.md#group-5-outcome) links the next integration seam and recorded evidence.

| Final review rule | Code | Test |
| --- | --- | --- |
| NAV-10 and `getStep`: explain that the module is not prepared and that preparation starts in chat. Do not retry the refused read or start preparation. | `FailedStep` uses the existing outline title and program hint, and leaves Back to program as the only material action. | Mounted `explains how to prepare an unprepared module without offering retry`; existing generic and diagnostic refusal tests retain their distinct actions. |
