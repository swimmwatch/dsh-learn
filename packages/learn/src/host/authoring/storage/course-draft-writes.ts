import { bindAuthoredCourseDrafts, bindCourseRecords } from '../../library/index.ts'
import { dependentRecordError } from '../../storage/record-read-errors.ts'
import type { createRecordWriter } from '../../storage/record-writer.ts'
import { storageUnavailable } from '../../storage/store-error.ts'
import { readConfirmed } from '../../storage/store-write-errors.ts'
import type { CourseDraftRepository } from '../service/create-course-draft.ts'
import { emptyLearnerProfile, learnerProfileContract } from './course-agent-records.ts'
import type { bindCourseConversationLinks } from './course-conversation-links.ts'
import type { bindCourseDeletionStatus } from './course-deletion-status.ts'
import { writePublicationCourse } from './course-publication.ts'

const report = () => {}
type Writer = ReturnType<typeof createRecordWriter>

/**
 * @param store The open Learn domain.
 * @param writer Guarded writes and the complete current-generation inventory.
 * @param links The same binding used for explicit links in this store opening.
 * @param deletions The same opening's retained deletion evidence.
 * @returns Draft publication with the course row as the only deciding record.
 */
export function bindCourseDraftWrites(
  store: Parameters<typeof bindCourseRecords>[0],
  writer: Writer,
  links: ReturnType<typeof bindCourseConversationLinks>,
  deletions: Pick<ReturnType<typeof bindCourseDeletionStatus>, 'hasDeletionWithoutCourse'>,
) {
  const courses = () => readConfirmed(() => bindCourseRecords(store, report))
  const repository: CourseDraftRepository = {
    within: (id, work, signal) => links.within(id, work, signal),
    /**
     * An unreadable authority or a deletion without its course can conceal the repeat key.
     * Do not turn either into an absent draft that may be created again.
     * @param creationKey Trusted repeat identity for the requested draft.
     * @param sessionId Conversation whose main role is checked under the same queue.
     * @returns Confirmed identity and link facts, or an already pending deletion.
     */
    inspect(creationKey, sessionId) {
      const reader = courses()
      const records = readConfirmed(() => [...reader.entries()])
      const matches = []
      for (const [id, row] of records) {
        if (row.kind === 'unreadable') throw dependentRecordError('course', id, row)
        if (row.data.creationKey === creationKey) matches.push(row.data)
      }
      if (matches.length > 1) throw storageUnavailable('read-failed', 'Хранилище недоступно.')
      const current = matches[0]
      let existing: { courseId: string; mainSessionId: string | null } | undefined
      if (current) {
        const { courseId, mainSessionId } = current
        const pending = links.readPending?.(courseId)
        if (pending) return { kind: 'deleting', courseId, lastFailure: pending.lastFailure }
        if (current.state === 'deleting')
          return { kind: 'deleting', courseId, lastFailure: current.deletion.lastFailure }
        existing = { courseId, mainSessionId }
      } else if (deletions.hasDeletionWithoutCourse((id) => reader.read(id).kind === 'readable')) {
        throw storageUnavailable('read-failed', 'Хранилище недоступно.')
      }
      return {
        kind: 'verified',
        existing,
        mainTaken: (courseId) => links.mainTaken(reader, courseId, sessionId),
      }
    },
    /**
     * The deciding course write exposes the draft only after the learner profile and link exist.
     * An interrupted prerequisite is retained without interpreting it as published authority.
     * @param intent Validated draft destination and role selected under the conversation queue.
     * @param signal Active scope used for each acknowledged write.
     * @returns Whether the deciding course write was acknowledged.
     */
    async publish(intent, signal) {
      const { courseId, creationKey, title, sessionId, mainSessionId, createdAt } = intent
      // An absent deciding row cannot distinguish a fresh address from retained work.
      const scope = writer.requireCourseMutation(courseId)
      if (!scope?.every(({ records }) => records.length === 0))
        throw storageUnavailable('read-failed', 'Хранилище недоступно.')
      const { course } = bindAuthoredCourseDrafts(writer).draft(
        { courseId, createdAt },
        { creationKey, title },
        undefined,
      )
      if (!course) throw new TypeError('Invalid draft publication intent')
      const profile = { ...emptyLearnerProfile(courseId), updatedAt: createdAt }
      const saved = await writer.write({
        table: 'learner_profiles',
        key: courseId,
        courseId,
        signal,
        value: { v: learnerProfileContract.version, owner: courseId, data: profile },
        contract: learnerProfileContract,
      })
      if (!saved) return false
      if (!(await links.writeLink({ courseId, sessionId, linkedAt: createdAt }, signal)))
        return false
      return links.confirmAuthority(
        () => writePublicationCourse(writer, { ...course, mainSessionId }, signal),
        courseId,
      )
    },
  }
  return repository
}
