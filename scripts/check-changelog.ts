/** Check the PR at two Git commits; read current REST metadata as JSON on stdin. */
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

import manifest from '../packages/learn/package.json' with { type: 'json' }
import { changelogProblems } from './pr-check/changelog.ts'

const root = new URL('../', import.meta.url)
const CHANGELOG_PATH = 'CHANGELOG.md'
const git = (...args: string[]) => execFileSync('git', args, { cwd: root, encoding: 'utf8' })

function commit(value: string | undefined): string {
  if (value === undefined || !/^[\da-f]{40}$/.test(value)) {
    throw new Error('Expected base and head commit SHAs as arguments.')
  }
  return value
}

function readPullRequest() {
  const { number, body, labels } = JSON.parse(readFileSync(0, 'utf8')) as {
    number?: unknown
    body?: unknown
    labels?: unknown
  }
  if (typeof number !== 'number' || !Number.isSafeInteger(number) || number <= 0) {
    throw new Error('Expected a positive pull request number.')
  }
  if (body !== null && typeof body !== 'string') throw new Error('Expected a pull request body.')
  if (!Array.isArray(labels) || !labels.every((label: unknown) => typeof label === 'string')) {
    throw new Error('Expected the current pull request label names.')
  }
  return { prNumber: number, body: body ?? '', labels }
}

function readChangelog(revision: string): string {
  if (git('ls-tree', '--name-only', revision, '--', CHANGELOG_PATH) === '') return ''
  return git('show', `${revision}:${CHANGELOG_PATH}`)
}

try {
  const base = commit(process.argv[2])
  const head = commit(process.argv[3])
  const pullRequest = readPullRequest()
  const ancestor = git('merge-base', base, head).trim()
  // Disabling rename detection includes the old and new paths when files move across package boundaries.
  const changedPaths = git('diff', '--name-only', '--no-renames', '-z', ancestor, head).split('\0')
  const problems = changelogProblems({
    ...pullRequest,
    changedPaths,
    manifest,
    baseChangelog: readChangelog(ancestor),
    headChangelog: readChangelog(head),
  })
  for (const problem of problems) console.error(`check:changelog: ${problem}`)
  if (problems.length > 0) process.exitCode = 1
} catch (error) {
  console.error(`check:changelog: ${error instanceof Error ? error.message : String(error)}`)
  process.exitCode = 1
}
