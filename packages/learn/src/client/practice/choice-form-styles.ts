export const markdownOptionControls = 'a[href], button, input, select, textarea, summary'

export const choiceFormStyles = `
.dsh-learn-choice-form {
  display: grid;
  gap: 16px;
  min-inline-size: 0;
  padding: 16px;
  border: 1px solid var(--dsw-alias-border-l3);
  border-radius: 8px;
  background: var(--dsw-alias-card-fill);
  color: var(--dsw-alias-label-primary);
  font-size: 16px;
  line-height: 1.6;
  overflow-wrap: anywhere;
}
.dsh-learn-choice-form > fieldset {
  display: grid;
  gap: 12px;
  min-inline-size: 0;
  margin: 0;
  padding: 0;
  border: 0;
}
.dsh-learn-choice-form legend {
  margin-block-end: 12px;
  padding: 0;
  font-size: 18px;
  font-weight: 600;
}
.dsh-learn-choice-row {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: start;
  gap: 8px;
  --dsh-learn-choice-label-tone: var(--dsw-alias-label-secondary);
}
.dsh-learn-choice-marker { display: flex; }
.dsh-learn-choice-marker > input {
  inline-size: 16px;
  block-size: 16px;
  margin: 5px 0 0;
  cursor: inherit;
  accent-color: var(--dsh-learn-selection, var(--dsw-alias-state-business-primary));
}
.dsh-learn-choice-row:has(> .dsh-learn-choice-marker > input:checked) {
  --dsh-learn-choice-label-tone: var(--dsw-alias-label-primary);
}
.dsh-learn-choice-row:has(> .dsh-learn-choice-marker > input:disabled) {
  --dsh-learn-choice-label-tone: var(--dsw-alias-label-tertiary);
}
.dsh-learn-choice-marker > input:disabled { accent-color: var(--dsh-learn-choice-label-tone); }
.dsh-learn-choice-label {
  /* The native Markdown renderer consumes the theme role; leave its layout and links intact. */
  --dsw-alias-label-primary: var(--dsh-learn-choice-label-tone);
  color: var(--dsh-learn-choice-label-tone);
  border-radius: 4px;
}
.dsh-learn-choice-marker:has(> input:enabled),
.dsh-learn-choice-marker:has(> input:enabled) + .dsh-learn-choice-label { cursor: pointer; }
.dsh-learn-choice-marker:has(> input:enabled) + .dsh-learn-choice-label:active:not(:has(:is(${markdownOptionControls}):active)) {
  background: color-mix(in srgb, var(--dsh-learn-selection-pressed, var(--dsw-alias-state-business-primary)) 16%, transparent);
}
.dsh-learn-choice-form :is(input, button, a):focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsh-learn-keyboard-ring, currentColor);
  outline-offset: 2px;
}
.dsh-learn-choice-required {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin: 0;
  font-size: 14px;
}
.dsh-learn-choice-required > svg {
  flex: none;
  margin-block-start: 3px;
  color: var(--dsw-alias-state-error-primary);
}
.dsh-learn-choice-facts { font-size: 14px; }
.dsh-learn-choice-facts > p { margin: 0; }
.dsh-learn-choice-form[data-composed='true'] .dsh-learn-choice-input-message { min-block-size: 2lh; }
.dsh-learn-choice-progress { min-block-size: 1lh; }
.dsh-learn-choice-result p { margin: 0; }
.dsh-learn-choice-feedback { display: grid; gap: 8px; margin-block-end: 8px; }
.dsh-learn-choice-result-actions { display: flex; flex-wrap: wrap; gap: 8px; }
.dsh-learn-choice-form .dsh-learn-choice-send {
  inline-size: min(248px, 100%);
  min-block-size: 42px;
  white-space: normal;
  --dsw-alias-button-primary-fill: var(--dsh-learn-selection, var(--dsw-alias-state-business-primary));
  --dsw-alias-button-primary-hover: var(--dsh-learn-selection-hover, var(--dsw-alias-state-business-primary));
  --dsw-alias-label-primary-foreground: var(--dsh-learn-selection-ink, var(--dsw-alias-bg-base));
}
`
