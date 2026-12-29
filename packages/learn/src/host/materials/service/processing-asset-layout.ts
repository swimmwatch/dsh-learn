import {
  type BigIntStats,
  closeSync,
  constants,
  fstatSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  openSync,
  readdirSync,
  readSync,
  renameSync,
  rmdirSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs'
import { join } from 'node:path'

export interface ProcessingProfileDirectory {
  readonly path: string
  verify(): void
}

type AssetFailureCode =
  'disk-full' | 'integrity' | 'ownership' | 'cancelled' | 'transfer-unavailable' | 'unavailable'

export class ProcessingAssetFailure extends Error {
  readonly code: AssetFailureCode

  constructor(code: AssetFailureCode) {
    super(code)
    this.code = code
  }
}

/**
 * Normalize trusted local failures without copying a diagnostic, path or abort reason.
 * @param error The failed local effect.
 * @param signal The authorized operation's cancellation signal.
 * @returns Only a narrow failure the caller may report.
 */
export function processingAssetFailure(error: unknown, signal: AbortSignal) {
  if (signal.aborted) return new ProcessingAssetFailure('cancelled')
  if (error instanceof ProcessingAssetFailure) return error
  if (error instanceof Error && 'code' in error && error.code === 'ENOSPC')
    return new ProcessingAssetFailure('disk-full')
  return new ProcessingAssetFailure('unavailable')
}

const slotDirectories = {
  'vector-store': 'vector-store',
  'search-model': 'search-model',
  'search-weights': 'search-weights',
} as const

export type ProcessingAssetSlot = keyof typeof slotDirectories

const archiveSegment = /^[\w.+-]+$/u
const reservedDevice = /^(?:con|prn|aux|nul|com\d|lpt\d)(?:\.|$)/iu

/**
 * @param path Archive member name, before filesystem normalization.
 * @param names Observed prefixes to detect aliases on case-insensitive filesystems.
 * @returns Portable path segments that cannot escape the current stage.
 */
export function portableArchiveParts(path: string, names: Map<string, string>) {
  const segments = path.split('/')
  let prefix = ''
  for (const segment of segments) {
    if (!archiveSegment.test(segment) || segment.endsWith('.') || reservedDevice.test(segment))
      throw new ProcessingAssetFailure('integrity')
    prefix += `/${segment}`
    const folded = prefix.toLowerCase()
    const previous = names.get(folded)
    if (previous !== undefined && previous !== prefix) throw new ProcessingAssetFailure('integrity')
    names.set(folded, prefix)
  }
  return segments
}

export const assetIdentity = (path: string) =>
  lstatSync(path, { bigint: true, throwIfNoEntry: false })
export type ProcessingFileIdentity = Pick<BigIntStats, 'ino' | 'dev' | 'birthtimeNs'>
export const sameAssetIdentity = (first: ProcessingFileIdentity, second: ProcessingFileIdentity) =>
  first.ino !== 0n &&
  first.ino === second.ino &&
  first.dev === second.dev &&
  first.birthtimeNs === second.birthtimeNs

function identityText(identity: BigIntStats) {
  return `${String(identity.dev)}:${String(identity.ino)}:${String(identity.birthtimeNs)}`
}

function receipt(parent: ProcessingProfileDirectory, name: string, subject: BigIntStats) {
  parent.verify()
  const owner = directoryIdentity(parent.path)
  return `dsh-learn-processing-v1\n${identityText(owner)}\n${name}\n${identityText(subject)}\n`
}

function writeProof(path: string, proof: string) {
  writeFileSync(path, proof, { flag: 'wx', mode: 0o600, flush: true })
}

function readProof(path: string, maximumBytes: number): Buffer | undefined {
  const proof = assetIdentity(path)
  if (!proof) return
  if (!proof.isFile() || proof.nlink !== 1n || proof.size > BigInt(maximumBytes))
    throw new ProcessingAssetFailure('ownership')
  const fd = openSync(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK)
  try {
    const opened = fstatSync(fd, { bigint: true })
    if (!sameAssetIdentity(proof, opened) || opened.nlink !== 1n)
      throw new ProcessingAssetFailure('ownership')
    const observed = Buffer.alloc(maximumBytes + 1)
    const count = readSync(fd, observed, 0, observed.length, 0)
    if (BigInt(count) !== proof.size) throw new ProcessingAssetFailure('ownership')
    return observed.subarray(0, count)
  } finally {
    closeSync(fd)
  }
}

/**
 * Receipt writes are exclusive: they certify creation, never path shape.
 * @param parent The retained directory under the held profile.
 * @param name The fixed entry name or exact pin key.
 * @param proofPath The private receipt placement.
 * @param subject The physical identity created by the current effect.
 */
export function recordAssetOwnership(
  parent: ProcessingProfileDirectory,
  name: string,
  proofPath: string,
  subject: BigIntStats,
) {
  const proof = receipt(parent, name, subject)
  writeProof(proofPath, proof)
}

/**
 * Open a bounded, single-link receipt under the held profile; never trust path shape alone.
 * @param parent The retained directory under the held profile.
 * @param name The fixed entry name or exact pin key.
 * @param proofPath The private receipt placement.
 * @param subject The physical identity to corroborate.
 */
export function requireAssetOwnership(
  parent: ProcessingProfileDirectory,
  name: string,
  proofPath: string,
  subject: BigIntStats,
) {
  const expected = Buffer.from(receipt(parent, name, subject))
  const proof = readProof(proofPath, expected.length)
  if (!proof || !expected.equals(proof)) throw new ProcessingAssetFailure('ownership')
}

/**
 * Retain observed HTTP framing separately from the authorized pin and file ownership receipt.
 * @param parent The retained downloads directory.
 * @param name The exact partial name, derived from the pin.
 * @param path The separate framing receipt path.
 * @param subject The physical partial identity.
 * @param size The validated HTTP representation length.
 */
export function recordAssetFraming(
  parent: ProcessingProfileDirectory,
  name: string,
  path: string,
  subject: BigIntStats,
  size: number,
) {
  writeProof(path, `${receipt(parent, name, subject)}${String(size)}`)
}

/**
 * @param parent The retained downloads directory.
 * @param name The exact partial name, derived from the pin.
 * @param path The separate framing receipt path.
 * @param subject The physical partial identity.
 * @returns The independently observed total, or null if none has been saved.
 */
export function readAssetFraming(
  parent: ProcessingProfileDirectory,
  name: string,
  path: string,
  subject: BigIntStats,
) {
  const expected = Buffer.from(receipt(parent, name, subject))
  const proof = readProof(path, expected.length + String(Number.MAX_SAFE_INTEGER).length)
  if (!proof) return null
  const prefix = proof.subarray(0, expected.length)
  if (!expected.equals(prefix)) throw new ProcessingAssetFailure('ownership')
  const text = proof.subarray(expected.length).toString('utf8')
  const size = Number(text)
  if (!/^\d+$/u.test(text) || !Number.isSafeInteger(size))
    throw new ProcessingAssetFailure('ownership')
  return size
}

function directoryIdentity(path: string) {
  const identity = assetIdentity(path)
  if (!identity?.isDirectory() || identity.ino === 0n) throw new ProcessingAssetFailure('ownership')
  return identity
}

function retainDirectory(
  parent: ProcessingProfileDirectory,
  path: string,
  initial = directoryIdentity(path),
) {
  return {
    path,
    verify() {
      parent.verify()
      const current = directoryIdentity(path)
      if (!sameAssetIdentity(initial, current)) throw new ProcessingAssetFailure('ownership')
    },
  }
}

/**
 * @param parent Previously captured directory identity.
 * @param name A fixed layout name or validated archive segment.
 * @returns The child identity and a check of its retained ancestor chain.
 */
function createAssetDirectory(parent: ProcessingProfileDirectory, name: string) {
  parent.verify()
  const path = join(parent.path, name)
  if (assetIdentity(path)) throw new ProcessingAssetFailure('ownership')
  mkdirSync(path, { mode: 0o700 })
  return retainDirectory(parent, path)
}

function managedAssetDirectory(parent: ProcessingProfileDirectory, name: string) {
  parent.verify()
  const path = join(parent.path, name)
  const proof = join(path, '.dsh-learn-owner')
  let identity: BigIntStats
  if (assetIdentity(path)) {
    identity = directoryIdentity(path)
    requireAssetOwnership(parent, name, proof, identity)
  } else {
    const directory = createAssetDirectory(parent, name)
    directory.verify()
    identity = directoryIdentity(path)
    recordAssetOwnership(parent, name, proof, identity)
  }
  return retainDirectory(parent, path, identity)
}

function removeEmpty(directory: ProcessingProfileDirectory) {
  directory.verify()
  if (readdirSync(directory.path).length === 0) rmdirSync(directory.path)
}

/**
 * Record only exclusively created entries; a private parent alone does not own every child.
 * @param placement The freshly reserved and retained staging directory.
 * @returns A private candidate with separate publication and owned cleanup operations.
 */
function pendingAsset(placement: ProcessingProfileDirectory) {
  const pending = createAssetDirectory(placement, 'pending')
  const removals: (() => void)[] = []
  return {
    pending,
    createDirectory(parent: ProcessingProfileDirectory, name: string) {
      const directory = createAssetDirectory(parent, name)
      removals.push(() => {
        removeEmpty(directory)
      })
      return directory
    },
    retainFile(parent: ProcessingProfileDirectory, path: string, identity: BigIntStats) {
      const verify = () => {
        parent.verify()
        const current = assetIdentity(path)
        if (!current?.isFile() || current.nlink !== 1n || !sameAssetIdentity(identity, current))
          throw new ProcessingAssetFailure('ownership')
      }
      verify()
      removals.push(() => {
        verify()
        unlinkSync(path)
      })
      return verify
    },
    publish(signal: AbortSignal) {
      pending.verify()
      const installed = join(placement.path, 'files')
      if (assetIdentity(installed)) throw new ProcessingAssetFailure('ownership')
      signal.throwIfAborted()
      renameSync(pending.path, installed)
      return installed
    },
    discard() {
      pending.verify()
      // Remove only entries created and retained by this stage, never traverse someone else's subtree.
      for (const remove of removals.reverse()) remove()
      removeEmpty(pending)
      removeEmpty(placement)
    },
  }
}

/**
 * Reserve private, unique placements so a failed update cannot target the working copy.
 * @param profile The caller's verified, held profile root, not a course or learner path.
 * @param slot The Learn-owned slot for this kind of asset.
 * @returns The private download area and a factory for independent staging placements.
 */
export function processingAssetLayout(
  profile: ProcessingProfileDirectory,
  slot: ProcessingAssetSlot,
) {
  const root = managedAssetDirectory(profile, 'processing-environment')
  const owned = managedAssetDirectory(root, slotDirectories[slot])
  return {
    downloads: () => managedAssetDirectory(owned, 'downloads'),
    stage() {
      owned.verify()
      const placement = retainDirectory(owned, mkdtempSync(join(owned.path, 'asset-')))
      return pendingAsset(placement)
    },
  }
}
