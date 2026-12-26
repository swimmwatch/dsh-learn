import {
  applyRecipientDiagnostic,
  courseRecordContract,
  readPublishedModules,
  readRecipientDiagnostics,
} from '../../library/index.ts'
import { classifyRecord, type UnreadableRecord } from '../../storage/record-envelope.ts'
import type { RecordDiagnosticSink } from '../../storage/record-reader.ts'
import type { ProgramRead, StepFact } from '../service/program.ts'

type Store = Parameters<typeof readPublishedModules>[0]
type AuthorityReaders = Parameters<typeof readPublishedModules>[2]

function unreadable(courseId: string, problem: UnreadableRecord['problem']): ProgramRead {
  return {
    kind: 'content-unavailable',
    courseId,
    reason: problem === 'damaged' ? 'record-damaged' : 'record-newer',
  }
}

// The current native format publishes text steps only; there are no results to read yet.
// A marker doesn't need the separate content record or its files.
function stepFact({ stepId }: { stepId: string }): StepFact {
  return { stepId, kind: 'text', exerciseType: null, completed: false, score: 0, maxPoints: 0 }
}

function capture(
  store: Store,
  courseId: string,
  report: RecordDiagnosticSink,
  readers: AuthorityReaders,
): ProgramRead {
  const table = 'courses'
  const row = store.table(table).get(courseId)
  if (row === undefined) return { kind: 'course-not-found', courseId }
  const record = classifyRecord(courseId, row, courseRecordContract)
  if (record.kind === 'unreadable') {
    report({ table, key: courseId, problem: record.problem })
    return unreadable(courseId, record.problem)
  }
  const data = record.data
  if (data.state === 'draft') return { kind: 'course-not-found', courseId }
  if (data.state === 'deleting')
    return { kind: 'course-deleting', courseId, lastFailure: data.deletion.lastFailure }
  const authority = readPublishedModules(store, data, readers)
  if (!('modules' in authority)) {
    report(authority)
    return unreadable(courseId, authority.problem)
  }
  const {
    title,
    changeNumber,
    rules: { passThreshold },
    origin: { kind: origin },
  } = data
  const diagnosed = applyRecipientDiagnostic(
    { courseId, title, origin },
    origin === 'package' ? readRecipientDiagnostics(store, report).get(courseId) : undefined,
  )
  if ('problem' in diagnosed) return unreadable(courseId, diagnosed.problem)
  return {
    kind: 'snapshot',
    course: {
      courseId,
      title,
      changeNumber,
      passThreshold,
      awaitingDiagnostic: diagnosed.awaitingDiagnostic,
      modules: authority.modules.map(({ lessons, ...module }) => ({
        ...module,
        lessons:
          lessons?.map(({ lessonId, title, steps }) => ({
            lessonId,
            title,
            steps: steps.map(stepFact),
          })) ?? null,
      })),
    },
  }
}

/**
 * @param store The ready native domain for this profile opening.
 * @param report Metadata-only diagnostics for unreadable authority.
 * @param readers The plan and composition record readers owned by their features.
 * @returns A read that captures one course and its published metadata synchronously.
 */
export function bindProgramSnapshot(
  store: Store,
  report: RecordDiagnosticSink,
  readers: AuthorityReaders,
) {
  return (courseId: string): Promise<ProgramRead> => {
    try {
      return Promise.resolve(capture(store, courseId, report, readers))
    } catch {
      return Promise.resolve({ kind: 'storage-unavailable', reason: 'read-failed' })
    }
  }
}
