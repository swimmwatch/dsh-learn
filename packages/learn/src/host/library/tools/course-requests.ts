import { RemoteError } from '@deepseek-ai/dsh-typert-protocol'
import { z } from 'zod'

import { courseSearch } from '../../../shared/course-search.ts'
import {
  exceedsCharacterLimit,
  LEARN_INVALID_INPUT_CODE,
  MAX_COURSE_TITLE_CHARACTERS,
} from '../../../shared/input-limits.ts'
import { isLanguageTag } from '../../../shared/language-tag.ts'
import type { ValidationIssue, ValidationReason } from '../../types.ts'
import {
  baselineFields,
  courseToolId as id,
  diagnosticRows,
  factFields,
  factValueFields,
  learnerWriteBranches,
  prepareLearnerWrite,
  profileFields,
  profileReadBranches,
} from './profile-tool-requests.ts'

const FIRST_OFFSET = 0
const MIN_LIST_LIMIT = 1
const MAX_LIST_LIMIT = 100
const MAX_SHORT_DESCRIPTION_CHARACTERS = 500
const MAX_DESCRIPTION_SECTION_CHARACTERS = 2_000
const MAX_DETAIL_CHARACTERS = 500

function integer(minimum: number, maximum = Infinity) {
  return z.number().superRefine((value, ctx) => {
    if (!Number.isInteger(value)) ctx.addIssue({ code: 'custom' })
    else if (value < minimum) ctx.addIssue({ code: 'too_small', origin: 'number', minimum })
    else if (value > maximum) ctx.addIssue({ code: 'too_big', origin: 'number', maximum })
  })
}

const nonblank = z.string().superRefine((value, ctx) => {
  if (value.trim() === '') ctx.addIssue({ code: 'too_small', origin: 'string', minimum: 1 })
})
const offset = integer(FIRST_OFFSET).optional()
const titleQuery = z.string().superRefine((value, ctx) => {
  const search = courseSearch(value)
  if (search.kind === 'too-long') {
    ctx.addIssue({ code: 'too_big', origin: 'string', maximum: search.limit })
  }
})

const list = z.strictObject({
  view: z.literal('list'),
  state: z.enum(['draft', 'active']).optional(),
  search: titleQuery.optional(),
  sort: z.enum(['activity', 'title']).optional(),
  offset,
  limit: integer(MIN_LIST_LIMIT, MAX_LIST_LIMIT).optional(),
})
const course = z.strictObject({
  view: z.literal('course'),
  courseId: id,
  moduleId: id.optional(),
  conversationsOffset: offset,
})
const diagnostic = z.strictObject({ view: z.literal('diagnostic'), courseId: id })
const operations = z
  .strictObject({
    view: z.literal('operations'),
    courseId: id.optional(),
    moduleId: id.optional(),
    operationId: id.optional(),
    offset,
    limit: integer(1, 50).optional(),
  })
  .refine(({ moduleId, courseId }) => moduleId === undefined || courseId !== undefined, {
    path: ['courseId'],
    params: { required: true },
  })
const more = z.strictObject({ view: z.literal('more'), cursor: nonblank })

function exactText(maximum: number) {
  return nonblank.superRefine((value, ctx) => {
    if (exceedsCharacterLimit(value, maximum)) {
      ctx.addIssue({ code: 'too_big', origin: 'string', maximum })
    }
  })
}

const section = exactText(MAX_DESCRIPTION_SECTION_CHARACTERS)
const description = z.strictObject({
  about: section,
  outcomes: section,
  audience: section,
  prerequisites: section,
  learningFlow: section,
})
const language = z.string().superRefine((value, ctx) => {
  if (!isLanguageTag(value)) ctx.addIssue({ code: 'invalid_format', format: 'bcp47' })
})
const patch = {
  title: exactText(MAX_COURSE_TITLE_CHARACTERS).optional(),
  shortDescription: exactText(MAX_SHORT_DESCRIPTION_CHARACTERS).optional(),
  description: description.optional(),
  iconPath: nonblank.optional(),
  language: language.nullable().optional(),
  detail: exactText(MAX_DETAIL_CHARACTERS).nullable().optional(),
}
const update = z
  .strictObject({ kind: z.literal('update'), courseId: id, ...patch })
  .refine((request) => Object.keys(patch).some((field) => Object.hasOwn(request, field)), {
    params: { required: true },
    // The change is required even if another field in this branch has the wrong type.
    when: ({ value }) => typeof value === 'object' && value !== null,
  })
const create = z.strictObject({
  kind: z.literal('create'),
  title: exactText(MAX_COURSE_TITLE_CHARACTERS),
})
const link = z.strictObject({
  kind: z.literal('link-conversation'),
  courseId: id,
  sessionId: nonblank.optional(),
  role: z.enum(['main', 'additional']),
})
const discard = z.strictObject({ kind: z.literal('course'), courseId: id })
const readBranches = [list, course, diagnostic, more, operations] as const
const writeBranches = [update, link, create] as const
const variants = {
  read: z.discriminatedUnion('view', readBranches),
  write: z.discriminatedUnion('kind', writeBranches),
  discard,
  profileRead: z.discriminatedUnion('view', profileReadBranches),
  learnerWrite: z.discriminatedUnion('kind', learnerWriteBranches),
}

export type CourseRequest<Tool extends keyof typeof variants> = Tool extends 'learnerWrite'
  ? ReturnType<typeof prepareLearnerWrite>
  : z.output<(typeof variants)[Tool]>

const fields = (branches: readonly { shape: object }[]) =>
  new Set(branches.flatMap(({ shape }) => Object.keys(shape)))
const readFields = fields(readBranches)
const writeFields = fields(writeBranches)
const materialFields = [
  'source',
  'purpose',
  'addedBy',
  'transcriptOf',
  'materialId',
  'excluded',
  'packageTransfer',
  'completeness',
  'materialVersion',
  'query',
  'fragmentKind',
  'gaps',
  'materialIds',
  'previewId',
]
const diagnosticRowFields = Object.entries(diagnosticRows).map(
  ([name, schema]) => [`request.${name}.#`, fields([schema])] as const,
)
const containerFields = new Map<string, ReadonlySet<string>>([
  ['', new Set(['request'])],
  [
    'request',
    new Set([
      ...readFields,
      ...writeFields,
      ...fields([discard, ...profileReadBranches, ...learnerWriteBranches]),
      ...materialFields,
    ]),
  ],
  ['request.description', fields([description])],
  ['request.facts.#', new Set(factFields)],
  ['request.profile', new Set(profileFields)],
  ['request.baseline.#', new Set(baselineFields)],
  ...diagnosticRowFields,
  ['request.source', new Set(['kind', 'location', 'text'])],
  ['request.gaps.#', new Set(['materialId', 'materialVersion', 'resultNumber', 'gapId'])],
])
const childPath = (container: string, field: string) =>
  container ? `${container}.${field}` : field
const knownPaths = new Set(
  [...containerFields].flatMap(([container, keys]) =>
    [...keys].map((key) => childPath(container, key)),
  ),
)
const rowNames = ['facts', 'baseline', 'gaps', ...Object.keys(diagnosticRows)].join('|')
const nestedRowPath = new RegExp(`^(request\\.(?:${rowNames}))\\.\\d{1,6}(?=\\.|$)`, 'u')
const factValuePath = new RegExp(`^(?:${factValueFields.join('|')})\\.\\d{1,6}$`, 'u')
const arrayItemPath =
  /^request\.(?:materialIds|withdrawQuestionIds|doubtfulPremiseIds|clearProfile|profile\.(?:readingLanguages|impossibleFormats|inconvenientFormats))\.\d{1,6}$/u

/**
 * @param path The path in a supplied tool validation issue.
 * @returns An allowlisted wire path or the nearest safe container placeholder.
 */
export function safeCourseFieldPath(path: string): string {
  if (knownPaths.has(path)) return path
  const row = nestedRowPath.exec(path)?.[0]
  if (row !== undefined) {
    if (path === row) return row
    const container = row.slice(0, row.lastIndexOf('.'))
    const field = path.slice(row.length + 1)
    const factItem = container === 'request.facts' && factValuePath.test(field)
    const known = knownPaths.has(`${container}.#.${field}`) || factItem
    return known ? path : `${row}.*`
  }
  if (arrayItemPath.test(path)) return path
  const container = ['request.profile', 'request.description', 'request.source', 'request'].find(
    (name) => path.startsWith(`${name}.`),
  )
  return container ? `${container}.*` : '*'
}

function valueReason(value: unknown): ValidationReason {
  if (value === undefined) return 'required'
  return typeof value === 'string' ? 'unknown-value' : 'format'
}

function variantReason({ input, discriminator }: z.core.$ZodIssueInvalidUnion): ValidationReason {
  // These DTOs only have discriminated unions, which emit this issue on object input.
  const value: unknown = Object.getOwnPropertyDescriptor(input, String(discriminator))?.value
  return valueReason(value)
}

function boundIssue(
  path: string,
  issue: z.core.$ZodIssueTooBig | z.core.$ZodIssueTooSmall,
): ValidationIssue {
  if (issue.code === 'too_big') {
    return {
      path,
      reason: issue.origin === 'string' ? 'too-long' : 'too-large',
      limit: Number(issue.maximum),
    }
  }
  return issue.origin === 'string' || (issue.origin === 'array' && issue.minimum === 1)
    ? { path, reason: 'empty', limit: null }
    : { path, reason: 'too-small', limit: Number(issue.minimum) }
}

/**
 * Match decoder issues to the stable Learn vocabulary without exposing the candidate input.
 * @param path The affected request field.
 * @param issue The native decoder failure.
 * @returns The classified field issue, separate from path allowlisting.
 */
function fieldIssue(path: string, issue: z.core.$ZodIssue): ValidationIssue {
  switch (issue.code) {
    case 'invalid_value':
      return { path, reason: valueReason(issue.input), limit: null }
    case 'invalid_union':
      return {
        path,
        reason:
          issue.discriminator === undefined ? valueShapeReason(issue.input) : variantReason(issue),
        limit: null,
      }
    case 'too_big':
    case 'too_small':
      return boundIssue(path, issue)
    case 'custom':
      return {
        path,
        reason: issue.params?.required === true ? 'required' : 'not-integer',
        limit: null,
      }
    default:
      return { path, reason: valueShapeReason(issue.input), limit: null }
  }
}

const valueShapeReason = (input: unknown) => (input === undefined ? 'required' : 'format')

function unknownFields(container: string, keys: readonly string[]): ValidationIssue[] {
  const fieldContainer = container.replace(nestedRowPath, '$1.#')
  const known = containerFields.get(fieldContainer)
  const paths = keys.map((key) => childPath(container, known?.has(key) ? key : '*'))
  return [...new Set(paths)].map((path) => ({ path, reason: 'unknown-value', limit: null }))
}

function validationIssues(
  issue: z.core.$ZodIssue,
  possible: ReadonlySet<string>,
): ValidationIssue[] {
  const path = issue.path.join('.')
  if (issue.code === 'unrecognized_keys') return unknownFields(path, issue.keys)
  const field = fieldIssue(path || 'request', issue)
  if (
    issue.code === 'invalid_union' &&
    (issue.discriminator === 'kind' || issue.discriminator === 'view')
  ) {
    // No branch matched. Only surplus fields that no branch declares can be reported.
    const keys = Object.keys(Object.getOwnPropertyDescriptors(issue.input))
    return [
      field,
      ...unknownFields(
        'request',
        keys.filter((key) => !possible.has(key)),
      ),
    ]
  }
  return [field]
}

/**
 * Derive a model-facing shape from the authoritative decoder so validation still runs before dispatch.
 * @param schema Closed tool DTO that owns the operation's validation rules.
 * @param possible All fields known to the tool when no selector matches.
 * @returns Model parameters and a dispatch boundary that reports field-level failures.
 */
export function requestBoundary<T>(
  schema: z.ZodType<{ request: T }>,
  possible: ReadonlySet<string>,
) {
  const modelSchema = z.toJSONSchema(schema, {
    target: 'draft-07',
    override({ jsonSchema }) {
      // DSH's wire schema describes shape; the operation enforces formats and bounds.
      delete jsonSchema.format
      delete jsonSchema.pattern
      if (jsonSchema.anyOf !== undefined) {
        jsonSchema.oneOf = jsonSchema.anyOf
        delete jsonSchema.anyOf
      }
    },
  })
  // Keep only enumerable JSON keywords, not the validator's hidden metadata.
  const parameters = { ...modelSchema }
  delete parameters.$schema

  return {
    parameters,
    execute<R>(input: unknown, dispatch: (request: T) => R): R {
      const parsed = schema.safeParse(input, { reportInput: true })
      if (!parsed.success) {
        throw new RemoteError(LEARN_INVALID_INPUT_CODE, 'Correct the course tool request.', {
          issues: parsed.error.issues.flatMap((issue) => validationIssues(issue, possible)),
        })
      }
      return dispatch(parsed.data.request)
    },
  }
}

const learnerBoundary = requestBoundary(
  z.strictObject({ request: variants.learnerWrite }),
  fields(learnerWriteBranches),
)

export const courseRequests = {
  read: requestBoundary(z.strictObject({ request: variants.read }), readFields),
  write: requestBoundary(z.strictObject({ request: variants.write }), writeFields),
  discard: requestBoundary(z.strictObject({ request: variants.discard }), fields([discard])),
  profileRead: requestBoundary(
    z.strictObject({ request: variants.profileRead }),
    fields(profileReadBranches),
  ),
  learnerWrite: {
    parameters: learnerBoundary.parameters,
    execute<R>(input: unknown, dispatch: (request: CourseRequest<'learnerWrite'>) => R): R {
      return learnerBoundary.execute(input, (request) => dispatch(prepareLearnerWrite(request)))
    },
  },
}
