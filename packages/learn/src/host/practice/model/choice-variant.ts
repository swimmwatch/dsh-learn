interface ChoiceVariantInput {
  readonly kind: 'single-choice' | 'multiple-choice'
  readonly optionIds: readonly string[]
  readonly correctIds: readonly string[]
  readonly shownCount: number | null
  readonly shuffled: boolean
  readonly grading:
    | { readonly kind: 'exact' }
    | { readonly kind: 'per-part'; readonly maxPoints: number; readonly pointsPerPart: number }
}

function shuffleIds(ids: readonly string[], entropy: readonly number[]): readonly string[] {
  const shuffled: string[] = []
  // Start from ID order so the same draws cannot carry authored positions into the result.
  const sortedIds = [...ids].sort()
  for (const [index, id] of sortedIds.entries()) {
    if (index === 0) {
      shuffled.push(id)
      continue
    }
    const draw = entropy[index - 1]
    if (draw === undefined || !(draw >= 0 && draw < 1)) {
      throw new RangeError('Choice entropy draws must be in [0, 1)')
    }
    const position = Math.floor(draw * (index + 1))
    const displaced = shuffled[position]
    if (displaced !== undefined) shuffled[index] = displaced
    shuffled[position] = id
  }
  return shuffled
}

function selectExactSubset(
  rankedIds: readonly string[],
  correctIds: ReadonlySet<string>,
  shownCount: number,
): readonly string[] {
  const selected = rankedIds.slice(0, shownCount - 1)
  const hasCorrect = selected.some((id) => correctIds.has(id))
  const remaining = rankedIds.slice(shownCount - 1)
  // Only constrain the last slot if the unconstrained prefix lacks a valid answer.
  const eligible = hasCorrect ? remaining : remaining.filter((id) => correctIds.has(id))
  return [...selected, ...eligible.slice(0, 1)]
}

function selectPerPartSubset(
  rankedIds: readonly string[],
  correctIds: ReadonlySet<string>,
  shownCount: number,
  requiredCorrectCount: number,
): readonly string[] {
  const correct = rankedIds.filter((id) => correctIds.has(id)).slice(0, requiredCorrectCount)
  const wrong = rankedIds
    .filter((id) => !correctIds.has(id))
    .slice(0, shownCount - requiredCorrectCount)
  return [...correct, ...wrong]
}

function validateChoiceKey(input: ChoiceVariantInput): ReadonlySet<string> {
  const authoredIds = new Set(input.optionIds)
  if (authoredIds.size !== input.optionIds.length)
    throw new RangeError('Duplicate choice option IDs')

  const correctIds = new Set(input.correctIds)
  const hasForeignId = input.correctIds.some((id) => !authoredIds.has(id))
  if (hasForeignId || correctIds.size !== input.correctIds.length || correctIds.size === 0) {
    throw new RangeError('Invalid choice key')
  }
  if (input.kind === 'single-choice' && correctIds.size !== 1) {
    throw new RangeError('Single choice requires exactly one correct option')
  }
  return correctIds
}

function requiredParts(
  input: ChoiceVariantInput,
  shownCount: number,
  correctCount: number,
): number | null {
  const { grading } = input
  if (grading.kind === 'exact') return null
  if (input.kind === 'single-choice') throw new RangeError('Single choice requires exact grading')

  const { maxPoints, pointsPerPart } = grading
  if (!Number.isInteger(pointsPerPart) || pointsPerPart < 1) {
    throw new RangeError('Invalid points per choice part')
  }
  const parts = maxPoints / pointsPerPart
  const wrongCount = input.optionIds.length - correctCount
  const minParts = Math.max(1, shownCount - wrongCount)
  const maxParts = Math.min(shownCount, correctCount)
  if (!Number.isInteger(parts) || parts < minParts || parts > maxParts) {
    throw new RangeError('Cannot show the required number of correct choice options')
  }
  return parts
}

/**
 * Resolves the shown IDs without issuing a condition variant. Each shuffle consumes one draw
 * in [0, 1) per item after the first: first for subset selection (if restricted), then for
 * presentation (if shuffled). Fixed presentation consumes no draws of its own.
 * @param input Authored option order, private key and shown-options rules.
 * @param entropy Draws in consumption order. Unused draws are ignored.
 * @returns Only the shown option IDs, in display order.
 */
export function selectShownChoiceIds(
  input: ChoiceVariantInput,
  entropy: readonly number[],
): readonly string[] {
  const shownCount = input.shownCount ?? input.optionIds.length
  const MINIMUM_SHOWN_OPTIONS = 2
  if (
    !Number.isInteger(shownCount) ||
    shownCount < MINIMUM_SHOWN_OPTIONS ||
    shownCount > input.optionIds.length
  ) {
    throw new RangeError('Invalid shown choice count')
  }
  const correctIds = validateChoiceKey(input)
  const parts = requiredParts(input, shownCount, correctIds.size)
  if (shownCount === input.optionIds.length) {
    return input.shuffled ? shuffleIds(input.optionIds, entropy) : [...input.optionIds]
  }
  const rankedIds = shuffleIds(input.optionIds, entropy)
  const subset =
    parts === null
      ? selectExactSubset(rankedIds, correctIds, shownCount)
      : selectPerPartSubset(rankedIds, correctIds, shownCount, parts)
  // Drawing separately for display keeps positions independent of how each ID qualified.
  if (input.shuffled) return shuffleIds(subset, entropy.slice(input.optionIds.length - 1))
  const selected = new Set(subset)
  return input.optionIds.filter((id) => selected.has(id))
}
