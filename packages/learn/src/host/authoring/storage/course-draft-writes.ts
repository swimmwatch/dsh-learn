import { bindAuthoredCourseDrafts, bindCourseRecords } from '../../library/index.ts'
import { dependentRecordError } from '../../storage/record-read-errors.ts'
import type { createRecordWriter } from '../../storage/record-writer.ts'
import { storageUnavailable } from '../../storage/store-error.ts'
import { readConfirmed } from '../../storage/store-write-errors.ts'
import type { CourseDraftRepository } from '../service/create-course-draft.ts'
import { emptyLearnerProfile, learnerProfileContract } from './course-agent-records.ts'
import type { bindCourseConversationLinks } from './course-conversation-links.ts'
import { writePublicationCourse } from './course-publication.ts'

const report = () => {}
type Writer = ReturnType<typeof createRecordWriter>

/**
 * @param store The open Learn domain.
 * @param writer Guarded writes and the complete current-generation inventory.
 * @param links The same binding used for explicit links in this store opening.
 * @returns Draft publication with the course row as the only deciding record.
 */
export function bindCourseDraftWrites(
  store: Parameters<typeof bindCourseRecords>[0],
  writer: Writer,
  links: ReturnType<typeof bindCourseConversationLinks>,
) {
  const courses = () => readConfirmed(() => bindCourseRecords(store, report))
  // The profile lane permits only one unacknowledged draft authority per opening.
  let decidingCourseId: string | undefined
  const repository: CourseDraftRepository = {
    within: (id, work, signal) => links.within(id, work, signal),
    find(creationKey, sessionId) {
      const reader = courses()
      const records = readConfirmed(() => [...reader.entries()])
      const matches = []
      for (const [id, row] of records) {
        if (row.kind === 'unreadable') throw dependentRecordError('course', id, row)
        if (row.data.creationKey === creationKey) matches.push(row.data)
      }
      if (matches.length > 1) throw storageUnavailable('read-failed', 'Хранилище недоступно.')
      const current = matches[0]
      if (!current) return
      const { courseId, mainSessionId } = current
      const pending = links.readPending?.(courseId)
      if (pending) return { kind: 'course-deleting', courseId, lastFailure: pending.lastFailure }
      if (current.state === 'deleting')
        return { kind: 'course-deleting', courseId, lastFailure: current.deletion.lastFailure }
      const needsOwnConversation =
        mainSessionId === null && links.mainTaken(reader, courseId, sessionId)
      return { kind: 'confirmed', courseId, needsOwnConversation }
    },
    async publish({ courseId, creationKey, title, sessionId, createdAt }, signal) {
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
      const needsOwnConversation = links.mainTaken(courses(), courseId, sessionId)
      const profile = { ...emptyLearnerProfile(courseId), updatedAt: createdAt }
      const saved = await writer.write({
        table: 'learner_profiles',
        key: courseId,
        courseId,
        signal,
        value: { v: learnerProfileContract.version, owner: courseId, data: profile },
        contract: learnerProfileContract,
      })
      if (!saved) return
      if (!(await links.writeLink({ courseId, sessionId, linkedAt: createdAt }, signal))) return
      const mainSessionId = needsOwnConversation ? null : sessionId
      decidingCourseId = courseId
      try {
        const acknowledged = await links.confirmAuthority(() =>
          writePublicationCourse(writer, { ...course, mainSessionId }, signal),
        )
        if (acknowledged) return { kind: 'confirmed', courseId, needsOwnConversation }
      } finally {
        decidingCourseId = undefined
      }
    },
  }
  return {
    ...repository,
    captureUnconfirmedDraftIds() {
      links.requireKnownAuthority()
      return decidingCourseId === undefined ? [] : [decidingCourseId]
    },
    requireConfirmedDraftRead() {
      links.requireKnownAuthority()
      if (decidingCourseId !== undefined)
        throw storageUnavailable('read-failed', 'Хранилище недоступно.')
    },
  }
}
