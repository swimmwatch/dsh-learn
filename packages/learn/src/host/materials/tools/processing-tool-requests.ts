import { RemoteError } from '@deepseek-ai/dsh-typert-protocol'
import { z } from 'zod'

import { LEARN_INVALID_INPUT_CODE } from '../../../shared/input-limits.ts'
import type { ValidationIssue, ValidationReason } from '../../types.ts'

const processors = 'processors'
const processingStop = 'processing-environment'
const changeKinds = [
  'install-processing',
  'restore-processing',
  'update-processing',
  'remove-processing',
] as const
const variants = {
  profileRead: z.strictObject({ view: z.literal(processors) }),
  environmentChange: z.strictObject({ kind: z.enum(changeKinds) }),
  stop: z.strictObject({ kind: z.literal(processingStop) }),
}

export type ProcessingToolRequest<Tool extends keyof typeof variants> = z.output<
  (typeof variants)[Tool]
>

const fieldIssue = (path: string, reason: ValidationReason): ValidationIssue => ({
  path,
  reason,
  limit: null,
})

function issuesFor(issue: z.core.$ZodIssue): ValidationIssue[] {
  const path = issue.path.join('.')
  if (issue.code === 'unrecognized_keys') {
    if (path === '') return [fieldIssue('*', 'unknown-value')]
    // The existing profile-read tool can name courseId; arbitrary key names remain private.
    const paths = issue.keys.map((key) => (key === 'courseId' ? 'request.courseId' : 'request.*'))
    return [...new Set(paths)].map((field) => fieldIssue(field, 'unknown-value'))
  }
  if (issue.input === undefined) return [fieldIssue(path || 'request', 'required')]
  const unknownSelector = issue.code === 'invalid_value' && typeof issue.input === 'string'
  return [fieldIssue(path || 'request', unknownSelector ? 'unknown-value' : 'format')]
}

/**
 * Keep the model shape and closed decoder in one owner for the existing native tool wrapper.
 * @param variant The processing-only request shape, without native caller context.
 * @returns Model parameters and the same typed field-level rejection semantics as course tools.
 */
function requestBoundary<T>(variant: z.ZodType<T>) {
  const schema = z.strictObject({ request: variant })
  const parameters = { ...z.toJSONSchema(schema, { target: 'draft-07' }) }
  delete parameters.$schema
  return {
    parameters,
    execute<R>(input: unknown, dispatch: (request: T) => R): R {
      const parsed = schema.safeParse(input, { reportInput: true })
      if (!parsed.success) {
        throw new RemoteError(LEARN_INVALID_INPUT_CODE, 'Correct the processing tool request.', {
          issues: parsed.error.issues.flatMap(issuesFor),
        })
      }
      return dispatch(parsed.data.request)
    },
  }
}

export const processingToolRequests = {
  profileRead: requestBoundary(variants.profileRead),
  environmentChange: requestBoundary(variants.environmentChange),
  stop: requestBoundary(variants.stop),
}
