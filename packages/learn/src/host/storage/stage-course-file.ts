import { createHash } from 'node:crypto'
import type { BigIntStats } from 'node:fs'
import { open } from 'node:fs/promises'

import { ownedCoursePath } from './owned-course-path.ts'
import { StoreError } from './store-error.ts'

type DisplayMetadata<Role extends string> = {
  role: Role
  audience: 'browser' | 'server'
  fileName: string
  mediaType: string
}

/**
 * @param databasePath The locked profile's verified database path, not a caller source path.
 * @param courseId The owning course UUID.
 * @param source The byte stream supplied by the caller.
 * @param display Descriptive attributes, never used for placement.
 * @returns Complete immutable metadata without writing a row.
 */
export async function stageCourseFile<Role extends string>(
  databasePath: string,
  courseId: string,
  source: AsyncIterable<Uint8Array>,
  display: DisplayMetadata<Role>,
) {
  const { role, audience, fileName, mediaType } = display
  try {
    const placement = ownedCoursePath(databasePath, courseId)
    const file = await open(placement.temporary, 'wx', 0o600)
    let identity: BigIntStats | undefined
    try {
      identity = await file.stat({ bigint: true })
      const hash = createHash('sha256')
      let byteSize = 0
      for await (const chunk of source) {
        const bytes = Buffer.from(chunk)
        await file.writeFile(bytes)
        hash.update(bytes)
        byteSize += bytes.byteLength
      }
      await file.sync()
      if ((await file.stat({ bigint: true })).size !== BigInt(byteSize))
        throw new Error('Staged course file size differs from the stream')
      const { fileId, relativePath } = placement
      const checksum = `sha256:${hash.digest('hex')}`
      const createdAt = new Date().toISOString()
      const verified = { fileId, courseId, relativePath, byteSize, checksum, createdAt }
      placement.publish(identity)
      return { ...verified, role, audience, fileName, mediaType }
    } finally {
      try {
        // Keep the handle open while checking ownership so its inode cannot be reused.
        if (identity) placement.removeTemporary(identity)
      } catch {
        // An ambiguous or inaccessible temporary file is left for fenced recovery.
      }
      await file.close().catch(() => {})
    }
  } catch (error) {
    const full = error instanceof Error && 'code' in error && error.code === 'ENOSPC'
    throw new StoreError(
      { kind: 'write-failed', reason: full ? 'disk-full' : 'backend-error' },
      'Запись не сохранена.',
    )
  }
}
