import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'

import { test } from 'vitest'

import {
  coverageProblems,
  headingKeys,
  parseScreenGroups,
  parseTask,
} from '../../scripts/roadmap/coverage.ts'

const root = new URL('../../', import.meta.url)
const read = (path: string): string => readFileSync(new URL(path, root), 'utf8')

const task = (id: string, lines: string): string =>
  `# ${id}: Title\n\n**Blocked by:** None (can start immediately).\n\n${lines}\n\n- [ ] one\n`

test('heading keys keep section numbers and name unnumbered subsections by their parent', () => {
  const text = '# Title\n\n## 1. One\n\n### 1.1. Sub\n\n### Free text\n\n#### 1.1.1. Deep\n'
  assert.deepEqual(headingKeys(text), ['§1', '§1.1', '§1.1 › Free text', '§1.1.1'])
})

test('a Task file gives its blockers, owned and shared items and criteria', () => {
  const text = [
    '# 07: Read a text step',
    '',
    '**Blocked by:** 05, 06',
    '**Owns:** PRD §9.2, §7.2; TD —; scenarios 4, 5; screens TEXT-STEP, C-14',
    '**Shares:** PRD §3; scenarios 13',
    '',
    '- [ ] a',
    '- [ ] b',
  ].join('\n')
  assert.deepEqual(parseTask('07-read-text-step.md', text), {
    id: '07',
    blockedBy: ['05', '06'],
    owns: ['PRD §9.2', 'PRD §7.2', 'S4', 'S5', 'TEXT-STEP', 'C-14'],
    shares: ['PRD §3', 'S13'],
    criteria: 2,
  })
})

test('screen groups come from the rule table of screens.md', () => {
  const text =
    '| Group | Rule | States | Owner |\n| --- | --- | --- | --- |\n| `LIB` | `^(All\\|Done) / ` | 2 | 05 |\n'
  assert.deepEqual(parseScreenGroups(text), [{ group: 'LIB', rule: '^(All|Done) / ' }])
})

const universe = {
  prd: ['§1'],
  td: ['§2'],
  scenarios: 2,
  components: ['C-01'],
  groups: [{ group: 'LIB', rule: '^Courses / ' }],
  states: ['Courses / All'],
}

test('complete, single ownership has no problems', () => {
  const tasks = [
    parseTask('01-a.md', task('01', '**Owns:** PRD §1; TD §2; scenarios 1, 2; screens LIB, C-01')),
  ]
  assert.deepEqual(coverageProblems(tasks, universe), [])
})

test('a missing owner, a second owner, an unknown key and a state outside every rule are reported', () => {
  const tasks = [
    parseTask('01-a.md', task('01', '**Owns:** PRD §1; TD §2; scenarios 1; screens LIB, C-01')),
    parseTask('02-b.md', task('02', '**Owns:** PRD §1, §9; screens LIB\n**Shares:** scenarios 7')),
  ]
  assert.deepEqual(coverageProblems(tasks, { ...universe, states: ['Courses / All', 'Other'] }), [
    'S2 has no owner',
    'PRD §1 is owned by 01, 02',
    'LIB is owned by 01, 02',
    '02 names unknown PRD §9',
    '02 names unknown S7',
    'state "Other" matches 0 screen groups',
  ])
})

test('blockers must exist and form no cycle, and a Task has at most five criteria', () => {
  const six = '\n- [ ] 1\n- [ ] 2\n- [ ] 3\n- [ ] 4\n- [ ] 5\n- [ ] 6'
  const tasks = [
    parseTask(
      '01-a.md',
      `${task('01', '**Owns:** PRD §1; TD §2; scenarios 1, 2; screens LIB, C-01')}${six}`.replace(
        'None (can start immediately).',
        '02',
      ),
    ),
    parseTask('02-b.md', task('02', '').replace('None (can start immediately).', '01, 09')),
  ]
  assert.deepEqual(coverageProblems(tasks, universe), [
    '01 has 7 criteria, more than 5',
    '02 is blocked by unknown 09',
    'blockers form a cycle through 01, 02',
  ])
})

test('the roadmap covers the PRD, the technical design, the scenarios and every design state', () => {
  const dir = '.scratch/dsh-learn-roadmap/issues/'
  const tasks = readdirSync(new URL(dir, root))
    .filter((file) => file.endsWith('.md'))
    .map((file) => parseTask(file, read(`${dir}${file}`)))
  const index = JSON.parse(
    read('.scratch/design-preparation-2026-11-17/handoff-state-index.json'),
  ) as {
    states: { name: string }[]
  }
  assert.equal(index.states.length, 497)
  const problems = coverageProblems(tasks, {
    prd: headingKeys(read('.scratch/dsh-learn/prd.md')),
    td: headingKeys(read('.scratch/dsh-learn/technical-design.md')),
    scenarios: 30,
    components: Array.from({ length: 16 }, (_, i) => `C-${String(i + 1).padStart(2, '0')}`),
    groups: parseScreenGroups(read('.scratch/dsh-learn-roadmap/screens.md')),
    states: index.states.map((state) => state.name),
  })
  assert.deepEqual(problems, [])
})
