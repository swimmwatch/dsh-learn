/**
 * Coverage of the DSH Learn roadmap: every PRD and technical design section, acceptance
 * scenario, design component, design state, group of business rules and operation has exactly
 * one owning Task.
 */

interface Task {
  id: string
  blockedBy: string[]
  owns: string[]
  shares: string[]
  criteria: number
}

interface ScreenGroup {
  group: string
  rule: string
}

interface Milestone {
  tasks: string[]
  refactoring: string | null
  acceptance: string
}

interface Universe {
  prd: string[]
  td: string[]
  scenarios: number
  components: string[]
  groups: ScreenGroup[]
  states: string[]
  rules: string[]
  operations: string[]
}

const MAX_CRITERIA = 5

const KEY_PREFIX: Partial<Record<string, string>> = {
  PRD: 'PRD ',
  TD: 'TD ',
  scenarios: 'S',
  rules: 'rules ',
  operations: 'operation ',
}

/**
 * Keys of the numbered headings of a document; an unnumbered heading is named after the
 * numbered heading above it, as `§5 › Title`.
 * @param markdown - document text.
 * @returns keys in document order.
 */
export function headingKeys(markdown: string): string[] {
  const keys: string[] = []
  let parent = ''
  for (const [, title] of markdown.matchAll(/^#{2,6} (.+)$/gm)) {
    const number = /^(\d+(?:\.\d+)*)\.? /.exec(title ?? '')?.[1]
    if (number !== undefined) {
      parent = `§${number}`
      keys.push(parent)
    } else if (parent !== '') keys.push(`${parent} › ${title?.trim() ?? ''}`)
  }
  return keys
}

// "PRD §1, §2; TD —; scenarios 4, 5; screens A, C-01; rules LIB; operations `getStep`" →
// PRD §1, PRD §2, S4, S5, A, C-01, rules LIB, operation getStep.
function items(line: string | undefined): string[] {
  if (line === undefined) return []
  return line.split(';').flatMap((part) => {
    const [, kind = '', list = ''] =
      /^\s*(PRD|TD|scenarios|screens|rules|operations) (.*)$/.exec(part) ?? []
    const values = list
      .split(',')
      .map((value) => value.trim().replaceAll('`', ''))
      .filter((value) => value !== '' && value !== '—')
    const prefix = KEY_PREFIX[kind] ?? ''
    return values.map((value) => prefix + value)
  })
}

const field = (text: string, name: string): string | undefined =>
  new RegExp(`^\\*\\*${name}:\\*\\* (.*)$`, 'm').exec(text)?.[1]

/**
 * Read a roadmap Task file.
 * @param file - file name, `<NN>-<slug>.md`.
 * @param text - file text.
 * @returns the Task's identifier, blockers, owned and shared items and criteria count.
 */
export function parseTask(file: string, text: string): Task {
  const blocked = field(text, 'Blocked by') ?? ''
  return {
    id: file.slice(0, file.indexOf('-')),
    blockedBy: /^None\b/.test(blocked) ? [] : blocked.split(',').map((id) => id.trim()),
    owns: items(field(text, 'Owns')),
    shares: items(field(text, 'Shares')),
    criteria: [...text.matchAll(/^- \[[ x]\] /gm)].length,
  }
}

/**
 * Read the screen group rules from the table of screens.md: `| \`GROUP\` | \`rule\` | …`.
 * @param markdown - text of screens.md.
 * @returns groups with their regular expressions over design state names.
 */
export function parseScreenGroups(markdown: string): ScreenGroup[] {
  return [...markdown.matchAll(/^\| `([A-Z][A-Z-]+)` \| `([^`]+)` \|/gm)].map(
    // A Markdown table cell escapes the alternation bar as `\|`.
    ([, group = '', rule = '']) => ({ group, rule: rule.replaceAll('\\|', '|') }),
  )
}

// Tasks that their own blockers reach again.
function cycle(tasks: Task[]): string[] {
  const blockers = new Map(tasks.map((task) => [task.id, task.blockedBy]))
  const looping = tasks.filter((task) =>
    task.blockedBy.some((id) => reaches(blockers, id, task.id)),
  )
  if (looping.length === 0) return []
  return [`blockers form a cycle through ${looping.map((task) => task.id).join(', ')}`]
}

function reaches(blockers: Map<string, string[]>, from: string, to: string): boolean {
  const seen = new Set<string>()
  const stack = [from]
  for (let id = stack.pop(); id !== undefined; id = stack.pop()) {
    if (id === to) return true
    if (seen.has(id)) continue
    seen.add(id)
    stack.push(...(blockers.get(id) ?? []))
  }
  return false
}

function ownershipProblems(tasks: Task[], keys: string[]): string[] {
  const known = new Set(keys)
  const problems = keys.flatMap((key) => {
    const owners = tasks.filter((task) => task.owns.includes(key)).map((task) => task.id)
    if (owners.length === 1) return []
    return [owners.length === 0 ? `${key} has no owner` : `${key} is owned by ${owners.join(', ')}`]
  })
  for (const task of tasks) {
    const unknown = [...task.owns, ...task.shares].filter((key) => !known.has(key))
    problems.push(...unknown.map((key) => `${task.id} names unknown ${key}`))
  }
  return problems
}

function stateProblems(groups: ScreenGroup[], states: string[]): string[] {
  const rules = groups.map(({ group, rule }) => ({ group, pattern: new RegExp(rule) }))
  const problems = states.flatMap((state) => {
    const matching = rules.filter(({ pattern }) => pattern.test(state)).length
    return matching === 1 ? [] : [`state "${state}" matches ${String(matching)} screen groups`]
  })
  for (const { group, pattern } of rules) {
    if (!states.some((state) => pattern.test(state))) problems.push(`${group} matches no state`)
  }
  return problems
}

function taskProblems(tasks: Task[]): string[] {
  const ids = new Set(tasks.map((task) => task.id))
  return tasks.flatMap((task) => [
    ...(task.criteria > MAX_CRITERIA
      ? [`${task.id} has ${String(task.criteria)} criteria, more than ${String(MAX_CRITERIA)}`]
      : []),
    ...task.blockedBy
      .filter((id) => !ids.has(id))
      .map((id) => `${task.id} is blocked by unknown ${id}`),
  ])
}

/**
 * Read the milestones from the table of the map: `| 1 | text | 01, 02 | 71 | 64 |`.
 * @param markdown - text of map.md.
 * @returns milestones in order.
 */
export function parseMilestones(markdown: string): Milestone[] {
  return [
    ...markdown.matchAll(/^\| \d \| [^|]+ \| (\d\d(?:, \d\d)*) \| (\d\d|—) \| (\d\d) \|$/gm),
  ].map(([, tasks = '', refactoring = '', acceptance = '']) => ({
    tasks: tasks.split(', '),
    refactoring: refactoring === '—' ? null : refactoring,
    acceptance,
  }))
}

/**
 * List where the roadmap would not stop for the owner between two milestones.
 * @param tasks - parsed Task files.
 * @param milestones - milestones in order.
 * @returns Problems; only the terminal milestone may omit the refactoring gate.
 */
export function milestoneProblems(tasks: Task[], milestones: Milestone[]): string[] {
  const blockers = new Map(tasks.map((task) => [task.id, task.blockedBy]))
  const gates = ({ refactoring, acceptance }: Milestone) =>
    refactoring === null ? [acceptance] : [refactoring, acceptance]
  const listed = milestones.flatMap((milestone) => [...milestone.tasks, ...gates(milestone)])
  return [
    ...tasks
      .filter(({ id }) => listed.filter((other) => other === id).length !== 1)
      .map(({ id }) => `${id} is not in exactly one milestone`),
    ...milestones.flatMap((milestone, index) => {
      const previous = milestones[index - 1]
      const before = previous ? gates(previous).toReversed() : []
      return [
        ...(milestone.refactoring === null && index < milestones.length - 1
          ? [`milestone ${String(index + 1)} is missing its refactoring`]
          : []),
        ...gates(milestone).flatMap((last) =>
          milestone.tasks
            .filter((id) => !blockers.get(last)?.includes(id))
            .map((id) => `${last} does not wait for ${id}`),
        ),
        ...before.flatMap((last) =>
          milestone.tasks
            .filter((id) => !reaches(blockers, id, last))
            .map((id) => `${id} does not wait for ${last}`),
        ),
      ]
    }),
  ]
}

/**
 * List what the roadmap does not cover exactly once.
 * @param tasks - parsed Task files.
 * @param universe - every item that needs an owner, and the design state names.
 * @returns problems; empty when every item has exactly one owner.
 */
export function coverageProblems(tasks: Task[], universe: Universe): string[] {
  const keys = [
    ...Array.from({ length: universe.scenarios }, (_, i) => `S${String(i + 1)}`),
    ...universe.prd.map((key) => `PRD ${key}`),
    ...universe.td.map((key) => `TD ${key}`),
    ...universe.components,
    ...universe.groups.map(({ group }) => group),
    ...universe.rules.map((group) => `rules ${group}`),
    ...universe.operations.map((name) => `operation ${name}`),
  ]
  return [
    ...ownershipProblems(tasks, keys),
    ...stateProblems(universe.groups, universe.states),
    ...taskProblems(tasks),
    ...cycle(tasks),
  ]
}
