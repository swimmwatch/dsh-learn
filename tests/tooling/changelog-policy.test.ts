import assert from 'node:assert/strict'

import { test } from 'vitest'

import manifest from '../../packages/learn/package.json' with { type: 'json' }
import { changelogProblems } from '../../scripts/pr-check/changelog.ts'

const unreleased = '## [Unreleased]\n\n### Fixed\n'
const baseline = {
  manifest,
  changedPaths: ['packages/learn/src/host/index.ts'],
  labels: [],
  body: '',
  prNumber: 91,
  baseChangelog: unreleased,
  headChangelog: unreleased,
}

test.each([
  'packages/learn/package.json',
  'packages/learn/src/host/index.ts',
  'packages/learn/src/client/index.ts',
  'packages/learn/src/shared/page.ts',
  'packages/learn/locale/nested/messages.yml',
  'packages/learn/cordis.patch.yml',
  'packages/learn/icon.svg',
])('a package change without a changelog entry is rejected: %s', (path) => {
  assert.match(changelogProblems({ ...baseline, changedPaths: [path] }).join('\n'), /Unreleased/)
})

test('repository and unlisted package files do not require a changelog entry', () => {
  assert.deepEqual(
    changelogProblems({
      ...baseline,
      changedPaths: [
        'package.json',
        'docs/CONTRIBUTING.md',
        'tests/tooling/package.test.ts',
        'packages/learn/README.md',
        'packages/learn/locales/en.json',
        'packages/learn/src-backup/index.ts',
      ],
    }),
    [],
  )
})

test('a new bullet for the current PR under Unreleased satisfies the changelog policy', () => {
  assert.deepEqual(
    changelogProblems({
      ...baseline,
      changedPaths: [...baseline.changedPaths, 'CHANGELOG.md'],
      headChangelog: `${unreleased}\n- Keep the last valid page (#91)\n`,
    }),
    [],
  )
})

test.each([
  ['different PR number', `${unreleased}\n- Keep the last valid page (#910)\n`],
  [
    'released section',
    `${unreleased}\n## [1.0.0] - 2026-12-25\n\n### Fixed\n\n- Fix paging (#91)\n`,
  ],
  ['only prose', `${unreleased}\nPaging is fixed (#91)\n`],
  ['unknown category', `${unreleased}\n### Notes\n\n- Fix paging (#91)\n`],
  ['commented-out entry', `${unreleased}\n<!--\n- Fix paging (#91)\n-->\n`],
  ['example code', `${unreleased}\n\x60\x60\x60md\n- Fix paging (#91)\n\x60\x60\x60\n`],
])('a changelog edit does not count as an entry: %s', (_name, headChangelog) => {
  assert.match(
    changelogProblems({
      ...baseline,
      changedPaths: [...baseline.changedPaths, 'CHANGELOG.md'],
      headChangelog,
    }).join('\n'),
    /Unreleased/,
  )
})

test('an unchanged or reordered bullet does not satisfy the changelog policy', () => {
  const first = '- Keep the last valid page (#91)\n'
  const second = '- Preserve the listing sort (#59)\n'
  assert.match(
    changelogProblems({
      ...baseline,
      changedPaths: [...baseline.changedPaths, 'CHANGELOG.md'],
      baseChangelog: `${unreleased}\n${first}${second}`,
      headChangelog: `${unreleased}\n${second}${first}`,
    }).join('\n'),
    /Unreleased/,
  )
})

test('a PR reference on the continuation of an Unreleased bullet counts', () => {
  assert.deepEqual(
    changelogProblems({
      ...baseline,
      headChangelog: `${unreleased}\n- Keep the last valid library page\n  after removal (#91).\n`,
    }),
    [],
  )
})

test('the skip label with an explicit reason exempts package changes', () => {
  assert.deepEqual(
    changelogProblems({
      ...baseline,
      labels: ['changelog: skip'],
      body: '## Summary\r\n\r\n- Changelog skip reason: Move internal types without changing behavior.\r\n',
    }),
    [],
  )
})

test('a literal comment opener in fenced evidence does not hide a later skip reason', () => {
  assert.deepEqual(
    changelogProblems({
      ...baseline,
      labels: ['changelog: skip'],
      body: [
        '## Evidence',
        '```html',
        '<!-- sample',
        '```',
        'Changelog skip reason: Move internal types without changing behavior.',
      ].join('\n'),
    }),
    [],
  )
})

test.each([
  '',
  '## Summary\n\nInternal refactoring.',
  'Changelog skip reason:   ',
  'Changelog skip reason: n/a',
  '<!-- Changelog skip reason: Refactoring only. -->',
])('the skip label does not excuse a missing reason: %s', (body) => {
  assert.match(
    changelogProblems({ ...baseline, labels: ['changelog: skip'], body }).join('\n'),
    /Changelog skip reason:/,
  )
})

test('a reason no longer exempts a package change once the current label is removed', () => {
  assert.match(
    changelogProblems({
      ...baseline,
      labels: ['documentation'],
      body: 'Changelog skip reason: Internal refactoring only.',
    }).join('\n'),
    /Unreleased/,
  )
})

test('duplicate sections fail even when the skip label is valid', () => {
  assert.match(
    changelogProblems({
      ...baseline,
      labels: ['changelog: skip'],
      body: 'Changelog skip reason: Internal refactoring only.',
      headChangelog: `${unreleased}\n- First change (#89)\n\n### Fixed ###\n\n- Second change (#90)\n`,
    }).join('\n'),
    /Duplicate.*fixed/i,
  )
})

test('duplicate pending sections fail even for a changelog-only PR', () => {
  assert.match(
    changelogProblems({
      ...baseline,
      changedPaths: ['CHANGELOG.md'],
      headChangelog: `${unreleased}\n### Fixed\n`,
    }).join('\n'),
    /Duplicate.*fixed/i,
  )
})

test('the same category can appear in both pending and released versions', () => {
  assert.deepEqual(
    changelogProblems({
      ...baseline,
      changedPaths: ['CHANGELOG.md'],
      headChangelog: `${unreleased}\n## [1.0.0] - 2026-12-25\n\n### Fixed\n`,
    }),
    [],
  )
})
