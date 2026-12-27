/** One responsive layout: the same controls stay mounted as the sidebar resizes. */
export const libraryViewStyles = `
.dsh-learn-library {
  container-type: inline-size;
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
.dsh-learn-course-icon :is(svg, img) {
  width: 16px;
  height: 16px;
  object-fit: contain;
}
.dsh-learn-library:focus-visible,
.dsh-learn-library :is(button, h2, .dsh-learn-program-note):focus-visible,
.dsh-learn-library .dsh-learn-search-input:has(input:focus-visible) {
  /* The primary label role contrasts with the pane and navigation surfaces in both themes. */
  outline: 2px solid var(--dsw-alias-label-primary);
  outline-offset: 2px;
}
.dsh-learn-library:focus-visible {
  outline-offset: -2px;
}
.dsh-learn-layout {
  display: grid;
  gap: 24px;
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
  font-weight: 600;
  text-decoration: underline var(--dsw-alias-state-business-primary);
  text-underline-offset: 3px;
}
.dsh-learn-view-header {
  margin-block-end: 24px;
}
.dsh-learn-view-header h2 {
  margin: 0;
  font-size: 24px;
  line-height: 1.3;
}
.dsh-learn-view-header p, .dsh-learn-pager p {
  margin: 12px 0 0;
  color: var(--dsw-alias-label-secondary);
  font-size: 14px;
}
.dsh-learn-search {
  display: flex;
  align-items: stretch;
  gap: 12px;
  margin-block-start: 24px;
  --dsh-button-outline-color: var(--dsw-alias-label-secondary);
}
.dsh-learn-library .dsh-learn-search-input {
  flex: 1;
  min-inline-size: 0;
  height: auto;
  min-block-size: 36px;
  border: 1px solid var(--dsw-alias-label-secondary);
}
.dsh-learn-library .dsh-learn-search-input input::placeholder {
  color: var(--dsw-alias-label-secondary);
  opacity: 1;
}
.dsh-learn-pager {
  margin-block-start: 24px;
  --dsh-button-outline-color: var(--dsw-alias-label-secondary);
}
.dsh-learn-page-buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-block-start: 8px;
}
.dsh-learn-page-buttons button[aria-current] {
  opacity: 1;
  cursor: default;
}
@container (max-width: 22rem) {
  .dsh-learn-search { flex-direction: column; }
}
@container (min-width: 65rem) {
  .dsh-learn-layout { grid-template-columns: minmax(12rem, 22%) minmax(0, 1fr); gap: 48px; }
  .dsh-learn-view-nav { padding: 16px; background: var(--dsw-alias-bg-layer-1); }
  .dsh-learn-nav-top, .dsh-learn-course-views { flex-direction: column; align-items: flex-start; }
  .dsh-learn-nav-top button { order: -1; }
}
`
