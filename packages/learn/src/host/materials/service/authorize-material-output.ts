import { createHash } from 'node:crypto'

import type {
  CurrentMaterialRecipient,
  MaterialConsentEvidence,
  MaterialTextSnapshot,
} from './material-ports.ts'

export type MaterialOutputEvidence = {
  recipient: CurrentMaterialRecipient
  consent: MaterialConsentEvidence | null
}

/**
 * Derive the exact disclosure scope of a published result; neither proof nor a public identifier.
 * @param courseId The owning course of this stored result.
 * @param snapshot The verified result, including metadata shown in its pages.
 * @returns The internal data fingerprint to compare against current evidence.
 */
export function materialDataScope(courseId: string, snapshot: MaterialTextSnapshot) {
  const { materialId, materialVersion, resultNumber, title, fragments, gaps } = snapshot
  const identity = [
    'learn_material_read:text',
    courseId,
    materialId,
    materialVersion,
    resultNumber,
    title,
    fragments,
    gaps,
  ]
  return createHash('sha256').update(JSON.stringify(identity)).digest('hex')
}

// Recheck at the trust boundary even if the native-port declaration narrows the purpose.
const isMaterialPurpose = (purpose: string) => purpose === 'material-processing'

/**
 * @param evidence Native evidence read for the current tool invocation, never an old reply.
 * @param dataScope The exact scope of the data to disclose, computed only if external proof needs it.
 * @returns Whether this audience can receive stored content under the current evidence.
 */
export function authorizeMaterialOutput(
  evidence: MaterialOutputEvidence,
  dataScope: () => string | null,
) {
  const { recipient, consent } = evidence
  if (recipient.kind === 'local') return true
  if (recipient.kind !== 'external' || recipient.modelProvider.trim() === '') return false
  if (consent?.state !== 'current' || !isMaterialPurpose(consent.purpose)) return false
  if (consent.modelProvider !== recipient.modelProvider) return false
  const expected = dataScope()
  return expected !== null && consent.data === expected
}
