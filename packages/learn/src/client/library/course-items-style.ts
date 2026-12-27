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
.dsh-learn-course-cards {
  display: flex;
  flex-wrap: wrap;
  margin-block-end: 24px;
}
.dsh-learn-course-card {
  flex: 1 1 22rem;
  align-content: start;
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
.dsh-learn-course-row--compact {
  gap: 4px;
  padding: 8px;
  border: none;
}
.dsh-learn-course-row--compact > :is(.dsh-learn-course-facts, .dsh-learn-course-note) {
  margin-inline-start: 28px;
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
  color: var(--dsw-alias-link);
  white-space: normal;
  text-align: start;
}
.dsh-learn-course-about-action {
  justify-self: start;
}
.dsh-learn-course-card .dsh-learn-course-title,
.dsh-learn-course-list-heading {
  font-size: 18px;
}
.dsh-learn-course-list-heading {
  margin: 0 0 12px;
  font-weight: 600;
}
.dsh-learn-course-icon {
  display: grid;
  flex: none;
  place-items: center;
  width: 40px;
  height: 48px;
  background: var(--dsw-alias-bg-module-platform);
  color: var(--dsw-alias-label-primary);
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
.dsh-learn-course-icon :is(svg, img) {
  width: 16px;
  height: 16px;
  object-fit: contain;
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
.dsh-learn-course-row:not(.dsh-learn-course-row--compact) > .dsh-learn-course-facts {
  display: grid;
  justify-items: start;
  row-gap: 8px;
}
.dsh-learn-course-row:not(.dsh-learn-course-row--compact)
  > :is(.dsh-learn-course-facts, .dsh-learn-course-note, .dsh-learn-course-progress) {
  margin-inline: 12px;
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
  outline: 1px solid var(--dsw-alias-label-secondary);
  background: var(--dsw-alias-bg-module-platform);
}
.dsh-learn-course-progress > span {
  display: block;
  height: 100%;
  background: var(--dsw-alias-link);
}
`
