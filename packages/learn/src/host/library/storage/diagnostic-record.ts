import { z } from 'zod'

import { exceedsCharacterLimit } from '../../../shared/input-limits.ts'
import { nativeDomain } from '../../storage/native-domain.ts'
import type { RecordContract } from '../../storage/record-envelope.ts'
import { isNativeRowKey, recordId, recordTimestamp } from '../../storage/record-formats.ts'
import { createRecordReader, type RecordDiagnosticSink } from '../../storage/record-reader.ts'
import {
  diagnosticAnswerOutcomes,
  diagnosticKinds,
  diagnosticPremiseOutcomes,
  diagnosticStates,
} from '../model.ts'

const localId = z.string().min(1).max(64)
const observation = z.strictObject({
  source: z.string(),
  description: z.string(),
  observedAt: recordTimestamp,
})
const premise = z.strictObject({
  premiseId: localId,
  statement: z.string(),
  outcome: z.enum(diagnosticPremiseOutcomes).nullable(),
  doubtful: z.boolean(),
  interpretation: z.string().nullable(),
})
const answer = z.strictObject({
  text: z.string(),
  outcome: z.enum(diagnosticAnswerOutcomes),
  answeredAt: recordTimestamp,
})
const question = z.strictObject({
  questionId: localId,
  premiseId: localId,
  text: z.string(),
  answer: answer.nullable(),
  clarifications: z.array(z.strictObject({ text: z.string(), addedAt: recordTimestamp })),
})
const diagnostic = z.strictObject({
  diagnosticId: recordId,
  courseId: recordId,
  kind: z.enum(diagnosticKinds),
  state: z.enum(diagnosticStates),
  startedAt: recordTimestamp.nullable(),
  finishedAt: recordTimestamp.nullable(),
  usedObservations: z.array(observation),
  premises: z.array(premise),
  questions: z.array(question),
})

const table = 'diagnostics'
export const MAX_DIAGNOSTIC_TEXT = 2000
export type DiagnosticRecord = z.infer<typeof diagnostic>
type DiagnosticQuestion = DiagnosticRecord['questions'][number]

/**
 * A dated reply occupies one consecutive group; the first group starts in the answer slot.
 * @param question The saved evidence in its persisted order.
 * @returns The initial reply (empty if unanswered) and each complete later group.
 */
export function diagnosticReplyGroups(question: DiagnosticQuestion) {
  const { answer, clarifications } = question
  const initial = answer ? [answer.text] : []
  const later: string[][] = []
  let date = answer?.answeredAt
  let group = initial
  for (const { text, addedAt } of clarifications) {
    if (addedAt !== date) {
      group = []
      later.push(group)
      date = addedAt
    }
    group.push(text)
  }
  return { initial, later }
}

function validRequiredAnswer(question: DiagnosticQuestion): boolean {
  const { answer } = question
  if (answer === null) return true
  if (!answer.text || exceedsCharacterLimit(answer.text, MAX_DIAGNOSTIC_TEXT)) return false
  if (answer.text.trim()) return true
  // A whitespace-only first fragment needs a complete, nonblank long reply at its own date.
  const { initial } = diagnosticReplyGroups(question)
  if (initial.slice(1).some((text) => !text || exceedsCharacterLimit(text, MAX_DIAGNOSTIC_TEXT)))
    return false
  const full = initial.join('')
  return full.trim() !== '' && exceedsCharacterLimit(full, MAX_DIAGNOSTIC_TEXT)
}

function validRequiredProgress({ state, startedAt, questions }: DiagnosticRecord): boolean {
  if (state !== 'not-started' && startedAt === null) return false
  // The final answer and finishedAt are written together.
  if (state === 'in-progress' && !questions.some(({ answer }) => answer === null)) return false
  return questions.every(validRequiredAnswer)
}

function validFinished({ kind, premises, questions }: DiagnosticRecord): boolean {
  if (
    kind === 'required' &&
    (questions.length === 0 || questions.some(({ answer }) => answer === null))
  )
    return false
  const observed = new Set(
    questions
      .filter(({ answer }) => answer !== null && answer.outcome !== 'do-not-know')
      .map(({ premiseId }) => premiseId),
  )
  return premises.every(({ premiseId, outcome, doubtful }) => {
    const expected = !doubtful && observed.has(premiseId) ? 'observed' : 'unverified'
    return outcome === expected
  })
}

function validRecord(data: DiagnosticRecord): boolean {
  const { kind, state, finishedAt, premises, questions } = data
  const finished = state === 'finished'
  if (finished !== (finishedAt !== null)) return false
  if (kind === 'required' && !validRequiredProgress(data)) return false
  const premiseIds = new Set(premises.map(({ premiseId }) => premiseId))
  const questionIds = new Set(questions.map(({ questionId }) => questionId))
  if (premiseIds.size !== premises.length || questionIds.size !== questions.length) return false
  if (questions.some(({ premiseId }) => !premiseIds.has(premiseId))) return false
  return !finished || validFinished(data)
}

/**
 * @param key The stored diagnostic ID, which cannot identify the course.
 * @param value The untrusted diagnostic data.
 * @returns The strict, unmodified diagnostic or undefined for invalid data.
 */
export function parseDiagnosticRecord(key: string, value: unknown) {
  const parsed = diagnostic.safeParse(value)
  return parsed.success && parsed.data.diagnosticId === key && validRecord(parsed.data)
    ? parsed.data
    : undefined
}

parseDiagnosticRecord.recordSchema = diagnostic

export const diagnosticRecordContract = {
  version: nativeDomain.tables[table].recordVersion,
  parse: parseDiagnosticRecord,
  ownerOf: ({ courseId }) => courseId,
} satisfies RecordContract<DiagnosticRecord>

/**
 * @param store The open Learn domain.
 * @param store.table Provides the current diagnostics table.
 * @param report The metadata-only storage diagnostic sink.
 * @returns Classified diagnostic records without modifying their stored values.
 */
export function bindDiagnosticRecords(
  store: { table(name: typeof table): { entries(): Iterable<[string, unknown]> } },
  report: RecordDiagnosticSink,
) {
  return createRecordReader(table, store.table(table), diagnosticRecordContract, report, (key) =>
    isNativeRowKey(nativeDomain.tables, table, key),
  )
}
