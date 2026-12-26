/**
 * Business logic and contracts in the DSH Learn roadmap: every operation of the catalogue is
 * described by the Task that owns it, and Tasks cite only rules and names that exist.
 */

interface DescribedTask {
  id: string
  owns: string[]
}

interface Catalogue {
  operations: ReadonlySet<string>
  rules: ReadonlySet<string>
  /** Every name in backticks in `docs/contracts/`: operations, tools, error codes, internal calls. */
  names: ReadonlySet<string>
}

const SECTIONS = [
  'Context',
  'Goal',
  'Scope',
  'Business logic',
  'Data',
  'Contract',
  'Dependencies',
  'Acceptance Criteria',
  'Testing',
  'Out of Scope',
]

// Required in the Scope of every Task that does not say it builds no part of the panel.
const PANEL_LINE =
  '**Panel.** React components inside the DSH Learn tab of Better Sidebar `0.36.0`; [platform rules](../map.md#panel-platform).'

const RULE_ID = /\b[A-Z]{2,}-\d{2,}\b/g
// Agent operations, error codes and camelCase calls such as `listCourses`.
const CONTRACT_NAME =
  /^(?:learn_[\w:-]+|dsh-learn\/[a-z-]+|(?:download|get|grant|list|mark|reset|resolve|retry|save|start|submit|upload|watch)[A-Z]\w*)$/

/**
 * Names written as inline code.
 * @param markdown - document text.
 * @returns the text of every code span, in document order.
 */
export function codeNames(markdown: string): string[] {
  return [...markdown.matchAll(/`([^`\n]+)`/g)].map(([, name = '']) => name)
}

const ruleIds = (markdown: string): string[] => markdown.match(RULE_ID) ?? []

const group = (rule: string): string => rule.slice(0, rule.indexOf('-'))

function cells(row: string): string[] {
  return row
    .split(/(?<!\\)\|/)
    .slice(1, -1)
    .map((cell) => cell.trim())
}

/**
 * Read the owner of every operation from the tables of operations.md whose first column is
 * `Операция` and that have a column `Задача`.
 * @param markdown - text of operations.md.
 * @returns operation names with the owning Task.
 */
export function parseOperations(markdown: string): Map<string, string> {
  const owners = new Map<string, string>()
  let column = -1
  for (const line of markdown.split('\n')) {
    const row = cells(line)
    const operation = /^`(.+)`$/.exec(row[0] ?? '')?.[1]
    if (row[0] === 'Операция') column = row.indexOf('Задача')
    else if (row.length === 0) column = -1
    else if (column > 0 && operation !== undefined) owners.set(operation, row[column] ?? '')
  }
  return owners
}

/**
 * Read the rules that a business logic document defines: rows of its tables that start with an ID.
 * @param markdown - document text.
 * @returns rule IDs; component sheets such as `C-13` are not rules.
 */
export function parseRules(markdown: string): string[] {
  return [...markdown.matchAll(/^\| ([A-Z]{2,}-\d{2,}) \|/gm)].map(([, id = '']) => id)
}

function sections(text: string): Map<string, string> {
  return new Map(
    text
      .split(/^## /m)
      .slice(1)
      .map((part) => {
        const end = part.indexOf('\n')
        return [part.slice(0, end).trim(), part.slice(end).trim()]
      }),
  )
}

function sectionProblems(found: Map<string, string>): string[] {
  const missing = SECTIONS.filter((name) => !found.has(name))
  if (missing.length > 0) return missing.map((name) => `has no section "${name}"`)
  const order = [...found.keys()].filter((name) => SECTIONS.includes(name))
  return [
    ...(order.join() === SECTIONS.join() ? [] : ['has its sections in another order']),
    ...SECTIONS.filter((name) => /^(?:None\W*)?$/.test(found.get(name) ?? '')).map(
      (name) => `leaves "${name}" empty or gives no reason for "None"`,
    ),
  ]
}

const owned = (task: DescribedTask, kind: 'operation' | 'rules'): string[] =>
  task.owns.filter((key) => key.startsWith(`${kind} `)).map((key) => key.slice(kind.length + 1))

function operationProblems(task: DescribedTask, contract: string, catalogue: Catalogue): string[] {
  const own = owned(task, 'operation')
  const described = contract
    .split('\n')
    .map((line) => /^`(.+)`$/.exec(cells(line)[0] ?? '')?.[1] ?? '')
    .filter((name) => catalogue.operations.has(name))
  return [
    ...own
      .filter((name) => !described.includes(name))
      .map((name) => `does not describe its operation ${name} in the Contract table`),
    ...described
      .filter((name) => !own.includes(name))
      .map((name) => `describes ${name}, which it does not own`),
  ]
}

function nameProblems(text: string, catalogue: Catalogue): string[] {
  const groups = new Set([...catalogue.rules].map(group))
  return [
    ...codeNames(text)
      .filter((name) => CONTRACT_NAME.test(name) && !catalogue.names.has(name))
      .map((name) => `names unknown ${name}`),
    ...ruleIds(text)
      .filter((id) => {
        const knownGroup = groups.has(group(id))
        return knownGroup && !catalogue.rules.has(id)
      })
      .map((id) => `cites unknown rule ${id}`),
  ]
}

function panelProblems(text: string, scope: string): string[] {
  const noPanel = /^\*\*Designs:\*\* none: this Task has no panel screen\.$/m.test(text)
  return noPanel || scope.includes(PANEL_LINE) ? [] : ['has no "Panel" line in Scope']
}

/**
 * List what a Task file lacks to describe its business logic, data and contract.
 * @param task - parsed Task with the rule groups and operations it owns.
 * @param text - text of the Task file.
 * @param catalogue - operations, rules and names that exist in the documents.
 * @returns problems; empty when the Task is complete.
 */
export function contractProblems(
  task: DescribedTask,
  text: string,
  catalogue: Catalogue,
): string[] {
  const found = sections(text)
  const cited = new Set(ruleIds(found.get('Business logic') ?? '').map(group))
  return [
    ...sectionProblems(found),
    ...panelProblems(text, found.get('Scope') ?? ''),
    ...operationProblems(task, found.get('Contract') ?? '', catalogue),
    ...owned(task, 'rules')
      .filter((name) => !cited.has(name))
      .map((name) => `cites no rule of its group ${name} in "Business logic"`),
    ...nameProblems(text, catalogue),
  ].map((problem) => `${task.id} ${problem}`)
}
