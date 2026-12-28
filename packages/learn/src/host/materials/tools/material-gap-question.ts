import { randomUUID } from 'node:crypto'

import { z } from 'zod'

import type { GapChoice, MaterialGapView } from '../../types.ts'
import type { GapQuestionPreview, PreparedGapQuestion } from '../service/decide-material-gaps.ts'
import type { GapQuestionOutcome } from '../service/material-ports.ts'

const answerBatch = z.strictObject({
  answers: z.array(
    z.strictObject({
      id: z.string(),
      selected: z.array(z.string()),
      custom: z.string().optional(),
    }),
  ),
})
const nativeError = z.object({ code: z.string() })
const heading = 'Что сделать с непрочитанными частями?'
const labels = {
  continue: 'Продолжить с прочитанным',
  replace: 'Заменить материал',
  postpone: 'Отложить',
}
const reasons: Record<MaterialGapView['reason'], string> = {
  'no-recognition': 'Нет распознавания',
  'no-access': 'Нет доступа',
  'format-unsupported': 'Формат не поддержан',
  'file-damaged': 'Файл повреждён или защищён',
  'blank-or-damaged': 'Пустая или повреждённая страница',
  'image-not-analysed': 'Не разобраны изображения',
  'speech-not-analysed': 'Не разобрана речь',
  'scope-exceeded': 'Превышен согласованный объём',
  'no-transfer-consent': 'Нет согласия на передачу',
  'processor-failed': 'Сбой обработчика',
  'processing-stopped': 'Обработка остановлена',
  'outcome-unknown': 'Исход запроса неизвестен',
  'not-in-package': 'Источник не вошёл в пакет',
  'source-checks-missing': 'Недоступна исходная проверка',
}

interface Question {
  id: string
  question: string
  detail: string
  options: { label: string }[]
}

interface Input<Agent> {
  userQuestions:
    | {
        ask(request: { agent: Agent; questions: [Question]; signal: AbortSignal }): Promise<unknown>
      }
    | undefined
  agent: Agent | undefined
  signal: AbortSignal
  preview: GapQuestionPreview
}

function choiceLabel(choice: GapChoice, whollyUnread: boolean) {
  return choice === 'continue' && whollyUnread ? 'Продолжить без него' : labels[choice]
}

function renderGroups(gaps: GapQuestionPreview['gaps'], whollyUnread: boolean) {
  const groups = new Map<string, string[]>()
  for (const { reason, decision, remedy, locator } of gaps) {
    const label = reasons[reason]
    const places = groups.get(label) ?? []
    const place = locator.kind === 'unknown' ? 'Границы неизвестны' : locator.label
    const oldChoice =
      decision === null ? '' : `; прежний выбор: ${choiceLabel(decision, whollyUnread)}`
    places.push(`${place} — ${remedy ?? 'что поможет — пока неизвестно'}${oldChoice}`)
    groups.set(label, places)
  }
  return [...groups].map(
    ([reason, places]) => `${reason}, ${String(places.length)}: ${places.join('; ')}`,
  )
}

/**
 * Explain each consequence in its material section so the batch choice cannot imply all are omitted.
 * @param preview The same metadata-only consequences that will be checked after the answer.
 * @param mixed Whether the selected versions mix wholly and partly unread materials.
 * @returns The exact detail shown in the native question.
 */
function renderDetail(preview: GapQuestionPreview, mixed: boolean) {
  const canContinue = preview.choices.includes('continue')
  const sections = preview.materials.map((material) => {
    const gaps = preview.gaps.filter(
      ({ ref }) =>
        ref.materialId === material.materialId && ref.materialVersion === material.materialVersion,
    )
    const section = [`${material.title} (версия ${String(material.materialVersion)})`]
    const whollyUnread = material.completeness === 'none'
    if (mixed && canContinue) {
      section.push(
        whollyUnread
          ? 'При продолжении материал не используется.'
          : 'При продолжении используется только прочитанная часть.',
      )
    }
    return [...section, ...renderGroups(gaps, whollyUnread)].join('\n')
  })
  const topics = preview.affectedTopics.join(', ')
  sections.push(topics ? `Затронутые темы: ${topics}.` : 'Затронутые темы пока не уточнены.')
  sections.push(
    'Можно предоставить другой материал, изменить цель или отдельно согласовать блок из знаний модели.',
  )
  if (!canContinue) sections.push('Продолжить без единственного материала ученика нельзя.')
  return sections.join('\n\n')
}

function answerFor(value: unknown, questionId: string) {
  const parsed = answerBatch.safeParse(value)
  if (!parsed.success || parsed.data.answers.length !== 1) return
  const [answer] = parsed.data.answers
  if (answer?.id === questionId) return answer
}

function interpret(
  value: unknown,
  questionId: string,
  offered: ReadonlyMap<string, GapChoice>,
): GapQuestionOutcome {
  const answer = answerFor(value, questionId)
  if (!answer) return { kind: 'no-answer' }
  const selected = new Set(answer.selected)
  if (
    selected.size !== answer.selected.length ||
    answer.selected.some((label) => !offered.has(label))
  )
    return { kind: 'no-answer' }
  if (answer.custom !== undefined) return { kind: 'no-answer', learnerText: answer.custom }
  const [label] = selected
  const choice = selected.size === 1 && label !== undefined ? offered.get(label) : undefined
  return choice === undefined ? { kind: 'no-answer' } : { kind: 'selected', questionId, choice }
}

function nativeFailure(error: unknown, signal: AbortSignal): GapQuestionOutcome {
  if (signal.aborted) return { kind: 'aborted' }
  switch (nativeError.safeParse(error).data?.code) {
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
 * Capture the labels and detail independently of the mutable native question payload.
 * @param input Exact caller, already projected learner-facing metadata and native question service.
 * @returns A question bound to its native reply, with no alternate question channel.
 */
export function prepareMaterialGapQuestion<
  Agent extends { readonly session: { readonly id: string } },
>(input: Input<Agent>): PreparedGapQuestion {
  const { agent, userQuestions, signal, preview } = input
  if (signal.aborted) return { kind: 'aborted' }
  if (agent === undefined) return { kind: 'confirmation-unavailable', reason: 'no-live-agent' }
  if (!userQuestions) return { kind: 'confirmation-unavailable', reason: 'no-answerer' }
  const questionId = randomUUID()
  const allUnread = preview.materials.every(({ completeness }) => completeness === 'none')
  const mixed = !allUnread && preview.materials.some(({ completeness }) => completeness === 'none')
  const offered = new Map(preview.choices.map((choice) => [choiceLabel(choice, allUnread), choice]))
  const detail = renderDetail(preview, mixed)
  const options = [...offered.keys()].map((label) => ({ label }))
  return {
    kind: 'prepared',
    sessionId: agent.session.id,
    questionId,
    shownText: [heading, detail, ...offered.keys()].join('\n'),
    async ask() {
      let answer: unknown
      try {
        signal.throwIfAborted()
        answer = await userQuestions.ask({
          agent,
          signal,
          questions: [{ id: questionId, question: heading, detail, options }],
        })
        signal.throwIfAborted()
      } catch (error) {
        return nativeFailure(error, signal)
      }
      return interpret(answer, questionId, offered)
    },
  }
}
