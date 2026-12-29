import type { CourseWriteQueue } from '../../storage/course-write-queue.ts'
import { classifyRecord } from '../../storage/record-envelope.ts'
import type { createRecordWriter } from '../../storage/record-writer.ts'
import { StoreError } from '../../storage/store-error.ts'
import { isUnknownWriteFailure } from '../../storage/store-write-errors.ts'
import type { MaterialSnapshot } from '../service/material-ports.ts'
import type { MaterialUpdate } from '../service/update-material.ts'
import type { bindMaterialTranscripts } from './recover-material-transcripts.ts'
import { materialKey } from './source-records.ts'
import { materialsContract } from './source-snapshot.ts'

const aborted = { kind: 'ABORTED' } as const
const unavailable = { kind: 'storage-unavailable', reason: 'read-failed' } as const

function failure(error: unknown, signal: AbortSignal) {
  // Cancellation cannot supersede a dispatched put with unknown durability.
  if (isUnknownWriteFailure(error)) return { kind: 'TOOL_OUTCOME_UNKNOWN' } as const
  if (error instanceof StoreError && error.outcome.kind !== 'content-unavailable')
    return error.outcome
  return signal.aborted ? aborted : unavailable
}

/**
 * @param writer Guarded native record writer for this opening.
 * @param queue This opening's shared course write queue.
 * @param canChangeCourse The existing recovery and deletion admission gate.
 * @param publication The authoritative material snapshot used by publication.
 * @param publication.snapshot Read the settled view and its acting-plan membership together.
 * @param publication.transcripts Same-queue effects, when subtitle publication is supplied.
 * @returns A metadata update scope without access to files or history writes.
 */
export function bindMaterialUpdate(
  writer: ReturnType<typeof createRecordWriter>,
  queue: Pick<CourseWriteQueue, 'within'>,
  canChangeCourse: (courseId: string) => boolean,
  publication: {
    snapshot(courseId: string): MaterialSnapshot
    transcripts?: ReturnType<typeof bindMaterialTranscripts>
  },
): MaterialUpdate {
  return {
    /**
     * Read course authority and decide in the same scope so a queued patch sees the last ACK.
     * @param courseId The course to serialize on.
     * @param materialId The exact material address inside that course.
     * @param run The update workflow consuming safely projected material facts.
     * @param signal The calling tool's cancellation lifetime.
     * @returns The scoped result, or the classified storage or cancellation outcome.
     */
    async within(courseId, materialId, run, signal) {
      const outcome = await queue.within(
        courseId,
        async (active) => {
          try {
            const snapshot = publication.snapshot(courseId)
            if (snapshot.kind === 'unreadable') {
              if (snapshot.reason !== 'missing') return unavailable
              return { kind: 'entity-not-found', entity: 'course', id: courseId } as const
            }
            if (!canChangeCourse(courseId)) return unavailable
            writer.requireCourseMutation(courseId)
            const { transcripts } = publication
            transcripts?.requireSettled(courseId)
            const current = snapshot.items.find((item) => item.materialId === materialId)
            if (!current)
              return { kind: 'entity-not-found', entity: 'material', id: materialId } as const
            const key = materialKey(courseId, materialId)
            const stored = classifyRecord(key, writer.read('materials', key), materialsContract)
            if (stored.kind !== 'readable') return unavailable
            let open = true
            let pending: Promise<unknown> | undefined
            try {
              return await run(
                {
                  current,
                  ...(transcripts && {
                    updateTranscript(video, changes) {
                      if (!open || pending) return Promise.resolve(aborted)
                      const update = transcripts.change(
                        courseId,
                        materialId,
                        video,
                        changes,
                        active,
                      )
                      pending = update
                      return update
                    },
                  }),
                  write({ state, ...metadata }) {
                    if (!open || pending) return Promise.resolve(false)
                    const write = writer.write({
                      table: 'materials',
                      key,
                      courseId,
                      signal: active,
                      contract: materialsContract,
                      value: {
                        v: materialsContract.version,
                        owner: courseId,
                        data: {
                          ...stored.data,
                          ...metadata,
                          storedState: state ?? stored.data.storedState,
                        },
                      },
                    })
                    pending = write
                    return write
                  },
                },
                active,
              )
            } finally {
              // Retire the capability even when the callback never awaits its dispatched write.
              open = false
              await pending
            }
          } catch (error) {
            return failure(error, active)
          }
        },
        signal,
      )
      return outcome ?? aborted
    },
  }
}
