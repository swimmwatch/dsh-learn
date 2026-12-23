# Independent static closure review — P2 C2

Scope: assigned blocks only, file `cb968b8f-2080-8126-8008-ea3dfbbe35ff`, page `585ce1b5-f426-8075-8008-ea64d1615f4a`, Base Light. Each frame was exported once, serially, after writers joined; all three inline images were inspected. No Penpot mutations, mode or page changes. Static readiness does not close the full-library, token governance, accessibility or other-theme gates.

| Block | Static ready | Frame | Inspected export handle |
| --- | --- | --- | --- |
| choice | Yes | `e24280e9-9035-8039-8008-eaad0429bd64` | `sha256:d2ef8c4794758a8157ea9d1e3eb7cf95899f7df19e44527c102431d25e544256` |
| lesson-text | Yes | `e24280e9-9035-8039-8008-eaad045a527f` | `sha256:6ffe897debab7ec22a97d500b9d1c82ecb014a9454cc3c67c64fc415a734b2f0` |
| code-block | Yes | `e24280e9-9035-8039-8008-eaad04ad1a0b` | `sha256:a92573659d11affa35a0b071a260732242ef9eeb58847bf5c10c9cdd050836fe` |

## Findings and evidence

- **choice:** Inspected actual switch on/off, focus and disabled cells, Learn settings including description/error, checkbox and Learn radio checked/unchecked, focus/disabled, and the single/multiple group illustrations including empty and multiple selection. Labels and repaired single-choice rows are readable; no visible clipping. Hover equals default where source specifies no distinct switch hover. Checkbox native appearance and Learn Radio focus/disabled are qualified illustrations, not invented SDK APIs. Owner's Light radio boundary calculation and source off/disabled contrast warning remain in [the build report](../components/choice-build.md).
- **lesson-text:** Inspected compact, body h1–h6 and emphasis, both list forms, long-text projection, quote, default/hover/focus links, 3-column four-row table, inline composition and attribution. The body spacing appears consistent with the latest settled measurements; table rows are distinct, compact items readable, and focus text and outline clear. Long input projection shows three readable line boxes; direct plugin-data read of `644554f3-9c28-803f-8008-eb2bb1c81293` confirms original unbroken input retained as `source-unbroken-input` and explicit non-runtime projection metadata. The 2px outer stroke is the documented tokenized static mirror of the 0-blur 2px focus shadow; dotted underline is a documented geometry projection, not browser font-metric proof. Existing [build report](../components/lesson-text-build.md) contains source CSS and measured geometry.
- **code-block:** Inspected header/headerless, body/compact inline, copied, unknown language, errors/success, manual long-line, numbers, syntax, hover/focus qualification, streaming partial output, and both bottom wrap-on/off toolbar cards. The bottom cards show both icons and separate focus outlines; the no-wrap right edge is an intentional clipped viewport, not a clipped wrapped example. The prior [exact artwork verification](code-toolbar-source-verification.md) and [toolbar review](independent-batch-code-block.md) establish source path details beyond this whole-gallery preview. No visible static blocker found.

## Source warnings and remaining separate gates

SDK Switch off/disabled and native-checkbox illustrations are faint on white; actual browser-native controls and contrast are not certified. SDK compact tertiary text and source syntax colors have documented contrast concerns; no palette change or WCAG conclusion is made. Inter and JetBrains Mono are preview-host inheritance, not browser metric evidence. Browser CSS wrapping, scrolling, baseline metrics, link underline placement, keyboard/ARIA, clipboard, player and code execution remain unverified. Full token governance, accessibility, other themes and complete library review remain open independently of these three static judgments. No tokens were added or proposed in this read-only review.

Next: coordinating lead incorporates these three static results into the whole-library review and assigns any outstanding separate gates; this report does not authorize screens or assert the complete library is ready.
