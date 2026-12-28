import { expect, test, vi } from 'vitest'

import {
  cleanupOwnedObjects,
  recoverInterruptedCheck,
} from '../../../packages/learn/src/host/practice/service/runner/owned-cleanup.ts'
import type {
  InventoryObject,
  ObjectInventory,
  ObjectRef,
  OwnedObject,
} from '../../../packages/learn/src/host/practice/service/runner/owned-objects.ts'

const installationId = 'local'
const container = { kind: 'container', id: 'check-101', runId: 'run-101' } satisfies ObjectRef

/**
 * Change ownership after inspection but before the action to exercise the final ownership check.
 * @param objects - Live inventory from which the test can replace an inspected object.
 * @param beforeAction - Injects the race immediately before the action's second ownership check.
 * @returns Fake inventory operations and evidence of stops that actually took effect.
 */
function substitute(
  objects: Map<string, InventoryObject>,
  beforeAction?: (operation: 'stop' | 'remove') => void,
) {
  const stopped: string[] = []
  const stillOwned = (expected: OwnedObject) => {
    const current = objects.get(expected.id)
    return (
      current?.id === expected.id &&
      current.kind === expected.kind &&
      current.runId === expected.runId &&
      current.installationId === expected.installationId
    )
  }
  return {
    stopped,
    inspect: vi.fn<ObjectInventory['inspect']>(({ id }) => Promise.resolve(objects.get(id))),
    stop: vi.fn<ObjectInventory['stop']>((expected) => {
      beforeAction?.('stop')
      if (stillOwned(expected)) stopped.push(expected.id)
      return Promise.resolve()
    }),
    remove: vi.fn<ObjectInventory['remove']>((expected) => {
      beforeAction?.('remove')
      if (stillOwned(expected)) objects.delete(expected.id)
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

const ownershipChanges = [
  ['different object ID', { id: 'check-102' }],
  ['different kind', { kind: 'volume' }],
  ['different run ID', { runId: 'run-102' }],
  ['different installation mark', { installationId: 'other-installation' }],
  ['missing installation mark', { installationId: undefined }],
] as const

for (const stage of ['stop', 'remove'] as const) {
  test.each(ownershipChanges)(
    `leaves the object unchanged with a %s at ${stage}`,
    async (_, change) => {
      const original = { ...container, installationId }
      const replacement = { ...original, ...change }
      const objects = new Map<string, InventoryObject>([[container.id, original]])
      const inventory = substitute(objects, (operation) => {
        if (operation === stage) objects.set(container.id, replacement)
      })

      expect(await cleanupOwnedObjects(inventory, installationId, [container], 'passed')).toEqual({
        outcome: 'passed',
        failures: [],
      })
      expect(inventory.stop.mock.calls).toEqual([[original]])
      expect(inventory.remove.mock.calls).toEqual([[original]])
      expect(inventory.stopped).toEqual(stage === 'remove' ? [container.id] : [])
      expect(objects.get(container.id)).toEqual(replacement)
    },
  )
}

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
