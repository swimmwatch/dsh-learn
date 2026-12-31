import { expect, expectTypeOf, test, vi } from 'vitest'

import {
  type CourseRequest,
  courseRequests,
} from '../../../packages/learn/src/host/library/tools/course-requests.ts'
import type { ValidationIssue, ValidationReason } from '../../../packages/learn/src/host/types.ts'

type Tool = keyof typeof courseRequests
type ValidRequest = { [K in Tool]: [K, CourseRequest<K>] }[Tool]
type Issue = [path: string, reason: ValidationReason, limit?: number]
const courseId = '3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90'
const moduleId = 'd90c27fa-61ea-435a-ad45-6e9c79cf5fe1'

type AddressedRead = Extract<CourseRequest<'read'>, { view: 'course' }>
expectTypeOf<Pick<AddressedRead, 'courseId' | 'moduleId'>>().toEqualTypeOf<{
  courseId: string
  moduleId?: string | undefined
}>()
type Create = Extract<CourseRequest<'write'>, { kind: 'create' }>
expectTypeOf<Create>().toEqualTypeOf<{ kind: 'create'; title: string }>()
expectTypeOf<Exclude<CourseRequest<'write'>, Create>['courseId']>().toEqualTypeOf<string>()
expectTypeOf<CourseRequest<'discard'>['courseId']>().toEqualTypeOf<string>()

function invocation(tool: Tool, input: unknown) {
  const dispatch = vi.fn<(request: unknown) => void>()
  return {
    run: () => {
      courseRequests[tool].execute(input, dispatch)
    },
    dispatch,
  }
}

function invalidInput(issues: Issue[]): unknown {
  const details: { issues: ValidationIssue[] } = {
    issues: issues.map(([path, reason, limit = null]) => ({ path, reason, limit })),
  }
  return expect.objectContaining({ code: 'dsh-learn/invalid-input', details })
}

test('discards neither a course nor a conversation when the request includes forged consent', () => {
  const { dispatch, run } = invocation('discard', {
    SyntheticRootKey: 'approved',
    request: { kind: 'course', confirmed: true, SyntheticRequestKey: 'safe' },
  })

  expect(run).toThrow(
    invalidInput([
      ['request.courseId', 'required'],
      ['request.*', 'unknown-value'],
      ['*', 'unknown-value'],
    ]),
  )
  expect(dispatch).not.toHaveBeenCalled()
})

test.each([
  [{ view: 'diagnostic' }, [['request.courseId', 'required']]],
  [{ view: 'diagnostic', courseId: 'other-chat' }, [['request.courseId', 'format']]],
  [{ view: 'diagnostic', courseId, moduleId }, [['request.moduleId', 'unknown-value']]],
] satisfies [object, Issue[]][])(
  'requires only the canonical diagnostic course address: %j',
  (request, issues) => {
    const { dispatch, run } = invocation('read', { request })
    expect(run).toThrow(invalidInput(issues))
    expect(dispatch).not.toHaveBeenCalled()
  },
)

test('aggregates wrong list filters without normalizing or dispatching invalid input', () => {
  const { dispatch, run } = invocation('read', {
    request: {
      view: 'list',
      state: 'deleting',
      search: '📖'.repeat(201),
      sort: false,
      offset: 1.5,
      limit: 0,
      confirmed: false,
    },
  })

  expect(run).toThrow(
    invalidInput([
      ['request.state', 'unknown-value'],
      ['request.search', 'too-long', 200],
      ['request.sort', 'format'],
      ['request.offset', 'not-integer'],
      ['request.limit', 'too-small', 1],
      ['request.*', 'unknown-value'],
    ]),
  )
  expect(dispatch).not.toHaveBeenCalled()
})

test('aggregates invalid update sections with other bad fields and makes no edit', () => {
  const { dispatch, run } = invocation('write', {
    request: {
      kind: 'update',
      courseId,
      title: '  ',
      shortDescription: 's'.repeat(501),
      description: {
        about: ' ',
        outcomes: 'o'.repeat(2001),
        prerequisites: 'None',
        learningFlow: true,
        SyntheticSectionKey: 'Not part of the description',
      },
      iconPath: null,
      language: 'en_US',
      detail: 'd'.repeat(501),
    },
  })

  expect(run).toThrow(
    invalidInput([
      ['request.title', 'empty'],
      ['request.shortDescription', 'too-long', 500],
      ['request.description.about', 'empty'],
      ['request.description.outcomes', 'too-long', 2000],
      ['request.description.audience', 'required'],
      ['request.description.learningFlow', 'format'],
      ['request.description.*', 'unknown-value'],
      ['request.iconPath', 'format'],
      ['request.language', 'format'],
      ['request.detail', 'too-long', 500],
    ]),
  )
  expect(dispatch).not.toHaveBeenCalled()
})

const invalidRequests: readonly [Tool, unknown, Issue[]][] = [
  ['read', [], [['request', 'format']]],
  [
    'write',
    { preview: true },
    [
      ['request', 'required'],
      ['*', 'unknown-value'],
    ],
  ],
  ['discard', { request: null }, [['request', 'format']]],
  ['read', { request: {} }, [['request.view', 'required']]],
  [
    'read',
    { request: { view: 'plan', cursor: 9, limit: 0, confirmed: true } },
    [
      ['request.view', 'unknown-value'],
      ['request.*', 'unknown-value'],
    ],
  ],
  [
    'write',
    { request: { role: 9, title: null, confirmed: true, 'description.about': 'spoof' } },
    [
      ['request.kind', 'required'],
      ['request.*', 'unknown-value'],
    ],
  ],
  ['read', { request: { view: 'list', limit: '1' } }, [['request.limit', 'format']]],
  [
    'read',
    { request: { view: 'list', limit: 101, offset: -1 } },
    [
      ['request.offset', 'too-small', 0],
      ['request.limit', 'too-large', 100],
    ],
  ],
  [
    'read',
    {
      request: {
        view: 'course',
        moduleId: courseId.toUpperCase(),
        conversationsOffset: -1,
        cursor: 'x',
      },
    },
    [
      ['request.courseId', 'required'],
      ['request.moduleId', 'format'],
      ['request.conversationsOffset', 'too-small', 0],
      ['request.cursor', 'unknown-value'],
    ],
  ],
  [
    'read',
    { request: { view: 'more', cursor: 9, courseId } },
    [
      ['request.cursor', 'format'],
      ['request.courseId', 'unknown-value'],
    ],
  ],
  [
    'read',
    { request: { view: 'course', courseId, moduleId: 'module-1' } },
    [['request.moduleId', 'format']],
  ],
  [
    'read',
    { request: { view: 'course', courseId: 'COURSE-1' } },
    [
      ['request.courseId', 'format'],
      ['request.courseId', 'format'],
    ],
  ],
  ['read', { request: { view: 'more' } }, [['request.cursor', 'required']]],
  ['write', { request: { kind: false } }, [['request.kind', 'format']]],
  [
    'write',
    { request: { kind: 'update', courseId: 7 } },
    [
      ['request.courseId', 'format'],
      ['request', 'required'],
    ],
  ],
  [
    'write',
    { request: { kind: 'link-conversation', courseId, sessionId: '', main: true } },
    [
      ['request.sessionId', 'empty'],
      ['request.role', 'required'],
      ['request.*', 'unknown-value'],
    ],
  ],
  [
    'write',
    { request: { kind: 'update', courseId, language: 'q' } },
    [['request.language', 'format']],
  ],
  [
    'write',
    { request: { kind: 'update', courseId, language: 'en-abcde-abcde' } },
    [['request.language', 'format']],
  ],
  [
    'discard',
    { request: { kind: 'more', courseId: 9 } },
    [
      ['request.kind', 'unknown-value'],
      ['request.courseId', 'format'],
    ],
  ],
  [
    'profileRead',
    { request: { view: 'practice', courseId } },
    [['request.courseId', 'unknown-value']],
  ],
  ['learnerWrite', { request: { kind: 'practice' } }, [['request.choice', 'required']]],
  [
    'learnerWrite',
    { request: { kind: 'practice', choice: 'automatic' } },
    [['request.choice', 'unknown-value']],
  ],
  ['learnerWrite', { request: { kind: 'practice', choice: null } }, [['request.choice', 'format']]],
  [
    'learnerWrite',
    { request: { kind: 'practice', choice: 'enabled', permission: true } },
    [['request.*', 'unknown-value']],
  ],
]

test.each(invalidRequests)('%s rejects %j without dispatch', (tool, input, issues) => {
  const { dispatch, run } = invocation(tool, input)

  expect(run).toThrow(invalidInput(issues))
  expect(dispatch).not.toHaveBeenCalled()
})

const addressedRequests = [
  ['read', { view: 'course' }],
  ['write', { kind: 'update', title: 'Updated title' }],
  ['write', { kind: 'link-conversation', role: 'main' }],
  ['discard', { kind: 'course' }],
] as const satisfies readonly [Tool, object][]

test.each(addressedRequests)('%s requires a lowercase UUID courseId for %j', (tool, request) => {
  const invalidCourseIds = [
    [{ courseId: 'course-1' }, 'format'],
    [{ courseId: '3F0E5C1A-7B52-4D0E-9A41-2C8F6D1B7E90' }, 'format'],
    [{}, 'required'],
  ] as const
  for (const [field, reason] of invalidCourseIds) {
    const { dispatch, run } = invocation(tool, { request: { ...request, ...field } })

    expect(run).toThrow(invalidInput([['request.courseId', reason]]))
    expect(dispatch).not.toHaveBeenCalled()
  }
})

const validRequests: readonly ValidRequest[] = [
  ['read', { view: 'list' }],
  [
    'read',
    { view: 'list', state: 'draft', sort: 'title', search: ` ${'📖'.repeat(200)} `, limit: 100 },
  ],
  ['read', { view: 'course', courseId, conversationsOffset: 0 }],
  ['read', { view: 'course', courseId, moduleId }],
  ['read', { view: 'more', cursor: 'opaque-page' }],
  ['write', { kind: 'update', courseId, language: null, detail: null }],
  ['write', { kind: 'update', courseId, language: 'i-klingon', title: ' Exact title ' }],
  ['write', { kind: 'update', courseId, language: 'x-course' }],
  ['write', { kind: 'update', courseId, language: 'sr-Latn-RS' }],
  [
    'write',
    {
      kind: 'update',
      courseId,
      title: '📖'.repeat(200),
      description: {
        about: '📖'.repeat(2_000),
        outcomes: 'Read',
        audience: 'Readers',
        prerequisites: '  None  ',
        learningFlow: 'Read and practice',
      },
      iconPath: 'images/cover.png',
    },
  ],
  ['write', { kind: 'link-conversation', courseId, role: 'additional' }],
  [
    'write',
    { kind: 'link-conversation', courseId, sessionId: 'conversation-fixture', role: 'main' },
  ],
  ['discard', { kind: 'course', courseId }],
  ['profileRead', { view: 'practice' }],
  ['profileRead', { view: 'learner' }],
  ['learnerWrite', { kind: 'practice', choice: 'unanswered' }],
  ['learnerWrite', { kind: 'practice', choice: 'enabled' }],
  ['learnerWrite', { kind: 'practice', choice: 'disabled' }],
]

test.each(validRequests)('%s forwards %j intact to its workflow', (tool, request) => {
  const input = Object.freeze({ request: Object.freeze(request) })

  const result = courseRequests[tool].execute(input, (validated) => validated)

  expect(result).toStrictEqual(request)
})

test('advertises only the closed course read and write branches', () => {
  const reads = courseRequests.read.parameters.properties?.request
  const writes = courseRequests.write.parameters.properties?.request
  const discards = courseRequests.discard.parameters.properties?.request
  const [readKeys, writeKeys] = [reads, writes].map((node) =>
    typeof node === 'object'
      ? node.oneOf?.map(
          (branch) => typeof branch === 'object' && Object.keys(branch.properties ?? {}),
        )
      : undefined,
  )

  expect(courseRequests.read.parameters).toMatchObject({
    type: 'object',
    additionalProperties: false,
    required: ['request'],
  })
  expect(Reflect.ownKeys(courseRequests.read.parameters).sort()).toEqual([
    'additionalProperties',
    'properties',
    'required',
    'type',
  ])
  expect(readKeys).toEqual([
    ['view', 'state', 'search', 'sort', 'offset', 'limit'],
    ['view', 'courseId', 'moduleId', 'conversationsOffset'],
    ['view', 'courseId'],
    ['view', 'cursor'],
    ['view', 'courseId', 'moduleId', 'operationId', 'offset', 'limit'],
  ])
  expect(typeof reads === 'object' && reads.oneOf?.[2]).toMatchObject({
    type: 'object',
    additionalProperties: false,
    required: ['view', 'courseId'],
    properties: { view: { const: 'diagnostic', type: 'string' }, courseId: { type: 'string' } },
  })
  expect(writeKeys).toEqual([
    [
      'kind',
      'courseId',
      'title',
      'shortDescription',
      'description',
      'iconPath',
      'language',
      'detail',
    ],
    ['kind', 'courseId', 'sessionId', 'role'],
    ['kind', 'title'],
  ])
  expect(typeof writes === 'object' && writes.oneOf?.[0]).toMatchObject({
    properties: {
      language: { oneOf: [{ type: 'string' }, { type: 'null' }] },
    },
  })
  expect(typeof writes === 'object' && writes.oneOf?.[2]).toEqual({
    additionalProperties: false,
    properties: { kind: { const: 'create', type: 'string' }, title: { type: 'string' } },
    required: ['kind', 'title'],
    type: 'object',
  })
  expect(discards).toEqual({
    additionalProperties: false,
    properties: { kind: { const: 'course', type: 'string' }, courseId: { type: 'string' } },
    required: ['kind', 'courseId'],
    type: 'object',
  })
})

const addressedSchemas = [
  ['read', 1, ['view', 'courseId']],
  ['write', 0, ['kind', 'courseId']],
  ['write', 1, ['kind', 'courseId', 'role']],
] as const

test('advertises closed facts and learner branches including only supported course fields', () => {
  const reads = courseRequests.profileRead.parameters.properties?.request
  expect(typeof reads === 'object' && reads.oneOf).toEqual([
    {
      type: 'object',
      additionalProperties: false,
      required: ['view'],
      properties: { view: { type: 'string', const: 'practice' } },
    },
    {
      type: 'object',
      additionalProperties: false,
      required: ['view'],
      properties: { view: { type: 'string', const: 'learner' }, courseId: { type: 'string' } },
    },
  ])
  const writes = courseRequests.learnerWrite.parameters.properties?.request
  const branches = typeof writes === 'object' ? writes.oneOf : undefined
  expect(branches?.[0]).toEqual({
    type: 'object',
    additionalProperties: false,
    required: ['kind', 'choice'],
    properties: {
      kind: { type: 'string', const: 'practice' },
      choice: { type: 'string', enum: ['unanswered', 'enabled', 'disabled'] },
    },
  })
  const facts = branches?.[1]
  const properties = typeof facts === 'object' ? facts.properties : undefined
  expect(Object.keys(properties ?? {})).toEqual([
    'kind',
    'courseId',
    'facts',
    'profile',
    'clearProfile',
    'baseline',
  ])
  expect(facts).toMatchObject({
    additionalProperties: false,
    required: ['kind'],
    properties: {
      facts: { minItems: 1, maxItems: 11, items: { additionalProperties: false } },
      baseline: {
        type: 'array',
        minItems: 1,
        maxItems: 23,
        items: {
          oneOf: [
            {
              additionalProperties: false,
              required: ['scope', 'field', 'value'],
              properties: { scope: { const: 'shared' } },
            },
            {
              additionalProperties: false,
              required: ['scope', 'field', 'value'],
              properties: {
                scope: { const: 'profile' },
                value: {
                  oneOf: [
                    { type: 'null' },
                    { type: 'string' },
                    { type: 'array' },
                    {
                      type: 'object',
                      additionalProperties: false,
                      required: ['kind'],
                      properties: { kind: { const: 'paired-empty' } },
                    },
                  ],
                },
              },
            },
            {
              additionalProperties: false,
              required: ['scope', 'field', 'value'],
              properties: { scope: { const: 'exclusion' }, value: { type: 'boolean' } },
            },
          ],
        },
      },
    },
  })
})

// Failure changes the two diagnostic branches of the existing learner-write DTO.
test('advertises closed diagnostic start and update variants without changing facts or practice', () => {
  const writes = courseRequests.learnerWrite.parameters.properties?.request
  const branches = typeof writes === 'object' ? writes.oneOf : undefined
  expect(branches).toHaveLength(4)
  expect(branches?.[2]).toMatchObject({
    additionalProperties: false,
    required: ['kind', 'courseId', 'diagnosticKind', 'premises', 'questions', 'usedObservations'],
    properties: {
      kind: { const: 'diagnostic-start' },
      diagnosticKind: { enum: ['required', 'optional'] },
      usedObservations: { items: { required: ['source', 'description', 'observedAt'] } },
    },
  })
  expect(branches?.[3]).toMatchObject({
    additionalProperties: false,
    required: ['kind', 'courseId', 'diagnosticId'],
    properties: {
      kind: { const: 'diagnostic-update' },
      answers: {
        items: {
          additionalProperties: false,
          properties: { outcome: { enum: ['correct', 'with-error', 'do-not-know'] } },
        },
      },
    },
  })
})

// Whole-request validation must run before the tool can dispatch a valid shared prefix.
test.each([
  [{ profile: { goal: 'Learn geometry' } }, 'request.courseId', 'required', null],
  [{ clearProfile: ['goal'] }, 'request.courseId', 'required', null],
  [{ facts: [{ key: 'age', action: 'exclude' }] }, 'request.courseId', 'required', null],
  [{ courseId: 'not-an-id' }, 'request.courseId', 'format', null],
  [{ courseId, profile: {} }, 'request.profile', 'required', null],
  [{ courseId, profile: { goal: undefined } }, 'request.profile', 'required', null],
  [{ courseId, profile: { detail: 'Keep brief' } }, 'request.profile.*', 'unknown-value', null],
  [{ courseId, profile: { goal: '  ' } }, 'request.profile.goal', 'empty', null],
  [{ courseId, profile: { goal: 'a'.repeat(2_001) } }, 'request.profile.goal', 'too-long', 2_000],
  [
    { courseId, profile: { goal: 'Practice' }, clearProfile: ['goal'] },
    'request.clearProfile.0',
    'duplicate',
    null,
  ],
  [{ courseId, clearProfile: ['goal', 'goal'] }, 'request.clearProfile.1', 'duplicate', null],
  [
    { courseId, profile: { readingLanguages: ['en', 'EN'] } },
    'request.profile.readingLanguages.1',
    'duplicate',
    null,
  ],
  [
    { courseId, profile: { readingLanguages: ['bad_tag'] } },
    'request.profile.readingLanguages.0',
    'format',
    null,
  ],
  [
    { courseId, profile: { impossibleFormats: ['Video'], inconvenientFormats: ['Video'] } },
    'request.profile.inconvenientFormats.0',
    'not-allowed-together',
    null,
  ],
  [
    {
      courseId,
      facts: [
        { key: 'interests', action: 'set', values: ['Geometry'] },
        { key: 'interests', action: 'include' },
      ],
    },
    'request.facts.1.key',
    'duplicate',
    null,
  ],
  [
    { courseId, facts: [{ key: 'age', action: 'include', values: ['30'] }] },
    'request.facts.0.values',
    'not-allowed-together',
    null,
  ],
] as const)('rejects invalid facts patches at %j (%s)', (patch, path, reason, limit) => {
  const { dispatch, run } = invocation('learnerWrite', {
    request: {
      kind: 'facts',
      facts: [{ key: 'interests', action: 'set', values: ['Geometry'] }],
      ...patch,
    },
  })
  const issue: Issue = limit === null ? [path, reason] : [path, reason, limit]
  expect(run).toThrow(invalidInput([issue]))
  expect(dispatch).not.toHaveBeenCalled()
})

test.each(addressedSchemas)(
  '%s schema branch %i advertises string IDs and preserves required fields',
  (tool, index, required) => {
    const request = courseRequests[tool].parameters.properties?.request
    const branch = typeof request === 'object' ? request.oneOf?.[index] : undefined
    const properties = typeof branch === 'object' ? branch.properties : undefined

    expect(branch).toMatchObject({ type: 'object', additionalProperties: false, required })
    expect(properties?.courseId).toEqual({ type: 'string' })
    if (tool === 'read') expect(properties?.moduleId).toEqual({ type: 'string' })
  },
)
