import { randomUUID } from 'node:crypto'

import { z } from 'zod'

const consent = 'Удалить курс'
const refusal = 'Оставить курс'

interface CallingAgent {
  readonly session: { readonly id: string }
}

interface NativeQuestion {
  id: string
  question: string
  detail: string
  options: { label: string; description?: string }[]
  multiSelect?: boolean
}

interface NativeQuestions<Agent> {
  ask(request: { agent: Agent; questions: NativeQuestion[]; signal: AbortSignal }): Promise<unknown>
}

interface CourseDeletionPreview {
  readonly courseId: string
  readonly shown: string
  readonly conversationRemoval: 'archive' | 'unsupported'
  // When archiving is supported, the server supplies only verified eligible targets.
  readonly conversations: readonly ArchiveConversation[]
}

interface ArchiveConversation {
  readonly sessionId: string
  readonly title: string | null
  readonly linkedAt: string
  readonly otherCourseTitles: readonly string[]
}

interface CourseDeletionQuestion<Agent> {
  userQuestions: NativeQuestions<Agent> | undefined
  agent: Agent | undefined
  preview: CourseDeletionPreview
  signal: AbortSignal
}

interface QuestionBinding {
  readonly questionId: string
  readonly sessionId: string
  readonly courseId: string
}

type CourseDeletionAnswer =
  | { kind: 'approved'; binding: QuestionBinding; archiveSessionIds: readonly string[] }
  | { kind: 'declined'; binding: QuestionBinding }
  | { kind: 'no-answer'; learnerText?: string }
  | { kind: 'aborted' }
  | { kind: 'confirmation-unavailable'; reason: 'no-answerer' | 'no-live-agent' | 'subagent' }

const answerItem = z.strictObject({
  id: z.string(),
  selected: z.array(z.string()),
  custom: z.string().optional(),
})
const answerBatch = z.strictObject({ answers: z.array(answerItem) })
const nativeError = z.object({ code: z.string() })

function conversationTitle(conversation: ArchiveConversation) {
  return `«${conversation.title ?? 'Без названия'}»`
}

function sharedLabel(conversation: ArchiveConversation) {
  return conversation.otherCourseTitles.length ? ' (общая беседа)' : ''
}

function makeQuestions(preview: CourseDeletionPreview, sessionId: string, questionId: string) {
  const conversations = preview.conversations.filter((entry) => entry.sessionId !== sessionId)
  const archiveLabels = new Map<string, string>()
  const main: NativeQuestion = {
    id: questionId,
    question: 'Удалить этот курс?',
    detail: preview.shown,
    options: [{ label: consent }, { label: refusal }],
  }
  const questions = [main]
  const archiveId = `${questionId}:archive`
  if (preview.conversationRemoval === 'archive' && conversations.length) {
    const options = conversations.map((entry, index) => {
      const label = `${String(index + 1)}. ${conversationTitle(entry)} — архивировать${sharedLabel(entry)}`
      archiveLabels.set(label, entry.sessionId)
      return { label, description: `Связана: ${entry.linkedAt}` }
    })
    questions.push({
      id: archiveId,
      question: 'Архивировать беседы',
      detail: 'История переписки сохранится. Неотмеченные беседы останутся без изменений.',
      multiSelect: true,
      options,
    })
  } else if (conversations.length) {
    const titles = conversations.map((entry) => `${conversationTitle(entry)}${sharedLabel(entry)}`)
    main.detail += `\n\nБеседы останутся без изменений: ${titles.join(', ')}.`
  }
  return { questions, archiveLabels, archiveId }
}

function readBatch(value: unknown, offered: ReadonlyMap<string, ReadonlySet<string>>) {
  const parsed = answerBatch.safeParse(value)
  if (!parsed.success) return
  const answers = new Map<string, z.infer<typeof answerItem>>()
  for (const answer of parsed.data.answers) {
    const labels = offered.get(answer.id)
    if (!labels || answers.has(answer.id)) return
    const selected = new Set(answer.selected)
    if (
      selected.size !== answer.selected.length ||
      answer.selected.some((label) => !labels.has(label))
    )
      return
    answers.set(answer.id, answer)
  }
  return answers
}

function interpretAnswer(
  value: unknown,
  binding: QuestionBinding,
  shown: ReturnType<typeof makeQuestions>,
  offered: ReadonlyMap<string, ReadonlySet<string>>,
): CourseDeletionAnswer {
  const answers = readBatch(value, offered)
  if (!answers) return { kind: 'no-answer' }
  const main = answers.get(binding.questionId)
  const archive = answers.get(shown.archiveId)
  const learnerText = main?.custom ?? archive?.custom
  if (learnerText !== undefined) return { kind: 'no-answer', learnerText }
  if (main?.selected.length !== 1) return { kind: 'no-answer' }
  if (main.selected[0] !== consent) return { kind: 'declined', binding }
  return { kind: 'approved', binding, archiveSessionIds: selectedSessions(shown, archive) }
}

function selectedSessions(
  shown: ReturnType<typeof makeQuestions>,
  archive?: z.infer<typeof answerItem>,
) {
  const selected = new Set(archive?.selected)
  const archiveSessionIds = new Set<string>()
  for (const [label, sessionId] of shown.archiveLabels) {
    if (selected.has(label)) archiveSessionIds.add(sessionId)
  }
  return [...archiveSessionIds]
}

function nativeFailure(error: unknown, signal: AbortSignal): CourseDeletionAnswer {
  if (signal.aborted) return { kind: 'aborted' }
  const parsed = nativeError.safeParse(error)
  switch (parsed.data?.code) {
    case 'ASK_ABORTED':
      return { kind: 'aborted' }
    case 'ASK_CANCELLED':
      return { kind: 'no-answer' }
    case 'DELEGATED_CALLER':
      return { kind: 'confirmation-unavailable', reason: 'subagent' }
    case 'CALLER_NOT_LIVE':
      return { kind: 'confirmation-unavailable', reason: 'no-live-agent' }
    default:
      return { kind: 'confirmation-unavailable', reason: 'no-answerer' }
  }
}

/**
 * @param input The native question service, actual caller and signal, and verified server preview.
 * @returns A validated native answer, not authority to delete.
 */
export async function askCourseDeletion<Agent extends CallingAgent>(
  input: CourseDeletionQuestion<Agent>,
): Promise<CourseDeletionAnswer> {
  const { userQuestions, agent, preview, signal } = input
  if (signal.aborted) return { kind: 'aborted' }
  if (!agent) return { kind: 'confirmation-unavailable', reason: 'no-live-agent' }
  if (!userQuestions) return { kind: 'confirmation-unavailable', reason: 'no-answerer' }
  const questionId = randomUUID()
  const binding = { courseId: preview.courseId, sessionId: agent.session.id, questionId }
  const shown = makeQuestions(preview, binding.sessionId, questionId)
  const { questions } = shown
  // Keep the accepted labels independent of the objects handed to the native provider.
  const offered = new Map(
    questions.map(({ id, options }) => [id, new Set(options.map(({ label }) => label))]),
  )
  let value: unknown
  try {
    value = await userQuestions.ask({ agent, questions, signal })
    signal.throwIfAborted()
  } catch (error) {
    return nativeFailure(error, signal)
  }
  return interpretAnswer(value, binding, shown, offered)
}
