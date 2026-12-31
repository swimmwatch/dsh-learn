import assert from 'node:assert/strict'

import { expect, test } from 'vitest'

import { qdrantVectorStore } from '../../../packages/learn/src/host/materials/tools/qdrant-vector-store.ts'
import type { IndexSetup } from '../../../packages/learn/src/host/materials/tools/vector-store.ts'
import {
  indexFields,
  indexInfo,
  indexProfile,
  keywordSchema,
} from '../../fixtures/qdrant-index-setup.ts'

const address = { courseId: 'course', baseNumber: 1 }
const path = '/collections/dsh_learn__course__1'
const initial = () => qdrantVectorStore().prepareIndex(address)
const reply = (body: object) => ({ kind: 'response', status: 200, body }) as const
function step(state: IndexSetup | { kind: 'blocked' } | undefined) {
  assert(state?.kind === 'pending')
  return state
}

test('requires config and payload readback after confirmed creation of a real index', () => {
  const first = step(initial())
  expect(first.request).toEqual({ method: 'GET', path: `${path}/exists` })
  const create = step(first.observe(reply({ result: { exists: false } })))
  expect(create.request).toEqual({ method: 'PUT', path, body: indexProfile })
  expect(create.observe(reply({ result: false }))).toBeUndefined()
  const inspect = step(create.observe(reply({ result: true })))
  expect(inspect.request).toEqual({ method: 'GET', path })
  expect(inspect.observe(reply(indexInfo({}, true)))).toEqual({
    kind: 'blocked',
    reason: 'config-conflict',
  })
  let next = step(inspect.observe(reply(indexInfo({}))))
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
  expect(next.observe(reply(indexInfo({})))).toEqual({ kind: 'blocked', reason: 'index-missing' })
  expect(next.observe(reply(indexInfo()))).toEqual({ kind: 'ready', profile: 'configured' })
})

test('classifies existing config and required fields without offering any mutation', () => {
  const inspect = step(step(initial()).observe(reply({ result: { exists: true } })))
  expect(inspect.request).toEqual({ method: 'GET', path })
  expect(inspect.observe(reply(indexInfo()))).toEqual({ kind: 'ready', profile: 'configured' })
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
