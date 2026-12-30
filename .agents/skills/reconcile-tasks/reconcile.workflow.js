// Script of the `workflow` tool, passed unchanged. SKILL.md describes `args`.
const { run, repo, from, to, tasks, full = [], remarks = '', record, routes } = args
const skill = `${repo}/.agents/skills/reconcile-tasks`
const correcting = run.startsWith('correct')

const text = { type: 'string' }
const texts = { type: 'array', items: text }
const object = (properties) => ({
  type: 'object',
  properties,
  required: Object.keys(properties),
  additionalProperties: false,
})
const list = (properties) => ({ type: 'array', items: object(properties) })
const CORRECTED = object({ corrected: list({ task: text, place: text }), open: texts })
const FINDINGS = object({
  checked: texts,
  findings: list({ task: text, kind: text, place: text, source: text, correction: text }),
  unread: texts,
})
const VERDICTS = object({
  real: list({ id: text, task: text, impact: text, summary: text }),
  dropped: texts,
  unread: texts,
})

// The fallback route gets a job only when the primary one failed.
async function ask(phase, section, group, schema, details = '') {
  const label = `${section}: ${group.join(', ')}`
  const prompt = [
    `Read ${skill}/READINGS.md and carry out its section "${section}".`,
    `Repository: ${repo}`,
    `Tasks: ${group.join(', ')}`,
    `Changes: ${remarks === '' ? `${from}..${to}` : remarks}`,
    `Record: ${record}`,
    details,
  ].join('\n')
  for (const route of routes) {
    const result = await agent(prompt, { label, phase, schema, ...route })
    if (result !== null) return result
  }
  failed.push(label)
  return null
}

const failed = []
const size = correcting ? 3 : 6
const groups = Array.from({ length: Math.ceil(tasks.length / size) }, () => [])
// Tasks read in full come first, so that they spread over the groups.
const ordered = [...full, ...tasks.filter((task) => !full.includes(task))]
ordered.forEach((task, index) => groups[index % groups.length].push(task))

async function reconcile(group) {
  const open = []
  if (correcting) {
    const result = await ask('Correct', 'Correct', group, CORRECTED)
    if (result === null) return { tasks: group, file: '' }
    open.push(...result.open)
  }
  const whole = group.filter((task) => full.includes(task))
  const readings = [await ask('Read', correcting ? 'After the corrections' : 'By changes', group, FINDINGS)]
  if (whole.length > 0) readings.push(await ask('Read', 'In full', whole, FINDINGS))
  if (readings.includes(null)) return { tasks: group, file: '', open }

  const findings = readings
    .flatMap((reading) => reading.findings)
    .map((finding, index) => ({ id: `${finding.task}.${index + 1}`, ...finding }))
  const unread = readings.flatMap((reading) => reading.unread)
  // Without this a Task that nobody could open would look like one without findings.
  const missing = ({ checked }, index) => (index === 0 ? group : whole).filter((task) => !checked.includes(task))
  const unchecked = [...new Set(readings.flatMap(missing))]
  const file = `${record}/${run}-${group.join('-')}.md`
  if (findings.length === 0) return { tasks: group, file: '', open, real: [], unchecked, unread }

  const details = `Write: ${file}\nFindings:\n${JSON.stringify(findings)}`
  const verdict = await ask('Verify', 'Verify', group, VERDICTS, details)
  if (verdict === null) return { tasks: group, file: '', open }
  const judged = new Set([...verdict.real.map(({ id }) => id), ...verdict.dropped])
  const unjudged = findings.map(({ id }) => id).filter((id) => !judged.has(id))
  return { tasks: group, file, open, real: verdict.real, unjudged, unchecked, unread: [...unread, ...verdict.unread] }
}

// Four groups at once: the refactoring runs beside this.
const results = []
let next = 0
const lane = async () => {
  while (next < groups.length) {
    const index = next++
    results[index] = await reconcile(groups[index])
    log(`${results.filter(Boolean).length}/${groups.length} groups done`)
  }
}
await parallel([lane, lane, lane, lane])
return { groups: results, failed }
