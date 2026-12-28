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

// Cover the exact published result and its displayed metadata, not one offset or a provider label.
// The fingerprint is transient: it creates no receipt, and neither it nor its input leaves the gate.
function materialDataScope(courseId: string, snapshot: MaterialTextSnapshot) {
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
 * @param courseId The scoped course of the requested result.
 * @param snapshot The exact data which may be disclosed, if it is available.
 * @returns Whether this audience can receive stored content under the current evidence.
 */
export function authorizeMaterialOutput(
  evidence: MaterialOutputEvidence,
  courseId: string,
  snapshot: MaterialTextSnapshot | null,
) {
  const { recipient, consent } = evidence
  if (recipient.kind === 'local') return true
  if (recipient.kind !== 'external' || recipient.modelProvider.trim() === '') return false
  if (consent?.state !== 'current' || !isMaterialPurpose(consent.purpose)) return false
  if (consent.modelProvider !== recipient.modelProvider || snapshot === null) return false
  return consent.data === materialDataScope(courseId, snapshot)
}
