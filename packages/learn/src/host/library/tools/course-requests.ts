import { RemoteError } from '@deepseek-ai/dsh-typert-protocol'
import { z } from 'zod'

import { courseSearch } from '../../../shared/course-search.ts'
import {
  exceedsCharacterLimit,
  LEARN_INVALID_INPUT_CODE,
  MAX_COURSE_TITLE_CHARACTERS,
} from '../../../shared/input-limits.ts'
import { isLanguageTag } from '../../../shared/language-tag.ts'
import { recordId } from '../../../shared/record-id.ts'
import type { ValidationIssue, ValidationReason } from '../../types.ts'
import { learnerWrite, profileRead } from './profile-tool-requests.ts'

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
const id = z.string().superRefine((value, ctx) => {
  const parsed = recordId.safeParse(value)
  if (parsed.success) return
  // Keep a format issue for each failed check, even when both refer to the same field.
  parsed.error.issues.forEach(() => {
    ctx.addIssue({ code: 'invalid_format', format: 'uuid' })
  })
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
    params: { missingPatch: true },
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
const readBranches = [list, course, more] as const
const writeBranches = [update, link, create] as const
const variants = {
  read: z.discriminatedUnion('view', readBranches),
  write: z.discriminatedUnion('kind', writeBranches),
  discard,
  profileRead,
  learnerWrite,
}

export type CourseRequest<Tool extends keyof typeof variants> = z.output<(typeof variants)[Tool]>

const fields = (branches: readonly { shape: object }[]) =>
  new Set(branches.flatMap(({ shape }) => Object.keys(shape)))
const readFields = fields(readBranches)
const writeFields = fields(writeBranches)
const containerFields = new Map<string, ReadonlySet<string>>([
  ['', new Set(['request'])],
  ['request', new Set([...readFields, ...writeFields, ...fields([discard])])],
  ['request.description', fields([description])],
])
const childPath = (container: string, field: string) =>
  container ? `${container}.${field}` : field
const knownPaths = new Set(
  [...containerFields].flatMap(([container, keys]) =>
    [...keys].map((key) => childPath(container, key)),
  ),
)
const profilePath = 'request.choice'

/**
 * @param path The path in a supplied tool validation issue.
 * @returns An allowlisted wire path or the nearest safe container placeholder.
 */
export function safeCourseFieldPath(path: string): string {
  if (knownPaths.has(path) || path === profilePath) return path
  if (path.startsWith('request.description.')) return 'request.description.*'
  if (path.startsWith('request.')) return 'request.*'
  return '*'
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
  return issue.origin === 'string'
    ? { path, reason: 'empty', limit: null }
    : { path, reason: 'too-small', limit: Number(issue.minimum) }
}

function fieldIssue(path: string, issue: z.core.$ZodIssue): ValidationIssue {
  switch (issue.code) {
    case 'invalid_value':
      return { path, reason: valueReason(issue.input), limit: null }
    case 'invalid_union':
      return { path, reason: variantReason(issue), limit: null }
    case 'too_big':
    case 'too_small':
      return boundIssue(path, issue)
    case 'custom':
      return {
        path,
        reason: issue.params?.missingPatch === true ? 'required' : 'not-integer',
        limit: null,
      }
    default:
      return { path, reason: issue.input === undefined ? 'required' : 'format', limit: null }
  }
}

function unknownFields(container: string, keys: readonly string[]): ValidationIssue[] {
  const known = containerFields.get(container)
  const paths = keys.map((key) => childPath(container, known?.has(key) ? key : '*'))
  return [...new Set(paths)].map((path) => ({ path, reason: 'unknown-value', limit: null }))
}

function validationIssues(issue: z.core.$ZodIssue): ValidationIssue[] {
  const path = issue.path.join('.')
  if (issue.code === 'unrecognized_keys') return unknownFields(path, issue.keys)
  const field = fieldIssue(path || 'request', issue)
  if (issue.code === 'invalid_union') {
    // No branch matched. Only surplus fields that no branch declares can be reported.
    const possible = issue.discriminator === 'view' ? readFields : writeFields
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
 * @returns Model parameters and a dispatch boundary that reports field-level failures.
 */
function requestBoundary<T>(schema: z.ZodType<{ request: T }>) {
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
          issues: parsed.error.issues.flatMap(validationIssues),
        })
      }
      return dispatch(parsed.data.request)
    },
  }
}

export const courseRequests = {
  read: requestBoundary(z.strictObject({ request: variants.read })),
  write: requestBoundary(z.strictObject({ request: variants.write })),
  discard: requestBoundary(z.strictObject({ request: variants.discard })),
  profileRead: requestBoundary(z.strictObject({ request: variants.profileRead })),
  learnerWrite: requestBoundary(z.strictObject({ request: variants.learnerWrite })),
}
