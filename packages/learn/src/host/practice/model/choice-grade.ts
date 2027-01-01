import type { ValidationIssue } from '../../types.ts'

const SINGLE_CHOICE_LIMIT = 1

type ExactRule = { readonly kind: 'exact' }
type PerPartRule = { readonly kind: 'per-part'; readonly pointsPerPart: number }

type ChoiceAnswerInput = {
  readonly kind: 'single-choice' | 'multiple-choice'
  readonly shownIds: readonly string[]
  readonly answer: { readonly kind: string; readonly optionIds: readonly string[] }
}
type ChoiceGradeInput = ChoiceAnswerInput & {
  readonly correctIds: readonly string[]
  readonly maxPoints: number
} & (
    | { readonly kind: 'single-choice'; readonly grading: ExactRule }
    | { readonly kind: 'multiple-choice'; readonly grading: ExactRule | PerPartRule }
  )

interface ChoiceRefusal {
  readonly kind: 'rejected'
  readonly reason: 'answer-empty' | 'answer-format'
  readonly issues: readonly Readonly<ValidationIssue>[]
}

/**
 * Check kind before interpreting the selection, so a foreign kind cannot appear empty.
 * @param input Decoded submission and its declared choice kind.
 * @param shown The allowed IDs from the seen options, independent of the key.
 * @returns A refusal with applicable field issues, or null when the answer can be graded.
 */
function validateChoice(
  input: ChoiceAnswerInput,
  shown: ReadonlySet<string>,
): ChoiceRefusal | null {
  const { answer } = input
  if (answer.kind !== input.kind) {
    return {
      kind: 'rejected',
      reason: 'answer-format',
      issues: [{ path: 'answer.kind', reason: 'format', limit: null }],
    }
  }
  if (answer.optionIds.length === 0) {
    return {
      kind: 'rejected',
      reason: 'answer-empty',
      issues: [{ path: 'answer.optionIds', reason: 'empty', limit: null }],
    }
  }

  const issues: ValidationIssue[] = []
  if (input.kind === 'single-choice' && answer.optionIds.length > SINGLE_CHOICE_LIMIT) {
    issues.push({ path: 'answer.optionIds', reason: 'too-large', limit: SINGLE_CHOICE_LIMIT })
  }
  const seen = new Set<string>()
  answer.optionIds.forEach((id, index) => {
    const path = `answer.optionIds.${String(index)}`
    if (seen.has(id)) issues.push({ path, reason: 'duplicate', limit: null })
    if (!shown.has(id)) issues.push({ path, reason: 'unknown-value', limit: null })
    seen.add(id)
  })
  if (issues.length > 0) return { kind: 'rejected', reason: 'answer-format', issues }
  return null
}

/**
 * @param input Decoded answer and the public option IDs proved from its seen condition.
 * @returns The admission refusal, without evaluating the private key.
 */
export function validateChoiceAnswer(input: ChoiceAnswerInput) {
  return validateChoice(input, new Set(input.shownIds))
}

/**
 * Grade only the shown portion of the private key. Points and success are independent at zero maximum.
 * @param input Decoded answer, shown IDs, private key and prepared grading rule.
 * @returns A validation refusal or a formal result that contains no option IDs.
 */
export function gradeChoice(input: ChoiceGradeInput) {
  const shown = new Set(input.shownIds)
  const refusal = validateChoice(input, shown)
  if (refusal) return refusal

  const correctShown = new Set(input.correctIds.filter((id) => shown.has(id)))
  const selected = input.answer.optionIds
  const correct = selected.filter((id) => correctShown.has(id)).length
  const total = correctShown.size
  const hasExtra = correct !== selected.length
  const success = !hasExtra && correct === total
  const perPart = input.grading.kind === 'per-part'
  let points = success ? input.maxPoints : 0
  let message: string | null = null
  if (perPart) {
    // Extra choices cancel the points, but the ID-free count still explains the result.
    points = hasExtra ? 0 : correct * input.grading.pointsPerPart
    const extraNote = hasExtra ? ', есть лишний вариант' : ''
    message = `верно ${String(correct)} из ${String(total)}${extraNote}`
  }
  return {
    kind: 'graded',
    verdict: success ? 'correct' : points > 0 ? 'partial' : 'incorrect',
    assessedBy: 'formal',
    success,
    points,
    correctParts: perPart ? { correct, total } : null,
    message,
  } as const
}
