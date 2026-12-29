import { exceedsCharacterLimit } from '../../../shared/input-limits.ts'
import {
  type DiagnosticRecord,
  diagnosticReplyGroups,
  MAX_DIAGNOSTIC_TEXT,
} from '../../library/index.ts'
import type { ValidationIssue } from '../../types.ts'

type Premise = DiagnosticRecord['premises'][number]
type Question = DiagnosticRecord['questions'][number]
type Answer = NonNullable<Question['answer']>

export interface DiagnosticUpdateRequest {
  courseId: string
  diagnosticId: string
  answers?: readonly (Pick<Answer, 'text' | 'outcome'> & { questionId: string })[] | undefined
  clarifications?: readonly { questionId: string; text: string }[] | undefined
  addPremises?:
    | readonly (Pick<Premise, 'premiseId' | 'statement'> & {
        interpretation?: string | undefined
      })[]
    | undefined
  addQuestions?: readonly Pick<Question, 'questionId' | 'premiseId' | 'text'>[] | undefined
  withdrawQuestionIds?: readonly string[] | undefined
  doubtfulPremiseIds?: readonly string[] | undefined
  interpretations?: readonly Pick<Premise, 'premiseId' | 'interpretation'>[] | undefined
  finishOptional?: boolean | undefined
}

export const invalid = (
  path: string,
  reason: ValidationIssue['reason'],
  limit: number | null = null,
) => ({ kind: 'invalid-input', issues: [{ path, reason, limit }] }) as const
export const missing = (entity: 'diagnostic' | 'question' | 'premise', id: string) =>
  ({ kind: 'entity-not-found', entity, id }) as const
const forbidden = (path: string) => invalid(path, 'not-allowed-together')

const localId = /^[\w-]{1,64}$/u
const idIssue = (id: string, path: string) =>
  localId.test(id) ? undefined : invalid(path, 'format')
type Issue = ReturnType<typeof invalid>

function uniqueId(id: string, path: string, seen: Set<string>) {
  const issue = idIssue(id, path)
  if (issue) return issue
  if (seen.has(id)) return invalid(path, 'duplicate')
  seen.add(id)
}

function textIssue(text: string, path: string, allowWhitespace = false) {
  const content = allowWhitespace ? text : text.trim()
  if (!content) return invalid(path, 'empty')
  if (exceedsCharacterLimit(text, MAX_DIAGNOSTIC_TEXT))
    return invalid(path, 'too-long', MAX_DIAGNOSTIC_TEXT)
}

function listIssue<T>(
  entries: readonly T[] | undefined,
  field: string,
  check: (entry: T, path: string, seen: Set<string>) => Issue | undefined,
) {
  const seen = new Set<string>()
  for (const [index, entry] of (entries ?? []).entries()) {
    const issue = check(entry, `request.${field}.${String(index)}`, seen)
    if (issue) return issue
  }
}

/**
 * @param request An answer and its same-question continuations, submitted together.
 * @returns Ordered fragments only when the original text would exceed one field.
 */
function longReplies(request: DiagnosticUpdateRequest) {
  const { answers, clarifications } = request
  const replies = new Map(answers?.map(({ questionId, text }) => [questionId, [text]]))
  for (const { questionId, text } of clarifications ?? []) replies.get(questionId)?.push(text)
  for (const [questionId, fragments] of replies) {
    if (fragments.length > 1) {
      const combined = fragments.join('')
      if (combined.trim() && exceedsCharacterLimit(combined, MAX_DIAGNOSTIC_TEXT)) continue
    }
    replies.delete(questionId)
  }
  return replies
}

/**
 * @param request Typed operations before any course or diagnostic lookup.
 * @returns The first invalid supplied field; replay is only checked against admitted evidence.
 */
export function updateIssue(request: DiagnosticUpdateRequest) {
  const {
    answers,
    clarifications,
    addPremises,
    addQuestions,
    withdrawQuestionIds,
    doubtfulPremiseIds,
    interpretations,
    finishOptional,
  } = request
  const hasEntries = [
    answers,
    clarifications,
    addPremises,
    addQuestions,
    withdrawQuestionIds,
    interpretations,
  ].some((items) => items?.length)
  if (!hasEntries && doubtfulPremiseIds === undefined && !finishOptional)
    return invalid('request', 'empty')
  const continued = longReplies(request)
  return (
    listIssue(withdrawQuestionIds, 'withdrawQuestionIds', idIssue) ??
    listIssue(
      addPremises,
      'addPremises',
      ({ premiseId, statement, interpretation }, path) =>
        idIssue(premiseId, `${path}.premiseId`) ??
        textIssue(statement, `${path}.statement`) ??
        (interpretation === undefined
          ? undefined
          : textIssue(interpretation, `${path}.interpretation`)),
    ) ??
    listIssue(
      addQuestions,
      'addQuestions',
      ({ questionId, premiseId, text }, path) =>
        idIssue(questionId, `${path}.questionId`) ??
        idIssue(premiseId, `${path}.premiseId`) ??
        textIssue(text, `${path}.text`),
    ) ??
    listIssue(
      answers,
      'answers',
      ({ questionId, text }, path, seen) =>
        uniqueId(questionId, `${path}.questionId`, seen) ??
        textIssue(text, `${path}.text`, continued.has(questionId)),
    ) ??
    listIssue(
      clarifications,
      'clarifications',
      ({ questionId, text }, path) =>
        idIssue(questionId, `${path}.questionId`) ??
        textIssue(text, `${path}.text`, continued.has(questionId)),
    ) ??
    listIssue(doubtfulPremiseIds, 'doubtfulPremiseIds', idIssue) ??
    listIssue(
      interpretations,
      'interpretations',
      ({ premiseId, interpretation }, path, seen) =>
        uniqueId(premiseId, `${path}.premiseId`, seen) ??
        (interpretation === null ? undefined : textIssue(interpretation, `${path}.interpretation`)),
    )
  )
}

function clarify(question: Question, text: string, addedAt: string): Question {
  if (question.answer?.text === text) return question
  if (question.clarifications.some((entry) => entry.text === text)) return question
  return { ...question, clarifications: [...question.clarifications, { text, addedAt }] }
}

function sameItems<T>(before: readonly T[], after: readonly T[]) {
  return before.length === after.length && after.every((item, index) => before[index] === item)
}

function complete(record: DiagnosticRecord, finishedAt: string): DiagnosticRecord {
  const observed = new Set(
    record.questions
      .filter(({ answer }) => answer !== null && answer.outcome !== 'do-not-know')
      .map(({ premiseId }) => premiseId),
  )
  const premises: Premise[] = record.premises.map((premise) => ({
    ...premise,
    outcome: !premise.doubtful && observed.has(premise.premiseId) ? 'observed' : 'unverified',
  }))
  return { ...record, state: 'finished', finishedAt, premises }
}

interface Edits {
  finished: boolean
  questions: Map<string, Question>
  premises: Map<string, Premise>
  withdrawn: Map<string, Question>
}

function withdrawQuestions(
  { finished, questions, withdrawn }: Edits,
  ids: DiagnosticUpdateRequest['withdrawQuestionIds'],
) {
  for (const [index, id] of (ids ?? []).entries()) {
    const question = questions.get(id)
    if (!question) return missing('question', id)
    if (finished) return forbidden('request.withdrawQuestionIds')
    if (question.answer) return forbidden(`request.withdrawQuestionIds.${String(index)}`)
    withdrawn.set(id, question)
    questions.delete(id)
  }
}

/**
 * @param edits Local working state; no persisted premise can be replaced by an add operation.
 * @param additions Premises in requested order.
 * @param courseState Only draft updates can supply an interpretation.
 * @returns A rejected addition if a name conflicts or the requested change is not allowed.
 */
function addPremises(
  edits: Edits,
  additions: DiagnosticUpdateRequest['addPremises'],
  courseState: 'draft' | 'active',
) {
  const { finished, premises } = edits
  for (const [index, fields] of (additions ?? []).entries()) {
    if (finished) return forbidden('request.addPremises')
    const path = `request.addPremises.${String(index)}`
    const { premiseId, statement, interpretation } = fields
    if (courseState === 'active' && interpretation !== undefined)
      return forbidden(`${path}.interpretation`)
    const existing = premises.get(premiseId)
    if (existing) {
      if (existing.statement !== statement) return invalid(`${path}.premiseId`, 'duplicate')
      continue
    }
    premises.set(premiseId, {
      premiseId,
      statement,
      interpretation: interpretation ?? null,
      outcome: null,
      doubtful: false,
    })
  }
}

/**
 * @param edits Questions and premises after withdrawal and premise addition.
 * @param request The question additions; IDs withdrawn in this update are not available for reuse.
 * @returns A rejected addition if a name conflicts, the premise is missing or the block is closed.
 */
function addQuestions(edits: Edits, request: DiagnosticUpdateRequest) {
  const { finished, questions, premises, withdrawn } = edits
  for (const [index, { questionId, premiseId, text }] of (request.addQuestions ?? []).entries()) {
    const path = `request.addQuestions.${String(index)}.questionId`
    const existing = questions.get(questionId) ?? withdrawn.get(questionId)
    if (existing) {
      if (existing.text !== text || existing.premiseId !== premiseId)
        return invalid(path, 'duplicate')
      if (withdrawn.has(questionId)) return forbidden(path)
      continue
    }
    if (finished) return forbidden('request.addQuestions')
    if (!premises.has(premiseId)) return missing('premise', premiseId)
    questions.set(questionId, { questionId, premiseId, text, answer: null, clarifications: [] })
  }
}

function reviseQuestions(
  edits: Edits,
  request: DiagnosticUpdateRequest,
  courseState: 'draft' | 'active',
) {
  return (
    withdrawQuestions(edits, request.withdrawQuestionIds) ??
    addPremises(edits, request.addPremises, courseState) ??
    addQuestions(edits, request)
  )
}

/**
 * @param at The one wall-clock sample for the update.
 * @returns One evidence date per changed question, distinct from its already saved groups.
 */
function dateEvidence(at: string) {
  const chosen = new Map<string, string>()
  return (question: Question) => {
    const { questionId, answer, clarifications } = question
    const existing = chosen.get(questionId)
    if (existing !== undefined) return existing
    const taken = new Set([answer?.answeredAt, ...clarifications.map(({ addedAt }) => addedAt)])
    // Keep the sampled date unless it would merge this reply with previously saved evidence.
    let date = at
    while (taken.has(date)) date = new Date(Date.parse(date) + 1).toISOString()
    chosen.set(questionId, date)
    return date
  }
}

/**
 * Replay evidence as one dated, ordered sequence, not as individually deduplicated clarifications.
 * @param question The immutable saved first answer and its dated evidence.
 * @param answer This call's primary fragment, outcome and date.
 * @param fragments The full verbatim reply, including the primary fragment.
 * @param first Whether this call can still set the first answer.
 * @returns The original question on replay or one question containing every submitted fragment.
 */
function saveLongReply(
  question: Question,
  answer: Answer,
  fragments: readonly string[],
  first: boolean,
) {
  const { answer: original, clarifications } = question
  const { initial, later } = diagnosticReplyGroups(question)
  if (sameItems(initial, fragments) || later.some((group) => sameItems(group, fragments)))
    return question
  const appended = (first ? fragments.slice(1) : fragments).map((text) => ({
    text,
    addedAt: answer.answeredAt,
  }))
  return {
    ...question,
    answer: first ? answer : original,
    clarifications: [...clarifications, ...appended],
  }
}

type LongReplies = ReturnType<typeof longReplies>
type EvidenceDate = ReturnType<typeof dateEvidence>

function saveAnswers(
  { finished, questions }: Edits,
  answers: DiagnosticUpdateRequest['answers'],
  continued: LongReplies,
  dateFor: EvidenceDate,
) {
  for (const { questionId, text, outcome } of answers ?? []) {
    const question = questions.get(questionId)
    if (!question) return missing('question', questionId)
    const fragments = continued.get(questionId)
    const first = !finished && !question.answer
    const answeredAt = dateFor(question)
    const answer = { text, outcome, answeredAt }
    if (fragments) {
      questions.set(questionId, saveLongReply(question, answer, fragments, first))
      continue
    }
    questions.set(questionId, first ? { ...question, answer } : clarify(question, text, answeredAt))
  }
}

function saveClarifications(
  { questions }: Edits,
  request: DiagnosticUpdateRequest,
  continued: LongReplies,
  dateFor: EvidenceDate,
) {
  const answeredHere = new Set(request.answers?.map(({ questionId }) => questionId))
  for (const [index, { questionId, text }] of (request.clarifications ?? []).entries()) {
    if (continued.has(questionId)) continue // Already saved together with the primary fragment.
    const question = questions.get(questionId)
    if (!question) return missing('question', questionId)
    const next = clarify(question, text, dateFor(question))
    // An optional block stopped without an answer may already hold this late evidence.
    if (next === question) continue
    if (!question.answer && !answeredHere.has(questionId))
      return forbidden(`request.clarifications.${String(index)}.questionId`)
    questions.set(questionId, next)
  }
}

function retainUsedPremises({ finished, premises, questions }: Edits) {
  if (finished) return
  const used = new Set([...questions.values()].map(({ premiseId }) => premiseId))
  for (const id of premises.keys()) if (!used.has(id)) premises.delete(id)
}

function replaceDoubts(
  { finished, premises }: Edits,
  supplied: DiagnosticUpdateRequest['doubtfulPremiseIds'],
) {
  if (supplied === undefined) return
  if (finished) return forbidden('request.doubtfulPremiseIds')
  const doubts = new Set(supplied)
  for (const id of doubts) if (!premises.has(id)) return missing('premise', id)
  for (const [id, premise] of premises) {
    const doubtful = doubts.has(id)
    if (premise.doubtful !== doubtful) premises.set(id, { ...premise, doubtful })
  }
}

function interpret(
  { premises }: Edits,
  interpretations: DiagnosticUpdateRequest['interpretations'],
  courseState: 'draft' | 'active',
) {
  for (const { premiseId, interpretation } of interpretations ?? []) {
    if (courseState === 'active') return forbidden('request.interpretations')
    const premise = premises.get(premiseId)
    if (!premise) return missing('premise', premiseId)
    if (premise.interpretation !== interpretation)
      premises.set(premiseId, { ...premise, interpretation })
  }
}

function revisePremises(
  edits: Edits,
  request: DiagnosticUpdateRequest,
  courseState: 'draft' | 'active',
) {
  // An old premise may be reused by an added question before it becomes orphaned.
  retainUsedPremises(edits)
  return (
    replaceDoubts(edits, request.doubtfulPremiseIds) ??
    interpret(edits, request.interpretations, courseState)
  )
}

/**
 * @param record The unchanged authority used to preserve immutable evidence and identify replays.
 * @param edits The local state after all operations succeeded.
 * @param finishOptional Explicit learner request to stop an optional block early.
 * @param at The same timestamp used by the final answer in this update.
 * @returns The single deciding record, or the literal empty required fault.
 */
function settle(
  record: DiagnosticRecord,
  edits: Edits,
  finishOptional: boolean | undefined,
  at: string,
) {
  const remaining = [...edits.questions.values()]
  if (record.kind === 'required' && !remaining.length)
    return invalid('request.withdrawQuestionIds', 'empty')
  const retained = [...edits.premises.values()]
  const next = { ...record, questions: remaining, premises: retained }
  const allAnswered = remaining.length > 0 && remaining.every(({ answer }) => answer !== null)
  if (!edits.finished && (finishOptional || allAnswered)) return complete(next, at)
  if (sameItems(record.questions, remaining) && sameItems(record.premises, retained)) return record
  return next
}

/**
 * @param record The acknowledged record read inside the course scope.
 * @param request Ordered changes supplied together by one chat.
 * @param courseState The current course authority (interpretations are draft-only).
 * @param at A single date for each new piece of evidence and any finish in this call.
 * @returns One complete replacement, the original on replay, or the first rejected operation.
 */
export function editDiagnostic(
  record: DiagnosticRecord,
  request: DiagnosticUpdateRequest,
  courseState: 'draft' | 'active',
  at: string,
) {
  const finished = record.state === 'finished'
  if (record.state === 'not-started') return forbidden('request.diagnosticId')
  if (request.finishOptional && (finished || record.kind !== 'optional'))
    return forbidden('request.finishOptional')
  const edits: Edits = {
    finished,
    questions: new Map(record.questions.map((item) => [item.questionId, item])),
    premises: new Map(record.premises.map((item) => [item.premiseId, item])),
    withdrawn: new Map(),
  }
  const continued = longReplies(request)
  const dateFor = dateEvidence(at)
  const issue =
    reviseQuestions(edits, request, courseState) ??
    saveAnswers(edits, request.answers, continued, dateFor) ??
    saveClarifications(edits, request, continued, dateFor) ??
    revisePremises(edits, request, courseState)
  return issue ?? settle(record, edits, request.finishOptional, at)
}
