import { open, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

import {
  portableArchiveParts,
  ProcessingAssetFailure,
  processingAssetFailure,
  processingAssetLayout,
  type ProcessingAssetSlot,
  type ProcessingProfileDirectory,
} from './processing-asset-layout.ts'
import {
  type NativeProcessingPin,
  processingBytes,
  type ProcessingTransfer,
  validateNativeProcessingPin,
  withProcessingDownload,
} from './processing-download.ts'

type NativeRoute = {
  readonly kind: 'native'
  readonly slot: ProcessingAssetSlot
  readonly pin: NativeProcessingPin
}
type ContainerRoute = {
  readonly kind: 'container'
  readonly slot: Exclude<ProcessingAssetSlot, 'search-weights'>
  readonly imageDigest: string
}

type ArchiveEntry =
  | { kind: 'file'; path: string; bytes: AsyncIterable<Uint8Array>; executable: boolean }
  | { kind: 'directory'; path: string }
  | { kind: 'symlink' | 'hardlink' | 'other'; path: string }

type ArchiveReader = (
  verified: AsyncIterable<Uint8Array>,
  signal: AbortSignal,
) => AsyncIterable<ArchiveEntry>
type ImageInstaller = (request: {
  imageDigest: string
  directory: string
  signal: AbortSignal
}) => Promise<{ imageDigest: string }>

type StagingPorts = Partial<ProcessingTransfer> & {
  readArchive?: ArchiveReader
  installImage?: ImageInstaller
}
type AssetLayout = ReturnType<typeof processingAssetLayout>
type AssetStage = ReturnType<AssetLayout['stage']>

const IMAGE_DIGEST = /^sha256:[a-f0-9]{64}$/u

/**
 * The reader has no destination; Learn owns every member validation and exclusive write.
 * @param stage The unpublished placement and its creation evidence.
 * @param entries The reader's decoded names, types and regular file streams.
 * @param signal The authorized change's stop signal.
 */
async function stageNativeFiles(
  stage: AssetStage,
  entries: AsyncIterable<ArchiveEntry>,
  signal: AbortSignal,
) {
  const names = new Map<string, string>()
  const destination = stage.pending
  const directories = new Map<string, ProcessingProfileDirectory>()
  const ensureChild = (parent: ProcessingProfileDirectory, name: string) => {
    const path = join(parent.path, name)
    const existing = directories.get(path)
    if (existing) return existing
    const created = stage.createDirectory(parent, name)
    directories.set(path, created)
    return created
  }
  let files = 0
  for await (const entry of entries) {
    signal.throwIfAborted()
    if (entry.kind !== 'directory' && entry.kind !== 'file')
      throw new ProcessingAssetFailure('integrity')
    const segments = portableArchiveParts(entry.path, names)
    if (entry.kind === 'directory') {
      segments.reduce(ensureChild, destination)
      continue
    }
    const parent = segments.slice(0, -1).reduce(ensureChild, destination)
    const name = segments.slice(-1).join('')
    parent.verify()
    const path = join(parent.path, name)
    await using file = await open(path, 'wx', entry.executable ? 0o700 : 0o600)
    const identity = await file.stat({ bigint: true })
    const verify = stage.retainFile(parent, path, identity)
    signal.throwIfAborted()
    await writeFile(file, entry.bytes, { signal })
    await file.sync()
    verify()
    files += 1
  }
  if (files === 0) throw new ProcessingAssetFailure('integrity')
}

async function* weightsEntry(bytes: AsyncIterable<Uint8Array>): AsyncIterable<ArchiveEntry> {
  yield await Promise.resolve({ kind: 'file', path: 'weights.gguf', bytes, executable: false })
}

async function inOwnedStage(
  layout: AssetLayout,
  signal: AbortSignal,
  fill: (stage: AssetStage) => Promise<void>,
) {
  signal.throwIfAborted()
  const stage = layout.stage()
  try {
    await fill(stage)
    signal.throwIfAborted()
    return stage.publish(signal)
  } catch (error) {
    try {
      stage.discard()
    } catch {
      // An unknown promotion or lost placement proof cannot authorize cleanup of that path.
    }
    throw error
  }
}

/**
 * A fully verified transfer is still only a candidate until all local writes finish.
 * @param profile The caller's held profile root.
 * @param route The exact authorized native pin and its fixed asset slot.
 * @param ports Read-only transport, progress and optional archive reader.
 * @param signal The authorized change's stop signal.
 * @returns Owned staged file placement, not processor readiness.
 */
async function stageNative(
  profile: ProcessingProfileDirectory,
  route: NativeRoute,
  ports: StagingPorts,
  signal: AbortSignal,
) {
  const pin = { ...route.pin }
  validateNativeProcessingPin(pin)
  const { transport, progress } = ports
  const readArchive = route.slot === 'search-weights' ? weightsEntry : ports.readArchive
  if (!readArchive || !transport) throw new ProcessingAssetFailure('transfer-unavailable')
  const layout = processingAssetLayout(profile, route.slot)
  const directory = await withProcessingDownload(
    layout.downloads(),
    pin,
    { transport, progress },
    signal,
    (file) =>
      inOwnedStage(layout, signal, async (stage) => {
        const entries = readArchive(processingBytes(file, signal), signal)
        await stageNativeFiles(stage, entries, signal)
      }),
  )
  return { kind: 'native', directory } as const
}

async function stageContainer(
  profile: ProcessingProfileDirectory,
  route: ContainerRoute,
  ports: StagingPorts,
  signal: AbortSignal,
) {
  const { imageDigest } = route
  if (!IMAGE_DIGEST.test(imageDigest)) throw new ProcessingAssetFailure('integrity')
  const { installImage } = ports
  if (!installImage) throw new ProcessingAssetFailure('transfer-unavailable')
  const layout = processingAssetLayout(profile, route.slot)
  const directory = await inOwnedStage(layout, signal, async ({ pending }) => {
    pending.verify()
    const installed = await installImage({ imageDigest, directory: pending.path, signal })
    if (installed.imageDigest !== imageDigest) throw new ProcessingAssetFailure('integrity')
  })
  return { kind: 'container', directory, imageDigest } as const
}

/**
 * Stage a pin only after the caller has confirmed the exact processing change under the profile gate.
 * This produces placement evidence, not readiness, and offers no launch or fallback operation.
 * @param profile The caller's already-held, verified profile root.
 * @param route An already authorized native pin or an explicitly approved immutable image digest.
 * @param ports The controlled transfer, read-only archive reader and image installer boundaries.
 * @param signal The authorized change's stop signal, not the current chat turn's signal.
 * @returns Only the owned placement and, for the container, exact image digest.
 */
export async function stageProcessingArtifact(
  profile: ProcessingProfileDirectory,
  route: NativeRoute | ContainerRoute,
  ports: StagingPorts,
  signal: AbortSignal,
) {
  try {
    signal.throwIfAborted()
    if (route.kind === 'native') return await stageNative(profile, route, ports, signal)
    return await stageContainer(profile, route, ports, signal)
  } catch (error) {
    throw processingAssetFailure(error, signal)
  }
}
