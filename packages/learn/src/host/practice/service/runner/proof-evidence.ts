export const PROOF_MARKER = 'DSH_PROOF_V1'
type UserState = 'observed' | 'contrary' | 'unavailable' | 'missing' | 'invalid'

export const userEvidence = (state: UserState) => ({ limit: 'user', state }) as const

/**
 * @param record - Complete bounded record from the built-in fixture.
 * @param runId - Expected run identity, never returned as evidence.
 * @returns A named user observation without raw data.
 */
export function decodeProofEvidence(record: Buffer, runId: string) {
  const prefix = `${PROOF_MARKER} ${runId} `
  switch (record.toString('utf8')) {
    case `${prefix}non-root\n`:
      return userEvidence('observed')
    case `${prefix}root\n`:
      return userEvidence('contrary')
    case `${prefix}unavailable\n`:
      return userEvidence('unavailable')
    default:
      return userEvidence('invalid')
  }
}
