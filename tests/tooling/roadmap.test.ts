import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'

import { test } from 'vitest'

import {
  codeNames,
  contractProblems,
  parseOperations,
  parseRules,
} from '../../scripts/roadmap/contracts.ts'
import {
  coverageProblems,
  headingKeys,
  milestoneProblems,
  parseMilestones,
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
    '**Owns:** PRD §9.2, §7.2; TD —; scenarios 4, 5; screens TEXT-STEP, C-14; rules STEP; operations `getStep`, `learn_step_read:step`',
    '**Shares:** PRD §3; scenarios 13',
    '',
    '- [ ] a',
    '- [ ] b',
  ].join('\n')
  assert.deepEqual(parseTask('07-read-text-step.md', text), {
    id: '07',
    blockedBy: ['05', '06'],
    owns: [
      ...['PRD §9.2', 'PRD §7.2', 'S4', 'S5', 'TEXT-STEP', 'C-14'],
      ...['rules STEP', 'operation getStep', 'operation learn_step_read:step'],
    ],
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
  rules: [],
  operations: [],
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

test('every rule group and every operation has exactly one owner', () => {
  const owns = '**Owns:** PRD §1; TD §2; scenarios 1, 2; screens LIB, C-01'
  const tasks = [
    parseTask('01-a.md', task('01', `${owns}; rules LIB; operations \`listCourses\``)),
    parseTask('02-b.md', task('02', '**Owns:** operations `listCourses`, `getCourse`')),
  ]
  const known = { rules: ['LIB', 'NAV'], operations: ['listCourses'] }
  assert.deepEqual(coverageProblems(tasks, { ...universe, ...known }), [
    'rules NAV has no owner',
    'operation listCourses is owned by 01, 02',
    '02 names unknown operation getCourse',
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

test('operation owners come from every catalogue table with a Task column', () => {
  const text = [
    '| Операция | Механизм | Задача | Правила |',
    '| --- | --- | --- | --- |',
    '| `getStep` | RPC `a\\|b` | 08 | STEP |',
    '',
    '| Операция | Параметры |',
    '| --- | --- |',
    '| `getStep` | `stepId` |',
    '',
    '| Операция | Назначение | Задача |',
    '| --- | --- | --- |',
    '| `learn_step_read:step` | Прочитать | 13 |',
  ].join('\n')
  assert.deepEqual(
    [...parseOperations(text)],
    [
      ['getStep', '08'],
      ['learn_step_read:step', '13'],
    ],
  )
})

test('rules are the table rows that start with a rule ID', () => {
  const text = '| LIB-01 | One |\n| C-13 | Sheet |\n| Text | LIB-02 |\nLIB-03\n| NAV-10 | Two |\n'
  assert.deepEqual(parseRules(text), ['LIB-01', 'NAV-10'])
})

const catalogue = {
  operations: new Set(['listCourses', 'getCourse']),
  rules: new Set(['LIB-01', 'LIB-02', 'NAV-01']),
  names: new Set(['listCourses', 'getCourse', 'learn_step_read:step', 'dsh-learn/invalid-input']),
}
const owner = { id: '05', owns: ['PRD §1', 'rules LIB', 'operation listCourses'] }
const NO_PANEL = '**Designs:** none: this Task has no panel screen.'
const described = (changes: Record<string, string> = {}): string =>
  `${NO_PANEL}\n\n` +
  Object.entries<string>({
    Context: 'Now.',
    Goal: 'One.',
    Scope: 'Uses `learn_step_read:step`.',
    'Business logic': 'LIB-01–LIB-02: the list. UTF-16 is not a rule.',
    Data: 'None: nothing is stored.',
    Contract: '| Operation | Output |\n| --- | --- |\n| `listCourses` | page |\n| `limit` | 5 |',
    Dependencies: 'None. It starts first.',
    'Acceptance Criteria': '- [ ] One.',
    Testing: 'Reports `dsh-learn/invalid-input`.',
    'Out of Scope': '`getCourse`.',
    ...changes,
  })
    .map(([title, body]) => `## ${title}\n\n${body}\n\n`)
    .join('')

test('a Task with its rules, data and owned operations has no contract problems', () => {
  assert.deepEqual(contractProblems(owner, described(), catalogue), [])
})

test('missing, misplaced and empty sections are reported', () => {
  const text = described({ Data: 'None.', Goal: '' })
  assert.deepEqual(contractProblems(owner, text, catalogue), [
    '05 leaves "Goal" empty or gives no reason for "None"',
    '05 leaves "Data" empty or gives no reason for "None"',
  ])
  assert.deepEqual(contractProblems(owner, text.replace('## Data', '## Entities'), catalogue), [
    '05 has no section "Data"',
  ])
  assert.deepEqual(contractProblems(owner, `## Testing\n\nOne.\n\n${described()}`, catalogue), [
    '05 has its sections in another order',
  ])
})

test('only the exact line about no panel screen frees a Task from the panel line', () => {
  const line =
    '**Panel.** React components inside the DSH Learn tab of Better Sidebar `0.36.0`; [platform rules](../map.md#panel-platform).'
  const missing = ['05 has no "Panel" line in Scope']
  for (const designs of [
    'LIB-LIST, C-01',
    'none of its own: one line on a board.',
    'none: later.',
  ]) {
    const text = described().replace(NO_PANEL, `**Designs:** ${designs}`)
    assert.deepEqual(contractProblems(owner, text, catalogue), missing, designs)
    const scope = described({ Scope: `- ${line} Uses \`visible\`.` })
    assert.deepEqual(contractProblems(owner, scope.replace(NO_PANEL, designs), catalogue), [])
  }
  assert.deepEqual(contractProblems(owner, described().replace(NO_PANEL, ''), catalogue), missing)
})

test('operations, names and rules that are missing, foreign or unknown are reported', () => {
  const text = described({
    Scope: '`listCourse`, `learn_step_read:lesson`, `dsh-learn/wrong`, `limit` and NAV-99.',
    'Business logic': 'NAV-01.',
    Contract: '| Operation |\n| --- |\n| `getCourse` |',
  })
  assert.deepEqual(contractProblems(owner, text, catalogue), [
    '05 does not describe its operation listCourses in the Contract table',
    '05 describes getCourse, which it does not own',
    '05 cites no rule of its group LIB in "Business logic"',
    '05 names unknown listCourse',
    '05 names unknown learn_step_read:lesson',
    '05 names unknown dsh-learn/wrong',
    '05 cites unknown rule NAV-99',
  ])
})

const markdownIn = (dir: string): string[] =>
  readdirSync(new URL(dir, root), { recursive: true, encoding: 'utf8' })
    .filter((file) => file.endsWith('.md'))
    .map((file) => read(`${dir}${file.replaceAll('\\', '/')}`))

const issues = '.scratch/dsh-learn-roadmap/issues/'
const files = readdirSync(new URL(issues, root))
  .filter((file) => file.endsWith('.md'))
  .map((file) => ({ text: read(`${issues}${file}`), file }))
const roadmap = files.map(({ file, text }) => parseTask(file, text))
const owners = parseOperations(read('docs/contracts/operations.md'))
const documents = {
  operations: new Set(owners.keys()),
  rules: new Set(markdownIn('docs/business-logic/').flatMap(parseRules)),
  names: new Set(markdownIn('docs/contracts/').flatMap(codeNames)),
}

test('the roadmap covers the PRD, the technical design, the scenarios, every design state, rule group and operation', () => {
  const index = JSON.parse(
    read('.scratch/design-preparation-2026-11-17/handoff-state-index.json'),
  ) as {
    states: { name: string }[]
  }
  assert.equal(index.states.length, 497)
  assert.ok(documents.operations.size > 100 && documents.rules.size > 1500)
  const problems = coverageProblems(roadmap, {
    prd: headingKeys(read('.scratch/dsh-learn/prd.md')),
    td: headingKeys(read('.scratch/dsh-learn/technical-design.md')),
    scenarios: 30,
    components: Array.from({ length: 16 }, (_, i) => `C-${String(i + 1).padStart(2, '0')}`),
    groups: parseScreenGroups(read('.scratch/dsh-learn-roadmap/screens.md')),
    states: index.states.map((state) => state.name),
    rules: [...new Set([...documents.rules].map((rule) => rule.slice(0, rule.indexOf('-'))))],
    operations: [...documents.operations],
  })
  assert.deepEqual(problems, [])
})

for (const [index, { file, text }] of files.entries()) {
  const parsed = roadmap[index]
  assert.ok(parsed)
  test(`Task ${parsed.id} describes its business logic, data and contract`, () => {
    assert.deepEqual(contractProblems(parsed, text, documents), [], file)
  })
}

test('a Task outside the milestones, an early acceptance and an early start are reported', () => {
  const milestones = parseMilestones(
    '| 1 | Read | 01, 02 | 71 | 64 |\n| 2 | Study | 03 | 72 | 65 |\n',
  )
  const blocked = (id: string, by: string) => parseTask(`${id}-a.md`, `**Blocked by:** ${by}\n`)
  const none = 'None (can start immediately).'
  const first = [blocked('01', none), blocked('02', '01')]
  const good = [...first, blocked('71', '01, 02'), blocked('64', '01, 02')]
  const end = [blocked('72', '03'), blocked('65', '03')]
  assert.deepEqual(milestoneProblems([...good, blocked('03', '64, 71'), ...end], milestones), [])
  const early = [...first, blocked('71', '02'), blocked('64', '01')]
  assert.deepEqual(
    milestoneProblems([...early, blocked('03', '02'), ...end, blocked('04', '65')], milestones),
    [
      '04 is not in exactly one milestone',
      '71 does not wait for 01',
      '64 does not wait for 02',
      '03 does not wait for 64',
      '03 does not wait for 71',
    ],
  )
})

test('only final documentation omits refactoring and all milestone gates still hold', () => {
  const milestones = parseMilestones(read('.scratch/dsh-learn-roadmap/map.md'))
  assert.equal(milestones.length, 7)
  assert.deepEqual(
    milestones.map(({ refactoring }) => refactoring),
    ['71', '72', '73', '74', '75', '76', null],
  )
  assert.deepEqual(milestones.at(-1), { tasks: ['92'], refactoring: null, acceptance: '93' })
  assert.deepEqual(milestoneProblems(roadmap, milestones), [])
  const earlyDocumentation = roadmap.map((task) =>
    task.id === '92' ? { ...task, blockedBy: ['69'] } : task,
  )
  assert.deepEqual(milestoneProblems(earlyDocumentation, milestones), ['92 does not wait for 76'])
  const earlyAcceptance = roadmap.map((task) =>
    task.id === '93' ? { ...task, blockedBy: [] } : task,
  )
  assert.deepEqual(milestoneProblems(earlyAcceptance, milestones), ['93 does not wait for 92'])
})

test('documents that still change are cited by section, not by line', () => {
  const byLine = /\b(?:prd|technical-design|onboarding|GLOSSARY)\.md#L\d/
  for (const dir of ['docs/business-logic/', 'docs/contracts/', issues]) {
    const cited = markdownIn(dir).flatMap((text) =>
      text.split('\n').filter((line) => byLine.test(line)),
    )
    assert.deepEqual(cited, [], dir)
  }
})

test('every Task names its own card on the board', () => {
  const cards = files.map(({ text }) => /^\*\*Issue:\*\* #(\d+)$/m.exec(text)?.[1])
  assert.deepEqual(
    files.filter((_, index) => cards[index] === undefined).map(({ file }) => file),
    [],
  )
  assert.equal(new Set(cards).size, files.length)
})

test('operations.md names the same owners as the roadmap', () => {
  const ownerInRoadmap = (name: string): string | undefined =>
    roadmap.find((entry) => entry.owns.includes(`operation ${name}`))?.id
  const problems = [...owners]
    .filter(([name, id]) => ownerInRoadmap(name) !== id)
    .map(([name, id]) => `${name}: ${id} in operations.md, ${ownerInRoadmap(name) ?? 'none'} here`)
  assert.deepEqual(problems, [])
})
