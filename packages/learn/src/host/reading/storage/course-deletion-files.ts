import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import {
  type BigIntStats,
  closeSync,
  constants,
  fstatSync,
  openSync,
  readdirSync,
  readSync,
  unlinkSync,
} from 'node:fs'
import { join } from 'node:path'
import { isDeepStrictEqual } from 'node:util'

import {
  courseCleanupId,
  courseCleanupName,
  finalCourseFileName,
  ROOT_NAME,
  temporaryCourseFileId,
  temporaryCourseFileName,
} from '../../storage/course-file-names.ts'
import { bindCourseFilePlacement, isCourseFilePair } from '../../storage/course-file-placement.ts'
import {
  existingChild,
  identityAt,
  type OwnedDirectory,
  sameIdentity,
} from '../../storage/owned-directory-chain.ts'
import { formatChecksum, recordId } from '../../storage/record-formats.ts'
import { removeCourseFile } from '../../storage/remove-course-file.ts'
import { ownedCourseFile } from '../../storage/verified-course-file.ts'
import { captureOwnedCourseStage } from './capture-owned-course-stage.ts'
import { courseFileKey } from './course-file-record.ts'
import { readCourseFileMetadata } from './course-file-repository.ts'
import { bindOwnedLeftoverCleanup, leftoverCleanupPaths } from './owned-leftover-cleanup.ts'

const readFlags = constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK
const CHUNK_SIZE = 64 * 1024
const unchanged = (initial: BigIntStats, live: BigIntStats | undefined) =>
  live &&
  sameIdentity(initial, live) &&
  initial.ctimeNs === live.ctimeNs &&
  initial.size === live.size

function finalId(name: string) {
  const id = recordId.safeParse(name.split('.')[0]).data
  if (id && finalCourseFileName(id) === name) return id
}

function fileHash(descriptor: number, size: bigint) {
  const hash = createHash('sha256')
  const buffer = Buffer.alloc(CHUNK_SIZE)
  for (let remaining = size; remaining > 0n;) {
    const count = readSync(descriptor, buffer, 0, Math.min(CHUNK_SIZE, Number(remaining)), null)
    assert(count > 0, 'Managed file shortened during inspection')
    hash.update(buffer.subarray(0, count))
    remaining -= BigInt(count)
  }
  return hash.digest('hex')
}

/**
 * Check the observed slot across the read, but retain evidence that survives a proved sibling unlink.
 * @param folder The verified course directory owning the name.
 * @param directory Captured directory identity included in the slot evidence.
 * @param name A classified managed filename, not a path supplied by a caller.
 * @returns Evidence of placement and bytes suitable for exact rechecks before removal.
 */
function inspectSlot(folder: OwnedDirectory, directory: BigIntStats, name: string) {
  const path = join(folder.path, name)
  const initial = identityAt(path)
  assert(initial, 'Managed file disappeared')
  assert(initial.isFile(), 'Unproved managed file type')
  const file = openSync(path, readFlags)
  try {
    assert(unchanged(initial, fstatSync(file, { bigint: true })), 'Managed file replaced')
    const digest = fileHash(file, initial.size)
    folder.verify()
    assert(unchanged(initial, identityAt(path)), 'Managed file changed')
    // Removing a sibling name changes ctime, not ownership or the contents of the surviving name.
    const identity = [
      directory.dev,
      directory.ino,
      initial.dev,
      initial.ino,
      initial.birthtimeNs,
      initial.mtimeNs,
      initial.size,
      digest,
    ]
    return {
      initial,
      digest: formatChecksum(digest),
      checksum: formatChecksum(createHash('sha256').update(identity.join('/')).digest('hex')),
    }
  } finally {
    closeSync(file)
  }
}

type Slots = ReturnType<typeof leftoverCleanupPaths>
type Metadata = NonNullable<ReturnType<typeof readCourseFileMetadata>>
type FileSlot = { readonly fileId: string; readonly name: string; readonly checksum: string }

/**
 * Each unlink may change the remaining proof. Recheck both the selected name and the absence of
 * unapproved aliases before touching the next one.
 * @param paths Managed names for this file's stages and receipt.
 * @param fileId Address used to match each name against the approved inventory.
 * @param slots Exact slots remaining in the approved group before any unlink.
 * @param exact Recaptures a slot to reject replacements.
 * @param qualify Revalidates the staging or receipt proof currently authorizing removal.
 */
function removeProvedSiblings(
  paths: Slots,
  fileId: string,
  slots: readonly FileSlot[],
  exact: (slot: FileSlot) => boolean,
  qualify: () => unknown,
) {
  // Keep the staging name until the final alias is gone, and the receipt until both are gone.
  const placements = [
    [finalCourseFileName(fileId), paths.final],
    [temporaryCourseFileName(fileId), paths.temporary],
    [courseCleanupName(fileId), paths.receipt.path],
  ] as const
  const eligible = new Map(slots.map((slot) => [slot.name, slot]))
  for (const [name, path] of placements) {
    const slot = eligible.get(name)
    if (!slot) continue
    assert(qualify(), 'Verified staging or receipt proof changed')
    assert(
      placements.every(([candidate, target]) => eligible.has(candidate) || !identityAt(target)),
      'Unapproved managed sibling appeared',
    )
    assert(exact(slot), 'Verified file slot changed')
    unlinkSync(path)
    eligible.delete(name)
  }
}

/**
 * Which alias goes last depends on the surviving authority: a receipt or stage for interrupted
 * cleanup, otherwise the canonical placement named by recorded metadata.
 * @param store The retained private root that owns the canonical placement.
 * @param paths Sibling names of this one managed file group.
 * @param file Logical owner and evidence for the selected removal path.
 * @param file.courseId Owner required for canonical placement verification.
 * @param file.fileId Identity used to distinguish the managed sibling roles.
 * @param file.metadata Classified record when the canonical placement still exists.
 * @param file.raw Original row to match when resuming from a cleanup receipt.
 * @param slots Exact proved placements that may be removed.
 * @param exact Rechecks proof before an individual unlink.
 */
function removeExactGroup(
  store: OwnedDirectory,
  paths: Slots,
  file: { courseId: string; fileId: string; metadata?: Metadata | undefined; raw: unknown },
  slots: readonly FileSlot[],
  exact: (slot: FileSlot) => boolean,
) {
  assert(slots.every(exact), 'Verified file group changed')
  const { courseId, fileId, metadata, raw } = file
  if (slots.some(({ name }) => name === courseCleanupName(fileId))) {
    removeProvedSiblings(paths, fileId, slots, exact, () => receiptPlacement(paths, raw))
    return
  }
  if (!metadata) {
    removeProvedSiblings(paths, fileId, slots, exact, () =>
      captureOwnedCourseStage(paths)?.provenance(),
    )
    return
  }
  // Keep the canonical recorded name until its staging sibling is gone.
  const placement = bindCourseFilePlacement(store, metadata)
  const temporary = slots.find(({ name }) => name === temporaryCourseFileName(fileId))
  if (temporary) assert(removeCourseFile(store, courseId, placement, () => exact(temporary), true))
  const final = slots.find(({ name }) => name === finalCourseFileName(fileId))
  assert(final, 'Verified canonical placement changed')
  assert(removeCourseFile(store, courseId, placement, () => exact(final)))
}

function receiptPlacement(paths: Slots, metadata: unknown) {
  const receipt = paths.receipt.capture()
  assert(receipt, 'Unknown cleanup receipt owner')
  if (metadata !== undefined)
    assert(receipt.matches(metadata), 'Cleanup receipt names different metadata')
  const observed = bindOwnedLeftoverCleanup(paths, receipt).remaining()
  assert(observed, 'Cleanup files changed')
  if (observed.using !== 'none')
    assert(metadata !== undefined, 'Cleanup bytes lack recorded metadata')
  return observed.using
}

function provedPlacement(paths: Slots, metadata: unknown) {
  if (identityAt(paths.receipt.path)) return receiptPlacement(paths, metadata)
  if (metadata === undefined) return captureOwnedCourseStage(paths)?.provenance()
  const final = identityAt(paths.final)
  const temporary = identityAt(paths.temporary)
  if (final?.isFile() && (!temporary || isCourseFilePair(final, temporary))) return 'final'
}

/**
 * Prove placement before hashing names, then compare the selected recorded bytes against metadata
 * rather than accepting a new fingerprint as proof of the earlier record.
 * @param store Retained profile identity used to bind a recorded placement.
 * @param folder Verified directory from which the names were enumerated.
 * @param directory Captured directory identity included in each slot.
 * @param courseId Owner of the directory and metadata address.
 * @param fileId File identity shared by the managed names.
 * @param rows The classified scope's raw metadata rows.
 * @param names Exact group of managed filenames to prove.
 * @returns Observed slots and a revalidating removal for only this group.
 */
function exactSlots(
  store: OwnedDirectory,
  folder: OwnedDirectory,
  directory: BigIntStats,
  courseId: string,
  fileId: string,
  rows: ReadonlyMap<string, unknown>,
  names: readonly string[],
) {
  const key = courseFileKey(courseId, fileId)
  const raw = rows.get(key)
  const metadata = readCourseFileMetadata(key, raw)

  const paths = leftoverCleanupPaths(folder, { courseId, fileId })
  const where = provedPlacement(paths, raw)
  assert(where, 'Unknown managed file placement')
  const selected =
    metadata && (where === 'final' || where === 'temporary')
      ? ownedCourseFile(
          store,
          courseId,
          bindCourseFilePlacement(store, metadata),
          where === 'temporary',
        )
      : undefined
  const slots = names.map((name) => {
    const observed = inspectSlot(folder, directory, name)
    if (selected?.path === join(folder.path, name)) {
      assert(metadata, 'Missing verified file metadata')
      selected.verify(observed.initial)
      assert(
        observed.initial.size === BigInt(metadata.byteSize),
        'Managed file size differs from its record',
      )
      assert(
        observed.digest === metadata.checksum.toLowerCase(),
        'Managed file checksum differs from its record',
      )
    }
    return Object.freeze({ fileId, name, checksum: observed.checksum })
  })
  const exact = ({ name, checksum }: FileSlot) =>
    inspectSlot(folder, directory, name).checksum === checksum
  return {
    slots,
    remove: () => {
      removeExactGroup(store, paths, { courseId, fileId, metadata, raw }, slots, exact)
    },
  }
}

/**
 * Read every name in the course directory; never silently skip an unknown placement.
 * @param store The retained directory proof of the selected profile.
 * @returns A physical snapshot function accepting classified metadata from that profile.
 */
export const bindCourseDeletionFiles =
  (store: OwnedDirectory) => (courseId: string, rows: ReadonlyMap<string, unknown>) =>
    captureGroups(store, courseId, rows).flatMap(({ slots }) => slots)

/**
 * @param store The directory proof retained by the existing store lock.
 * @returns Removal limited to the exact observed slots from the same profile.
 */
export const bindCourseDeletionFileRemoval =
  (store: OwnedDirectory) =>
  (courseId: string, rows: ReadonlyMap<string, unknown>, expected: readonly FileSlot[]) => {
    const groups = captureGroups(store, courseId, rows)
    const current = groups.flatMap(({ slots }) => slots)
    assert(isDeepStrictEqual(current, expected), 'Verified file inventory changed')
    for (const { remove } of groups) remove()
    return true
  }

function captureGroups(
  store: OwnedDirectory,
  courseId: string,
  rows: ReadonlyMap<string, unknown>,
) {
  store.verify()
  if (!recordId.safeParse(courseId).success) throw new Error('Invalid managed directory identity')
  verifyFileNames(courseId, rows)
  if (!identityAt(join(store.path, ROOT_NAME))) return []
  const root = existingChild(store, ROOT_NAME)
  if (!identityAt(join(root.path, courseId))) return []
  const folder = existingChild(root, courseId)
  const initial = identityAt(folder.path)
  assert(initial, 'Managed directory is missing')
  const groups = [...listManagedNames(folder)].map(([id, names]) =>
    exactSlots(store, folder, initial, courseId, id, rows, names),
  )
  folder.verify()
  assert(unchanged(initial, identityAt(folder.path)), 'Managed directory changed')
  return groups
}

function verifyFileNames(courseId: string, rows: ReadonlyMap<string, unknown>) {
  for (const [key, raw] of rows) {
    const metadata = readCourseFileMetadata(key, raw)
    if (
      !metadata ||
      metadata.courseId !== courseId ||
      metadata.relativePath !== finalCourseFileName(metadata.fileId)
    )
      throw new Error('Unknown file metadata placement')
  }
}

function listManagedNames(folder: OwnedDirectory) {
  const namesByFile = new Map<string, string[]>()
  for (const name of readdirSync(folder.path).sort()) {
    const id = finalId(name) ?? temporaryCourseFileId(name) ?? courseCleanupId(name)
    if (!id) throw new Error('Unknown managed file name')
    const group = namesByFile.get(id) ?? []
    group.push(name)
    namesByFile.set(id, group)
  }
  return namesByFile
}
