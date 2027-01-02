import { expect } from 'vitest'

import type {
  ChoiceRemote,
  ClientContext,
  DraftRemote,
  LibraryRemote,
  ListReply,
  PlaceRemote,
  PreferencesRemote,
  ProgramReply,
  SourceRemote,
  StepRemote,
} from '../../packages/learn/src/client/host-types.ts'
import type { apply } from '../../packages/learn/src/client/index.ts'
import type {
  CourseListPage,
  GetCourseRequest,
  GetProgramRequest,
  GetResumeTargetRequest,
  GetStepRequest,
  ListCoursesRequest,
  MarkStudiedRequest,
  ResumeTarget,
  StudiedResult,
  WatchChangesRequest,
} from '../../packages/learn/src/host/types.ts'

type Dicts = Record<string, Record<string, string>>
type Remote = ClientContext['remote']

type ListResponse = ListReply | Promise<ListReply>
type ReadCourse = LibraryRemote['getCourse']
type ChangeFrame = { value: unknown; generation: number; next: Promise<ChangeFrame> }
type MountOptions = {
  language: string
  list?: ListResponse | ((request: ListCoursesRequest) => ListResponse)
  readCourse?: ReadCourse
  program?: ProgramRead | null
  step?: StepRemote['getStep']
  resume?: (
    request: GetResumeTargetRequest,
    signal: AbortSignal,
  ) => Promise<{ ok: true; value: ResumeTarget } | { ok: false; error: { code: string } }>
  source?: SourceRemote['getSource']
  mark?: (request: MarkStudiedRequest, signal: AbortSignal) => Promise<StudyReply>
  savePlace?: PlaceRemote['saveLastPlace']
  saveDraft?: DraftRemote['saveDraft']
  choice?: ChoiceRemote
  preferences?: PreferencesRemote
}

type StudyReply = { ok: true; value: StudiedResult } | { ok: false; error: { code: string } }

export type ProgramRead = (
  request: GetProgramRequest,
  signal: AbortSignal,
) => ProgramReply | Promise<ProgramReply>

/**
 * Keep unary replies independent of the frame queue so tests can deliver a publication before
 * or after a read settles. Each frame links to its successor; disposal releases a blocked reader.
 * @param reply - Fixed or request-dependent fixture list response.
 * @param readCourse - About read substitute, including its cancellation signal.
 * @param program - Outline substitute, or null to leave the read unavailable.
 * @param step - Material substitute, optionally deferred past a frame delivery.
 * @param source - Optional source-detail substitute for the displayed pin.
 * @param mark - Optional mark substitute, independent of the installed Host writer.
 * @param savePlace - Optional substitute for the place write.
 * @param resume - Optional confirmed target read.
 * @returns The injected remote, observed calls, and a frame publisher for the test.
 */
function standInRemote(
  reply: ListResponse | ((request: ListCoursesRequest) => ListResponse),
  readCourse: ReadCourse,
  program: ProgramRead | null,
  step: StepRemote['getStep'] | undefined,
  source: MountOptions['source'],
  mark: MountOptions['mark'],
  savePlace: MountOptions['savePlace'],
  resume: MountOptions['resume'],
) {
  const calls: string[] = []
  const descriptors: string[] = []
  const requests: ListCoursesRequest[] = []
  const courseRequests: GetCourseRequest[] = []
  const programRequests: GetProgramRequest[] = []
  const stepRequests: GetStepRequest[] = []
  const rawRequests: WatchChangesRequest[] = []
  const firstFrame = Promise.withResolvers<ChangeFrame>()
  let pendingFrame = firstFrame
  let generation = 1
  let deliveredGeneration = generation
  let carrierFailed: (() => void) | undefined
  const end = Promise.withResolvers<undefined>()
  const remote: Remote = {
    $mount: (contribution) => {
      descriptors.push(...contribution.descriptors.map(({ method }) => method))
      return Promise.resolve(() => {
        calls.push('unmount')
      })
    },
    /**
     * @param options The ordinary stream registration, including the bridge failure callback.
     * @returns The mounted in-memory carrier for deterministic observation.
     */
    $stream: (options) => {
      carrierFailed = () => {
        options.carrierFailed()
      }
      return {
        async *[Symbol.asyncIterator]() {
          const signal = new AbortController().signal
          for await (const value of options.open(signal)) {
            yield {
              generation: deliveredGeneration,
              signal,
              value,
              accept: () => {
                calls.push('accept')
              },
            }
          }
        },
        dispose: () => {
          calls.push('stop')
          end.resolve(undefined)
          return Promise.resolve()
        },
        restart: () => undefined,
      }
    },
  }
  const methods = {
    ...(program === null
      ? {}
      : {
          getProgram: (request: GetProgramRequest, signal: AbortSignal) => {
            calls.push('program')
            programRequests.push(request)
            return Promise.resolve(program(request, signal))
          },
        }),
    listCourses: (request: ListCoursesRequest) => {
      calls.push('list')
      requests.push(request)
      return Promise.resolve(typeof reply === 'function' ? reply(request) : reply)
    },
    getCourse: (request: GetCourseRequest, signal: AbortSignal) => {
      courseRequests.push(request)
      return readCourse(request, signal)
    },
    ...(step === undefined
      ? {}
      : {
          getStep(request: GetStepRequest, signal: AbortSignal) {
            calls.push('step')
            stepRequests.push(request)
            return step(request, signal)
          },
        }),
    ...(source === undefined ? {} : { getSource: source }),
    ...(mark === undefined ? {} : { markStudied: mark }),
    ...(savePlace === undefined ? {} : { saveLastPlace: savePlace }),
    ...(resume === undefined ? {} : { getResumeTarget: resume }),
    async *watchChanges(request: WatchChangesRequest) {
      rawRequests.push(request)
      let next = firstFrame.promise
      for (;;) {
        const frame = await Promise.race([end.promise, next])
        if (!frame) return
        deliveredGeneration = frame.generation
        yield frame.value
        next = frame.next
      }
    },
  }
  function open(value: unknown) {
    const next = Promise.withResolvers<ChangeFrame>()
    pendingFrame.resolve({ value, generation, next: next.promise })
    pendingFrame = next
  }
  return {
    remote,
    calls,
    descriptors,
    requests,
    courseRequests,
    programRequests,
    stepRequests,
    rawRequests,
    methods,
    open,
    interrupt: () => {
      carrierFailed?.()
    },
    reopen(value: unknown) {
      generation++
      open(value)
    },
  }
}

export const normalPage: CourseListPage = {
  items: [
    {
      courseId: 'course-a',
      title: 'Concurrency in Python',
      shortDescription: null,
      icon: null,
      section: 'in-progress',
      metrics: {
        score: 0,
        maxScore: 0,
        preparedMaxScore: 0,
        passThreshold: 0,
        progressPercent: 0,
        passed: false,
        thresholdReachable: true,
      },
      counts: { modules: 1, preparedModules: 0, preparedLessons: 0, preparedSteps: 0 },
      canContinue: false,
      awaitingDiagnostic: false,
      currentLesson: null,
      lastActivityAt: null,
      createdAt: '2026-01-01',
    },
  ],
  total: 1,
  offset: 0,
  limit: 5,
  hasMore: false,
  unreadable: [],
}

export const noRecentItems: ListReply = {
  ok: true,
  value: { ...normalPage, items: [], total: 0, limit: 2 },
}

/**
 * @param applyClient - Source or installed-format Client entry.
 * @param options - Fake locale and remote replies.
 * @param options.language - Locale selected by the fake service.
 * @param options.list - Typed response or request-dependent reply from the fake Remote.
 * @param options.readCourse - Optional substitute for the addressed course read.
 * @param options.program - Program reply at the same Remote seam, or null when the destination is absent.
 * @param options.step - Optional published step read at the same Remote seam.
 * @param options.source - Optional pinned source read at the same Remote seam.
 * @param options.mark - Optional explicit write at the same Remote seam.
 * @param options.savePlace - Optional place write at the same Remote seam.
 * @param options.saveDraft - Optional draft write at the same Remote seam.
 * @param options.choice Native choice commands at the same mounted Remote seam.
 * @param options.resume - Optional target read at the same Remote seam.
 * @param options.preferences - Optional profile preference operations at that seam.
 * @returns The registered tab, observed requests and disposal controls.
 */
export async function mountPlugin(
  applyClient: typeof apply,
  {
    language,
    list = (request) => (request.hasActivity ? noRecentItems : { ok: true, value: normalPage }),
    readCourse = () =>
      Promise.resolve({ ok: false, error: { code: 'dsh-learn/storage-unavailable' } }),
    program = () => {
      throw new Error('Unexpected program read')
    },
    step,
    source,
    mark,
    savePlace,
    saveDraft,
    choice,
    resume,
    preferences,
  }: MountOptions,
) {
  const standIn = standInRemote(list, readCourse, program, step, source, mark, savePlace, resume)
  const dictionaries = new Map<string, Dicts>()
  const listeners = new Set<() => void>()
  const tabs: Parameters<ClientContext['betterSidebar']['registerTab']>[0][] = []
  const disposers: (() => void | Promise<void>)[] = []
  const effects = {
    effect: (create: () => () => void | Promise<void>) => {
      disposers.unshift(create())
    },
  }
  let active = language
  const ctx: ClientContext = {
    ...effects,
    remote: standIn.remote,
    locale: {
      register: (ns, dicts) => {
        dictionaries.set(ns, dicts)
        return () => {
          dictionaries.delete(ns)
        }
      },
      bind: (ns) => (key) =>
        dictionaries.get(ns)?.[active]?.[key] ?? dictionaries.get(ns)?.en?.[key] ?? key,
      getSnapshot: () => active,
      subscribe: (listener) => {
        listeners.add(listener)
        return () => {
          listeners.delete(listener)
        }
      },
    },
    betterSidebar: {
      registerTab: (tab) => {
        expect(standIn.descriptors).toEqual([
          'getCourse',
          'getPanelPreferences',
          'getProgram',
          'getResumeTarget',
          'getSource',
          'getStep',
          'listCourses',
          'markStudied',
          'resetDraft',
          'resolveSubmission',
          'saveDraft',
          'saveLastPlace',
          'savePanelPreferences',
          'submitAnswer',
          'watchChanges',
        ])
        tabs.push(tab)
        return () => {
          tabs.pop()
        }
      },
    },
    inject: (deps, bind) => {
      expect(deps).toContain('remote.dsh-learn')
      bind({
        ...ctx,
        get: () => ({
          ...standIn.methods,
          ...preferences,
          ...choice,
          ...(saveDraft && { saveDraft }),
        }),
      })
      return {
        dispose: async () => {
          for (const dispose of disposers.splice(0)) await dispose()
        },
      }
    },
  }
  const dispose = await applyClient(ctx)
  const tab = tabs.find(({ id }) => id === 'dsh-learn:panel')
  if (!tab) throw new Error('DSH Learn did not register its tab')
  function switchTo(next: string) {
    active = next
    for (const listener of listeners) listener()
  }
  return { ...standIn, tab, tabs, dictionaries, switchTo, dispose }
}
