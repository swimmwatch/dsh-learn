import { randomUUID } from 'node:crypto'

import { z } from 'zod'

import {
  PROCESSING_CHANGE_SUBJECT,
  type ProcessingChangeKind,
  type ProcessingInteraction,
  type ProcessingQuestionAnswer,
} from '../model/processing-change.ts'

const TOOL_NAME = 'learn_environment_change'

const wording = {
  'install-processing': ['Установить', 'Не устанавливать', 'Разрешить установку'],
  'restore-processing': ['Восстановить', 'Не восстанавливать', 'Разрешить восстановление'],
  'update-processing': ['Обновить', 'Оставить прежнюю среду', 'Разрешить обновление'],
  'remove-processing': ['Удалить', 'Оставить среду', 'Разрешить удаление'],
} as const satisfies Record<ProcessingChangeKind, readonly [string, string, string]>

type NativeQuestion = { id: string; question: string; detail: string; options: { label: string }[] }
type CallingAgent = { readonly session: { readonly id: string } }

interface NativeInteraction<Agent, CallId> {
  agent: Agent | undefined
  callId: CallId
  userQuestions:
    | {
        ask(request: {
          agent: Agent
          questions: NativeQuestion[]
          signal: AbortSignal
        }): Promise<unknown>
      }
    | undefined
  approval:
    | {
        request(request: {
          agent: Agent
          callId: CallId
          signal: AbortSignal
          toolName: string
          reason: string
        }): Promise<unknown>
      }
    | undefined
}

const batch = z.strictObject({
  answers: z.array(
    z.strictObject({
      id: z.string(),
      selected: z.array(z.string()),
      custom: z.string().optional(),
    }),
  ),
})
const nativeError = z.object({ code: z.string() })

function readAnswer(
  value: unknown,
  id: string,
  labels: readonly [string, string],
  shown: string,
): ProcessingQuestionAnswer {
  const parsed = batch.safeParse(value)
  if (!parsed.success || parsed.data.answers.length !== 1) return { kind: 'no-answer' }
  const item = parsed.data.answers[0]
  if (item?.id !== id) return { kind: 'no-answer' }
  if (item.custom !== undefined) return { kind: 'no-answer', learnerText: item.custom }
  if (item.selected.length !== 1) return { kind: 'no-answer' }
  const [yes, no] = labels
  if (item.selected[0] === yes) return { kind: 'approved', shown }
  if (item.selected[0] === no) return { kind: 'declined', shown }
  return { kind: 'no-answer' }
}

function questionFailure(error: unknown, signal: AbortSignal): ProcessingQuestionAnswer {
  if (signal.aborted) return { kind: 'ABORTED' }
  switch (nativeError.safeParse(error).data?.code) {
    case 'ASK_ABORTED':
      return { kind: 'ABORTED' }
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
 * Bind one invocation's calling Agent and optionally injected native services without registering a question engine.
 * @param native Calling agent, tool call identity and scoped DSH services for this invocation.
 * @returns Distinct operations for recording the learner's answer and requesting DSH permission.
 */
export function bindProcessingInteraction<Agent extends CallingAgent, CallId extends string>(
  native: NativeInteraction<Agent, CallId>,
): ProcessingInteraction {
  const { agent, callId, userQuestions, approval } = native
  return {
    sessionId: agent?.session.id,
    callId,
    async ask(change, detail, signal) {
      if (signal.aborted) return { kind: 'ABORTED' }
      if (!agent) return { kind: 'confirmation-unavailable', reason: 'no-live-agent' }
      if (!userQuestions) return { kind: 'confirmation-unavailable', reason: 'no-answerer' }
      const [yes, no] = wording[change]
      const id = `${PROCESSING_CHANGE_SUBJECT}:${randomUUID()}`
      const question = `${yes} среду обработки материалов?`
      const shown = [question, detail, yes, no].join('\n')
      try {
        const reply = await userQuestions.ask({
          agent,
          signal,
          questions: [{ id, question, detail, options: [{ label: yes }, { label: no }] }],
        })
        signal.throwIfAborted()
        return readAnswer(reply, id, [yes, no], shown)
      } catch (error) {
        return questionFailure(error, signal)
      }
    },
    async approve(change, signal) {
      if (!agent || !approval || signal.aborted) return false
      try {
        const reason = `${wording[change][2]} среды обработки материалов`
        const outcome = await approval.request({
          agent,
          callId,
          signal,
          toolName: TOOL_NAME,
          reason,
        })
        signal.throwIfAborted()
        return outcome === 'allowed-once'
      } catch {
        // A missing open turn or audit failure is not permission.
        return false
      }
    },
  }
}
