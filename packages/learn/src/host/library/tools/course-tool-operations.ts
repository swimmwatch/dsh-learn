import { z } from 'zod'

import type {
  bindCourseDiscard,
  bindCourseLinkTool,
  bindCourseUpdateTool,
} from '../../authoring/index.ts'
import type { bindAgentCourseReader } from '../../reading/index.ts'
import { listAgentCourses } from '../service/list-agent-courses.ts'
import { CourseToolError } from './course-tool-error.ts'
import type { CourseOperations, CourseToolCaller } from './register-course-tools.ts'

type Agent = CourseToolCaller['agent']
type Scope = Agent['ctx']
const localePreference = z.object({ preference: z.string() })

function listLocale(ctx: Scope) {
  type Settings = { describe(options: { redactSecrets: true }): { ns: string; value: unknown }[] }
  const settings = ctx.get('settings') as Settings | undefined
  const locale = settings?.describe({ redactSecrets: true }).find(({ ns }) => ns === 'locale')
  return localePreference.safeParse(locale?.value).data?.preference ?? 'en'
}

interface ReadyCoursePorts {
  list: Parameters<typeof listAgentCourses>[0]
  detail: ReturnType<typeof bindAgentCourseReader>
  update: ReturnType<typeof bindCourseUpdateTool>
  link: ReturnType<typeof bindCourseLinkTool>
  discard: ReturnType<typeof bindCourseDiscard>
  hasCourseLink(id: string): boolean
  isLive(agent: Agent): boolean
  lifetime: AbortSignal
}

/**
 * @param ports The typed native course workflows, all bound to one ready store.
 * @returns Operations with one tool-facing refusal form.
 */
export function bindCourseToolOperations(ports: ReadyCoursePorts): CourseOperations {
  function live(caller: CourseToolCaller): CourseToolCaller {
    if (!ports.isLive(caller.agent))
      throw new CourseToolError({ kind: 'confirmation-unavailable', reason: 'no-live-agent' })
    const signal = AbortSignal.any([caller.signal, ports.lifetime])
    if (signal.aborted) throw new CourseToolError({ kind: 'ABORTED' })
    return { ...caller, signal }
  }
  return {
    async list(request, caller) {
      const { agent, signal } = live(caller)
      const outcome = await listAgentCourses(ports.list, request, listLocale(agent.ctx))
      signal.throwIfAborted()
      if (outcome.kind !== 'page') throw new CourseToolError(outcome)
      return outcome.page
    },
    async course(request, caller) {
      const { agent, signal } = live(caller)
      const outcome = await ports.detail(request, agent, signal)
      if (outcome.kind !== 'course') throw new CourseToolError(outcome)
      return outcome.view
    },
    async update(request, caller) {
      const outcome = await ports.update(request, live(caller))
      if (outcome.kind !== 'course') throw new CourseToolError(outcome)
      return outcome.view
    },
    async link(request, caller) {
      const outcome = await ports.link(request, live(caller))
      if (outcome.kind !== 'linked') throw new CourseToolError(outcome)
      return outcome.conversation
    },
    async discard({ courseId }, caller) {
      const outcome = await ports.discard(courseId, caller)
      if (outcome.kind !== 'answer') throw new CourseToolError(outcome)
      return outcome.answer
    },
    hasCourseLink(id, signal) {
      signal.throwIfAborted()
      ports.lifetime.throwIfAborted()
      return ports.hasCourseLink(id)
    },
  }
}
