import { recordId } from '../../storage/record-formats.ts'
import type { createRecordWriter } from '../../storage/record-writer.ts'
import { parseLastPlaceRecord } from './last-place-record.ts'

const contract = {
  version: 1,
  parse: parseLastPlaceRecord,
  ownerOf: (place: NonNullable<ReturnType<typeof parseLastPlaceRecord>>) => place.courseId,
  ownerFromKey: (key: string) => (recordId.safeParse(key).success ? key : undefined),
}

/**
 * @param writer The guarded writer for this store.
 * @param courseId The owning course.
 * @param data The complete new last place.
 * @param preserveAt The preservation time, only for an explicit whole replacement.
 * @returns Completion after native acknowledgement of the new last place.
 */
export function writeLastPlace(
  writer: Pick<ReturnType<typeof createRecordWriter>, 'write'>,
  courseId: string,
  data: unknown,
  preserveAt?: string,
) {
  const value = { v: contract.version, owner: courseId, data }
  return writer.write(
    { table: 'last_places', key: courseId, courseId, value, contract },
    ({ owner, problem }) => (problem === 'damaged' && owner === courseId ? preserveAt : undefined),
  )
}
