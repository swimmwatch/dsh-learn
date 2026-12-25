import { expect, test, vi } from 'vitest'

import {
  cleanupOwnedObjects,
  recoverInterruptedCheck,
} from '../../../packages/learn/src/host/practice/service/runner/owned-cleanup.ts'
import type {
  InventoryObject,
  ObjectInventory,
  ObjectRef,
} from '../../../packages/learn/src/host/practice/service/runner/owned-objects.ts'

const installationId = 'local'
const container = { kind: 'container', id: 'check-101', runId: 'run-101' } satisfies ObjectRef

function substitute(objects: Map<string, InventoryObject>) {
  return {
    inspect: vi.fn<ObjectInventory['inspect']>(({ id }) => Promise.resolve(objects.get(id))),
    stop: vi.fn<ObjectInventory['stop']>(() => Promise.resolve()),
    remove: vi.fn<ObjectInventory['remove']>(({ id }) => {
      objects.delete(id)
      return Promise.resolve()
    }),
  }
}

test('removes exact marked objects and leaves ambiguous or foreign resources alone', async () => {
  const objects = new Map<string, InventoryObject>()
  const targets: ObjectRef[] = []
  const kinds = ['container', 'image', 'volume', 'directory'] as const
  for (const kind of kinds) {
    for (const mark of [installationId, 'other-installation', undefined]) {
      const target = { ...container, kind, id: `${kind}-${String(mark)}` }
      targets.push(target)
      objects.set(target.id, { ...target, installationId: mark })
    }
  }
  for (const [id, request, observed] of [
    ['check-10', {}, { id: 'check-102' }],
    ['wrong-run', {}, { runId: 'run-102' }],
    ['wrong-kind', {}, { kind: 'image' }],
    ['missing-run', { runId: '' }, {}],
    ['', {}, {}],
  ] as const) {
    const target = { ...container, id, ...request }
    targets.push(target)
    objects.set(id, { ...target, installationId, ...observed })
  }
  const inventory = substitute(objects)
  objects.set(container.id, { ...container, installationId: '' })
  await cleanupOwnedObjects(inventory, '', [container], 'passed')
  await cleanupOwnedObjects(inventory, installationId, targets, 'passed')
  expect(inventory.stop.mock.calls.map(([object]) => object.id)).toEqual(['container-local'])
  expect(inventory.remove.mock.calls.map(([object]) => object.id)).toEqual([
    'container-local',
    'image-local',
    'volume-local',
    'directory-local',
  ])
})

test.each(['inspect', 'stop', 'remove'] as const)('reports a %s failure', async (operation) => {
  const objects = new Map([[container.id, { ...container, installationId }]])
  const inventory = substitute(objects)
  inventory[operation].mockRejectedValueOnce(new Error('private adapter detail'))
  const clean = () => cleanupOwnedObjects(inventory, installationId, [container], 'ok')
  expect(await clean()).toEqual({ outcome: 'ok', failures: [{ kind: 'container', operation }] })
  expect(objects.has(container.id)).toBe(true)
  expect(await clean()).toEqual({ outcome: 'ok', failures: [] })
  expect(await clean()).toEqual({ outcome: 'ok', failures: [] })
  expect(objects.size).toBe(0)
})

test('restart stops the owned check and uses only its already saved bounded outcome', async () => {
  const objects = new Map([[container.id, { ...container, installationId, exitCode: 0 }]])
  const inventory = substitute(objects)
  const recover = (savedOutcome?: string) =>
    recoverInterruptedCheck(inventory, installationId, [container], savedOutcome)
  expect(await recover()).toEqual({ outcome: undefined, failures: [], interrupted: true })
  expect(inventory.stop).toHaveBeenCalledWith({ ...container, installationId })
  expect(objects.size).toBe(0)
  expect(await recover('wrong')).toEqual({ outcome: 'wrong', failures: [], interrupted: false })
})
