# 08: Show safe text in the lesson frame

**What to build:** Read formatted theory and copy code, follow Next, and recover from loading or a failed step without losing the existing lesson controls.

**Blocked by:** 07 and the [merged Task 06 UI gate](../map.md#groups-and-blocking-edges).

**Status:** ready-for-agent

## Inputs and boundaries

- [Spec stories 3–8](../spec.md#L19-L24), [12](../spec.md#L28), [19–28](../spec.md#L35-L44), [32](../spec.md#L48) and [D5–D7](../spec.md#L56-L58); [STEP display rules](../../../docs/business-logic/lesson-steps.md#L24-L39), [loading/freshness](../../../docs/business-logic/lesson-steps.md#L48-L65), [NAV-46](../../../docs/business-logic/library-and-navigation.md#L296) and [NAV-30/31](../../../docs/business-logic/library-and-navigation.md#L315-L324).
- [Design package and read order](../../design-remaining-2084/coding-agent-current/README.md#L5-L13), [semantic colors](../../../DESIGN.md#L202-L215), [font role](../../../DESIGN.md#L239-L243), [Primary button](../../../DESIGN.md#L300-L302), [C-04/C-14](../../../DESIGN.md#L323-L329), [loading handoff](../../design-workflow-2026-11-12/final-handoff.md#L248-L255) and [focus, widths and contrast](../../design-workflow-2026-11-12/final-handoff.md#L264-L270). [Current frame connection](../../../packages/learn/src/client/panel.tsx#L104-L126), [lesson material area](../../../packages/learn/src/client/reading/lesson-frame.tsx#L217-L243), [locale](../../../packages/learn/src/client/locale.ts#L1-L32) and [mounted test seam](../../../tests/client/mounted-panel.ts#L134-L150).
- Read the actual merged 06 renderer and test evidence before starting. Use its one safe path and the existing native Markdown/CodeBlock/clipboard/controls. Untagged fences and clipboard failure must satisfy the approved behavior; if unsupported through the agreed seam, ask Dot before a dependent edit, never fork the renderer. 07 provides the route/intents; 09 supplies source details and structured image UI without replacing this text body.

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

Edit `packages/learn/src/client/panel.tsx`, `packages/learn/src/client/reading/lesson-frame.tsx`, `packages/learn/src/client/reading/lesson-copy.ts`; add `packages/learn/src/client/reading/step-material.tsx` and `tests/client/step-material.test.tsx`; use `packages/learn/src/client/reading/lesson-styles.ts` for layout if needed. No window/stream or 06 renderer changes. Estimate: ~27–35 KB input, ~7 code references, ~300–350 changed lines across up to 6 files.

## Acceptance criteria

- [ ] Mounted ready text renders the supported formatting with local code/table overflow and limited wide prose. Raw HTML is inert but visible, interactive links are HTTP(S) only and open outside the panel, and no Markdown-authored image implicitly loads.
- [ ] Known code highlights; unnamed/unknown code is plain, read-only and non-executing. The ordinary native clipboard copies the example, announces «Скопировано» only on success and provides accessible failure feedback. Mark the contributing block «Из знаний модели» and the step «Теория · 0 баллов».
- [ ] Keep header, markers and outline. Pending shows one material skeleton; step error retries the same target, offers navigation away and hides content-dependent actions. An outline-only failure leaves the material visible. Freshness/removal use a notice; replacement is explicit.
- [ ] On a current readable step, neutral Primary «Следующий шаг» is 32 px below material and forwards the correct intent with skip explanation; no future controls or writes. Through `apply(ctx)`, verify focus/names, loaded/pending/error behavior, safe render and copy feedback at the existing component seam.
