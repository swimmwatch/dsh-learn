import { once } from 'node:events'

import { tryAcquireProfileLock } from '../../../packages/learn/src/host/storage/profile-lock.ts'

const database = process.argv[2]
if (!database) throw new Error('Expected the database path')
const lock = await tryAcquireProfileLock(database)
if (process.send) {
  const disconnected = once(process, 'disconnect')
  process.send(lock.status)
  await disconnected
} else {
  process.stdout.write(`${lock.status}\n`)
}
if (lock.status === 'acquired') await lock.release()
