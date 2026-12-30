import type { bindAgentCourseReader } from '../../reading/index.ts'
import type { linkCourseConversation } from '../service/link-course-conversation.ts'
import type { updateCourse } from '../service/update-course.ts'
import type { CourseToolInvocation } from './course-deletion-reply.ts'
import { readCourseIcon } from './read-course-icon.ts'

type Agent = CourseToolInvocation['agent']
type CourseReader = ReturnType<typeof bindAgentCourseReader>
type Update = ReturnType<typeof updateCourse>
type Link = ReturnType<typeof linkCourseConversation>
type Acknowledged = NonNullable<
  Extract<Awaited<ReturnType<Update>>, { kind: 'readback' }>['acknowledged']
>

function nativeIcon(agent: Agent, address: string, signal: AbortSignal) {
  type Services = Parameters<typeof readCourseIcon<Agent, { targetKey: string }>>[0]
  const fs = agent.ctx.get('fs') as Services['fs']
  const workingDirectory = agent.ctx.get('workingDirectory') as Services['workingDirectory']
  return readCourseIcon({ fs, workingDirectory }, agent, address, signal)
}

/**
 * @param update The open store's guarded course update.
 * @param detail Canonical Reading readback.
 * @param confirmed Post-queue publication of an active metadata acknowledgement.
 * @returns The native tool-facing metadata operation.
 */
export function bindCourseUpdateTool(
  update: Update,
  detail: (...args: Parameters<CourseReader>) => ReturnType<CourseReader>,
  confirmed: (change: Acknowledged) => void,
) {
  return async (request: Parameters<Update>[0], { agent, signal }: CourseToolInvocation) => {
    const outcome = await update(
      request,
      {
        sessionId: agent.session.id,
        loadIcon: (path, active) => nativeIcon(agent, path, active),
        readback: (courseId, active) => detail({ courseId }, agent, active),
      },
      signal,
    )
    if (outcome.kind !== 'readback') return outcome
    if (outcome.acknowledged) {
      try {
        confirmed(outcome.acknowledged)
      } catch {
        // The metadata decision is already durable, including preference-only updates.
      }
    }
    return outcome.readback
  }
}

/**
 * @param link The open store's scoped, serial conversation-link workflow.
 * @returns An adapter binding the default target to the native calling conversation.
 */
export function bindCourseLinkTool(link: Link) {
  return async (
    request: Parameters<Link>[0],
    { agent, signal }: CourseToolInvocation,
  ): ReturnType<Link> => {
    const calling = agent.session.id
    const target = request.sessionId ?? calling
    if (target === calling && agent.session.header.origin === 'subagent')
      return { kind: 'entity-not-found', entity: 'conversation', id: target } as const
    return link(request, calling, signal)
  }
}
