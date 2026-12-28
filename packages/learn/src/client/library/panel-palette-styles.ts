/** Learn's surface and state roles, resolved from the active native theme in each pane. */
export const panelPaletteStyles = `
.dsh-learn-library {
  --dsh-learn-material: var(--dsw-alias-bg-base);
  /* Base Light's layer fills coincide. Keep the contextual surfaces visible by tone. */
  --dsh-learn-rail: color-mix(in srgb, var(--dsw-alias-label-primary) 6%, var(--dsw-alias-bg-layer-1));
  --dsh-learn-strip: color-mix(in srgb, var(--dsw-alias-label-primary) 16%, var(--dsw-alias-bg-layer-1));
  --dsh-learn-summary: color-mix(in srgb, var(--dsw-alias-label-primary) 4%, var(--dsw-alias-bg-layer-1));
  --dsh-learn-status: color-mix(in srgb, var(--dsw-alias-label-primary) 8.5%, var(--dsw-alias-bg-layer-2));

  /* A middle tone separates the empty scale from both the surrounding surface and the fill. */
  --dsh-learn-progress-track: color-mix(in oklab, var(--dsw-alias-label-primary) 49%, var(--dsh-learn-material));
  --dsh-learn-progress-fill: color-mix(in oklab, var(--dsw-alias-label-primary) 80%, var(--dsw-alias-state-business-primary));
  --dsh-learn-selection: color-mix(in srgb, var(--dsw-alias-label-primary) 55%, var(--dsw-alias-state-business-primary));
  --dsh-learn-selection-hover: color-mix(in srgb, var(--dsh-learn-selection) 88%, var(--dsh-learn-material));
  --dsh-learn-selection-pressed: color-mix(in srgb, var(--dsh-learn-selection) 60%, var(--dsw-alias-label-primary));
  --dsh-learn-selection-ink: var(--dsh-learn-material);
  --dsh-learn-input-edge: var(--dsw-alias-label-secondary);
  /* Keep the native hue but give a translucent theme focus role enough backing ink. */
  --dsh-learn-keyboard-ring: color-mix(in srgb,
    var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)) 55%, var(--dsw-alias-label-primary));
}
`
