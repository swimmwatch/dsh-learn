import { type DiagnosticRecord, isCourseId, projectDiagnosticView } from '../../library/index.ts'
import {
  type DiagnosticUpdateRequest,
  editDiagnostic,
  invalid,
  missing,
  updateIssue,
} from '../model/diagnostic-update.ts'
import type { DiagnosticAdmission, DiagnosticStartRepository } from './start-diagnostic.ts'

export interface DiagnosticUpdateRepository extends Pick<
  DiagnosticStartRepository,
  'within' | 'read'
> {
  replace(
    record: DiagnosticRecord,
    signal: AbortSignal,
  ): ReturnType<DiagnosticStartRepository['insert']>
}

type AcknowledgedUpdate = {
  readonly kind: 'acknowledged'
  readonly value: ReturnType<typeof projectDiagnosticView>
}

const aborted = { kind: 'ABORTED' } as const
const acknowledged = (record: DiagnosticRecord): AcknowledgedUpdate => ({
  kind: 'acknowledged',
  value: projectDiagnosticView(record),
})

/**
 * @param repository The same course scope as starting and reading the diagnostic.
 * @param now Clock for evidence and completion recorded by this call.
 * @returns The admitted update; no intermediate answer or inferred completion escapes the write.
 */
export function updateDiagnostic(
  repository: DiagnosticUpdateRepository,
  now = () => new Date().toISOString(),
) {
  return async (
    request: DiagnosticUpdateRequest,
    signal?: AbortSignal,
    admission?: DiagnosticAdmission,
  ) => {
    const { courseId, diagnosticId } = request
    if (!isCourseId(courseId)) return invalid('request.courseId', 'format')
    if (!isCourseId(diagnosticId)) return invalid('request.diagnosticId', 'format')
    const issue = updateIssue(request)
    if (issue) return issue
    const result = await repository.within(
      courseId,
      async (active) => {
        admission?.checkAdmission()
        const current = repository.read(courseId)
        if (current.kind !== 'snapshot') return current
        // Recipient diagnostic completion has its own lesson-access boundary.
        if (current.packageOrigin) return invalid('request.diagnosticId', 'not-allowed-together')
        const record = current.diagnostics.find(
          (candidate) => candidate.diagnosticId === diagnosticId,
        )
        if (!record) return missing('diagnostic', diagnosticId)
        const next = editDiagnostic(record, request, current.courseState, now())
        if (!('courseId' in next)) return next
        if (next === record) return acknowledged(record)
        const saved = await repository.replace(next, active)
        if (!saved) return aborted
        return saved.kind === 'saved' ? acknowledged(saved.record) : saved
      },
      signal,
    )
    return result ?? aborted
  }
}
