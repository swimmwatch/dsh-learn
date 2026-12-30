import { HarnessError } from '@deepseek-ai/dsh-error'
import {
  defineTool,
  ToolContextUnavailableError,
  type ToolDefinition,
  type ToolExecutionResult,
  type ToolExecutionSuccess,
  type ToolRunContext,
  type ToolsService,
} from '@deepseek-ai/dsh-tools'
import { AgentToolRegistry } from '@deepseek-ai/dsh-tools/pipeline'
import { remoteErrorOf } from '@deepseek-ai/dsh-typert-protocol'

import { LEARN_INVALID_INPUT_CODE } from '../../../shared/input-limits.ts'
import {
  COURSE_INDEX_CLEANUP_NEXT,
  type CourseDiscardResult,
  CourseOperationFailure,
  type CourseToolInvocation,
  type PrepareCourseReplyStep,
  type QualifiedDeletionStore,
  type RetainIndexFrame,
} from '../../authoring/index.ts'
import {
  type bindReadBuildOperations,
  type bindStopKnowledgeBase,
  knowledgeBaseRequests,
  type KnowledgeBaseStopRequest,
  LEARN_PREVIEW,
  LEARN_STOP,
  LEARN_WORK_START,
  MATERIAL_DECIDE,
  MATERIAL_READ,
  MATERIAL_SEARCH_HELP,
  MATERIAL_WRITE,
  type MaterialOperations,
  materialRequests,
} from '../../materials/index.ts'
import type { readAgentCourse } from '../../reading/index.ts'
import type { SidebarAvailability } from '../../sidebar-availability.ts'
import { registerCourseManagement } from '../agent/course-management.ts'
import type { listAgentCourses } from '../service/list-agent-courses.ts'
import type { readDiagnosticHistory } from '../service/read-diagnostic-history.ts'
import { type CourseRequest, courseRequests } from './course-requests.ts'
import { createCourseSidebarNotices } from './course-sidebar-notice.ts'
import { appendModelData, CourseToolAnswers, renderCourseToolAnswer } from './course-tool-answer.ts'
import { CourseToolError } from './course-tool-error.ts'
import type { ProfileView } from './course-tool-operations.ts'

type Context = ConstructorParameters<typeof ToolsService>[0]
type Agent = NonNullable<ToolRunContext['agent']>
export type CourseToolCaller = CourseToolInvocation & Pick<ToolRunContext, 'host'>
type Answer = { answer: object; text: string; nextCursor: string | null }
type JsonValue = ToolExecutionSuccess['value']
type Operation<Request, Result> = (
  request: Request,
  caller: CourseToolCaller,
) => Result | Promise<Result>
type Read<View> = Extract<CourseRequest<'read'>, { view: View }>
type Write<Kind> = Extract<CourseRequest<'write'>, { kind: Kind }>
type CourseView = Extract<Awaited<ReturnType<typeof readAgentCourse>>, { kind: 'course' }>['view']
type Created = {
  acknowledgement: Pick<CourseView, 'courseId' | 'needsOwnConversation'>
  view: CourseView | null
}
const operationAddress = (view: CourseView) =>
  view.operations.length > 0 ? view.courseId : undefined
type ListPage = Extract<Awaited<ReturnType<typeof listAgentCourses>>, { kind: 'page' }>['page']
type History = Extract<ReturnType<typeof readDiagnosticHistory>, { kind: 'history' }>['history']
type OperationsPage = Extract<
  ReturnType<ReturnType<typeof bindReadBuildOperations>['read']>,
  { kind: 'page' }
>['page']
type StopResult = Extract<
  Awaited<ReturnType<ReturnType<typeof bindStopKnowledgeBase>>>,
  { kind: 'result' }
>['answer']

export interface CourseOperations {
  list: Operation<Read<'list'>, ListPage>
  course: Operation<Read<'course'>, CourseView>
  checkCourse: Operation<CourseView, () => void>
  diagnostic: Operation<Read<'diagnostic'>, History>
  readDiagnosticPage<T>(caller: CourseToolCaller, render: () => T): Promise<T>
  readOperations: Operation<Read<'operations'>, () => OperationsPage>
  checkOperations: Operation<string, () => void>
  stopBuild: Operation<KnowledgeBaseStopRequest, StopResult>
  create: Operation<Write<'create'>, Created>
  update: Operation<Write<'update'>, CourseView | null>
  link: Operation<
    Write<'link-conversation'>,
    {
      sessionId: string
      title: string | null
      available: boolean
      role: 'main' | 'additional'
      linkedAt: string
      otherCourseTitles: readonly string[]
    }
  >
  discard: (
    request: CourseRequest<'discard'>,
    caller: CourseToolCaller,
    retainIndexFrame?: RetainIndexFrame,
    lease?: QualifiedDeletionStore,
  ) => CourseDiscardResult | Promise<CourseDiscardResult>
  profileRead: Operation<CourseRequest<'profileRead'>, ProfileView>
  learnerWrite: Operation<
    CourseRequest<'learnerWrite'>,
    ProfileView | History['diagnostics'][number]
  >
  hasCourseLink: (id: Agent['session']['id'], signal: AbortSignal) => boolean | Promise<boolean>
  readSidebarAvailability?: () => Promise<SidebarAvailability>
  onStoreReady?: (restore: () => void) => () => void
  prepareReplyStep?: PrepareCourseReplyStep
  material?: Omit<MaterialOperations, 'captureLocalCommand' | 'qualifiedLocalStore'>
}

const READ = 'learn_course_read'
const WRITE = 'learn_course_write'
const DISCARD = 'learn_discard'
const PROFILE_READ = 'learn_profile_read'
const LEARNER_WRITE = 'learn_learner_write'
const courseAware = [WRITE, DISCARD, PROFILE_READ, LEARNER_WRITE] as const
const materialTools = [
  MATERIAL_WRITE,
  MATERIAL_READ,
  MATERIAL_DECIDE,
  LEARN_PREVIEW,
  LEARN_WORK_START,
  LEARN_STOP,
] as const
type ToolName = typeof READ | (typeof courseAware)[number] | (typeof materialTools)[number]

type RequestBoundary<T> = {
  parameters: Record<string, unknown>
  execute<R>(input: unknown, dispatch: (request: T) => R): R
}

type ToolPhase = 'request' | 'dispatch'
type ToolLogger = ReturnType<Context['logger']>

function errorType(error: unknown) {
  if (error instanceof RangeError) return 'RangeError'
  if (error instanceof TypeError) return 'TypeError'
  if (error instanceof Error) return 'Error'
  return 'non-error'
}

function courseFailure(error: unknown): CourseToolError | undefined {
  if (error instanceof CourseToolError) return error
  if (error instanceof CourseOperationFailure) return new CourseToolError(error.outcome)
  const validation = remoteErrorOf(error)
  return validation?.code === LEARN_INVALID_INPUT_CODE
    ? new CourseToolError({ kind: 'invalid-input', issues: validation.details.issues })
    : undefined
}

function nativeFailure(
  error: unknown,
  logger: ToolLogger,
  operation: ToolName,
  phase: ToolPhase,
): HarnessError {
  if (error instanceof ToolContextUnavailableError) return error
  const known = courseFailure(error)
  const failure = known ?? new CourseToolError({ kind: 'TOOL_OUTCOME_UNKNOWN' })
  if (!known) {
    try {
      logger.warn('Unexpected course tool failure', {
        operation,
        phase,
        type: errorType(error),
        code: failure.code,
      })
    } catch {
      // An exporter failure must not replace the masked tool outcome.
    }
  }
  return new HarnessError(failure.message, failure.code)
}

/**
 * Keep request failures distinct from dispatch failures. Dispatch only after decoding and
 * checking invocation lifetime, and let caller cancellation retain its native reason.
 * @param logger - Sink for safe diagnostics at the tool boundary.
 * @param name - Native identity used in diagnostics and registration.
 * @param description - Model-facing purpose of this operation.
 * @param boundary - Closed request decoder and its matching model schema.
 * @param mount - Lifetime shared by all invocations of this registration.
 * @param run - Operation admitted only after the request and caller checks.
 * @returns The native tool with the same boundary for model parameters and execution.
 */
function tool<T>(
  logger: ToolLogger,
  name: ToolName,
  description: string,
  boundary: RequestBoundary<T>,
  mount: AbortSignal,
  run: Operation<T, Answer>,
) {
  /**
   * Capture dispatch facts from the same native invocation, never its decoded JSON.
   * @param input Raw tool request received by the registry.
   * @param exec Current native execution, including the actual host and model step.
   * @returns A validated native answer or a masked boundary failure.
   */
  const execute = async (input: unknown, exec: ToolRunContext) => {
    let phase: ToolPhase = 'request'
    try {
      const { answer, text, nextCursor } = await boundary.execute(input, (request) => {
        if (!exec.agent)
          throw new ToolContextUnavailableError(`${name} requires a DSH conversation`)
        const signal = AbortSignal.any([mount, exec.signal])
        signal.throwIfAborted()
        const { agent, callId, rootCallId, token, parent, toolStep, host } = exec
        phase = 'dispatch'
        return run(request, {
          agent,
          callId,
          rootCallId,
          token,
          signal,
          parent,
          toolStep,
          ...(host && { host }),
        })
      })
      // The native pipeline checks that this canonical value is lossless JSON.
      return { answer: answer as JsonValue, text, nextCursor }
    } catch (error) {
      if (exec.signal.aborted && error === exec.signal.reason) throw error
      throw nativeFailure(error, logger, name, phase)
    }
  }
  const definition = defineTool({
    name,
    description,
    parameters: {},
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          answer: { type: 'json', required: true },
          text: { type: 'string', required: true },
          nextCursor: { oneOf: [{ type: 'string' }, { type: 'null' }], required: true },
        },
      },
      render: (_args, result) => [{ type: 'text', text: renderCourseToolAnswer(result) }],
    },
    execute,
  })
  // Use one closed request boundary for the model schema and field-level errors. The
  // SDK's implicit parameter validator would replace those errors with generic prose.
  return {
    ...definition,
    parameters: boundary.parameters,
    execute(input: unknown, exec: ToolRunContext) {
      mount.throwIfAborted()
      return execute(input, exec)
    },
  }
}

function wasCourseAware(agent: Agent) {
  const tools: unknown = agent.session.requestHeader()?.tools
  return (
    Array.isArray(tools) &&
    tools.some(
      (entry: unknown) =>
        typeof entry === 'object' &&
        entry !== null &&
        'name' in entry &&
        courseAware.some((name) => name === entry.name),
    )
  )
}

function discardIndexContent(result: ToolExecutionResult, frame: Parameters<RetainIndexFrame>[0]) {
  const [original] = result.content
  if (result.content.length !== 1 || original?.type !== 'text') return
  if (!matchesDiscardOutcome(result, frame.outcome)) return
  const framed = appendModelData(
    original,
    { localIndexCleanup: frame.work },
    COURSE_INDEX_CLEANUP_NEXT,
  )
  if (!framed) return
  const text = framed.text.slice(original.text.length + 1)
  frame.projected()
  return [original, { type: 'text', text } as const]
}

function matchesDiscardOutcome(
  result: ToolExecutionResult,
  expected: Parameters<RetainIndexFrame>[0]['outcome'],
) {
  if (result.isError)
    return expected === 'course-deleting' && result.error.info?.code === 'dsh-learn/course-deleting'
  if (expected !== 'applied') return false
  // The native registry validates the outer answer frame even after a policy replacement.
  const answer: unknown = Reflect.get(Object(result.value), 'answer')
  return Boolean(
    answer && typeof answer === 'object' && 'result' in answer && answer.result === 'applied',
  )
}

/**
 * Retain discard work only for its immutable native execution. Keep the canonical renderer and
 * error intact, even when the ordinary retry returns the existing course-deleting refusal.
 * @param logger Native tool diagnostics.
 * @param signal Registration lifetime.
 * @param discard The existing confirmed-delete operation.
 * @param answers The existing canonical discard result renderer.
 * @returns The same native tool with an optional bounded model-only content block.
 */
function discardTool(
  logger: ToolLogger,
  signal: AbortSignal,
  discard: CourseOperations['discard'],
  answers: CourseToolAnswers,
): ToolDefinition {
  type Token = ToolRunContext['token']
  const pending = new Map<Token, Parameters<RetainIndexFrame>[0]>()
  const canonical = tool(
    logger,
    DISCARD,
    'Irreversibly remove a course. DSH Learn shows the consequences and asks the learner.',
    courseRequests.discard,
    signal,
    async (request, caller) => {
      const result = await discard(request, caller, (frame) => pending.set(caller.token, frame))
      signal.throwIfAborted()
      return answers.discard(caller.agent.session.id, result)
    },
  )
  return {
    ...canonical,
    finalizeContent({ token, signal: caller }, result) {
      const frame = pending.get(token)
      pending.delete(token)
      if (!frame || caller.aborted || signal.aborted || !frame.current()) return
      return discardIndexContent(result, frame)
    },
  }
}

/**
 * @param ctx The Learn Host activation scope, inheriting the native tool services.
 * @param operations Course workflows and authoritative conversation-link lookup.
 */
export async function registerCourseTools(
  ctx: Context,
  operations: CourseOperations,
): Promise<void> {
  const mount = new AbortController()
  const answers = new CourseToolAnswers()
  ctx.effect(() => () => {
    mount.abort(new ToolContextUnavailableError('DSH Learn is no longer active'))
    answers.dispose()
  })
  const { signal } = mount
  const { readSidebarAvailability } = operations
  const sidebar = readSidebarAvailability
    ? createCourseSidebarNotices(readSidebarAvailability, signal)
    : undefined
  const logger = ctx.logger('dsh-learn')
  const admitCourse = async (course: CourseView, caller: CourseToolCaller) => {
    const release = await operations.checkCourse(course, caller)
    return () => {
      caller.signal.throwIfAborted()
      release()
    }
  }
  const addressed = async (request: Read<'course'>, caller: CourseToolCaller) => {
    const { session } = caller.agent
    const course = await operations.course(request, caller)
    const release = await admitCourse(course, caller)
    release()
    return answers.course(session.id, course, operationAddress(course))
  }
  /**
   * @param view A separate readback of an already acknowledged course write, if available.
   * @param caller The same native invocation that owns the write and optional view.
   * @param acknowledge Frames only the deciding acknowledgement; it retains no cursor.
   * @param render Frames the released view and scopes any operation-bearing overflow.
   * @returns The released view, or only the already acknowledged write outcome.
   */
  const written = async (
    view: CourseView | null,
    caller: CourseToolCaller,
    acknowledge: () => Answer,
    render: (view: CourseView, operationCourseId: string | undefined) => Answer,
  ) => {
    signal.throwIfAborted()
    if (!view) return acknowledge()
    const operationCourseId = operationAddress(view)
    try {
      caller.signal.throwIfAborted()
      if (operationCourseId) {
        const release = await admitCourse(view, caller)
        release()
      }
    } catch {
      // Only readback authority was withdrawn. Do not lose or retry the deciding write.
      signal.throwIfAborted()
      return acknowledge()
    }
    return render(view, operationCourseId)
  }
  const read = tool(
    logger,
    READ,
    'Find saved courses, read their program, points, diagnostic history or knowledge-base operations, or continue an answer. Call this first; it changes nothing.',
    courseRequests.read,
    signal,
    async (request, caller) => {
      const { session } = caller.agent
      const { id } = session
      switch (request.view) {
        case 'list': {
          const notices = sidebar && session.header.origin !== 'subagent' ? sidebar : undefined
          notices?.probe(id)
          const page = await operations.list(request, caller)
          caller.signal.throwIfAborted()
          return answers.list(id, page, notices?.listContext(id))
        }
        case 'course':
          return addressed(request, caller)
        case 'diagnostic': {
          const history = await operations.diagnostic(request, caller)
          caller.signal.throwIfAborted()
          return answers.diagnostic(id, `${READ}:${request.view}`, history)
        }
        case 'operations': {
          const release = await operations.readOperations(request, caller)
          caller.signal.throwIfAborted()
          return answers.operations(id, release(), request.courseId)
        }
        case 'more':
          return answers.resume(
            id,
            request.cursor,
            async (courseId) => operations.checkOperations(courseId, caller),
            (render) => operations.readDiagnosticPage(caller, render),
          )
      }
    },
  )
  ctx.tools.register(read)

  const additional = new AgentToolRegistry()
  const { material } = operations
  const available = material ? [...courseAware, ...materialTools] : courseAware
  const activate = (agent: Agent) => {
    if (signal.aborted || additional.get(WRITE, agent)) return
    additional.set(agent, available)
  }
  if (material) {
    additional.register(
      tool(
        logger,
        MATERIAL_WRITE,
        'Add a supplied or found source, or update material metadata. Returns metadata and unread places.',
        materialRequests.write,
        signal,
        async (request, caller) => {
          const variant = `${MATERIAL_WRITE}:${request.kind}`
          const conversation = caller.agent.session.id
          if (request.kind === 'update')
            return answers.materialMetadata(
              conversation,
              variant,
              await material.update(request, caller),
            )
          const { answer, warning } = await material.add(request, caller)
          return answers.materialMetadata(conversation, variant, answer, warning)
        },
      ),
    )
    additional.register(
      tool(
        logger,
        MATERIAL_READ,
        `List material metadata, read stored text, or continue a text answer in this conversation. ${MATERIAL_SEARCH_HELP}`,
        materialRequests.read,
        signal,
        async (request, caller) => {
          if (request.view === 'text') return material.text(request, caller, answers)
          if (request.view === 'search') return material.search(request, caller)
          if (request.view === 'more') return material.more(request.cursor, caller, answers)
          return answers.list(
            caller.agent.session.id,
            await material.list(request, caller),
            undefined,
            `${MATERIAL_READ}:${request.view}`,
          )
        },
      ),
    )
    additional.register(
      tool(
        logger,
        MATERIAL_DECIDE,
        'Ask the learner what to do with the shown unread parts. Only the native answer can record the choice.',
        materialRequests.decide,
        signal,
        async (request, caller) =>
          answers.materialMetadata(
            caller.agent.session.id,
            `${MATERIAL_DECIDE}:${request.kind}`,
            await material.decide(request, caller),
          ),
      ),
    )
    additional.register(
      tool(
        logger,
        LEARN_PREVIEW,
        'Preview a local course knowledge-base build: eligible materials, model and unmet conditions. Changes nothing.',
        knowledgeBaseRequests.preview,
        signal,
        (request, caller) => material.preview(request, caller),
      ),
    )
    additional.register(
      tool(
        logger,
        LEARN_WORK_START,
        'Start or explicitly continue the local knowledge-base build shown in this conversation. Records the admitted work; does not execute it.',
        knowledgeBaseRequests.start,
        signal,
        (request, caller) => material.start(request, caller),
      ),
    )
    additional.register(
      tool(
        logger,
        LEARN_STOP,
        'On learner request, stop the addressed local knowledge-base build without discarding confirmed work.',
        knowledgeBaseRequests.stop,
        signal,
        async (request, caller) => {
          const result = await operations.stopBuild(request, caller)
          signal.throwIfAborted()
          return answers.operationEnd(
            caller.agent.session.id,
            `${LEARN_STOP}:${request.kind}`,
            result,
            request.courseId,
          )
        },
      ),
    )
  }
  additional.register(
    tool(
      logger,
      WRITE,
      'On request, create a draft after looking for a matching course, save exact course details, or link a conversation.',
      courseRequests.write,
      signal,
      async (request, caller) => {
        if (request.kind === 'create') {
          const { view, acknowledgement } = await operations.create(request, caller)
          return written(
            view,
            caller,
            () => answers.writeAcknowledged('create', acknowledgement),
            (course, operationCourseId) =>
              answers.create(caller.agent.session.id, course, operationCourseId),
          )
        }
        if (request.kind === 'update') {
          const view = await operations.update(request, caller)
          return written(
            view,
            caller,
            () => answers.writeAcknowledged('update'),
            (course) => answers.write('update', course),
          )
        }
        const linked = await operations.link(request, caller)
        // The workflow returns the acknowledged target, never the unverified input.
        const target = ctx.agents.list().find(({ session }) => session.id === linked.sessionId)
        if (target) activate(target)
        return answers.write(request.kind, linked)
      },
    ),
  )
  additional.register(discardTool(logger, signal, operations.discard, answers))
  additional.register(
    tool(
      logger,
      PROFILE_READ,
      'Read dated learner facts, optionally for an addressed course, or the choice about executable practice. Changes nothing.',
      courseRequests.profileRead,
      signal,
      async (request, caller) => {
        const profile = await operations.profileRead(request, caller)
        caller.signal.throwIfAborted()
        return answers.profile(caller.agent.session.id, `${PROFILE_READ}:${request.view}`, profile)
      },
    ),
  )
  additional.register(
    tool(
      logger,
      LEARNER_WRITE,
      'Save facts the learner stated for the profile or for a named course. Erase a shared fact only on a direct request. For executable practice, save the explicit choice or unanswered only if asked. Start a diagnostic with the first question or save the learner’s exact reply. Installs nothing.',
      courseRequests.learnerWrite,
      signal,
      async (request, caller) => {
        const answer = await operations.learnerWrite(request, caller)
        // A late native acknowledgement survives, but a withdrawn mount owns no frames or cursors.
        if (request.kind !== 'practice') signal.throwIfAborted()
        const id = caller.agent.session.id
        const variant = `${LEARNER_WRITE}:${request.kind}`
        return 'diagnosticId' in answer
          ? answers.diagnostic(id, variant, answer)
          : answers.profile(id, variant, answer)
      },
    ),
  )
  ctx.tools.include(additional)

  registerCourseManagement(ctx, activate, operations.prepareReplyStep)
  // Only a final native success may advance this exact Agent; raw tool calls cannot.
  ctx.on('tools/result', ({ agent, definition }, result) => {
    if (agent && definition === read && !result.isError) activate(agent)
    return undefined
  })
  const hasSavedLink = async (agent: Agent, caller: AbortSignal) => {
    try {
      const active = AbortSignal.any([signal, caller])
      active.throwIfAborted()
      const linked = await operations.hasCourseLink(agent.session.id, active)
      return linked && !active.aborted
    } catch {
      // Link lookup is optional evidence; its failure must not stop the chat.
      return false
    }
  }
  const restore = async (agent: Agent, current: () => boolean, caller = signal) => {
    // PTC headers contain run_code rather than these names; only a saved link can restore there.
    const aware = wasCourseAware(agent) || (await hasSavedLink(agent, caller))
    if (aware && current()) activate(agent)
  }
  ctx.on('agent/created', async ({ agent, signal: caller }) => {
    await restore(agent, () => true, caller)
    return undefined
  })
  const restoreCurrent = async () =>
    Promise.all(
      ctx.agents
        .list()
        .map((agent) => restore(agent, () => ctx.agents.get(agent.session.id) === agent)),
    )
  const subscribe = operations.onStoreReady
  if (subscribe)
    ctx.effect(() =>
      subscribe(() => {
        // A withdrawing native scope must not interfere with the store's readiness transition.
        void restoreCurrent().catch(() => undefined)
      }),
    )
  await restoreCurrent()
}
