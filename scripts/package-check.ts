/**
 * Check the packed plugin archive: `node scripts/package-check.ts [archive.tgz]`. Without an
 * archive it packs the current build into a temporary directory first (run it through pnpm).
 */
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { packageProblems, readArchive } from './package-check/archive.ts'

function packCurrentBuild(directory: string): string {
  const pnpm = process.env.npm_execpath
  if (pnpm === undefined) throw new Error('pass an archive, or run through pnpm run check:package')
  const result = spawnSync(process.execPath, [pnpm, 'pack', '--pack-destination', directory], {
    cwd: new URL('../packages/learn/', import.meta.url),
    encoding: 'utf8',
  })
  if (result.status !== 0) throw new Error(`pnpm pack failed:\n${result.stderr}`)
  const archive = readdirSync(directory).find((file) => file.endsWith('.tgz'))
  if (archive === undefined) throw new Error('pnpm pack produced no archive')
  return join(directory, archive)
}

{
  const temporary = mkdtempSync(join(tmpdir(), 'dsh-learn-pack-'))
  try {
    const archive = process.argv[2] ?? packCurrentBuild(temporary)
    const problems = packageProblems(readArchive(readFileSync(archive)))
    for (const problem of problems) console.error(`check:package: ${problem}`)
    if (problems.length > 0) process.exitCode = 1
    else console.log(`check:package: ${archive} is complete`)
  } catch (error) {
    console.error(`check:package: ${error instanceof Error ? error.message : String(error)}`)
    process.exitCode = 1
  } finally {
    rmSync(temporary, { recursive: true, force: true })
  }
}
