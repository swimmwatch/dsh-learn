import {
  type BigIntStats,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  renameSync,
  rmdirSync,
  rmSync,
} from 'node:fs'
import { join } from 'node:path'

export interface ProcessingProfileDirectory {
  readonly path: string
  verify(): void
}

export class ProcessingAssetFailure extends Error {}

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
      throw new ProcessingAssetFailure('Unsafe artifact archive entry')
    prefix += `/${segment}`
    const folded = prefix.toLowerCase()
    const previous = names.get(folded)
    if (previous !== undefined && previous !== prefix)
      throw new ProcessingAssetFailure('Unsafe artifact archive entry')
    names.set(folded, prefix)
  }
  return segments
}

export const assetIdentity = (path: string) =>
  lstatSync(path, { bigint: true, throwIfNoEntry: false })
export const sameAssetIdentity = (first: BigIntStats, second: BigIntStats) =>
  first.ino !== 0n && first.ino === second.ino && first.dev === second.dev

function retainDirectory(parent: ProcessingProfileDirectory, path: string) {
  const initial = assetIdentity(path)
  if (!initial?.isDirectory()) throw new ProcessingAssetFailure('Unowned processing location')
  return {
    path,
    verify() {
      parent.verify()
      const current = assetIdentity(path)
      if (!current?.isDirectory()) throw new ProcessingAssetFailure('Unowned processing location')
      if (!sameAssetIdentity(initial, current))
        throw new ProcessingAssetFailure('Unowned processing location')
    },
  }
}

/**
 * @param parent Previously captured directory identity.
 * @param name A fixed layout name or validated archive segment.
 * @returns The child identity and a check of its retained ancestor chain.
 */
export function managedAssetDirectory(parent: ProcessingProfileDirectory, name: string) {
  parent.verify()
  const path = join(parent.path, name)
  if (!assetIdentity(path)) mkdirSync(path, { mode: 0o700 })
  return retainDirectory(parent, path)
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
      const pending = managedAssetDirectory(placement, 'pending')
      return {
        pending,
        publish() {
          pending.verify()
          const installed = join(placement.path, 'files')
          if (assetIdentity(installed))
            throw new ProcessingAssetFailure('Unowned processing location')
          renameSync(pending.path, installed)
          return installed
        },
        discard() {
          pending.verify()
          rmSync(pending.path, { recursive: true })
          placement.verify()
          if (readdirSync(placement.path).length === 0) rmdirSync(placement.path)
        },
      }
    },
  }
}
