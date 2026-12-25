import { expect, test, vi } from 'vitest'

import { discoverDockerChecks } from '../../../packages/learn/src/host/practice/service/runner/docker-check-discovery.ts'

const installationId = 'installation-a'
const first = { id: 'a'.repeat(64), installationId, runId: 'run-a' }
const second = { id: 'b'.repeat(64), installationId, runId: 'run-b' }
const row = (marks = first) => `${JSON.stringify(marks)}\n`
const state = { status: 'exited', running: false, oomKilled: false, exitCode: 0 }
const inspect = (marks = first) => JSON.stringify({ ...marks, ...state })
const failed = { kind: 'unknown' }
const fakeCommand = () => vi.fn<(args: string[]) => Promise<string>>()

test('discovers exact owned checks and does not inspect unrelated containers', async () => {
  const command = fakeCommand()
    .mockResolvedValueOnce(row({ ...second, installationId: 'other-installation' }) + row())
    .mockResolvedValueOnce(inspect())
  await expect(discoverDockerChecks(installationId, command)).resolves.toEqual({
    kind: 'known',
    containers: [{ ...first, kind: 'container' }],
  })
  expect(command).toHaveBeenCalledTimes(2)
  expect(command.mock.calls[0]?.[0]).toEqual([
    'container',
    'ls',
    '--all',
    '--no-trunc',
    '--filter',
    'label=dsh-learn.installation=installation-a',
    '--format',
    '{"id":{{json .ID}},"installationId":{{json (.Label "dsh-learn.installation")}},"runId":{{json (.Label "dsh-learn.run")}}}',
  ])
  expect(command).toHaveBeenLastCalledWith([
    'container',
    'inspect',
    '--format',
    expect.any(String),
    first.id,
  ])
})

test('reports a successful empty list without inspecting anything', async () => {
  const command = fakeCommand().mockResolvedValueOnce('')
  await expect(discoverDockerChecks(installationId, command)).resolves.toEqual({
    kind: 'known',
    containers: [],
  })
  expect(command).toHaveBeenCalledTimes(1)
})

test('does not query Docker without an installation mark', async () => {
  const command = fakeCommand()
  await expect(discoverDockerChecks('', command)).resolves.toEqual(failed)
  expect(command).not.toHaveBeenCalled()
})

const tooMany = Array.from({ length: 33 }, (_, i) =>
  row({ id: String(i).padStart(64, '0'), installationId, runId: `run-${String(i)}` }),
).join('')
test.each([
  ['a failed command', new Error('list failed')],
  ['malformed JSON', '{\n'],
  ['whitespace only', '\n'],
  ['incomplete row', row().trimEnd()],
  ['short ID', row({ ...first, id: first.id.slice(0, 12) })],
  ['missing run mark', row({ ...first, runId: '' })],
  ['missing installation mark', row({ ...first, installationId: '' })],
  ['duplicate ID', row() + row({ ...first, runId: second.runId })],
  ['duplicate owned run', row() + row({ ...second, runId: first.runId })],
  ['too many rows', tooMany],
])('reports %s as unknown without inspecting any candidate', async (_case, stdout) => {
  const command = fakeCommand()
  if (typeof stdout === 'string') command.mockResolvedValueOnce(stdout)
  else command.mockRejectedValueOnce(stdout)
  await expect(discoverDockerChecks(installationId, command)).resolves.toEqual(failed)
  expect(command).toHaveBeenCalledTimes(1)
})

test.each([
  ['a missing observation', ''],
  ['a changed ID', inspect({ ...second, id: first.id })],
  ['a changed installation mark', inspect({ ...second, installationId: 'other-installation' })],
  ['a changed run mark', inspect({ ...second, runId: first.runId })],
  ['a malformed inspection', '{'],
  ['a failed inspection', new Error('inspect failed')],
])('discards all results after %s', async (_case, observation) => {
  const command = fakeCommand()
    .mockResolvedValueOnce(row() + row(second))
    .mockResolvedValueOnce(inspect())
  if (typeof observation === 'string') command.mockResolvedValueOnce(observation)
  else command.mockRejectedValueOnce(observation)
  await expect(discoverDockerChecks(installationId, command)).resolves.toEqual(failed)
  expect(command.mock.calls.at(-1)?.[0].at(-1)).toBe(second.id)
})
