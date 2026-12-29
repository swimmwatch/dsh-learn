export const programStyles = `
.dsh-learn-program { display: grid; align-items: start; overflow-wrap: anywhere; }
.dsh-learn-program-rail-tone { display: none; }
.dsh-learn-program-summary { display: grid; gap: 12px; min-inline-size: 0; }
.dsh-learn-program-summary .dsh-learn-program-back { justify-self: end; color: var(--dsw-alias-label-secondary); }
.dsh-learn-program-book { display: grid; place-items: center; inline-size: 56px; block-size: 32px; color: var(--dsw-alias-link); }
.dsh-learn-program-course-title { margin: 0; font-size: 20px; font-weight: 700; }
.dsh-learn-program-main { min-inline-size: 0; margin-block-start: 8px; }
.dsh-learn-program-main > h2 { margin: 0 0 32px; font-size: 24px; line-height: 1.3; font-weight: 500; }
.dsh-learn-program-structure[data-unsettled] { min-block-size: 22rem; }
.dsh-learn-program-structure:not([data-unsettled]) > .dsh-learn-program-failure {
  margin-block-start: 24px;
  padding: 12px;
  border-radius: var(--dsw-radius-md);
  background: var(--dsh-learn-status);
}
.dsh-learn-program-metrics, .dsh-learn-program-preparation-hint {
  margin: 0;
  color: var(--dsw-alias-label-secondary);
  font-size: 14px;
}
.dsh-learn-program-empty, .dsh-learn-program-note {
  margin: 0 0 24px;
  padding: 12px;
  border-radius: 12px;
  background: var(--dsh-learn-status);
}
.dsh-learn-program-preparation-hint { grid-column: 1 / -1; }
.dsh-learn-program-empty > h3 { margin: 0 0 6px; font-size: 16px; font-weight: 600; }
.dsh-learn-program-failure h3 {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: 12px;
  align-items: baseline;
  margin: 0;
  font-size: 20px;
  line-height: 1.5;
  font-weight: 600;
}
.dsh-learn-program-error-mark { color: var(--dsw-alias-state-error-primary); }
.dsh-learn-program-failure p { margin: 20px 0; line-height: 1.6; }
@container (width < 65rem) {
  .dsh-learn-program-structure[data-unsettled] > .dsh-learn-program-failure p {
    margin-block-start: 22px;
    font-size: 16px;
  }
}
.dsh-learn-program-modules, .dsh-learn-program-lessons { margin: 0; padding: 0; list-style: none; }
.dsh-learn-program-modules { padding: 8px 16px 0; }
.dsh-learn-program-module + .dsh-learn-program-module { margin-block-start: 40px; }
.dsh-learn-program-row, .dsh-learn-program-lessons > li {
  border-block-end: 1px solid var(--dsw-alias-border-l3);
}
.dsh-learn-program-row {
  display: grid;
  gap: 12px;
  align-items: center;
  padding-block: 12px 16px;
}
.dsh-learn-program-row > .dsh-learn-program-metrics,
.dsh-learn-program-lesson > .dsh-learn-program-metrics { text-align: end; }
.dsh-learn-program-row h3 { margin: 0; font-size: 18px; font-weight: 600; }
.dsh-learn-program-row .dsh-learn-program-metrics p { margin: 8px 0 0; }
.dsh-learn-program-lessons .dsh-learn-program-lesson {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-items: start;
  inline-size: 100%;
  min-block-size: 44px;
  block-size: auto;
  gap: 8px;
  padding: 12px 0 16px;
  font-size: 16px;
  line-height: 1.4;
  text-align: start;
  white-space: normal;
  overflow-wrap: anywhere;
}
.dsh-learn-program-lesson-label {
  display: grid;
  grid-template-columns: max-content minmax(0, 1fr);
  align-items: start;
  gap: 12px;
}
.dsh-learn-program-number {
  display: grid;
  place-items: center;
  box-sizing: border-box;
  min-inline-size: 44px;
  min-block-size: 44px;
  padding-inline: 4px;
  border-radius: var(--dsw-radius-xs);
  color: var(--dsh-learn-selection-ink);
  background: var(--dsh-learn-selection);
  font-size: 20px;
  font-weight: 700;
}
.dsh-learn-program-number + span { min-inline-size: 0; padding-block: 2px; }
@container (min-width: 65rem) {
  .dsh-learn-program-summary {
    align-content: start;
    background: var(--dsh-learn-rail);
    padding: var(--dsh-learn-frame-inset);
    min-block-size: min(80vh, 52rem);
  }
  /* The short frame fills the pane; the separate paint box leaves the summary in place. */
  .dsh-learn-program:has(> .dsh-learn-program-main > [data-unsettled]) {
    min-block-size: 100%;
    box-sizing: border-box;
    position: relative;
    isolation: isolate;

    > .dsh-learn-program-summary { background: none; }
    > .dsh-learn-program-rail-tone {
      display: block;
      grid-area: rail;
      position: absolute;
      inset: 0;
      inset-block-end: calc(0px - var(--dsh-learn-frame-block-inset));
      z-index: -1;
      pointer-events: none;
      background: var(--dsh-learn-rail);
    }
  }
  .dsh-learn-program-summary .dsh-learn-program-back {
    order: 1;
    justify-self: start;
    margin-inline-start: 6px;
  }
  .dsh-learn-program-summary > :is(.dsh-learn-program-book, .dsh-learn-program-course-title, .dsh-learn-program-metrics) {
    margin-inline: 20px;
  }
  .dsh-learn-program-book { block-size: 56px; background: var(--dsh-learn-material); }
  .dsh-learn-program-course-title { font-size: 16px; }
  .dsh-learn-program-main { margin-block-start: 0; }
  .dsh-learn-program-main > h2 { margin-block-end: 0; padding-block-end: 16px; border-block-end: 1px solid var(--dsw-alias-border-l3); }
  .dsh-learn-program-structure[data-unsettled] > .dsh-learn-program-failure { margin-block-start: 9rem; }
  .dsh-learn-program-placeholder:not(:empty) { padding-block-start: 16px; }
  .dsh-learn-program-empty { margin-block-start: 16px; }
  .dsh-learn-program-modules { padding: 0; }
  .dsh-learn-program-row, .dsh-learn-program-lessons .dsh-learn-program-lesson {
    grid-template-columns: minmax(0, 1fr) fit-content(45%);
    align-items: center;
    gap: 24px;
  }
  .dsh-learn-program-row { padding-inline: 30px 40px; }
  .dsh-learn-program-row h3 { font-size: 20px; }
  .dsh-learn-program-lessons .dsh-learn-program-lesson { padding: 12px 40px 12px 56px; }
  .dsh-learn-program-lesson-label { align-items: center; gap: 20px; }
}
`
