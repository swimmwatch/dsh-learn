const WEB_ADDRESS = /^https?:\/\//i

export type MaterialVersionBasis = {
  plannedMaterialVersion: number | null
  acceptedVersions: readonly { materialVersion: number; changeNumber: number }[]
  firstReadVersion: number | null
}

/**
 * @param material The material's version references in the captured course.
 * @param changeNumber The deciding course change number.
 * @returns The selected number before checking whether that version survives.
 */
export function selectedMaterialVersion(material: MaterialVersionBasis, changeNumber: number) {
  if (material.plannedMaterialVersion !== null) return material.plannedMaterialVersion
  let selected = material.firstReadVersion
  for (const accepted of material.acceptedVersions) {
    if (accepted.changeNumber <= changeNumber) selected = accepted.materialVersion
  }
  return selected
}

type VerifiedCopy = {
  url: string
  fileName: string
  mediaType: string
  byteSize: number
  downloadable: boolean
}
const COPY_LOSS = {
  missing: 'отсутствует',
  altered: 'изменён',
  unreadable: 'не читается',
} as const

export type CopyFileEvidence =
  | { kind: 'verified'; file: VerifiedCopy }
  | { kind: keyof typeof COPY_LOSS; fileName: string | null }

type CopyEntry = { fileId: string; evidence: CopyFileEvidence }

function originalAddress(address: string | null): string | null {
  if (address === null || !WEB_ADDRESS.test(address)) return null
  try {
    const url = new URL(address)
    if (url.username || url.password) return null
    return url.href
  } catch {
    return null
  }
}

function projectFile(
  fileId: string,
  { url, fileName, mediaType, byteSize, downloadable }: VerifiedCopy,
) {
  return { fileId, url, fileName, mediaType, byteSize, downloadable }
}

/**
 * @param address The allowed-to-disclose original address, if any.
 * @param savedReason The display reason from the pinned version.
 * @param copies File evidence in pinned copy order, not locator-to-file mappings.
 * @returns The openable copy, explicit original or unavailable state.
 */
export function sourceAvailability(
  address: string | null,
  savedReason: string | null,
  copies: readonly CopyEntry[],
) {
  const files: ReturnType<typeof projectFile>[] = []
  const reasons = savedReason ? [savedReason] : []
  for (const { fileId, evidence } of copies) {
    if (evidence.kind === 'verified') {
      files.push(projectFile(fileId, evidence.file))
    } else {
      const name = evidence.fileName ? ` «${evidence.fileName}»` : ''
      reasons.push(`Файл копии${name} ${COPY_LOSS[evidence.kind]}.`)
    }
  }
  const originalUrl = originalAddress(address)
  const availability = files.length > 0 ? 'copy' : originalUrl ? 'original-only' : 'unavailable'
  return { availability, originalUrl, noCopyReason: reasons.join(' ') || null, files } as const
}
