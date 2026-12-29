export const lessonStyles = `
.dsh-learn-reading {
  --dsh-learn-outline-width: 240px;
  display: flex;
  flex-direction: column;
  min-block-size: 100%;
  overflow-wrap: anywhere;
}
.dsh-learn-reading-bar {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  reading-flow: grid-rows;
  align-items: start;
  gap: 6px 8px;
  padding: 6px 16px 10px;
  background: var(--dsh-learn-strip);
}
.dsh-learn-reading .dsh-learn-outline-menu { justify-self: start; inline-size: 36px; padding: 0; }
.dsh-learn-reading .dsh-learn-reading-return { justify-self: end; padding-inline: 8px; }
.dsh-learn-marker-row { grid-column: 1 / -1; }
.dsh-learn-markers { display: flex; flex-wrap: wrap; gap: 4px; }
.dsh-learn-markers button {
  position: relative;
  inline-size: clamp(32px, 13cqi, 40px);
  block-size: 40px;
  padding: 0;
  border-radius: var(--dsw-radius-sm);
  transition: none;
}
.dsh-learn-markers button:focus-visible { z-index: 1; }
.dsh-learn-markers button[aria-current='step']::after {
  content: '';
  position: absolute;
  inset-block-end: 0;
  inset-inline: 0;
  inline-size: 0;
  margin-inline: auto;
  border-inline: 8px solid transparent;
  border-block-end: 7px solid currentColor;
  pointer-events: none;
}
.dsh-learn-reading-bar :is(.dsh-learn-outline-menu[aria-expanded='false'], .dsh-learn-markers button:not([aria-current])):not(:disabled) {
  background: color-mix(in srgb, var(--dsw-alias-label-primary) var(--dsh-learn-strip-control-tint, 12%), var(--dsh-learn-strip));
  color: var(--dsw-alias-label-primary);
}
@media (hover: hover) {
  .dsh-learn-reading-bar :is(.dsh-learn-outline-menu, .dsh-learn-markers button):hover {
    --dsh-learn-strip-control-tint: 22%;
  }
}
.dsh-learn-reading-bar :is(.dsh-learn-outline-menu, .dsh-learn-markers button):active {
  --dsh-learn-strip-control-tint: 34%;
}
.dsh-learn-reading :is(.dsh-learn-outline-menu[aria-expanded='true'], button[aria-current]) {
  background: var(--dsh-learn-selection);
  color: var(--dsh-learn-selection-ink);
}
@media (hover: hover) {
  .dsh-learn-reading :is(.dsh-learn-outline-menu[aria-expanded='true'], button[aria-current]):hover:not(:disabled) {
    background: var(--dsh-learn-selection-hover);
  }
}
.dsh-learn-reading :is(.dsh-learn-outline-menu[aria-expanded='true'], button[aria-current]):active:not(:disabled) {
  background: var(--dsh-learn-selection-pressed);
}
.dsh-learn-reading > [role='alert'] { margin: 0; padding: 8px 16px; background: var(--dsh-learn-status); }
.dsh-learn-reading-layout { display: flex; flex: 1; flex-direction: column; }
.dsh-learn-reading[data-beside] .dsh-learn-reading-layout {
  display: grid;
  grid-template-columns: var(--dsh-learn-outline-width) minmax(0, 1fr);
}
.dsh-learn-reading[data-beside] .dsh-learn-lesson-pane { grid-area: 1 / 2; }
.dsh-learn-reading[data-beside] .dsh-learn-outline-pane { grid-area: 1 / 1; }
.dsh-learn-lesson-summary {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, max-content));
  align-items: baseline;
  gap: 10px 24px;
  padding: 12px 16px 14px;
  border-block-end: 1px solid var(--dsw-alias-border-l3);
  background: var(--dsh-learn-summary);
  font-size: 14px;
  color: var(--dsw-alias-label-secondary);
}
.dsh-learn-lesson-summary h2 { grid-column: 1 / -1; margin: 0; font-size: 16px; font-weight: 400; color: var(--dsw-alias-label-primary); }
/* Leave room for the wide outline offset, marker buttons and the labelled return action. */
@container (inline-size >= 768px) {
  .dsh-learn-reading-bar {
    grid-template-columns: calc(var(--dsh-learn-outline-width) + 40px) minmax(0, 1fr) auto;
  }
  .dsh-learn-reading-return { grid-area: 1 / 3; }
  .dsh-learn-marker-row { grid-area: 1 / 2; }
  .dsh-learn-lesson-summary { display: flex; flex-wrap: wrap; gap: 6px 16px; padding: 16px clamp(16px, 5cqi, 80px); }
  .dsh-learn-reading:not([data-beside]) .dsh-learn-lesson-summary {
    /* Start the full-width strip at the same edge as the centered material's contents. */
    padding-inline: max(var(--dsh-learn-reading-gutter), (100% - var(--dsh-learn-reading-column-width)) / 2);
  }
}
.dsh-learn-lesson-pane {
  --dsh-learn-reading-column-width: 64rem;
  --dsh-learn-reading-gutter: 16px;
  min-inline-size: 0;
  background: var(--dsh-learn-material);
}
.dsh-learn-step-material {
  /* Keep the same column and insets in the material pane as the read state changes. */
  box-sizing: border-box;
  max-inline-size: calc(var(--dsh-learn-reading-column-width) + 2 * var(--dsh-learn-reading-gutter));
  margin-inline: auto;
  padding: clamp(16px, 3cqi, 48px) var(--dsh-learn-reading-gutter) 32px;
}
.dsh-learn-step-material[data-unsettled] { min-block-size: 22rem; }
.dsh-learn-step-failure h3 {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  margin: 0;
  font-size: 20px;
  font-weight: 600;
  line-height: 1.55;
}
.dsh-learn-step-failure h3 svg {
  flex: none;
  margin-block-start: 4px;
  color: var(--dsw-alias-state-error-primary);
}
.dsh-learn-step-failure p { margin: 20px 0 24px; font-size: 16px; line-height: 1.6; }
.dsh-learn-step-recovery { display: flex; flex-wrap: wrap; gap: 8px; }
.dsh-learn-step-freshness p { margin: 0; }
.dsh-learn-step-freshness p:not(:empty) { margin-block: 20px 8px; }
.dsh-learn-step-blocks {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 16px;
  margin-block-end: 20px;
}
.dsh-learn-step-blocks .dsh-learn-safe-markdown > div {
  font-size: calc(16px + var(--dsh-content-font-delta, 0px));
  line-height: 1.6;
}
/* Leave wide list children room. Loose prose has paragraphs; compact prose shares its item when
   it sits alongside a fence, so only the prose-only items can have their own measure. */
.dsh-learn-step-blocks .dsh-learn-safe-markdown :where(
  p, h1, h2, h3, h4, h5, h6, :is(ul, ol, blockquote):not(:has(pre, table)),
  :is(ul, ol):has(pre, table) > li:not(:has(pre, table))
) {
  max-inline-size: 88ch;
}
/* No subtitle role is stored: the first block's opening heading and adjacent next-level heading
   follow the title/subtitle layout by position alone. Other headings keep their native styling. */
.dsh-learn-step-blocks > :first-child > .dsh-learn-safe-markdown > div > :is(h1, h2):first-child {
  max-inline-size: none;
  text-align: center;
  font-size: calc(clamp(24px, 2.25cqi, 32px) + var(--dsh-content-font-delta, 0px));
  font-weight: 700;
  line-height: 1.3;
}
.dsh-learn-step-blocks > :first-child > .dsh-learn-safe-markdown > div > :is(h1:first-child + h2, h2:first-child + h3) {
  max-inline-size: none;
  margin-block-start: 24px;
  text-align: center;
  font-size: calc(18px + var(--dsh-content-font-delta, 0px));
  font-weight: 700;
  line-height: 1.4;
}
.dsh-learn-step-blocks .dsh-learn-safe-markdown pre {
  /* Keep the native code scrollport, but preserve columns instead of wrapping. */
  padding-block-start: 8px;
  font-size: calc(14px + var(--dsh-content-font-delta, 0px));
  line-height: 1.4;
  white-space: pre;
  word-break: normal;
  overflow-wrap: normal;
}
.dsh-learn-step-sources {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 12px;
  margin: 8px 0 0;
  padding: 0;
  list-style: none;
  font-size: 14px;
}
.dsh-learn-step-sources li { min-inline-size: 0; }
.dsh-learn-step-image {
  margin: 0;
  padding: 12px;
  border-radius: var(--dsw-radius-sm);
  max-inline-size: 70ch;
  overflow-wrap: anywhere;
}
.dsh-learn-step-image img:not([hidden]) {
  display: block;
  max-inline-size: 100%;
  block-size: auto;
}
.dsh-learn-step-image figcaption { color: var(--dsw-alias-label-secondary); font-size: 14px; }
.dsh-learn-step-image p { margin: 8px 0 0; }
.dsh-learn-step-image:focus-visible { outline: var(--dsw-focus-ring-width) solid var(--dsh-learn-keyboard-ring); outline-offset: 2px; }
.dsh-learn-source-dialog[role="dialog"] { max-block-size: 100%; }
.dsh-learn-source-content { overflow: auto; overflow-wrap: anywhere; }
.dsh-learn-source-content a {
  color: var(--dsw-alias-label-primary);
  text-decoration-line: underline;
}
.dsh-learn-source-content a:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }
.dsh-learn-source-excerpt { white-space: pre-wrap; }
.dsh-learn-step-credit, .dsh-learn-step-theory, .dsh-learn-step-skip {
  margin: 0;
  color: var(--dsw-alias-label-secondary);
  font-size: 14px;
}
.dsh-learn-step-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: 16px;
  margin-block-start: 32px;
}
.dsh-learn-step-actions:has(.dsh-learn-mark-studied) .dsh-learn-step-next {
  inline-size: min(196px, 100%);
}
.dsh-learn-step-actions:has(.dsh-learn-mark-studied) .dsh-learn-step-next button {
  inline-size: 100%;
  min-block-size: 42px;
}
.dsh-learn-step-actions .dsh-learn-mark-studied {
  inline-size: min(232px, 100%);
  min-block-size: 42px;
}
@container (inline-size < 476px) {
  .dsh-learn-step-actions .dsh-learn-mark-studied { inline-size: 100%; }
  .dsh-learn-step-actions:has(.dsh-learn-mark-studied) { row-gap: 32px; }
}
.dsh-learn-step-actions .dsh-learn-mark-studied:disabled {
  opacity: 1;
  background: color-mix(in srgb, var(--dsh-learn-selection) 28%, var(--dsh-learn-material));
  color: var(--dsw-alias-label-primary);
}
.dsh-learn-step-skip { margin-block-start: 8px; }
.dsh-learn-step-next button, .dsh-learn-step-actions .dsh-learn-mark-studied[data-saving] {
  --dsw-alias-button-primary-fill: var(--dsw-alias-label-primary);
  --dsw-alias-button-primary-hover: color-mix(in srgb, var(--dsw-alias-label-primary) 88%, var(--dsw-alias-bg-base));
  --dsw-alias-label-primary-foreground: var(--dsw-alias-bg-base);
}
.dsh-learn-step-actions .dsh-learn-studied-spinner { --dsw-alias-label-tertiary: currentColor; }
.dsh-learn-studied-saved { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 14px; }
.dsh-learn-studied-saved:not(:empty) { margin-block-start: 16px; }
.dsh-learn-studied-failure { margin-block-start: 16px; }
.dsh-learn-studied-failure h3, .dsh-learn-study-status h2 {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  margin: 0;
  font-size: 20px;
  font-weight: 600;
  line-height: 1.55;
}
.dsh-learn-studied-failure h3 svg, .dsh-learn-study-status h2 svg {
  flex: none;
  margin-block-start: 3px;
  color: var(--dsw-alias-state-error-primary);
}
.dsh-learn-studied-failure p, .dsh-learn-study-status p {
  margin: 16px 0;
  font-size: 16px;
  line-height: 1.6;
}
.dsh-learn-studied-failure button { inline-size: min(188px, 100%); min-block-size: 42px; }
.dsh-learn-study-status[role="dialog"] {
  flex: none;
  inline-size: fit-content;
  max-inline-size: calc(100vi - 32px);
  max-block-size: 100%;
  padding: 0;
  overflow: auto;
}
.dsh-learn-study-status-content {
  box-sizing: border-box;
  inline-size: min(440px, calc(100vi - 32px));
  max-inline-size: calc(100vi - 32px);
  padding: 16px;
}
.dsh-learn-study-status button { inline-size: min(220px, 100%); min-block-size: 44px; }
.dsh-learn-outline-pane { flex: 1; background: var(--dsh-learn-rail); }
/* Continue the strip into the ready outline and the verified beside failure, not the narrow error. */
.dsh-learn-reading[data-beside] .dsh-learn-outline-pane,
.dsh-learn-outline-pane:not(:has(.dsh-learn-outline-failure)) {
  /* Keep the strip hue, with enough range between pane, solid track and solid fill in dark themes. */
  --dsh-learn-outline-surface: color-mix(in srgb, var(--dsh-learn-strip) 76%, var(--dsh-learn-material));
  --dsh-learn-outline-track: color-mix(in oklab, var(--dsw-alias-label-primary) 44%, var(--dsh-learn-outline-surface));
  --dsh-learn-outline-fill: color-mix(in oklab, var(--dsw-alias-label-primary) 93%, var(--dsw-alias-state-business-primary));
  background: var(--dsh-learn-outline-surface);
}
.dsh-learn-outline { padding: 16px 12px 16px 14px; font-size: 14px; }
.dsh-learn-outline-heading { display: flex; align-items: center; justify-content: space-between; gap: 6px; }
.dsh-learn-outline-heading strong { font-size: 16px; }
.dsh-learn-outline-heading h2 { margin: 0; font-size: 16px; font-weight: 700; }
.dsh-learn-outline-heading h2 + * { flex: none; }
.dsh-learn-outline-progress-copy { margin: 8px 0 4px; }
.dsh-learn-outline-progress { display: flex; gap: 4px; max-inline-size: 212px; }
.dsh-learn-outline-progress > span, .dsh-learn-module-progress {
  display: block;
  box-sizing: border-box;
  background: var(--dsh-learn-outline-track, var(--dsh-learn-progress-track));
}
.dsh-learn-outline-progress > span {
  flex-basis: 0;
  min-inline-size: 2px;
  block-size: 4px;
  border-radius: 2px;
  overflow: hidden;
}
.dsh-learn-outline-progress > span > span, .dsh-learn-module-progress > span {
  display: block;
  block-size: 100%;
  background: var(--dsh-learn-outline-fill, var(--dsh-learn-progress-fill));
}
.dsh-learn-outline-modules, .dsh-learn-outline-lessons { margin: 0; padding: 0; list-style: none; }
.dsh-learn-outline-modules { margin-block-start: 16px; }
.dsh-learn-outline-module { position: relative; margin-block-end: 4px; padding-block-end: 4px; }
.dsh-learn-module-progress { position: absolute; inset-block: 0; inset-inline-start: -14px; inline-size: 4px; }
.dsh-learn-outline .dsh-learn-module-toggle {
  block-size: auto;
  min-block-size: 36px;
  padding-block: 4px;
  color: var(--dsw-alias-label-primary);
}
/* Put the chevron after the text so even a wrapped module starts outside its nested lessons. */
.dsh-learn-outline .dsh-learn-module-chevron {
  order: 1;
  margin-inline: auto 0;
  padding-inline-start: 4px;
  box-sizing: content-box;
}
.dsh-learn-outline .dsh-learn-module-chevron:empty { display: none; }
.dsh-learn-outline :is(.dsh-learn-module-toggle, .dsh-learn-outline-lesson):focus-visible {
  z-index: 1;
  outline: var(--dsw-focus-ring-width) solid var(--dsh-learn-keyboard-ring);
  outline-offset: 0;
}
.dsh-learn-outline:focus-visible {
  outline: var(--dsw-focus-ring-width) solid var(--dsh-learn-keyboard-ring);
  outline-offset: -2px;
}
@media (hover: hover) {
  .dsh-learn-outline :is(.dsh-learn-module-toggle[data-expandable], .dsh-learn-outline-lesson:not([aria-current]):not(:disabled)):hover {
    background: color-mix(in srgb, var(--dsw-alias-label-primary) 10%, var(--dsh-learn-outline-surface));
  }
}
.dsh-learn-outline :is(.dsh-learn-module-toggle[data-expandable], .dsh-learn-outline-lesson:not([aria-current]):not(:disabled)):active {
  background: color-mix(in srgb, var(--dsw-alias-label-primary) 20%, var(--dsh-learn-outline-surface));
}
.dsh-learn-outline .dsh-learn-module-title { flex: 0 1 auto; min-inline-size: 0; font-size: 14px; font-weight: 600; line-height: 1.5; }
.dsh-learn-outline .dsh-learn-module-layout { flex-wrap: wrap; }
.dsh-learn-outline .dsh-learn-outline-lesson {
  position: relative;
  justify-content: start;
  inline-size: 100%;
  block-size: auto;
  min-block-size: 36px;
  padding: 6px 18px 6px 14px;
  text-align: start;
  white-space: normal;
  border-radius: 0;
}
.dsh-learn-outline-lesson[aria-current]::after {
  content: '';
  position: absolute;
  inset-inline-end: 0;
  inset-block-start: 50%;
  transform: translateY(-50%);
  border-block: 9px solid transparent;
  border-inline-end: 9px solid currentColor;
}
.dsh-learn-outline-caption { margin: 16px 0; }
.dsh-learn-outline-failure { margin-block-start: 28px; }
.dsh-learn-outline-failure h3 { margin: 0; font-size: 20px; font-weight: 600; }
.dsh-learn-outline-failure p { margin: 16px 0; line-height: 1.6; }
.dsh-learn-reading:not([data-beside]) .dsh-learn-outline-failure h3 {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  line-height: 1.55;
}
.dsh-learn-reading:not([data-beside]) .dsh-learn-outline-failure h3 svg {
  flex: none;
  margin-block-start: 4px;
  color: var(--dsw-alias-state-error-primary);
}
.dsh-learn-reading:not([data-beside]) .dsh-learn-outline-failure p {
  margin: 20px 0 24px;
  font-size: 16px;
}
.dsh-learn-reading:not([data-beside]) .dsh-learn-outline-failure button {
  min-inline-size: min(100%, 13.75rem);
  min-block-size: 40px;
}
.dsh-learn-reading[data-beside] .dsh-learn-outline-failure h3 {
  display: flex;
  align-items: baseline;
  gap: 12px;
  line-height: 1.55;
}
.dsh-learn-reading[data-beside] .dsh-learn-outline-failure button { inline-size: 100%; }
`
