import assert from 'node:assert/strict'
import { isDeepStrictEqual } from 'node:util'

import { classifyRecord } from '../../storage/record-envelope.ts'
import { recordTimestamp } from '../../storage/record-formats.ts'
import { dependentRecordError } from '../../storage/record-read-errors.ts'
import type { createRecordWriter } from '../../storage/record-writer.ts'
import { authoredStepRecord, type AuthoredText } from './authored-step-record.ts'
import { courseContract } from './course-inventory.ts'
import { nextStepVersion, stepContentKey } from './step-content-record.ts'
import type { createStoredText } from './stored-text.ts'

const table = 'step_contents'
const contract = courseContract(table)
const damaged = { kind: 'unreadable', owner: null, problem: 'damaged' } as const

/**
 * @param writer Guarded access to the matching course inventory and native store.
 * @param files Whole-text verification in the same locked profile.
 * @returns A prerequisite writer to run inside the caller's course write scope.
 */
export function createAuthoredStepContent(
  writer: ReturnType<typeof createRecordWriter>,
  files: Pick<ReturnType<typeof createStoredText>, 'read'>,
) {
  return {
    assertIdentity(courseId: string, stepId: string) {
      if (!contract.ownerFromKey(stepContentKey(courseId, stepId, 1, 0)))
        throw new TypeError('Invalid authored step identity')
    },
    /**
     * Allocate from the course's occupied slots and retain the verified text across the staged write.
     * @param input Exact text reference and identity to capture before awaiting file I/O.
     * @param signal Active scope used to refuse staging before any proof work.
     * @returns A prerequisite write whose acknowledged version must be verified before publication.
     */
    async stage(input: AuthoredText, signal: AbortSignal) {
      const verifiedInput = { ...input, text: { ...input.text } }
      const { courseId, stepId, text, createdAt } = verifiedInput
      const owner = `${courseId}/${stepId}`
      if (signal.aborted) return
      const keyOwner = contract.ownerFromKey(stepContentKey(courseId, stepId, 1, 0))
      const validIdentityAndTime = keyOwner ? recordTimestamp.safeParse(createdAt).success : false
      if (!validIdentityAndTime) throw new TypeError('Invalid authored step identity or time')
      const scope = writer.requireCourseMutation(courseId)
      assert(scope, 'Missing course mutation scope')
      const contents = scope.find((entry) => entry.table === table)
      assert(contents, 'Missing step content inventory')
      const stepVersion = nextStepVersion(
        contents.records.map(([key]) => key),
        owner,
      )

      const full = await files.read(courseId, text)
      const data = authoredStepRecord(verifiedInput, stepVersion, full)
      const key = stepContentKey(courseId, stepId, stepVersion, 0)
      const value = { v: contract.version, owner, data }
      async function verify() {
        const row = classifyRecord(key, writer.read(table, key), contract)
        if (row.kind !== 'readable') throw dependentRecordError('step-version', key, row)
        if (!isDeepStrictEqual(row.data, data) || (await files.read(courseId, text)) !== full)
          throw dependentRecordError('step-version', key, damaged)
      }
      return {
        async write(signal: AbortSignal) {
          if (!(await writer.write({ table, key, courseId, contract, value, signal }))) return
          return { stepVersion, verify }
        },
      }
    },
  }
}
