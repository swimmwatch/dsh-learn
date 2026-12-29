import { panelPaletteStyles } from './panel-palette-styles.ts'

/** One responsive layout: the same controls stay mounted as the sidebar resizes. */
export const libraryViewStyles = `
${panelPaletteStyles}
.dsh-learn-library {
  --dsh-learn-frame-inset: 16px;
  --dsh-learn-frame-gap: 24px;
  --dsh-learn-course-icon-height: 48px;
  container-name: dsh-learn-pane;
  container-type: inline-size;
}
.dsh-learn-library:has(> .dsh-learn-layout) {
  /* The list can outgrow the scroll pane; the wide rail uses the pane's block size. */
  container-type: size;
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
  gap: 12px;
}
.dsh-learn-nav-top {
  justify-content: space-between;
}
.dsh-learn-nav-title {
  font-weight: 600;
}
.dsh-learn-course-views {
  column-gap: clamp(8px, 8cqi, 24px);
  row-gap: 4px;
}
.dsh-learn-nav-home-icon {
  display: none;
  flex: none;
}
.dsh-learn-view-nav button {
  /* The label determines each course view's width, even when selected. */
  padding-inline: 0;
  font-size: 14px;
  color: var(--dsw-alias-label-secondary);
}
.dsh-learn-nav-top button,
.dsh-learn-view-nav button[aria-current] {
  color: var(--dsh-learn-selection);
}
.dsh-learn-view-nav button[aria-current] .dsh-learn-nav-label {
  text-decoration: underline;
  text-underline-offset: 3px;
}
.dsh-learn-view-header {
  container-type: inline-size;
  margin-block-end: 24px;
}
.dsh-learn-view-header h2, .dsh-learn-view-family {
  margin: 0;
  font-size: 24px;
  font-weight: 700;
  line-height: 1.3;
}
.dsh-learn-view-section {
  display: flex;
  align-items: flex-start;
  column-gap: 6px;
  margin-block-start: 16px;
  color: var(--dsw-alias-label-secondary);
}
.dsh-learn-view-section h2, .dsh-learn-view-section p {
  margin: 0;
  font-size: 14px;
  font-weight: 400;
  line-height: 1.25;
}
.dsh-learn-result-count {
  /* Reserve the same box even without text; an empty flex item has no text baseline. */
  flex: 1;
  min-inline-size: 0;
  min-block-size: 1.25em;
}
.dsh-learn-result-count:not(:empty)::before {
  content: '·';
  margin-inline-end: 6px;
}
[data-dsh-learn-list-unsettled='true'] { min-block-size: 22rem; }
.dsh-learn-view-content [role='alert'] { background: var(--dsh-learn-status); }
.dsh-learn-list-failure {
  display: grid;
  justify-items: start;
  gap: 16px;
  padding-block-start: 20px;
}
.dsh-learn-view-content .dsh-learn-list-failure > [role='alert'] {
  display: grid;
  gap: 20px;
  background: transparent;
}
.dsh-learn-list-failure h3 {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  margin: 0;
  font-size: 20px;
  font-weight: 600;
  line-height: 1.6;
  color: var(--dsw-alias-label-primary);
}
.dsh-learn-list-failure h3 > svg {
  flex: none;
  color: var(--dsw-alias-state-error-primary);
}
.dsh-learn-list-failure p { margin: 0; font-size: 16px; line-height: 1.6; }
.dsh-learn-list-failure p + p { font-size: 14px; line-height: 1.25; }
.dsh-learn-search {
  display: flex;
  align-items: stretch;
  --dsh-learn-search-control-height: 42px;
  gap: 12px;
  margin-block-start: 24px;
}
.dsh-learn-search .dsh-learn-search-submit,
.dsh-learn-search .dsh-learn-search-input {
  box-sizing: border-box;
  height: auto;
  min-block-size: var(--dsh-learn-search-control-height);
}
.dsh-learn-library .dsh-learn-search-input {
  flex: 1;
  min-inline-size: 0;
  border: 1px solid var(--dsh-learn-input-edge);
}
.dsh-learn-search .dsh-learn-search-submit {
  min-inline-size: min(100%, 100px);
  box-shadow: inset 0 0 0 var(--dsh-hairline-width, 0.5px) var(--dsh-button-outline-color, var(--dsw-alias-border-l3));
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
/* The rail and the wide heading follow the whole pane, not the narrower search container. */
@container dsh-learn-pane (min-width: 65rem) {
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
  .dsh-learn-view-family {
    margin-block-start: 32px;
    font-size: 32px;
  }
  .dsh-learn-view-section { margin-block-start: 20px; }
  .dsh-learn-view-section + .dsh-learn-search { margin-block-start: 32px; }
  .dsh-learn-view-nav {
    --dsh-learn-nav-icon-gap: 12px;
    box-sizing: border-box;
    block-size: 100cqb;
    /* Include the frame's bottom inset without making a short list scroll. */
    margin-block-end: calc(0px - var(--dsh-learn-frame-block-inset));
    padding: var(--dsh-learn-frame-inset);
    background: var(--dsh-learn-rail);
  }
  .dsh-learn-nav-top, .dsh-learn-course-views { flex-direction: column; align-items: flex-start; }
  .dsh-learn-nav-title, .dsh-learn-nav-top button { gap: var(--dsh-learn-nav-icon-gap); }
  .dsh-learn-nav-top button { order: -1; }
  .dsh-learn-nav-home-icon { display: block; }
  .dsh-learn-course-views {
    margin-block-start: 4px;
    row-gap: 8px;
    padding-inline-start: calc(16px + var(--dsh-learn-nav-icon-gap));
  }
}
`
