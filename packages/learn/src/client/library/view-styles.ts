import { panelPaletteStyles } from './panel-palette-styles.ts'

/** One responsive layout: the same controls stay mounted as the sidebar resizes. */
export const libraryViewStyles = `
${panelPaletteStyles}
.dsh-learn-library {
  --dsh-learn-frame-inset: 16px;
  --dsh-learn-frame-gap: 24px;
  --dsh-learn-course-icon-height: 48px;
  container-type: inline-size;
}
.dsh-learn-layout, .dsh-learn-about, .dsh-learn-program {
  gap: var(--dsh-learn-frame-gap);
  padding: var(--dsh-learn-frame-inset);
}
.dsh-learn-course-icon {
  display: grid;
  flex: none;
  place-items: center;
  width: 40px;
  height: var(--dsh-learn-course-icon-height);
  background: var(--dsw-alias-bg-module-platform);
  color: var(--dsw-alias-label-primary);
}
.dsh-learn-course-icon :is(svg, img) {
  width: 16px;
  height: 16px;
  object-fit: contain;
}
.dsh-learn-library:focus-visible,
.dsh-learn-library :is(button, a, h2, .dsh-learn-program-note):focus-visible,
.dsh-learn-library .dsh-learn-search-input:has(input:focus-visible) {
  outline: var(--dsw-focus-ring-width) solid var(--dsh-learn-keyboard-ring);
  outline-offset: 2px;
}
.dsh-learn-library:focus-visible {
  outline-offset: -2px;
}
.dsh-learn-layout {
  display: grid;
  align-items: start;
}
.dsh-learn-view-content {
  min-inline-size: 0;
}
.dsh-learn-nav-top, .dsh-learn-course-views, .dsh-learn-nav-title {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}
.dsh-learn-nav-top {
  justify-content: space-between;
}
.dsh-learn-nav-title {
  font-weight: 600;
}
.dsh-learn-view-nav button {
  font-size: 14px;
  color: var(--dsw-alias-label-secondary);
}
.dsh-learn-view-nav button[aria-current] {
  color: var(--dsw-alias-label-primary);
  text-decoration: underline var(--dsh-learn-selection);
  text-underline-offset: 3px;
}
.dsh-learn-view-header {
  container-type: inline-size;
  margin-block-end: 24px;
}
.dsh-learn-view-header h2 {
  margin: 0;
  font-size: 24px;
  line-height: 1.3;
}
.dsh-learn-view-header p {
  margin: 12px 0 0;
  color: var(--dsw-alias-label-secondary);
  font-size: 14px;
}
.dsh-learn-result-count {
  /* The empty count still occupies one line on first load and after refusal. */
  min-block-size: 1.25em;
  line-height: 1.25;
}
[data-dsh-learn-list-unsettled='true'] { min-block-size: 22rem; }
.dsh-learn-view-content [role='alert'] { background: var(--dsh-learn-status); }
.dsh-learn-search {
  display: flex;
  align-items: stretch;
  gap: 12px;
  margin-block-start: 24px;
}
.dsh-learn-library .dsh-learn-search-input {
  flex: 1;
  min-inline-size: 0;
  height: auto;
  min-block-size: 36px;
  border: 1px solid var(--dsh-learn-input-edge);
}
.dsh-learn-library .dsh-learn-search-input input::placeholder {
  color: var(--dsw-alias-label-secondary);
  opacity: 1;
}
.dsh-learn-pager {
  padding-block-start: 8px;
  margin-block-end: 24px;
}
.dsh-learn-pager p {
  margin: 0;
  color: var(--dsw-alias-label-secondary);
  font-size: 14px;
}
.dsh-learn-page-buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-block-start: 8px;
}
.dsh-learn-page-buttons button {
  min-inline-size: 44px;
  block-size: 36px;
}
.dsh-learn-page-buttons button[aria-current] {
  opacity: 1;
  cursor: default;
}
@container (max-width: 22rem) {
  .dsh-learn-search { flex-direction: column; }
}
@container (min-width: 65rem) {
  /* First tracks are the menu rail and its gutter, independent of the content's own columns. */
  .dsh-learn-layout, .dsh-learn-about, .dsh-learn-program {
    --dsh-learn-frame-lead-tracks: minmax(12rem, 22cqi) clamp(48px, 6.25cqi, 96px);
    --dsh-learn-frame-block-inset: 32px;
    column-gap: 0;
    padding-block: 0 var(--dsh-learn-frame-block-inset);
    padding-inline: 0 clamp(24px, 6.75cqi, 96px);
  }
  .dsh-learn-layout, .dsh-learn-program {
    grid-template-columns: var(--dsh-learn-frame-lead-tracks) minmax(0, 1fr);
    grid-template-areas: 'rail . main';
  }
  .dsh-learn-view-nav, .dsh-learn-program-summary { grid-area: rail; }
  .dsh-learn-view-content, .dsh-learn-program-main { grid-area: main; }
  .dsh-learn-view-content, .dsh-learn-about-header, .dsh-learn-program-main {
    padding-block-start: var(--dsh-learn-frame-block-inset);
  }
  .dsh-learn-view-nav { padding: var(--dsh-learn-frame-inset); background: var(--dsh-learn-rail); }
  .dsh-learn-nav-top, .dsh-learn-course-views { flex-direction: column; align-items: flex-start; }
  .dsh-learn-nav-top button { order: -1; }
}
`
