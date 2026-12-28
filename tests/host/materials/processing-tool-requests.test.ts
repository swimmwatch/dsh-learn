import { expect, test, vi } from 'vitest'

import { processingToolRequests } from '../../../packages/learn/src/host/materials/tools/processing-tool-requests.ts'

const variants = [
  ['profileRead', { view: 'processors' }],
  ['environmentChange', { kind: 'install-processing' }],
  ['environmentChange', { kind: 'restore-processing' }],
  ['environmentChange', { kind: 'update-processing' }],
  ['environmentChange', { kind: 'remove-processing' }],
  ['stop', { kind: 'processing-environment' }],
] as const

test.each(variants)('dispatches only the selector on %s for %j', (tool, request) => {
  const dispatch = vi.fn<(request: unknown) => string>().mockReturnValue('response')
  expect(processingToolRequests[tool].execute({ request }, dispatch)).toBe('response')
  expect(dispatch).toHaveBeenCalledExactlyOnceWith(request)
})

const schemaCases = [
  ['profileRead', 'view', { type: 'string', const: 'processors' }],
  [
    'environmentChange',
    'kind',
    {
      type: 'string',
      enum: ['install-processing', 'restore-processing', 'update-processing', 'remove-processing'],
    },
  ],
  ['stop', 'kind', { type: 'string', const: 'processing-environment' }],
] as const

test.each(schemaCases)('advertises only the closed %s request', (tool, selector, shape) => {
  expect(processingToolRequests[tool].parameters).toEqual({
    type: 'object',
    required: ['request'],
    additionalProperties: false,
    properties: {
      request: {
        type: 'object',
        required: [selector],
        additionalProperties: false,
        properties: { [selector]: shape },
      },
    },
  })
})

const invalidCases = [
  ['profileRead', undefined, [['request', 'required']]],
  ['profileRead', [], [['request', 'format']]],
  [
    'profileRead',
    { view: 'processors' },
    [
      ['request', 'required'],
      ['*', 'unknown-value'],
    ],
  ],
  ['profileRead', { request: { view: 'practice' } }, [['request.view', 'unknown-value']]],
  [
    'environmentChange',
    { request: { kind: 'install', SyntheticKey: 'fixture' } },
    [
      ['request.kind', 'unknown-value'],
      ['request.*', 'unknown-value'],
    ],
  ],
  ['environmentChange', { request: {} }, [['request.kind', 'required']]],
  ['stop', { request: null }, [['request', 'format']]],
  ['stop', { request: { kind: false } }, [['request.kind', 'format']]],
  ['stop', { request: { kind: 'practice-environment' } }, [['request.kind', 'unknown-value']]],
  [
    'profileRead',
    { request: { view: 'processors', courseId: 'private course' } },
    [['request.courseId', 'unknown-value']],
  ],
  [
    'environmentChange',
    {
      request: {
        kind: 'update-processing',
        route: 'native',
        version: 'v0',
        path: '/synthetic/path',
        confirmed: true,
      },
      agent: 'forged',
    },
    [
      ['request.*', 'unknown-value'],
      ['*', 'unknown-value'],
    ],
  ],
  [
    'stop',
    { request: { kind: 'processing-environment', path: '/synthetic/path' } },
    [['request.*', 'unknown-value']],
  ],
] as const

test.each(invalidCases)('rejects invalid %s request %j before dispatch', (tool, input, issues) => {
  const dispatch = vi.fn<(request: unknown) => void>()
  expect(() => {
    processingToolRequests[tool].execute(input, dispatch)
  }).toThrow(
    expect.objectContaining({
      code: 'dsh-learn/invalid-input',
      details: { issues: issues.map(([path, reason]) => ({ path, reason, limit: null })) },
    }),
  )
  expect(dispatch).not.toHaveBeenCalled()
})
