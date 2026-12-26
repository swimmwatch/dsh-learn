import assert from 'node:assert/strict'
import fs from 'node:fs'
import { syncBuiltinESMExports } from 'node:module'
import { dirname, join, relative } from 'node:path'

import { courseId, files, publication, withCrashProfile } from './course-crash-profile.ts'

const [, , home, stage] = process.argv
assert.ok(home && stage)
const marker = join(home, 'checkpoint')
function reached(checkpoint: string): never {
  fs.writeFileSync(marker, checkpoint)
  // Hold the exact boundary, including the synchronous link/unlink boundaries.
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 15_000)
  throw new Error('Parent did not terminate the owned writer')
}

if (stage === 'file') {
  // The host resolves the profile path before writing; the writer's argument may name an alias.
  const folder = fs.realpathSync.native(files(home))
  const link = fs.linkSync.bind(fs)
  fs.linkSync = (source, target) => {
    link(source, target)
    if (typeof target !== 'string') return
    const targetFolder = fs.realpathSync.native(dirname(target))
    if (relative(folder, targetFolder) === '') reached('file')
  }
}
syncBuiltinESMExports()

await withCrashProfile(home, async ({ unit }, publish) => {
  const put = unit.putRecord.bind(unit)
  unit.putRecord = async (table, key, raw) => {
    const pending = put(table, key, raw)
    if (stage === 'deciding' && table === 'courses' && key === courseId) reached('deciding')
    await pending
    if (stage === table) reached(table)
  }
  const result = await publish(publication('Replacement', '🔭'.repeat(2001), 1))
  assert.deepEqual(result, { kind: 'confirmed', changeNumber: 2 })
  if (stage === 'acknowledged') reached('acknowledged')
})
