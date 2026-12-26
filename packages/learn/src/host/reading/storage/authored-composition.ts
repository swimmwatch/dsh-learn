import { isDeepStrictEqual } from 'node:util'

import { nextVersion } from '../../storage/next-owned-version.ts'
import { classifyRecord } from '../../storage/record-envelope.ts'
import { dependentRecordError } from '../../storage/record-read-errors.ts'
import type { createRecordWriter } from '../../storage/record-writer.ts'
import { compositionKey } from './composition-record.ts'
import { compositionRecordContract, COMPOSITIONS_TABLE } from './course-inventory.ts'

interface AuthoredComposition {
  courseId: string
  moduleId: string
  lessonId: string
  stepId: string
  title: string
  createdAt: string
  planVersion: number
}

const table = COMPOSITIONS_TABLE
const contract = compositionRecordContract
const damaged = { kind: 'unreadable', owner: null, problem: 'damaged' } as const

/**
 * @param writer Guarded native access for this profile opening.
 * @param scope The current guarded course inventory.
 * @param input The authored lesson and its step and plan identities.
 * @returns A validated composition intent to commit after its step is acknowledged.
 */
export function prepareAuthoredComposition(
  writer: ReturnType<typeof createRecordWriter>,
  scope: Parameters<typeof nextVersion>[0],
  input: AuthoredComposition,
) {
  const { courseId, moduleId, lessonId, stepId, title, createdAt, planVersion } = input
  const compositionNumber = nextVersion(scope, table, `${courseId}/${moduleId}`)
  const key = compositionKey(courseId, moduleId, compositionNumber)
  const make = (stepVersion: number) => ({
    compositionNumber,
    moduleId,
    courseId,
    planVersion,
    createdAt,
    reason: 'proposed-change',
    operationId: null,
    lessons: [
      {
        lessonId,
        title,
        steps: [
          { stepId, stepVersion, presentationRevision: 0, checkVersion: null, learnerActions: [] },
        ],
      },
    ],
  })
  if (!contract.parse(key, make(1))) throw new TypeError('Invalid authored composition')
  async function write(stepVersion: number, signal: AbortSignal) {
    const data = make(stepVersion)
    const value = { v: contract.version, owner: courseId, data }
    if (!(await writer.write({ table, key, courseId, contract, value, signal }))) return
    return () => {
      const row = classifyRecord(key, writer.read(table, key), contract)
      if (row.kind !== 'readable') throw dependentRecordError('composition', key, row)
      if (!isDeepStrictEqual(row.data, data))
        throw dependentRecordError('composition', key, damaged)
    }
  }
  return { compositionNumber, write }
}
