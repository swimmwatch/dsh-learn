export const CHANGE_CURSOR_FIELDS = { epoch: 'after.epoch', sequence: 'after.sequence' } as const
export const FIRST_CHANGE_SEQUENCE = 0

/**
 * @param epoch - Epoch received at the boundary.
 * @returns Whether the cursor names a nonempty epoch.
 */
export function validChangeEpoch(epoch: string): boolean {
  return epoch.trim() !== ''
}

/**
 * @param sequence - Sequence received at the boundary.
 * @returns The semantic problem with the sequence, if any.
 */
export function changeSequenceProblem(sequence: number): 'not-integer' | 'too-small' | undefined {
  if (!Number.isInteger(sequence)) return 'not-integer'
  if (sequence < FIRST_CHANGE_SEQUENCE) return 'too-small'
}
