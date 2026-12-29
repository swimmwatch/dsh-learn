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
.dsh-learn-about-rail { display: contents; }
.dsh-learn-about-identity, .dsh-learn-about-rail-tone { display: none; }
.dsh-learn-about .dsh-learn-about-back-arrow { display: none; }
.dsh-learn-about .dsh-learn-about-back {
  grid-area: back;
  justify-self: start;
  color: var(--dsw-alias-label-secondary);
}
.dsh-learn-about-header { grid-area: header; }
.dsh-learn-about-header p { margin: 16px 0 0; }
.dsh-learn-about-header h2 { margin: 0; min-inline-size: 0; font-size: 24px; line-height: 1.3; font-weight: 600; }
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
  background: var(--dsh-learn-summary);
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
.dsh-learn-about-body :is([data-dsh-learn-about-details] > section, .dsh-learn-about-alert) > h3 {
  margin: 0 0 16px;
  font-size: 20px;
  font-weight: 600;
}
.dsh-learn-about-read:not(:empty) { margin-block-end: 24px; }
.dsh-learn-about [data-dsh-learn-about-details] + .dsh-learn-about-read:not(:empty) { margin-block-start: 24px; }
.dsh-learn-about-read-slot { display: flow-root; position: relative; }
.dsh-learn-about-alert h3 { display: flex; align-items: start; gap: 12px; }
.dsh-learn-about-alert h3 > svg {
  flex: none;
  margin-block-start: 0.4em;
  color: var(--dsw-alias-state-error-primary);
}
.dsh-learn-about-alert p { margin: 0 0 16px; }
/* Let the wrapped alert, not the skeleton, continue to place the focused Retry button. */
.dsh-learn-about-alert[aria-hidden='true'] { visibility: hidden; }
.dsh-learn-about-retry-wait { position: absolute; inset: 0; }
/* A single group fits the retry slot even when the widest alert only takes two lines. */
.dsh-learn-about-retry-wait .dsh-learn-skeleton-bars { padding-block: 8px; }
.dsh-learn-about-retry-wait .dsh-learn-skeleton-bars > div { gap: 6px; }
.dsh-learn-about-retry-wait .dsh-learn-skeleton-bars > div + div { display: none; }
.dsh-learn-about-retry-wait .dsh-learn-skeleton-bars span { block-size: 10px; }
/* Retry keeps focus during the read; the native button only styles the disabled attribute. */
.dsh-learn-about .dsh-learn-about-read button[aria-disabled='true'] {
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  cursor: not-allowed;
}
.dsh-learn-about [data-dsh-learn-about-details] > :first-child { margin-block-start: 0; }
.dsh-learn-about [data-dsh-learn-about-details] > * { margin-block: 28px 0; }
/* About prose follows the introduction, not the assistant Markdown text scale. */
.dsh-learn-about [data-dsh-learn-about-details] .dsh-learn-safe-markdown > div { font: inherit; }
.dsh-learn-about [data-dsh-learn-about-details] .dsh-learn-safe-markdown > div > :is(ul, ol) > li + li {
  margin-block-start: 12px;
}
.dsh-learn-about [data-dsh-learn-about-details] > section > ol { margin: 0; padding-inline-start: 1.25em; }
.dsh-learn-about [data-dsh-learn-about-details] > section > ol > li + li { margin-block-start: 12px; }
.dsh-learn-about-unprepared { color: var(--dsw-alias-label-secondary); }
.dsh-learn-about-detailed { inline-size: min(100%, 280px); margin-block-start: 24px; }

/* A rail, a comfortable measure of prose, and the summary need room side by side. */
@container (min-width: 65rem) {
  .dsh-learn-about {
    position: relative;
    isolation: isolate;
    anchor-scope: all;
    grid-template-areas: 'rail . header header header' 'rail . body . summary';
    grid-template-columns: var(--dsh-learn-frame-lead-tracks) minmax(0, 1fr)
      var(--dsh-learn-frame-gap) minmax(14rem, 19rem);
    grid-template-rows: auto minmax(min-content, 1fr);
  }
  .dsh-learn-about-rail {
    grid-area: rail;
    anchor-name: --dsh-learn-about-rail;
    /* Keep the title and Back in one foreground layer above the separate rail tone. */
    z-index: 0;
    display: grid;
    grid-template-areas: 'identity' 'back';
    align-content: start;
    align-self: start;
    gap: var(--dsh-learn-frame-gap);
    min-inline-size: 0;
    min-block-size: min(80vh, 52rem);
    padding: var(--dsh-learn-frame-inset);
  }
  .dsh-learn-about-identity {
    grid-area: identity;
    display: grid;
    gap: 8px;
    margin-inline: 20px;
    font-weight: 700;
  }
  .dsh-learn-about-identity > .dsh-learn-course-icon {
    inline-size: 56px;
    block-size: 56px;
    background: var(--dsh-learn-material);
    color: var(--dsw-alias-link);
  }
  .dsh-learn-about-back { margin-inline-start: 6px; anchor-name: --dsh-learn-about-back; }
  .dsh-learn-about .dsh-learn-about-back-chevron { display: none; }
  .dsh-learn-about .dsh-learn-about-back-arrow { display: block; }
  /* The nav follows the title in DOM order, but aligns to the rail's own Back on wide panes. */
  .dsh-learn-about-nav {
    position: absolute;
    anchor-name: --dsh-learn-about-nav;
    grid-area: rail;
    inset-inline: var(--dsh-learn-frame-inset);
    inset-block-start: calc(anchor(--dsh-learn-about-back bottom) + var(--dsh-learn-frame-gap));
    grid-auto-flow: row;
    gap: 8px;
  }
  /* With no confirmed description, paint through the frame padding to the pane edge. */
  .dsh-learn-about:not(:has(> .dsh-learn-about-body > [data-dsh-learn-about-details])) > .dsh-learn-about-rail-tone {
    --dsh-learn-about-rail-end: calc(0px - var(--dsh-learn-frame-block-inset));
  }
  /* The nav may outgrow even a short wide pane; keep its backing in the same paint layer. */
  .dsh-learn-about-rail-tone {
    display: block;
    position: absolute;
    position-anchor: --dsh-learn-about-rail;
    grid-area: rail;
    inset: 0;
    inset-block-end: min(
      var(--dsh-learn-about-rail-end, anchor(bottom)),
      calc(anchor(--dsh-learn-about-nav bottom) - var(--dsh-learn-frame-inset))
    );
    z-index: -1;
    pointer-events: none;
    background: var(--dsh-learn-rail);
  }
  .dsh-learn-about-header h2 { font-size: 32px; }
}
`
