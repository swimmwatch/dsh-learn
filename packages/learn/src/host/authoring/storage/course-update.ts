import { createHash } from 'node:crypto'
import { Readable } from 'node:stream'

import { createCourseFileRepository } from '../../reading/index.ts'
import type { OwnedDirectory } from '../../storage/owned-directory-chain.ts'
import { classifyRecord } from '../../storage/record-envelope.ts'
import { formatChecksum } from '../../storage/record-formats.ts'
import { dependentRecordError } from '../../storage/record-read-errors.ts'
import type { createRecordWriter } from '../../storage/record-writer.ts'
import { stageCourseFile } from '../../storage/stage-course-file.ts'
import type { CourseChangeEligibility } from '../../storage/startup-recovery.ts'
import { StoreError } from '../../storage/store-error.ts'
import { CourseOperationFailure } from '../model/course-operation-failure.ts'
import type { CourseScope } from '../service/course-publication-port.ts'
import type { CourseUpdateRepository } from '../service/update-course.ts'
import { emptyLearnerProfile, learnerProfileContract } from './course-agent-records.ts'
import {
  createCoursePublication,
  readPublicationCourse,
  writePublicationCourse,
} from './course-publication.ts'
import { directCourseChange } from './course-rename-records.ts'

type Writer = ReturnType<typeof createRecordWriter>
type Files = ReturnType<typeof createCourseFileRepository>
type Course = Exclude<NonNullable<ReturnType<typeof readPublicationCourse>>, { state: 'deleting' }>
type Ready = Extract<ReturnType<CourseUpdateRepository['inspect']>, { kind: 'ready' }>
type Publication = Parameters<Ready['prepare']>[0]

const unavailable = () =>
  new CourseOperationFailure({ kind: 'storage-unavailable', reason: 'read-failed' })

const profiles = 'learner_profiles'

function readDraftProfile(writer: Writer, courseId: string) {
  const raw = writer.read(profiles, courseId)
  if (raw !== undefined) return classifyRecord(courseId, raw, learnerProfileContract)
}

/**
 * @param writer Guarded record access from the opening that confirmed the draft profile slot.
 * @param courseId The exact draft address after checking its authority and profile acknowledgement.
 * @returns Only a readable override row, without shared defaults or profile facts.
 */
export function readSavedDraftPreferences(writer: Writer, courseId: string) {
  const profile = readDraftProfile(writer, courseId)
  if (profile?.kind === 'readable') return profile.data.ownPreferences
}

/**
 * An absent override row can be initialized; an unreadable row must not be replaced.
 * @param writer Access through the open profile's record guards.
 * @param courseId Owner of the override slot, not of any inherited defaults.
 * @returns An exact merge that leaves the other learner facts and overrides intact.
 */
function bindDraftPreferences(
  writer: Writer,
  courseId: string,
): ReturnType<CourseUpdateRepository['draftPreferences']> {
  const contract = learnerProfileContract
  const row = readDraftProfile(writer, courseId)
  if (row?.kind === 'unreadable') throw dependentRecordError('course', courseId, row)
  const previous = row?.data ?? emptyLearnerProfile(courseId)
  const { language, detail } = previous.ownPreferences
  return {
    current: { language, detail },
    save(next, updatedAt, signal) {
      const ownPreferences = { ...previous.ownPreferences, ...next }
      const data = { ...previous, ownPreferences, updatedAt }
      return writer.write({
        table: profiles,
        key: courseId,
        courseId,
        value: { v: contract.version, owner: courseId, data },
        contract,
        signal,
      })
    },
  }
}

function infoChanges(fields: Publication['fields'], iconFileId: string | undefined) {
  const { title, shortDescription, description, preferences } = fields
  const info: Parameters<typeof directCourseChange>[2] = []
  if (title !== undefined) info.push({ field: 'title', value: title })
  if (shortDescription !== undefined)
    info.push({ field: 'short-description', value: shortDescription })
  if (description !== undefined) info.push({ field: 'description', value: description })
  if (iconFileId !== undefined) info.push({ field: 'icon', value: iconFileId })
  if (preferences !== undefined) info.push({ field: 'preferences', value: preferences })
  return info
}

function revisedCourse(course: Course, { fields, changeNumber }: Publication, iconFileId?: string) {
  const { preferences, ...texts } = fields
  const changes = { ...texts, changeNumber, iconFileId: iconFileId ?? course.iconFileId }
  return course.state === 'active'
    ? { ...course, ...changes, preferences: preferences ?? course.preferences }
    : { ...course, ...changes }
}

/**
 * Confirm a new icon's metadata before preparing the publication records. Retire the staging
 * handle only after the authority write is acknowledged; the history write does not decide.
 * @param writer - Fenced writer for the history and authority records.
 * @param files - Metadata confirmation for newly staged course files.
 * @param directory - Managed placement for the icon bytes.
 * @param course - Current course authority used to prepare its replacement.
 * @returns Preparation that supplies the distinct history and authority writes.
 */
function bindPreparation(
  writer: Writer,
  files: Files,
  directory: OwnedDirectory,
  course: Course,
): Ready['prepare'] {
  return async (update, signal) => {
    const { courseId } = course
    const { icon, fields, changeNumber, createdAt, sessionId } = update
    const staged = icon
      ? await stageCourseFile(directory, courseId, Readable.from([icon.bytes]), {
          role: 'icon',
          audience: 'browser',
          fileName: `icon.${icon.format}`,
          mediaType: `image/${icon.format}`,
        })
      : undefined
    if (staged) {
      const fileAcknowledged = await files.confirm(staged.file, signal)
      if (!fileAcknowledged) return
    }
    const iconFileId = staged?.file.fileId
    const metadata = infoChanges(fields, iconFileId)
    const change = directCourseChange({ courseId, sessionId, createdAt }, changeNumber, metadata)
    const authority = revisedCourse(course, update, iconFileId)
    return {
      writeChange: () => writer.write({ ...change, signal }),
      async writeCourse() {
        const acknowledged = await writePublicationCourse(writer, authority, signal)
        if (acknowledged) staged?.retire()
        return acknowledged
      },
    }
  }
}

/**
 * @param writer The open native writer with generation and ownership guards.
 * @param directory The same store's retained profile-directory identity.
 * @param eligibility Task 60's recovery gate for course mutations.
 * @param queue The single course queue of the same store.
 * @param readPendingDeletion Separately acknowledged deletion, including damaged authority.
 * @returns Scoped metadata and override ports for the exact-update workflow.
 */
export function bindCourseUpdate(
  writer: Writer,
  directory: OwnedDirectory,
  eligibility: CourseChangeEligibility,
  queue: CourseScope,
  readPendingDeletion: (courseId: string) => { lastFailure: string | null } | undefined,
): CourseUpdateRepository & CourseScope & { prepareCourse(course: Course): Ready['prepare'] } {
  const files = createCourseFileRepository(directory, writer)
  const publication = createCoursePublication(writer, eligibility, () => true)
  const prepareCourse = (course: Course) => bindPreparation(writer, files, directory, course)
  return {
    prepareCourse,
    async within(courseId, work, signal) {
      try {
        return await queue.within(courseId, work, signal)
      } catch (error) {
        if (error instanceof StoreError) throw new CourseOperationFailure(error.outcome)
        throw error
      }
    },
    inspect(courseId) {
      if (!writer.isSettled('courses', courseId)) throw unavailable()
      const pending = readPendingDeletion(courseId)
      if (pending) return { kind: 'course-deleting', courseId, lastFailure: pending.lastFailure }
      const course = readPublicationCourse(writer, courseId)
      if (!course) return { kind: 'course-not-found', courseId }
      if (course.state === 'deleting')
        return { kind: 'course-deleting', courseId, lastFailure: course.deletion.lastFailure }
      return { kind: 'ready', course, prepare: prepareCourse(course) }
    },
    admit(courseId, nextNumber) {
      if (!publication.eligible(courseId)) throw unavailable()
      if (nextNumber === undefined) return
      if (!Number.isSafeInteger(nextNumber) || !publication.freeNumber(courseId, nextNumber))
        throw unavailable()
    },
    sameIcon(courseId, fileId, icon) {
      const previous = files.read(courseId, fileId)
      const checksum = formatChecksum(createHash('sha256').update(icon.bytes).digest('hex'))
      return (
        previous.role === 'icon' &&
        previous.byteSize === icon.bytes.byteLength &&
        previous.checksum.toLowerCase() === checksum
      )
    },
    draftPreferences: (courseId) => bindDraftPreferences(writer, courseId),
  }
}
