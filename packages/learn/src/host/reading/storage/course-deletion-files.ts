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
} from 'node:fs'
import { join } from 'node:path'

import {
  courseCleanupId,
  finalCourseFileName,
  ROOT_NAME,
  temporaryCourseFileId,
} from '../../storage/course-file-names.ts'
import { bindCourseFilePlacement, isCourseFilePair } from '../../storage/course-file-placement.ts'
import {
  existingChild,
  identityAt,
  type OwnedDirectory,
  sameIdentity,
} from '../../storage/owned-directory-chain.ts'
import { formatChecksum, recordId } from '../../storage/record-formats.ts'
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

  const where = provedPlacement(leftoverCleanupPaths(folder, { courseId, fileId }), raw)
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
  return names.map((name) => {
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
}

/**
 * Read every name in the course directory; never silently skip an unknown placement.
 * @param store The retained directory proof of the selected profile.
 * @returns A physical snapshot function accepting classified metadata from that profile.
 */
export const bindCourseDeletionFiles =
  (store: OwnedDirectory) => (courseId: string, rows: ReadonlyMap<string, unknown>) => {
    store.verify()
    if (!recordId.safeParse(courseId).success) throw new Error('Invalid managed directory identity')
    verifyFileNames(courseId, rows)
    if (!identityAt(join(store.path, ROOT_NAME))) return []
    const root = existingChild(store, ROOT_NAME)
    if (!identityAt(join(root.path, courseId))) return []
    const folder = existingChild(root, courseId)
    const initial = identityAt(folder.path)
    assert(initial, 'Managed directory is missing')
    const files = [...listManagedNames(folder)].flatMap(([id, names]) =>
      exactSlots(store, folder, initial, courseId, id, rows, names),
    )
    folder.verify()
    assert(unchanged(initial, identityAt(folder.path)), 'Managed directory changed')
    return files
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
