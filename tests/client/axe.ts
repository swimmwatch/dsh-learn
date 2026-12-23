import axe from 'axe-core'

/**
 * Run axe-core on rendered markup and return the ids of the violated rules.
 * @param container - element whose subtree is checked.
 * @returns violated rule ids, empty when none.
 */
export async function accessibilityViolations(container: Element): Promise<string[]> {
  // jsdom has no layout or canvas; contrast is checked by the stand browser check.
  const results = await axe.run(container, { rules: { 'color-contrast': { enabled: false } } })
  return results.violations.map((violation) => violation.id)
}
