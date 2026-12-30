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
}
.dsh-learn-choice-row > input {
  inline-size: 16px;
  block-size: 16px;
  margin: 5px 0 0;
  accent-color: var(--dsh-learn-selection, var(--dsw-alias-state-business-primary));
}
.dsh-learn-choice-label { color: var(--dsw-alias-label-secondary); }
.dsh-learn-choice-row > input:checked + .dsh-learn-choice-label { color: inherit; }
.dsh-learn-choice-row > input:enabled,
.dsh-learn-choice-row > input:enabled + .dsh-learn-choice-label { cursor: pointer; }
.dsh-learn-choice-label .dsh-learn-safe-markdown > div { font: inherit; color: inherit; }
.dsh-learn-choice-label .dsh-learn-safe-markdown > div > :first-child { margin-block-start: 0; }
.dsh-learn-choice-label .dsh-learn-safe-markdown > div > :last-child { margin-block-end: 0; }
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
.dsh-learn-choice-form .dsh-learn-choice-send {
  inline-size: min(248px, 100%);
  min-block-size: 42px;
  white-space: normal;
  --dsw-alias-button-primary-fill: var(--dsh-learn-selection, var(--dsw-alias-state-business-primary));
  --dsw-alias-button-primary-hover: var(--dsh-learn-selection-hover, var(--dsw-alias-state-business-primary));
  --dsw-alias-label-primary-foreground: var(--dsh-learn-selection-ink, var(--dsw-alias-bg-base));
}
`
