export const programStyles = `
.dsh-learn-program { display: grid; gap: 24px; align-items: start; overflow-wrap: anywhere; }
.dsh-learn-program-summary { display: grid; gap: 12px; min-inline-size: 0; }
.dsh-learn-program-summary .dsh-learn-program-back { justify-self: end; color: var(--dsw-alias-label-secondary); }
.dsh-learn-program-book { display: grid; place-items: center; inline-size: 56px; block-size: 32px; color: var(--dsw-alias-link); }
.dsh-learn-program-course-title { margin: 0; font-size: 20px; font-weight: 700; }
.dsh-learn-program-main { min-inline-size: 0; }
.dsh-learn-program-main > h2 { margin: 0 0 32px; font-size: 24px; font-weight: 500; }
.dsh-learn-program-metrics, .dsh-learn-program-loading {
  margin: 0;
  color: var(--dsw-alias-label-secondary);
  font-size: 14px;
}
.dsh-learn-program-loading > div { display: grid; gap: 48px; padding: 24px 16px; }
.dsh-learn-program-loading > div > div { display: grid; gap: 8px; }
.dsh-learn-program-loading span { block-size: 14px; background: var(--dsw-alias-bg-layer-2); }
.dsh-learn-program-loading span:nth-child(2) { inline-size: 84%; }
.dsh-learn-program-loading span:nth-child(3) { inline-size: 60%; }
.dsh-learn-program-empty, .dsh-learn-program-note {
  margin: 0 0 24px;
  padding: 12px;
  border-radius: 12px;
  background: var(--dsw-alias-bg-layer-1);
}
.dsh-learn-program-empty > h3 { margin: 0 0 6px; font-size: 16px; font-weight: 600; }
.dsh-learn-program-failure { --dsh-button-outline-color: var(--dsw-alias-label-secondary); }
.dsh-learn-program-failure h3 {
  display: flex;
  gap: 12px;
  align-items: baseline;
  margin: 0;
  font-size: 20px;
  font-weight: 600;
}
.dsh-learn-program-failure p { margin: 20px 0; line-height: 1.6; }
.dsh-learn-program-modules, .dsh-learn-program-lessons { margin: 0; padding: 0; list-style: none; }
.dsh-learn-program-modules { padding-inline: 16px; }
.dsh-learn-program-module + .dsh-learn-program-module { margin-block-start: 40px; }
.dsh-learn-program-row {
  display: grid;
  gap: 8px;
  align-items: center;
  padding-block: 12px 16px;
  border-block-end: 1px solid var(--dsw-alias-border-l3);
}
.dsh-learn-program-row > .dsh-learn-program-metrics { text-align: end; }
.dsh-learn-program-row h3 { margin: 0; font-size: 18px; font-weight: 600; }
.dsh-learn-program-row p { margin: 0; }
.dsh-learn-program-row .dsh-learn-program-lesson {
  justify-content: start;
  align-items: start;
  min-inline-size: 0;
  max-inline-size: 100%;
  min-block-size: 44px;
  block-size: auto;
  gap: 12px;
  padding: 0;
  font-size: 16px;
  line-height: 1.4;
  text-align: start;
  white-space: normal;
  overflow-wrap: anywhere;
}
.dsh-learn-program-number {
  display: grid;
  flex: none;
  place-items: center;
  min-inline-size: 44px;
  min-block-size: 44px;
  border-radius: 4px;
  color: var(--dsw-alias-label-primary);
  background: var(--dsw-alias-bg-module-platform);
  font-weight: 700;
}
.dsh-learn-program-number + span { min-inline-size: 0; padding-block: 2px; }
@container (min-width: 65rem) {
  .dsh-learn-program { grid-template-columns: minmax(12rem, 22%) minmax(0, 1fr); gap: clamp(48px, 7cqi, 96px); }
  .dsh-learn-program-summary { background: var(--dsw-alias-bg-layer-1); padding: 16px; min-block-size: min(80vh, 52rem); }
  .dsh-learn-program-summary .dsh-learn-program-back { order: 1; justify-self: start; }
  .dsh-learn-program-main { padding-inline-end: 6cqi; }
  .dsh-learn-program-main > h2 { padding-block-end: 16px; border-block-end: 1px solid var(--dsw-alias-border-l3); }
  .dsh-learn-program-failure { margin-block-start: 9rem; }
  .dsh-learn-program-modules { padding: 0; }
  .dsh-learn-program-row { grid-template-columns: minmax(0, 1fr) max-content; gap: 24px; padding-inline: 30px 40px; }
  .dsh-learn-program-lessons .dsh-learn-program-row { padding-inline-start: 56px; }
  .dsh-learn-program-number + span { align-self: center; }
}
`
