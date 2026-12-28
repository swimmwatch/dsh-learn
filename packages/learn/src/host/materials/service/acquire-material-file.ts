import type { MaterialAcquisition } from './material-ports.ts'

/**
 * Hand off a complete, checked file snapshot, never a new lookup of the source.
 * @param address Display filename only, with no execution or storage path.
 * @param chunks Bytes owned by the acquisition, after all native rechecks.
 * @returns Authorized file input whose consumers cannot mutate the snapshot.
 */
export function acquiredMaterialFile(
  address: string,
  chunks: readonly Uint8Array[],
): MaterialAcquisition {
  return {
    kind: 'acquired',
    source: {
      kind: 'file',
      address,
      mediaType: null,
      open: async function* () {
        for (const chunk of chunks) yield await Promise.resolve(chunk.slice())
      },
    },
  }
}
