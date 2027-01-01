import { z } from 'zod'

import { recordId } from '../../../shared/record-id.ts'
import { FRAGMENT_KINDS } from '../../../shared/source-reference.ts'
import { requestBoundary } from '../../library/index.ts'

export const MATERIAL_WRITE = 'learn_material_write'
export const MATERIAL_READ = 'learn_material_read'
export const MATERIAL_DECIDE = 'learn_material_decide'

const provenance = ['learner', 'agent'] as const
const purpose = z.enum(['basis', 'fact-check'])
const add = z.strictObject({
  kind: z.literal('add'),
  courseId: recordId,
  source: z.strictObject({
    kind: z.enum(['file', 'link', 'chat-text', 'source-course']),
    location: z.string().optional(),
    text: z.string().optional(),
  }),
  title: z.string().optional(),
  purpose,
  addedBy: z.enum(provenance),
  transcriptOf: recordId.optional(),
})
const update = z.strictObject({
  kind: z.literal('update'),
  courseId: recordId,
  materialId: recordId,
  title: z.string().optional(),
  purpose: purpose.optional(),
  excluded: z.boolean().optional(),
  packageTransfer: z.enum(['allowed', 'forbidden']).optional(),
  transcriptOf: recordId.optional(),
})
const list = z.strictObject({
  view: z.literal('list'),
  courseId: recordId,
  state: z.enum(['candidate', 'approved', 'recorded', 'excluded']).optional(),
  completeness: z.enum(['full', 'partial', 'none']).optional(),
  addedBy: z.enum([...provenance, 'package-author']).optional(),
  offset: z.number().optional(),
  limit: z.number().optional(),
})
const text = z.strictObject({
  view: z.literal('text'),
  courseId: recordId,
  materialId: recordId,
  materialVersion: z.number().optional(),
  offset: z.number().optional(),
  limit: z.number().optional(),
})
const search = z.strictObject({
  view: z.literal('search'),
  courseId: recordId,
  query: z.string(),
  materialId: recordId.optional(),
  fragmentKind: z.enum(FRAGMENT_KINDS).optional(),
  limit: z.number().optional(),
})
const more = z.strictObject({ view: z.literal('more'), cursor: z.string().min(1) })
const gap = z.strictObject({
  materialId: recordId,
  materialVersion: z.number().int().min(1),
  resultNumber: z.number().int().min(1),
  gapId: z.string().min(1),
})
const decide = z.strictObject({
  kind: z.literal('gaps'),
  courseId: recordId,
  gaps: z.array(gap).optional(),
  materialIds: z.array(recordId).optional(),
})

const fields = (...branches: { shape: object }[]) =>
  new Set(branches.flatMap(({ shape }) => Object.keys(shape)))

// Zod includes explicit undefined in an optional field's type; native JSON only omits it.
type Wire<T> = T extends object ? { [K in keyof T]: Wire<Exclude<T[K], undefined>> } : T

/**
 * @param schema The strict material DTO in the existing native request envelope.
 * @param branches Shapes used to report safe field names for an invalid variant.
 * @returns One parameter and execution boundary for the JSON wire contract.
 */
function materialBoundary<T>(schema: z.ZodType<{ request: T }>, ...branches: { shape: object }[]) {
  const boundary = requestBoundary(schema, fields(...branches))
  return {
    parameters: boundary.parameters,
    execute<R>(input: unknown, dispatch: (request: Wire<T>) => R) {
      return boundary.execute(input, (request) => dispatch(request as Wire<T>))
    },
  }
}

export const materialRequests = {
  write: materialBoundary(
    z.strictObject({ request: z.discriminatedUnion('kind', [add, update]) }),
    add,
    update,
  ),
  read: materialBoundary(
    z.strictObject({ request: z.discriminatedUnion('view', [list, text, search, more]) }),
    list,
    text,
    search,
    more,
  ),
  decide: materialBoundary(z.strictObject({ request: decide }), decide),
}
