import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import {
  closeSync,
  constants,
  fstatSync,
  lstatSync,
  openSync,
  readFileSync,
  writeFileSync,
} from 'node:fs'

import * as owned from '../../storage/owned-directory-chain.ts'

const digest = (value: string) => createHash('sha256').update(value).digest('hex')
const receiptFormat = /^[0-9a-f]{64}(?: [0-9a-f]{64}){2}$/
const receiptSize = 194n // Three hexadecimal SHA-256 digests and two separators.
const readFlags = constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK
const rowFingerprint = (row: unknown) => digest(JSON.stringify(row))

export const courseCleanupReceipt = (
  folder: owned.OwnedDirectory,
  file: { courseId: string; fileId: string },
  path: string,
) => {
  const owner = () => {
    folder.verify()
    const directory = lstatSync(folder.path, { bigint: true })
    return digest([file.courseId, file.fileId, directory.dev, directory.ino].join('/'))
  }
  const capture = () => {
    const expectedOwner = owner()
    const initial = owned.identityAt(path)
    if (initial?.isFile() !== true || initial.nlink !== 1n || initial.size !== receiptSize) return
    const descriptor = openSync(path, readFlags)
    const unchanged = () => {
      folder.verify()
      const live = owned.identityAt(path)
      return live && owned.sameIdentity(initial, live) && initial.ctimeNs === live.ctimeNs
    }
    try {
      const opened = fstatSync(descriptor, { bigint: true })
      assert(
        owned.sameIdentity(initial, opened) && opened.ctimeNs === initial.ctimeNs,
        'Cleanup receipt changed while opening',
      )
      const raw = readFileSync(descriptor, 'utf8')
      if (!receiptFormat.test(raw) || !unchanged()) return
      const [boundOwner, row, bytes] = raw.split(' ')
      if (boundOwner !== expectedOwner) return
      return {
        bytes,
        matches: (metadata: unknown) => row === rowFingerprint(metadata),
        unchanged,
      }
    } finally {
      closeSync(descriptor)
    }
  }
  return {
    path,
    capture,
    write(metadata: unknown, bytes: string) {
      const value = `${owner()} ${rowFingerprint(metadata)} ${bytes}`
      writeFileSync(path, value, { flag: 'wx', mode: 0o600, flush: true })
      return capture()
    },
  }
}
