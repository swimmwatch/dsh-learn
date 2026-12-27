import { isVolatile } from '@deepseek-ai/cosmokit'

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
type LocaleEntry = { fiber?: Pick<Scope['fiber'], 'uid' | 'effectiveConfig'> }
type LocaleLoader = { store: { include?: { subtree?: { store: { locale?: LocaleEntry } } } } }
const FALLBACK_LOCALE = 'en'

function collatorLocale(preference: unknown) {
  if (typeof preference !== 'string') return FALLBACK_LOCALE
  try {
    return Intl.Collator.supportedLocalesOf(preference)[0] ?? FALLBACK_LOCALE
  } catch {
    // The DSH setting accepts BCP 47-style strings, some of which Intl rejects.
    return FALLBACK_LOCALE
  }
}

function localePreference(config: unknown): unknown {
  if (typeof config !== 'object' || config === null || !('preference' in config)) return undefined
  const preference = config.preference
  return isVolatile(preference) ? preference.get() : undefined
}

function listLocale(ctx: Scope) {
  // The Host has the locale Config row; the resolved browser locale is Client-only.
  const loader = ctx.get('loader') as LocaleLoader | undefined
  const entry = loader?.store.include?.subtree?.store.locale
  const fiber = entry?.fiber
  const config = fiber?.uid ? fiber.effectiveConfig : undefined
  return collatorLocale(localePreference(config))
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
      const locale = request.sort === 'title' ? listLocale(agent.ctx) : FALLBACK_LOCALE
      const outcome = await listAgentCourses(ports.list, request, locale)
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
