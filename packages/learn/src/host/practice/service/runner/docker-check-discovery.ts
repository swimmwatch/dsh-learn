import { observeDockerCheck, runDockerCheckCommand } from './docker-check-adapter.ts'
import { OWNERSHIP_LABELS } from './owned-objects.ts'

const MAX_ROWS = 32
const unknown = { kind: 'unknown' } as const
const list = ['container', 'ls', '--all', '--no-trunc', '--filter']
const listFormat =
  `{"id":{{json .ID}},"installationId":{{json (.Label "${OWNERSHIP_LABELS.installation}")}},` +
  `"runId":{{json (.Label "${OWNERSHIP_LABELS.run}")}}}`

type CheckContainer = Parameters<typeof observeDockerCheck>[0]
type Discovery =
  Readonly<{ kind: 'known'; containers: readonly CheckContainer[] }> | Readonly<{ kind: 'unknown' }>

const isMark = (mark: unknown): mark is string => typeof mark === 'string' && mark.length > 0
const readRow = (line: string) => {
  const row: unknown = JSON.parse(line)
  if (
    typeof row === 'object' &&
    row !== null &&
    'id' in row &&
    typeof row.id === 'string' &&
    /^[a-f0-9]{64}$/u.test(row.id) &&
    'installationId' in row &&
    isMark(row.installationId) &&
    'runId' in row &&
    typeof row.runId === 'string'
  )
    return { id: row.id, installationId: row.installationId, runId: row.runId }
}

const readRows = (stdout: string, installationId: string) => {
  const containers: CheckContainer[] = []
  if (stdout === '') return containers
  if (!stdout.endsWith('\n')) return
  // Bound the number of inspections without treating a truncated list as complete.
  const lines = stdout.slice(0, -1).split('\n', MAX_ROWS + 1)
  if (lines.length > MAX_ROWS) return
  const ids = new Set<string>()
  const runs = new Set<string>()
  for (const line of lines) {
    const row = readRow(line)
    if (!row || ids.has(row.id)) return
    ids.add(row.id)
    if (row.installationId !== installationId) continue
    if (!row.runId || runs.has(row.runId)) return
    runs.add(row.runId)
    containers.push({ ...row, kind: 'container' })
  }
  return containers
}
// An empty list cannot settle a pending create.
export const discoverDockerChecks = async (
  installationId: string,
  command = runDockerCheckCommand,
): Promise<Discovery> => {
  if (!installationId) return unknown
  try {
    const filter = `label=${OWNERSHIP_LABELS.installation}=${installationId}`
    const stdout = await command([...list, filter, '--format', listFormat])
    const containers = readRows(stdout, installationId)
    if (!containers) return unknown
    for (const target of containers)
      if (!(await observeDockerCheck(target, command))) return unknown
    return { kind: 'known', containers }
  } catch {
    return unknown
  }
}
