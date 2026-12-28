import type { GapChoice, MaterialGapView, SourceLocator } from '../../types.ts'

type GapPlace = Readonly<Pick<MaterialGapView, 'ref' | 'locator'>>

interface ChoiceAtPlaces {
  readonly choice: GapChoice
  readonly gaps: readonly GapPlace[]
}

function contains(outer: SourceLocator, inner: SourceLocator) {
  // Unknown bounds never establish containment, even if the labels happen to match.
  if (inner.kind === 'unknown') return false
  if (outer.kind === 'whole') return true
  if (outer.start === null || inner.start === null || outer.kind !== inner.kind) return false
  return outer.start <= inner.start && inner.end <= outer.end
}

function applies(shown: GapPlace, current: GapPlace) {
  if (
    shown.ref.materialId !== current.ref.materialId ||
    shown.ref.materialVersion !== current.ref.materialVersion
  )
    return false
  if (shown.ref.resultNumber > current.ref.resultNumber) return false
  if (shown.ref.gapId === current.ref.gapId) return true
  // Several unread objects can share a locator; only a later result can have a remainder.
  return (
    shown.ref.resultNumber < current.ref.resultNumber && contains(shown.locator, current.locator)
  )
}

/**
 * A new result may narrow an unread place but cannot carry a choice to new ground.
 * @param gap The place in the latest result for its material version.
 * @param decisions Acknowledged choices in publication order, oldest first, for this course only.
 * @returns The last applicable choice, or null when the learner has not decided this place.
 */
export function applicableGapChoice(
  gap: GapPlace,
  decisions: readonly ChoiceAtPlaces[],
): GapChoice | null {
  for (let index = decisions.length - 1; index >= 0; index--) {
    const decision = decisions[index]
    if (decision?.gaps.some((shown) => applies(shown, gap))) return decision.choice
  }
  return null
}

/**
 * @param gaps The current places with their applicable choices already projected.
 * @returns Whether every gap is settled for plan readiness; replacing and postponing keep the gate closed.
 */
export function clearsGapGate(gaps: readonly Pick<MaterialGapView, 'decision'>[]): boolean {
  return gaps.every(({ decision }) => decision === 'continue')
}
