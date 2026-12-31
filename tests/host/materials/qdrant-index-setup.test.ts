import assert from 'node:assert/strict'

import { expect, test } from 'vitest'

import { qdrantVectorStore } from '../../../packages/learn/src/host/materials/tools/qdrant-vector-store.ts'
import type { IndexSetup } from '../../../packages/learn/src/host/materials/tools/vector-store.ts'
import {
  indexFields,
  indexInfo,
  indexProfile,
  keywordSchema,
  setupMarker,
} from '../../fixtures/qdrant-index-setup.ts'

const address = { courseId: 'course', baseNumber: 1 }
const path = '/collections/dsh_learn__course__1'
const operationId = 'c444f372-fc40-4660-b433-90787bdbe6cc'
const marker = setupMarker('course', 1, operationId)
const initial = (mayResumeUnused = false) =>
  qdrantVectorStore().prepareIndex(address, { operationId, mayResumeUnused })
const reply = (body: object) => ({ kind: 'response', status: 200, body }) as const
function step(state: IndexSetup | { kind: 'blocked' } | undefined) {
  assert(state?.kind === 'pending')
  return state
}

test('requires config and payload readback after confirmed creation of a real index', () => {
  const first = step(initial())
  expect(first.request).toEqual({ method: 'GET', path: `${path}/exists` })
  const create = step(first.observe(reply({ result: { exists: false } })))
  expect(create.request).toEqual({
    method: 'PUT',
    path,
    body: { ...indexProfile, metadata: marker },
  })
  expect(create.observe(reply({ result: false }))).toBeUndefined()
  const inspect = step(create.observe(reply({ result: true })))
  const unknown = indexInfo({}, false, marker).result
  expect(
    inspect.observe(
      reply({ result: { ...unknown, config: { ...unknown.config, quantization_config: false } } }),
    ),
  ).toBeUndefined()
  expect(inspect.request).toEqual({ method: 'GET', path })
  expect(inspect.observe(reply(indexInfo({})))).toEqual({
    kind: 'blocked',
    reason: 'config-conflict',
  })
  expect(inspect.observe(reply(indexInfo({}, true)))).toEqual({
    kind: 'blocked',
    reason: 'config-conflict',
  })
  let next = step(inspect.observe(reply(indexInfo({}, false, marker))))
  for (const field of indexFields) {
    expect(next.request).toEqual({
      method: 'PUT',
      path: `${path}/index?wait=true`,
      body: { field_name: field, field_schema: 'keyword' },
    })
    expect(next.observe(reply({ result: { status: 'acknowledged' } }))).toBeUndefined()
    next = step(next.observe(reply({ result: { status: 'completed' } })))
  }
  expect(next.request).toEqual({ method: 'GET', path })
  expect(next.observe(reply(indexInfo({}, false, marker)))).toEqual({
    kind: 'blocked',
    reason: 'index-missing',
  })
  expect(next.observe(reply(indexInfo(keywordSchema, false, marker)))).toEqual({
    kind: 'ready',
    profile: 'configured',
  })
})

test('resumes only a known unused setup after an authenticated exact empty count', () => {
  const present = reply({ result: { exists: true } })
  const inspect = step(step(initial(true)).observe(present))
  const onlyVersion = { versionKey: { data_type: 'keyword', points: 0 } }
  const partial = reply({
    ...indexInfo(onlyVersion, false, marker),
    result: { ...indexInfo(onlyVersion, false, marker).result, points_count: 0 },
  })
  const count = step(inspect.observe(partial))
  expect(count.request).toEqual({
    method: 'POST',
    path: `${path}/points/count`,
    body: { exact: true },
  })
  expect(count.observe(reply({ result: { count: 1 } }))).toEqual({
    kind: 'blocked',
    reason: 'index-missing',
  })
  expect(count.observe(reply({ result: {} }))).toBeUndefined()
  const kind = step(count.observe(reply({ result: { count: 0 } })))
  expect(kind.request).toMatchObject({ method: 'PUT', body: { field_name: 'fragmentKind' } })
  const batch = step(kind.observe(reply({ result: { status: 'completed' } })))
  expect(batch.request).toMatchObject({ method: 'PUT', body: { field_name: 'batchId' } })
  const verify = step(batch.observe(reply({ result: { status: 'completed' } })))
  expect(verify.observe(reply(indexInfo(keywordSchema, false, marker)))).toEqual({
    kind: 'ready',
    profile: 'configured',
  })
  expect(inspect.observe(reply(indexInfo(onlyVersion, true, marker)))).toEqual({
    kind: 'blocked',
    reason: 'index-missing',
  })
  expect(
    inspect.observe(reply(indexInfo(onlyVersion, false, setupMarker('course', 1, 'another')))),
  ).toEqual({ kind: 'blocked', reason: 'index-missing' })
  const notResumed = step(step(initial()).observe(present))
  expect(notResumed.observe(partial)).toEqual({ kind: 'blocked', reason: 'index-missing' })
})

test('disables inherited quantization only on a just-created empty owned collection', () => {
  const first = step(initial())
  const create = step(first.observe(reply({ result: { exists: false } })))
  const inspect = step(create.observe(reply({ result: true })))
  const global = (schema: typeof keywordSchema) => {
    const observed = indexInfo(schema, false, marker).result
    return reply({
      result: {
        ...observed,
        config: { ...observed.config, quantization_config: { scalar: { type: 'int8' } } },
      },
    })
  }
  const count = step(inspect.observe(global({})))
  expect(inspect.observe(global({ versionKey: { data_type: 'keyword', points: 0 } }))).toEqual({
    kind: 'blocked',
    reason: 'config-conflict',
  })
  expect(count.request).toEqual({
    method: 'POST',
    path: `${path}/points/count`,
    body: { exact: true },
  })
  expect(count.observe(reply({ result: { count: 1 } }))).toEqual({
    kind: 'blocked',
    reason: 'config-conflict',
  })
  const disable = step(count.observe(reply({ result: { count: 0 } })))
  expect(count.observe(reply({ result: { count: '0' } }))).toBeUndefined()
  expect(disable.request).toEqual({
    method: 'PATCH',
    path,
    body: { quantization_config: 'Disabled' },
  })
  expect(disable.observe(reply({ result: false }))).toBeUndefined()
  const readback = step(disable.observe(reply({ result: true })))
  expect(readback.request).toEqual({ method: 'GET', path })
  expect(readback.observe(global({}))).toEqual({ kind: 'blocked', reason: 'config-conflict' })
  expect(step(readback.observe(reply(indexInfo({}, false, marker)))).request).toMatchObject({
    method: 'PUT',
    body: { field_name: 'versionKey' },
  })

  const reused = step(step(initial(true)).observe(reply({ result: { exists: true } })))
  expect(reused.observe(global(keywordSchema))).toEqual({ kind: 'ready', profile: 'configured' })
  const partial = { versionKey: { data_type: 'keyword', points: 0 } }
  const empty = step(reused.observe(global(partial)))
  expect(empty.request).toEqual({
    method: 'POST',
    path: `${path}/points/count`,
    body: { exact: true },
  })
  expect(empty.observe(reply({ result: { count: 1 } }))).toEqual({
    kind: 'blocked',
    reason: 'index-missing',
  })
  let next = step(empty.observe(reply({ result: { count: 0 } })))
  for (const field of ['fragmentKind', 'batchId']) {
    expect(next.request).toEqual({
      method: 'PUT',
      path: `${path}/index?wait=true`,
      body: { field_name: field, field_schema: 'keyword' },
    })
    next = step(next.observe(reply({ result: { status: 'completed' } })))
  }
  expect(next.request).toEqual({ method: 'GET', path })
  expect(next.observe(global(keywordSchema))).toEqual({ kind: 'ready', profile: 'configured' })
})

test('does not use an unrecognized quantization tag as inherited configuration proof', () => {
  const create = step(step(initial()).observe(reply({ result: { exists: false } })))
  const inspect = step(create.observe(reply({ result: true })))
  const observed = indexInfo({}, false, marker).result
  expect(
    inspect.observe(
      reply({
        result: {
          ...observed,
          config: { ...observed.config, quantization_config: { unexpected: true } },
        },
      }),
    ),
  ).toBeUndefined()
})

test('classifies existing config and required fields without offering any mutation', () => {
  const inspect = step(step(initial()).observe(reply({ result: { exists: true } })))
  expect(inspect.request).toEqual({ method: 'GET', path })
  expect(inspect.observe(reply(indexInfo()))).toEqual({ kind: 'ready', profile: 'configured' })
  const configured = indexInfo().result
  const { config } = configured
  const vectors = { ...config.params.vectors, datatype: 'uint8' }
  expect(
    inspect.observe(
      reply({ result: { ...configured, config: { ...config, params: { vectors } } } }),
    ),
  ).toEqual({ kind: 'blocked', reason: 'config-conflict' })
  expect(inspect.observe(reply(indexInfo(keywordSchema, true)))).toEqual({
    kind: 'ready',
    profile: 'legacy-unchanged',
  })
  expect(inspect.observe(reply(indexInfo({}, true)))).toEqual({
    kind: 'blocked',
    reason: 'index-missing',
  })
  expect(
    inspect.observe(
      reply(indexInfo({ ...keywordSchema, fragmentKind: { data_type: 'text', points: 0 } }, true)),
    ),
  ).toEqual({ kind: 'blocked', reason: 'index-conflict' })
  expect(
    inspect.observe(reply({ result: { config: { params: { vectors: indexProfile.vectors } } } })),
  ).toBeUndefined()
})
