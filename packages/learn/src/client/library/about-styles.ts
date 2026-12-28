/** One About layout follows the pane, without replacing navigation or content on resize. */
export const aboutStyles = `
.dsh-learn-about {
  display: grid;
  grid-template-areas: 'back' 'header' 'navigation' 'summary' 'body';
  grid-template-columns: minmax(0, 1fr);
  align-content: start;
  min-block-size: 100%;
  box-sizing: border-box;
  font-size: 16px;
  line-height: 1.6;
  overflow-wrap: anywhere;
}
.dsh-learn-about :is(.dsh-learn-about-back, .dsh-learn-about-nav > button, .dsh-learn-about-outline) {
  min-block-size: 42px;
  height: auto;
  white-space: normal;
}
.dsh-learn-about-back { grid-area: back; justify-self: start; }
.dsh-learn-about-header { grid-area: header; }
.dsh-learn-about-header p { margin: 16px 0 0; }
.dsh-learn-about-title { display: flex; align-items: start; gap: 12px; }
.dsh-learn-about-title h2 { margin: 0; min-inline-size: 0; font-size: 24px; line-height: 1.3; font-weight: 600; }
.dsh-learn-about-nav {
  grid-area: navigation;
  display: grid;
  grid-auto-columns: minmax(0, 1fr);
  grid-auto-flow: column;
  gap: 12px;
  font-size: 14px;
}
.dsh-learn-about-nav [aria-current='page'] {
  display: grid;
  place-items: center;
  min-block-size: 42px;
  border-radius: var(--dsw-radius-md);
  background: color-mix(in srgb, var(--dsh-learn-selection) 16%, transparent);
  color: var(--dsh-learn-selection);
  font-weight: 600;
  text-decoration: underline var(--dsh-learn-selection) 2px;
  text-underline-offset: 3px;
}
.dsh-learn-about-summary-slot { grid-area: summary; align-self: start; min-block-size: 15rem; }
.dsh-learn-about [data-dsh-learn-about-summary] {
  padding: 16px;
  background: color-mix(in srgb, var(--dsw-alias-label-primary) 4%, var(--dsh-learn-summary));
}
.dsh-learn-about-summary-action { inline-size: 100%; margin-block-start: 16px; }
.dsh-learn-about-outline {
  --dsh-button-outline-color: var(--dsw-alias-border-l2);
}
/* Inset outline strokes stay still; supply the active fill used by the native ghost action. */
.dsh-learn-about .dsh-learn-about-outline:active:not(:disabled, [aria-disabled='true']) {
  background: var(--dsw-alias-interactive-bg-active);
}
.dsh-learn-about-body { grid-area: body; min-inline-size: 0; min-block-size: 22rem; }
.dsh-learn-about-body :is([data-dsh-learn-about-details] > section, [role='alert']) > h3 {
  margin: 0 0 16px;
  font-size: 20px;
  font-weight: 600;
}
.dsh-learn-about-read:not(:empty) { margin-block-end: 24px; }
.dsh-learn-about [data-dsh-learn-about-details] + .dsh-learn-about-read:not(:empty) { margin-block-start: 24px; }
.dsh-learn-about-read [role='alert'] h3 { display: flex; align-items: start; gap: 12px; }
.dsh-learn-about-read [role='alert'] h3 > [aria-hidden='true'] { flex: none; margin-block-start: 0.4em; }
.dsh-learn-about-read [role='alert'] p { margin: 0 0 16px; }
/* Retry keeps focus during the read; the native button only styles the disabled attribute. */
.dsh-learn-about .dsh-learn-about-read button[aria-disabled='true'] {
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  cursor: not-allowed;
}
.dsh-learn-about [data-dsh-learn-about-details] > :first-child { margin-block-start: 0; }
.dsh-learn-about [data-dsh-learn-about-details] > * { margin-block: 28px 0; }
.dsh-learn-about [data-dsh-learn-about-details] > section > ol { margin: 0; padding-inline-start: 1.25em; }
.dsh-learn-about [data-dsh-learn-about-details] > section > ol > li + li { margin-block-start: 12px; }
.dsh-learn-about-unprepared { color: var(--dsw-alias-label-secondary); }
.dsh-learn-about-detailed { inline-size: min(100%, 280px); margin-block-start: 24px; }

/* A rail, a comfortable measure of prose, and the summary need room side by side. */
@container (min-width: 65rem) {
  .dsh-learn-about {
    position: relative;
    grid-template-areas: 'back . header header header' 'navigation . body . summary';
    grid-template-columns: var(--dsh-learn-frame-lead-tracks) minmax(0, 1fr)
      var(--dsh-learn-frame-gap) minmax(14rem, 19rem);
    grid-template-rows: auto minmax(min-content, 1fr);
  }
  .dsh-learn-about::before {
    content: '';
    grid-area: 1 / 1 / -1 / 2;
    background: var(--dsh-learn-rail);
  }
  .dsh-learn-about-back, .dsh-learn-about-nav { z-index: 1; margin-inline: var(--dsh-learn-frame-inset); }
  .dsh-learn-about-back {
    align-self: end;
    /* Leave room for the rail icon when the header has no short description. */
    margin-block-start: calc(var(--dsh-learn-frame-inset) + var(--dsh-learn-course-icon-height) + 8px);
  }
  .dsh-learn-about-nav { grid-auto-flow: row; align-self: start; }
  .dsh-learn-about-title > .dsh-learn-course-icon {
    position: absolute;
    inset-block-start: var(--dsh-learn-frame-inset);
    inset-inline-start: var(--dsh-learn-frame-inset);
  }
  .dsh-learn-about-title h2 { font-size: 32px; }
}
`
