import { type BigIntStats, close, fstatSync } from 'node:fs'
import { promisify } from 'node:util'

import { bindCourseFilePlacement } from './course-file-placement.ts'
import { HardLinkUnsupported, ownedCoursePath } from './owned-course-path.ts'
import type { OwnedDirectory } from './owned-directory-chain.ts'
import { writeVerifiedCourseBytes } from './staged-course-bytes.ts'
import { StoreError } from './store-error.ts'

const closeFile = promisify(close)

type DisplayMetadata<Role extends string> = {
  role: Role
  audience: 'browser' | 'server'
  fileName: string
  mediaType: string
}

/**
 * @param store The directory identity retained by the profile lock acquisition.
 * @param courseId The owning course UUID.
 * @param source The byte stream supplied by the caller.
 * @param display Descriptive attributes, never used for placement.
 * @returns Immutable metadata and the staging proof to retire after a durable reference.
 */
export async function stageCourseFile<Role extends string>(
  store: OwnedDirectory,
  courseId: string,
  source: AsyncIterable<Uint8Array>,
  display: DisplayMetadata<Role>,
) {
  const { role, audience, fileName, mediaType } = display
  try {
    const placement = ownedCoursePath(store, courseId)
    const file = placement.openTemporary()
    let unpublished: BigIntStats | undefined
    try {
      const opened = fstatSync(file, { bigint: true })
      unpublished = opened
      placement.assertWritable(opened)
      const { byteSize, checksum } = await writeVerifiedCourseBytes(file, source, () => {
        placement.assertWritable(opened)
      })
      const { fileId, relativePath } = placement
      const createdAt = new Date().toISOString()
      const verified = { fileId, courseId, relativePath, byteSize, checksum, createdAt }
      const metadata = { ...verified, role, audience, fileName, mediaType }
      const bound = bindCourseFilePlacement(store, metadata)
      const retire = placement.publish(opened)
      unpublished = undefined
      return { file: bound, retire }
    } finally {
      try {
        // Keep the handle open while checking ownership so its inode cannot be reused.
        if (unpublished) placement.removeTemporary(unpublished)
      } catch {
        // An ambiguous or inaccessible temporary file is left for fenced recovery.
      }
      await closeFile(file).catch(() => {})
    }
  } catch (error) {
    const full = error instanceof Error && 'code' in error && error.code === 'ENOSPC'
    const failure = new StoreError(
      { kind: 'write-failed', reason: full ? 'disk-full' : 'backend-error' },
      'Запись не сохранена.',
    )
    if (error instanceof HardLinkUnsupported)
      Object.defineProperty(failure, 'cause', { value: 'hard-link-unsupported' })
    throw failure
  }
}
