import { type FileHandle, mkdtempDisposable, open } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import type {
  AuthorizedMaterialFile,
  MaterialAcquisition,
  MaterialWriteOutcome,
} from './material-ports.ts'

export const materialFileWindow = 1024 * 1024
type SourceRefusal = Extract<MaterialAcquisition, { kind: 'material-unavailable' }>
type StageRefusal = Extract<MaterialWriteOutcome<never>, { kind: 'write-failed' }>
type WriteChunk = (chunk: Uint8Array) => Promise<void>

export interface ProvedMaterialFile {
  address: string
  sourceLocation: string
  copy(write: WriteChunk): Promise<SourceRefusal | undefined>
  onCopyFailure(error: unknown): SourceRefusal
}

class StagingFailure extends Error {
  readonly reason: StageRefusal['reason']

  constructor(error?: unknown) {
    super('Material staging failed')
    const code = error instanceof Error && 'code' in error ? error.code : undefined
    this.reason = code === 'ENOSPC' ? 'disk-full' : 'backend-error'
  }
}

const stageIO = <T>(operation: Promise<T>) =>
  operation.catch((error: unknown) => {
    throw new StagingFailure(error)
  })

async function* replay(file: FileHandle, size: number, signal: AbortSignal) {
  let offset = 0
  while (offset < size) {
    signal.throwIfAborted()
    const buffer = new Uint8Array(Math.min(materialFileWindow, size - offset))
    const { bytesRead } = await stageIO(file.read(buffer, 0, buffer.length, offset))
    signal.throwIfAborted()
    if (bytesRead === 0) throw new StagingFailure()
    offset += bytesRead
    yield buffer.subarray(0, bytesRead)
  }
}

async function copySource(proof: ProvedMaterialFile, file: FileHandle) {
  let size = 0
  try {
    const refusal = await proof.copy(async (chunk) => {
      await stageIO(file.writeFile(chunk))
      size += chunk.length
    })
    return refusal ?? size
  } catch (error) {
    if (error instanceof StagingFailure) throw error
    return proof.onCopyFailure(error)
  }
}

/**
 * Own the temporary copy only for the awaited consumer; rejected sources never enter the callback.
 * @param proof Native source metadata and a copy that revalidates the original at completion.
 * @param signal The calling tool's cancellation signal.
 * @param consume Parse or stage its own course copy here; do not make a durable deciding write.
 * @returns The consumer's result or a sanitized refusal; no temporary path leaves this scope.
 */
export async function withAcquiredMaterialFile<T>(
  proof: ProvedMaterialFile,
  signal: AbortSignal,
  consume: (result: { kind: 'acquired'; source: AuthorizedMaterialFile }) => Promise<T>,
): Promise<T | SourceRefusal | StageRefusal> {
  try {
    const directory = await stageIO(mkdtempDisposable(join(tmpdir(), 'dsh-learn-material-copy-')))
    try {
      const file = await stageIO(open(join(directory.path, 'source'), 'wx+', 0o600))
      try {
        const copied = await copySource(proof, file)
        signal.throwIfAborted()
        if (typeof copied !== 'number') return copied
        return await consume({
          kind: 'acquired',
          source: {
            kind: 'file',
            address: proof.address,
            sourceLocation: proof.sourceLocation,
            mediaType: null,
            open: () => replay(file, copied, signal),
          },
        })
      } finally {
        await stageIO(file.close())
      }
    } finally {
      await stageIO(directory.remove())
    }
  } catch (error) {
    signal.throwIfAborted()
    if (error instanceof StagingFailure) return { kind: 'write-failed', reason: error.reason }
    throw error
  }
}
