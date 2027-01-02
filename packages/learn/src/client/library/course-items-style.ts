/** Scoped to this renderer and mounted with it; the DSH shell supplies the theme. */
export const courseItemStyles = `
.dsh-learn-course-rows,
.dsh-learn-course-cards {
  gap: 16px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.dsh-learn-course-rows {
  display: grid;
}
.dsh-learn-recent-area {
  /* The separate activity reply must not expand the space above Learning now. */
  --dsh-learn-recent-card-size: 17.5rem;
  --dsh-learn-recent-gap: 16px;
  block-size: calc(2 * var(--dsh-learn-recent-card-size) + var(--dsh-learn-recent-gap));
  margin-block-end: 24px;
}
.dsh-learn-course-cards {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-auto-rows: var(--dsh-learn-recent-card-size);
  gap: var(--dsh-learn-recent-gap);
}
@container (min-width: 22rem) {
  .dsh-learn-recent-area { --dsh-learn-recent-card-size: 14.75rem; }
}
@container (min-width: 65rem) {
  .dsh-learn-recent-area {
    --dsh-learn-recent-card-size: 15.375rem;
    --dsh-learn-recent-gap: 24px;
    block-size: var(--dsh-learn-recent-card-size);
  }
  .dsh-learn-course-cards { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
.dsh-learn-course-card {
  align-content: start;
  overflow: auto;
  background: var(--dsw-alias-card-fill);
  border-radius: 4px;
}
.dsh-learn-course-row,
.dsh-learn-course-card {
  display: grid;
  gap: 12px;
  min-inline-size: 0;
  padding: 16px;
  overflow-wrap: anywhere;
  color: var(--dsw-alias-label-primary);
}
.dsh-learn-course-row {
  border: 1px solid var(--dsw-alias-border-l3);
  border-radius: 8px;
}
.dsh-learn-course-row--full,
.dsh-learn-course-row--compact {
  align-items: start;
  grid-template-columns: auto minmax(0, 1fr);
}
.dsh-learn-course-row--full {
  grid-template-areas: 'cover title' 'details details' 'actions actions';
  row-gap: 24px;
}
.dsh-learn-course-row--compact {
  grid-template-areas: 'cover title' '. details' '. actions';
  row-gap: 4px;
  padding: 8px;
  border: none;
}
:is(.dsh-learn-course-row--full, .dsh-learn-course-row--compact) > .dsh-learn-course-icon { grid-area: cover; }
:is(.dsh-learn-course-row--full, .dsh-learn-course-row--compact) > .dsh-learn-course-title { grid-area: title; }
.dsh-learn-course-actions { grid-area: actions; display: grid; gap: 8px; }
.dsh-learn-course-row--compact .dsh-learn-course-continue {
  justify-self: start;
  color: var(--dsh-learn-selection);
}
.dsh-learn-course-row--compact:has(.dsh-learn-course-continue) {
  grid-template-areas: 'cover title' '. actions' '. details';
}
.dsh-learn-course-row-details {
  grid-area: details;
  display: grid;
  gap: 8px;
  min-inline-size: 0;
}
.dsh-learn-course-row--full > .dsh-learn-course-row-details { margin-inline: 12px; }
.dsh-learn-course-row--full .dsh-learn-course-actions > button {
  justify-self: stretch;
  min-block-size: 42px;
  height: auto;
}
.dsh-learn-course-card .dsh-learn-course-continue { min-block-size: 44px; }
@container (min-width: 22rem) {
  .dsh-learn-course-row--full .dsh-learn-course-actions {
    display: flex;
    flex-wrap: wrap;
  }
  .dsh-learn-course-row--full .dsh-learn-course-about-action {
    min-inline-size: 120px;
  }
  .dsh-learn-course-row--full .dsh-learn-course-continue { min-inline-size: 156px; }
}
@container (min-width: 65rem) {
  .dsh-learn-course-row--full {
    grid-template-columns: auto minmax(0, 1fr) 11rem;
    grid-template-areas: 'cover title actions' 'cover details actions';
    column-gap: 16px;
    row-gap: 16px;
  }
  .dsh-learn-course-row--full > .dsh-learn-course-icon {
    width: 64px;
    height: 80px;
  }
  .dsh-learn-course-row--full > .dsh-learn-course-title { font-size: 18px; }
  .dsh-learn-course-row--full .dsh-learn-course-actions { display: grid; }
  .dsh-learn-course-card .dsh-learn-course-continue { justify-self: start; min-block-size: 36px; }
  .dsh-learn-course-rows:has(> .dsh-learn-course-row--compact) { gap: 8px; }
  .dsh-learn-course-row--compact {
    grid-template-columns: auto auto minmax(0, 1fr);
    grid-template-areas: 'cover title title' 'cover actions details';
    row-gap: 2px;
    padding-block: 4px;
  }
  .dsh-learn-course-row--compact:has(.dsh-learn-course-continue) {
    grid-template-areas: 'cover title title' 'cover actions details';
  }
  .dsh-learn-course-row--compact > .dsh-learn-course-row-details { align-self: center; }
}
.dsh-learn-course-unreadable {
  margin-block-start: 16px;
}
.dsh-learn-course-unreadable > li {
  justify-items: start;
}
.dsh-learn-course-item-heading {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}
.dsh-learn-course-card .dsh-learn-course-item-heading {
  justify-content: space-between;
}
.dsh-learn-course-title {
  margin: 0;
  min-inline-size: 0;
  font-size: 16px;
  line-height: 1.4;
  font-weight: 600;
}
.dsh-learn-course-title > .dsh-learn-course-title-action {
  height: auto;
  min-height: 28px;
  max-inline-size: 100%;
  padding-inline: 0;
  font: inherit;
  color: var(--dsw-alias-label-primary);
  white-space: normal;
  text-align: start;
  overflow-wrap: anywhere;
  text-decoration: none;
  text-underline-offset: 3px;
}
.dsh-learn-course-title-action:is(:hover, :focus-visible) {
  text-decoration: underline;
}
.dsh-learn-course-about-action {
  justify-self: start;
}
/* Native Outline lacks the pressed fill that Ghost supplies for the Recent action. */
.dsh-learn-course-row .dsh-learn-course-about-action:active:not(:disabled) {
  background: var(--dsw-alias-interactive-bg-active);
}
.dsh-learn-course-card .dsh-learn-course-title,
.dsh-learn-course-list-heading {
  font-size: 18px;
}
.dsh-learn-course-list-heading {
  margin: 0 0 12px;
  font-weight: 600;
}
.dsh-learn-course-list-heading:has(+ .dsh-learn-pager) {
  margin-block-end: 24px;
}
.dsh-learn-course-card .dsh-learn-course-icon {
  background: var(--dsw-alias-bg-layer-1);
}
.dsh-learn-course-row--compact .dsh-learn-course-icon {
  width: 16px;
  height: 22px;
  background: transparent;
}
.dsh-learn-course-card .dsh-learn-course-icon,
.dsh-learn-course-row--compact .dsh-learn-course-icon {
  color: var(--dsw-alias-link);
}
.dsh-learn-course-facts {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  column-gap: 12px;
  row-gap: 4px;
  color: var(--dsw-alias-label-secondary);
  font-size: 14px;
  line-height: 1.5;
}
.dsh-learn-course-facts > span.dsh-learn-course-passed {
  /* Keep the success hue while primary ink supplies contrast against the native tint. */
  color: color-mix(in srgb, var(--dsw-alias-state-success-primary), var(--dsw-alias-label-primary));
}
.dsh-learn-course-row--full .dsh-learn-course-facts {
  display: grid;
  justify-items: start;
  row-gap: 8px;
}
.dsh-learn-course-row .dsh-learn-course-materials {
  color: var(--dsw-alias-label-primary);
  font-weight: 500;
}
.dsh-learn-course-note {
  margin: 0;
  color: var(--dsw-alias-label-secondary);
  font-size: 14px;
  line-height: 1.5;
}
.dsh-learn-course-lesson {
  margin: 0;
  line-height: 1.5;
}
.dsh-learn-course-progress {
  height: 8px;
  background: var(--dsh-learn-progress-track);
}
.dsh-learn-course-progress > span {
  display: block;
  height: 100%;
  background: var(--dsh-learn-progress-fill);
}
`
