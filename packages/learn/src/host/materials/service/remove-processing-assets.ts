import { readdirSync, rmdirSync, unlinkSync } from 'node:fs'
import { isAbsolute, join } from 'node:path'

import {
  assetIdentity,
  portableArchiveParts,
  ProcessingAssetFailure,
  type ProcessingFileIdentity,
  type ProcessingProfileDirectory,
  sameAssetIdentity,
} from './processing-asset-layout.ts'

const ROOT = 'processing-environment'

/** An exact identity retained by creation or corroborated by the asset owner's receipt. */
export type RemovalEntry = Readonly<{
  name: string
  kind: 'file' | 'directory' | 'parent'
  identity: ProcessingFileIdentity
}>

type CheckedEntry = {
  entry: RemovalEntry
  path: string
  children: Map<string, CheckedEntry>
  present(): boolean
}

function checkEntry(path: string, entry: RemovalEntry, allowAbsent: boolean): boolean {
  const live = assetIdentity(path)
  if (!live && allowAbsent) return false
  if (!live || !sameAssetIdentity(entry.identity, live))
    throw new ProcessingAssetFailure('ownership')
  const matches = entry.kind === 'file' ? live.isFile() && live.nlink === 1n : live.isDirectory()
  if (!matches) throw new ProcessingAssetFailure('ownership')
  return true
}

function checkChildren(target: CheckedEntry) {
  if (target.entry.kind !== 'directory') return
  for (const name of readdirSync(target.path)) {
    const child = target.children.get(name)
    if (!child || child.entry.kind === 'parent') throw new ProcessingAssetFailure('ownership')
  }
}

function retainEntry(
  profile: ProcessingProfileDirectory,
  entry: RemovalEntry,
  parts: string[],
  parent: CheckedEntry | undefined,
  resume: boolean,
): CheckedEntry {
  const path = join(profile.path, ...parts)
  return {
    entry,
    path,
    children: new Map(),
    present() {
      if (parent) {
        if (!parent.present()) return false
      } else {
        profile.verify()
      }
      return checkEntry(path, entry, resume && entry.kind !== 'parent')
    },
  }
}

/**
 * Preflight the complete proposed file scope with 02's retained identity checks. An unlisted child
 * in a directory to be removed is not owned just because its parent is. Shared parents stay put.
 * @param profile The already held profile directory.
 * @param inventory Exact evidence from the owner, not a discovery scan of these paths.
 * @param resume The same acknowledged removal may already have retired exact entries.
 * @returns A comparison key and a conditional, non-recursive removal of the approved entries.
 */
export function inspectRemovalFiles(
  profile: ProcessingProfileDirectory,
  inventory: readonly RemovalEntry[],
  resume: boolean,
) {
  profile.verify()
  if (!isAbsolute(profile.path)) throw new ProcessingAssetFailure('ownership')
  const names = new Map<string, string>()
  const targets = new Map<string, CheckedEntry>()
  const ordered = [...inventory].sort((a, b) => (a.name < b.name ? -1 : Number(a.name > b.name)))
  for (const entry of ordered) {
    const parts = portableArchiveParts(entry.name, names)
    const parentName = parts.slice(0, -1).join('/')
    const parent = targets.get(parentName)
    const root = entry.name === ROOT && entry.kind === 'parent'
    const validParent = parent && parent.entry.kind !== 'file'
    if (targets.has(entry.name) || (!root && !validParent))
      throw new ProcessingAssetFailure('ownership')
    const target = retainEntry(profile, entry, parts, parent, resume)
    parent?.children.set(entry.name.slice(parentName.length + 1), target)
    targets.set(entry.name, target)
  }
  const verifyInventory = () => {
    for (const target of targets.values()) {
      if (target.present()) checkChildren(target)
    }
  }
  verifyInventory()
  return {
    basis: ordered.map(({ name, kind, identity }) => [
      name,
      kind,
      String(identity.dev),
      String(identity.ino),
      String(identity.birthtimeNs),
    ]),
    remove(verify: () => void) {
      verify()
      verifyInventory()
      for (const target of [...targets.values()].reverse()) {
        if (target.entry.kind === 'parent') continue
        verify()
        if (!target.present()) continue
        if (target.entry.kind === 'file') unlinkSync(target.path)
        else rmdirSync(target.path) // The OS refuses a late foreign child; never recurse.
      }
    },
  }
}
