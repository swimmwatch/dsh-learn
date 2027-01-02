import assert from 'node:assert/strict'

import type { ChoiceSpec, ChoiceVariantView, NativeDraftSlot } from '../../types.ts'

export interface ChoiceEdition {
  spec: ChoiceSpec
  correctIds: string[]
}

/**
 * @param edition The exact published form paired with its private check.
 * @returns Inputs for the existing pure shown-options selector.
 */
export function choiceSelectionInput(edition: ChoiceEdition) {
  const { spec, correctIds } = edition
  const { kind, shuffled, shownCount, options } = spec.form
  return {
    kind,
    shuffled,
    shownCount,
    correctIds,
    optionIds: options.map(({ itemId }) => itemId),
    grading: { ...spec.grading, maxPoints: spec.maxPoints },
  }
}

/**
 * An old unissued variant has no proved shown list; never fall back to private authored order.
 * @param spec The published authored form and grading rule.
 * @param variant The proved shown order, if one has been issued.
 * @returns Only public option text in its shown order.
 */
export function shownChoiceSpec(spec: ChoiceSpec, variant: ChoiceVariantView | null): ChoiceSpec {
  if (!spec.hasVariants) return spec
  const options = new Map(spec.form.options.map((item) => [item.itemId, item]))
  const shown = variant?.orders[0].itemIds ?? []
  return {
    ...spec,
    form: {
      ...spec.form,
      options: shown.map((id) => {
        const option = options.get(id)
        // Every variant entering projection was proved against this authored edition.
        assert(option)
        return option
      }),
    },
  }
}

/**
 * A decoded draft is authoritative only for the exact published form and its proved condition.
 * @param draft The structurally classified draft slot, including any internal replay key.
 * @param spec The published choice form.
 * @param exact Read the draft's named variant without falling back or issuing a replacement.
 * @returns The classified slot and the condition named by a usable draft, if any.
 */
export function classifyChoiceDraft<Slot extends NativeDraftSlot>(
  draft: Slot,
  spec: ChoiceSpec,
  exact: (variantId: string) => ChoiceVariantView | undefined,
) {
  if (draft.state !== 'loaded') return { draft, variant: null }
  const { variantId, answer } = draft.draft
  const failed = { draft: { state: 'failed' } as const, variant: null }
  if (answer.kind !== spec.form.kind || (variantId !== null) !== spec.hasVariants) return failed
  const variant = variantId === null ? null : exact(variantId)
  if (variant === undefined) return failed
  const shown = shownChoiceSpec(spec, variant)
  const ids = new Set(shown.form.options.map(({ itemId }) => itemId))
  return answer.optionIds.every((id) => ids.has(id)) ? { draft, variant } : failed
}

/**
 * Prove stored order against the published stable IDs; never infer a missing variant.
 * @param edition The published form and its paired key.
 * @param variant Claimed shown order from the exact version's row.
 * @returns Whether the row obeys the declared subset and ordering rules.
 */
export function provesChoiceVariant(edition: ChoiceEdition, variant: ChoiceVariantView) {
  const { options, shownCount, shuffled } = edition.spec.form
  const ids = variant.orders[0].itemIds
  if (ids.length !== (shownCount ?? options.length)) return false
  const shown = new Set(ids)
  const authored = options.map(({ itemId }) => itemId).filter((id) => shown.has(id))
  if (authored.length !== ids.length) return false
  if (!shuffled && authored.some((id, index) => ids[index] !== id)) return false
  const correctCount = edition.correctIds.filter((id) => shown.has(id)).length
  const { grading, maxPoints } = edition.spec
  return grading.kind === 'exact'
    ? correctCount > 0
    : correctCount === maxPoints / grading.pointsPerPart
}
