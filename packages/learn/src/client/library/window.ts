import type {
  CourseListPage,
  CourseView,
  ListCoursesRequest,
  NativeStepView as StepView,
  ProgramView,
  ResumeTarget,
  SavePanelPreferencesRequest,
  StudiedResult,
} from 'dsh-learn/types'

import { courseSearch } from '../../shared/course-search.ts'
import { exceedsRequestByteLimit } from '../../shared/input-limits.ts'
import type {
  ChoiceRemote,
  CourseHeader,
  DraftRemote,
  LibraryRemote,
  PlaceRemote,
  PreferencesRemote,
  ProgramRemote,
  ResumeRemote,
  StepRemote,
  StudyRemote,
} from '../host-types.ts'
import {
  acceptsStepEdition,
  canRetryStep,
  type ChoiceDraftSurface,
  ChoiceSubmissions,
  type ChoiceSubmissionSurface,
  type CourseSummary,
  DraftAutosave,
  type DraftSurface,
  loadPanelPreferences,
  loadProgram,
  loadResumeTarget,
  loadStep,
  type ProgramNotice,
  type ProgramRoute,
  retainedStep,
  savePanelPreferences,
  savePlace,
  saveStudied,
  settleStep,
  type StepAddress,
  StepRead,
  type StepReadState,
  type StepResult,
} from '../reading/index.ts'
import type { ChangeNotice } from '../watch-changes.ts'
import {
  type AboutError,
  type CourseGoneReason,
  loadCourse,
  loadCourseList,
  type LoadResult,
  type ReadOutcome,
} from './api.ts'
import { coursePageNumber } from './course-paging.ts'
import { ReadDelay } from './read-delay.ts'
import { learningView, type LibraryView, viewDefinitions } from './view-definitions.ts'

export type { AboutError } from './api.ts'

const TITLE_SEARCH_PAUSE_MS = 250
const RECENT_REQUEST = {
  section: viewDefinitions[learningView].section,
  hasActivity: true,
  sort: '-lastActivityAt',
  limit: 2,
} as const satisfies ListCoursesRequest

type CourseItem = CourseListPage['items'][number]

interface AboutEntry {
  readonly header: CourseHeader
  readonly row: CourseItem | null
}

interface Selection {
  readonly view: LibraryView
  readonly search: string
  readonly searchDraft: string | null
  readonly offset: number
  readonly about: AboutEntry | null
  readonly courseId: string | null
}

type ReadIntent = { readonly kind: 'initial' } | { readonly kind: 'page'; readonly page: number }
type ConfirmedList = {
  readonly page: CourseListPage
  readonly effectiveQuery: string
  readonly search: string
  readonly readIntent: ReadIntent
}
type PendingList = { readonly kind: 'loading'; readonly previous?: ConfirmedList | undefined }
type ListResult = LoadResult | PendingList
type ReadyProgramRoute = ProgramRoute & {
  readonly result: Extract<ProgramRoute['result'], { kind: 'ready' }>
}
type ProgramIntent = {
  readonly accept: (route: ReadyProgramRoute) => void
  readonly retryStep: boolean
}
type ResumeArrival = (destination: 'library' | 'program' | { lessonId: string }) => void
type DraftRead = (
  step: StepReadState,
  view: Extract<ReadyStep['view'], { kind: 'exercise' }>,
  removed: boolean,
) => boolean | undefined
type DraftScope = StepAddress & { readonly stepVersion?: number | undefined }
type DraftRefresh = { readonly scope: DraftScope; attempted: boolean }
type ScopedDraftRead = {
  readonly scope: DraftScope
  readonly invalidation: DraftRefresh | undefined
}
type ResumeMaterial = {
  opening: Extract<StepReadState, { kind: 'loading' }>
  material: Exclude<StepResult, { kind: 'gone' }>
  onArrival: ResumeArrival
  study: StudyReadContext
  draftRead: DraftRead
}
type ResumeRemoteSet = ProgramRemote & ResumeRemote & StepRemote
type ResumeIntent = {
  onArrival: ResumeArrival
  remote: ResumeRemoteSet
}
type ResumeRead = ResumeIntent & {
  courseId: string
  read: CarrierRead
  inconsistent: Set<string>
}

function resumeNotice(reason: ResumeTarget['reason']): ProgramNotice | undefined {
  switch (reason) {
    case 'awaiting-diagnostic':
    case 'step-removed':
    case 'lesson-removed':
    case 'module-removed':
      return reason
    case 'first-step':
    case 'last-place':
    case 'nothing-prepared': // The ordinary empty program already explains this.
      return undefined
  }
}

type ReadyStep = Extract<StepReadState, { kind: 'ready' }>
type StepArrival = (step: StepReadState) => void
const sameStepAddress = (left: StepAddress, right: StepAddress) =>
  left.courseId === right.courseId && left.stepId === right.stepId
const matchesDraftScope = (left: DraftScope, scope: DraftScope) =>
  sameStepAddress(left, scope) &&
  (scope.stepVersion === undefined || left.stepVersion === scope.stepVersion)

const currentPlaceMaterial = (step: StepReadState | null) =>
  step?.kind === 'ready' && step.notice === undefined && step.view.isCurrentVersion
    ? step
    : undefined

function stepReadBasis(shown: StepReadState, current: StepReadState | null): StepReadState {
  // A read already in flight cannot erase a write refusal for this same opening.
  if (current?.kind !== 'ready' || current.address !== shown.address) return shown
  return current.notice === 'record-newer' ? current : shown
}

function admittedDraftRead(result: StepResult, minimum: number | undefined): StepResult {
  if (result.kind !== 'ready' || minimum === undefined) return result
  const { view } = result
  return view.isCurrentVersion && view.stepVersion >= minimum
    ? result
    : { kind: 'failed', reason: 'unavailable' }
}

function withdrawnStep(program: ProgramRoute | null, step: StepReadState | null): boolean {
  const target = program?.target
  return target?.removed === true && target.stepId === step?.address.stepId
}

function unavailableProgramNotice(notice: ProgramNotice | undefined): ProgramNotice {
  // A program reread can confirm absence; it cannot replace a more specific save refusal.
  return notice === 'not-prepared' ? notice : 'target-unavailable'
}

type StudyPhase = 'saving' | 'checking' | 'unknown' | 'saved' | 'write-failed'
export type StudyDisplay =
  | 'idle'
  | 'studied'
  | 'saving'
  | 'saved'
  | 'write-failed'
  | 'status'
  | 'status-checking'
  | 'read-only'
type StudyAttempt = {
  readonly shown: ReadyStep
  readonly abort: AbortController
  readonly read: StepRemote['getStep']
  origin?: HTMLButtonElement
  phase: StudyPhase
  dialog: boolean
  observedAbsence?: boolean
  confirmed?: NonNullable<ReadyStep['view']['studied']>
}
type StudyReadContext = {
  readonly pending: StudyAttempt | undefined
  readonly checksUnknown: boolean
  readonly surfacesInvalidated: boolean
}

function studyKey({ courseId, stepId }: StepAddress): string {
  return JSON.stringify([courseId, stepId])
}

function studyDisplay(
  attempt: StudyAttempt | undefined,
  studied: ReadyStep['view']['studied'],
  canOffer: boolean,
): StudyDisplay | undefined {
  if (attempt) {
    const { phase, dialog } = attempt
    if (phase === 'saving') return phase
    if (phase === 'checking') return dialog ? 'status-checking' : 'saving'
    if (dialog) return 'status'
    // Keep the focus anchor after Escape without permitting a write on the retained edition.
    if (!canOffer && phase === 'unknown') return 'read-only'
  }
  if (canOffer) return offeredStudyDisplay(attempt?.phase, studied)
}

function offeredStudyDisplay(
  phase: StudyPhase | undefined,
  studied: ReadyStep['view']['studied'],
): StudyDisplay {
  if (studied && phase === 'saved') return phase
  if (!studied && phase === 'write-failed') return phase
  return studied ? 'studied' : 'idle'
}

function isTextTarget(target: ProgramRoute['target'] | undefined, address: StepAddress): boolean {
  if (target?.stepId !== address.stepId || target.removed) return false
  return target.lesson.steps.find(({ stepId }) => stepId === address.stepId)?.kind === 'text'
}

function isUnmarkedEdition(step: ReadyStep, original: ReadyStep): boolean {
  const { view } = step
  return (
    !view.studied &&
    view.isCurrentVersion &&
    view.stepVersion === original.view.stepVersion &&
    view.presentationRevision === original.view.presentationRevision
  )
}

function canApplyStudyRefusal(step: ReadyStep, versionRefusal: boolean): boolean {
  if (step.notice === undefined) return true
  if (!versionRefusal) return false
  return step.notice === 'version' || step.notice === 'presentation'
}

function sameLessonSteps(
  previous: StudiedResult['lesson'],
  next: StudiedResult['lesson'],
): boolean {
  return (
    previous.lessonId === next.lessonId &&
    previous.number === next.number &&
    previous.steps.length === next.steps.length &&
    previous.steps.every(({ stepId }, index) => stepId === next.steps[index]?.stepId)
  )
}

/**
 * An older read can keep a mark learned while it was in flight, not one already known at dispatch.
 * @param shown - Material snapshot held at ordinary read dispatch.
 * @param selected - The matching ready step now, if still available.
 * @param pending - Study attempt not yet confirmed when the read started.
 * @returns Only a confirming fact learned after dispatch.
 */
function markConfirmedDuringRead(
  shown: StepReadState,
  selected: ReadyStep | undefined,
  pending: StudyAttempt | undefined,
): ReadyStep['view']['studied'] {
  const live = selected?.view.studied
  if (live) {
    const previous = retainedStep(shown)?.view.studied
    if (live !== previous) return live
  }
  return pending?.confirmed ?? null
}

type Snapshot = {
  readonly selection: Selection
  readonly program: ProgramRoute | null
  readonly step: StepReadState | null
  readonly draft?: DraftSurface | undefined
  readonly choiceDraft?: ChoiceDraftSurface | undefined
  readonly choiceSubmission?: ChoiceSubmissionSurface | undefined
  readonly programAnnouncement: ReadDelay['takeAnnouncement']
  readonly stepAnnouncement: ReadDelay['takeAnnouncement']
  readonly stepRetrying: boolean
  readonly studyBusy: boolean
  readonly study?: StudyDisplay | undefined
  readonly programNotice?: ProgramNotice | undefined
  readonly outline: { readonly beside: boolean; readonly overlay: boolean }
  readonly preferenceSaveFailed?: boolean
  readonly result: ListResult | { readonly kind: 'watch-failed'; readonly previous: ListResult }
  readonly effectiveQuery: string
  readonly readIntent: ReadIntent
  readonly loadingCopy: object | undefined
  readonly materialLoadingCopy: object | undefined
  readonly listAnnouncement: ReadDelay['takeAnnouncement']
  readonly listPending: boolean
  readonly libraryEmpty: boolean
  readonly rowItems: readonly CourseListPage['items'][number][]
  readonly recentItems: readonly CourseListPage['items'][number][] | undefined
  readonly returnedAbout: CourseItem | null
  readonly courseView: CourseView | null
  readonly aboutPending: boolean
  readonly aboutAnnouncement: ReadDelay['takeAnnouncement']
  readonly aboutError: AboutError | null
  readonly goneNotice: CourseGoneReason | null
}

function listRequest({ view, search, offset }: Selection): ListCoursesRequest {
  const { section, searchable } = viewDefinitions[view]
  return {
    offset,
    ...(section === undefined ? {} : { section }),
    ...(searchable && search !== '' ? { search } : {}),
  }
}

function displayQuery(request: ListCoursesRequest): string {
  return request.search?.trim() ?? ''
}

function describeRead(kind: ReadIntent['kind'], offset: number, limit?: number): ReadIntent {
  return kind === 'initial' ? { kind } : { kind, page: coursePageNumber(offset, limit) }
}

function equalRequests(left: ListCoursesRequest, right: ListCoursesRequest): boolean {
  if (left.offset !== right.offset || left.section !== right.section) return false
  if (left.search === right.search) return true
  const current = courseSearch(left.search)
  const next = courseSearch(right.search)
  return (
    current.kind === 'query' &&
    next.kind === 'query' &&
    current.value === next.value &&
    !exceedsRequestByteLimit(left) &&
    !exceedsRequestByteLimit(right)
  )
}

function hasDifferentSearchDraft(selection: Selection): boolean {
  const { searchDraft } = selection
  if (searchDraft === null) return false
  const submitted = listRequest(selection)
  const draft = listRequest({ ...selection, search: searchDraft })
  return !equalRequests(submitted, draft)
}

interface CarrierRead {
  abort: AbortController
  interrupted: boolean
}

interface PendingRead extends CarrierRead {
  revision: number
  emptySection?: CourseListPage
}

type CarrierRecovery = 'possible' | 'retry' | undefined
const programWithdrawal = { missing: 'not-found', deleting: 'deleting' } as const

function correlateCarrierFailure(kind: string, read: CarrierRead): CarrierRecovery {
  // The unary reply and the native waiting notice can arrive in either order.
  if (kind === 'carrier-possible') return read.interrupted ? 'retry' : 'possible'
}

function isEmpty(page: CourseListPage): boolean {
  return page.total === 0 && page.unreadable.length === 0
}

function listResult(result: Snapshot['result']): ListResult {
  return result.kind === 'watch-failed' ? result.previous : result
}

function confirmedList(snapshot: Snapshot): ConfirmedList | undefined {
  const { effectiveQuery, readIntent, selection } = snapshot
  const result = listResult(snapshot.result)
  if (result.kind === 'ready') {
    return { page: result.page, effectiveQuery, readIntent, search: selection.search }
  }
  if (result.kind === 'loading') return result.previous
}

function isReadyProgram(route: ProgramRoute | null): route is ReadyProgramRoute {
  return route?.result.kind === 'ready'
}

function readyProgramRoute(
  program: ProgramView,
  target: ProgramRoute['target'],
): ReadyProgramRoute {
  const { title, metrics, changeNumber } = program
  return {
    course: { title, metrics },
    result: { kind: 'ready', program },
    pending: false,
    acceptedChangeNumber: changeNumber,
    target,
  }
}

function admitsPlace(program: ProgramRoute, material: ReadyStep): boolean {
  // The addressed material proves its own lesson when no companion outline could be read.
  if (!isReadyProgram(program)) return material.view.lesson !== null
  const { target } = program
  return (
    target?.stepId === material.address.stepId &&
    !target.removed &&
    !program.result.program.awaitingDiagnostic
  )
}

function confirmsPlacement(program: ProgramView, view: ReadyStep['view']): boolean {
  if (program.awaitingDiagnostic) return false
  const target = locateStep(program, view.stepId)
  if (!target) return false
  const { lesson } = view
  return target.lesson.lessonId === lesson?.lessonId && target.moduleId === lesson.moduleId
}

function programPlacement(
  program: ProgramView,
  target: ProgramRoute['target'],
  step: StepReadState | null,
): { target: ProgramRoute['target']; removed: boolean } {
  const stepId = target?.stepId ?? step?.address.stepId
  if (stepId === undefined) return { target: null, removed: false }
  const current = locateStep(program, stepId)
  if (current) return { target: current, removed: false }
  return { target: target ? { ...target, removed: true } : null, removed: true }
}

/**
 * Module facts still need a program read; the acknowledgement owns only two projections.
 * @param route - Ready course program at dispatch.
 * @param value - Scoped confirmed lesson and metrics.
 * @returns The same route with only the supplied projections replaced.
 */
function studyProgram(route: ReadyProgramRoute, value: StudiedResult): ReadyProgramRoute {
  const { lesson, metrics } = value
  const { program } = route.result
  const { target } = route
  const modules = program.modules.map((module) => {
    if (!module.lessons.some((entry) => entry.lessonId === lesson.lessonId)) return module
    return {
      ...module,
      lessons: module.lessons.map((entry) => (entry.lessonId === lesson.lessonId ? lesson : entry)),
    }
  })
  return {
    ...route,
    course: { ...route.course, metrics },
    result: { kind: 'ready', program: { ...program, metrics, modules } },
    target: target?.lesson.lessonId === lesson.lessonId ? { ...target, lesson } : target,
  }
}

function locateStep(program: ProgramView, stepId: string): ProgramRoute['target'] {
  for (const module of program.modules) {
    const lesson = module.lessons.find((entry) =>
      entry.steps.some((step) => step.stepId === stepId),
    )
    if (lesson) return { moduleId: module.moduleId, lesson, stepId }
  }
  return null
}

function locateLessonStart(
  program: ProgramView,
  moduleId: string,
  lessonId: string,
): ProgramRoute['target'] {
  const module = program.modules.find((entry) => entry.moduleId === moduleId)
  if (module?.readiness !== 'prepared') return null
  const lesson = module.lessons.find((entry) => entry.lessonId === lessonId)
  const first = lesson?.steps[0]
  return lesson && first ? { moduleId, lesson, stepId: first.stepId } : null
}

function publishedSuccessor(program: ProgramView, stepId: string) {
  // The program already supplies publication order. Only resolve adjacency and the target's lesson.
  const targets = program.modules
    .filter(({ readiness }) => readiness === 'prepared')
    .flatMap(({ moduleId, lessons }) =>
      lessons.flatMap((lesson) =>
        lesson.steps.map((step) => ({ moduleId, lesson, stepId: step.stepId })),
      ),
    )
  const index = targets.findIndex((target) => target.stepId === stepId)
  return index < 0 ? undefined : (targets[index + 1] ?? null)
}

/** Window-local selection and read lifetime, shared by every mounted copy. */
export class LibraryWindow {
  readonly #listeners = new Set<() => void>()
  readonly #visibleCopies = new Map<object, boolean>()
  readonly #listDelay = new ReadDelay()
  readonly #aboutDelay = new ReadDelay()
  readonly #programDelay = new ReadDelay()
  readonly #stepDelay = new ReadDelay()
  #snapshot: Snapshot = {
    selection: {
      view: learningView,
      search: '',
      searchDraft: null,
      offset: 0,
      about: null,
      courseId: null,
    },
    program: null,
    step: null,
    programAnnouncement: undefined,
    stepAnnouncement: undefined,
    stepRetrying: false,
    studyBusy: false,
    outline: { beside: true, overlay: false },
    result: { kind: 'loading' },
    effectiveQuery: '',
    readIntent: { kind: 'initial' },
    loadingCopy: undefined,
    materialLoadingCopy: undefined,
    listAnnouncement: undefined,
    listPending: false,
    libraryEmpty: false,
    rowItems: [],
    recentItems: undefined,
    returnedAbout: null,
    courseView: null,
    aboutPending: false,
    aboutAnnouncement: undefined,
    aboutError: null,
    goneNotice: null,
  }
  #watchState: 'closed' | 'waiting' | 'opened' = 'closed'
  #pageVisible: boolean
  #dirty = true
  #contentsDirty = false
  #libraryProjectionDirty = false
  #revision = 0
  #pending: PendingRead | undefined
  #searchTimer: ReturnType<typeof setTimeout> | undefined
  #possibleCarrierFailure = false
  #recentDirty = true
  #recentRead: AbortController | undefined
  #aboutDirty = false
  #aboutRead: CarrierRead | undefined
  #aboutCarrier: 'possible' | 'interrupted' | null = null
  #programRead: CarrierRead | undefined
  #resumeRead: ResumeRead | undefined
  #resumeRetry: ResumeIntent | undefined
  #programRecovery: CarrierRecovery
  #programIntent: ProgramIntent | undefined
  #studyProgramDirty = false
  #stepDirty: false | { progressAttempt: StudyAttempt | undefined } = false
  #draftRefresh: DraftRefresh | undefined
  #readingDraft: ScopedDraftRead | undefined
  #stepArrival: StepArrival | undefined
  readonly #studyAttempts = new Map<string, StudyAttempt>()
  #previousStepTarget: ProgramRoute['target'] = null
  #placeIntent: Extract<StepReadState, { kind: 'loading' }> | undefined
  #placeOpening: { address: StepAddress; shown: boolean } | undefined
  #pendingPlace: StepAddress | undefined
  readonly #placeLifetime = new AbortController()
  #placeWriting = false
  readonly #preferencesLifetime = new AbortController()
  #preferencesInitial = true
  #supersededInitialCourse: string | null | undefined
  #preferencesDirty = true
  #preferencesReading = false
  #mayRestoreCourse = true
  #courseToSave: string | undefined
  #outlineSaving = false
  #preferenceWriteTail = Promise.resolve(true)
  readonly #preferenceWrites = { lastCourseId: 0, outlineVisible: 0 }
  readonly #failedPreferenceWrites = new Set<keyof SavePanelPreferencesRequest>()

  /**
   * @param remotes - Scoped owner-panel reads and acknowledged writes for this window.
   * @param remotes.listCourses - Current library and recent-card queries.
   * @param remotes.getCourse - About details for one course.
   * @param remotes.getProgram - Current program and reading outline.
   * @param remotes.getResumeTarget - Published target for Continue.
   * @param remotes.getStep - Addressed material read.
   * @param remotes.markStudied - Explicit confirmed theory mark.
   * @param remotes.saveLastPlace - Persist an acknowledged visible opening.
   * @param remotes.saveDraft - Save the addressed fixture input without coupling it to a copy.
   * @param remotes.submitAnswer Submit the opened choice through the native writer.
   * @param remotes.resolveSubmission Read the same submission without another attempt.
   * @param remotes.resetDraft Reset choice at its confirmed revision.
   * @param remotes.getPanelPreferences - Read the profile defaults or confirmed choice.
   * @param remotes.savePanelPreferences - Send only the explicitly changed field.
   * @param page - The containing document whose visibility bounds display acknowledgement.
   */
  constructor(
    {
      listCourses,
      getCourse,
      getProgram,
      getResumeTarget,
      getStep,
      markStudied,
      saveLastPlace,
      saveDraft,
      submitAnswer,
      resolveSubmission,
      resetDraft,
      getPanelPreferences,
      savePanelPreferences: savePreferences,
    }: Pick<LibraryRemote, 'listCourses' | 'getCourse'> &
      Partial<
        ProgramRemote &
          ResumeRemote &
          StepRemote &
          StudyRemote &
          PlaceRemote &
          PreferencesRemote &
          DraftRemote &
          ChoiceRemote
      >,
    page: Document,
  ) {
    this.#read = listCourses
    this.#readCourse = getCourse
    this.#getProgram = getProgram
    this.#resumeRemote =
      getProgram && getResumeTarget && getStep
        ? { getProgram, getResumeTarget, getStep }
        : undefined
    this.#stepRead = getStep === undefined ? undefined : new StepRead(getStep)
    this.#getStep = getStep
    this.readPreviousCondition =
      getStep &&
      (async (request, signal) => {
        const result = await loadStep(getStep, request, signal)
        if (result.kind === 'ready') return result.view
      })
    this.#markStudied = markStudied
    this.#saveLastPlace = saveLastPlace
    this.#getPanelPreferences = getPanelPreferences
    this.#savePanelPreferences = savePreferences
    this.#drafts = saveDraft
      ? new DraftAutosave(
          saveDraft,
          () => this.#watchState === 'opened',
          this.#onDraftChanged,
          this.#onDraftRefusal,
          this.#refreshChoice,
        )
      : undefined
    this.#document = page
    this.#choiceSubmissions = this.#composeChoice({ submitAnswer, resolveSubmission, resetDraft })
    this.#pageVisible = !page.hidden
    page.addEventListener('visibilitychange', this.#updatePageVisibility)
    page.defaultView?.addEventListener('pagehide', this.flushDraft)
  }

  readonly #read: LibraryRemote['listCourses']
  readonly #readCourse: LibraryRemote['getCourse']
  readonly #getProgram: ProgramRemote['getProgram'] | undefined
  readonly #resumeRemote: ResumeRemoteSet | undefined
  readonly #stepRead: StepRead | undefined
  readonly #getStep: StepRemote['getStep'] | undefined
  readonly readPreviousCondition:
    | ((
        request: StepAddress & { stepVersion: number },
        signal: AbortSignal,
      ) => Promise<StepView | undefined>)
    | undefined
  readonly #markStudied: StudyRemote['markStudied'] | undefined
  readonly #saveLastPlace: PlaceRemote['saveLastPlace'] | undefined
  readonly #getPanelPreferences: PreferencesRemote['getPanelPreferences'] | undefined
  readonly #savePanelPreferences: PreferencesRemote['savePanelPreferences'] | undefined
  readonly #document: Document
  readonly #drafts: DraftAutosave | undefined
  readonly #choiceSubmissions: ChoiceSubmissions | undefined

  #composeChoice({
    submitAnswer,
    resolveSubmission,
    resetDraft,
  }: { [K in keyof ChoiceRemote]: ChoiceRemote[K] | undefined }) {
    const drafts = this.#drafts
    if (!drafts || !submitAnswer || !resolveSubmission || !resetDraft) return
    return new ChoiceSubmissions({
      remote: { submitAnswer, resolveSubmission, resetDraft },
      browser: this.#document.defaultView,
      drafts,
      notify: this.#onDraftChanged,
      refresh: this.#refreshChoice,
    })
  }

  readonly flushDraft = (): void => this.#drafts?.flush()

  readonly getSnapshot = (): Snapshot => this.#snapshot

  get hasProgram(): boolean {
    return this.#getProgram !== undefined
  }

  get hasContinue(): boolean {
    return this.#resumeRemote !== undefined
  }

  readonly subscribe = (listener: () => void): (() => void) => {
    this.#listeners.add(listener)
    return () => {
      this.#listeners.delete(listener)
    }
  }

  /**
   * @param copy - The identity of a currently visible tab copy.
   * @returns A cleanup for this copy only.
   */
  attachCopy(copy: object): () => void {
    this.#visibleCopies.set(copy, false)
    this.#updateLoadingCopy()
    this.#readIfVisible()
    return () => {
      this.#visibleCopies.delete(copy)
      this.#updateLoadingCopy()
    }
  }

  /**
   * Update material eligibility independently of the copy's lifetime.
   * @param copy - The currently attached panel copy.
   * @param visible - The measured lesson layout exposes the material region.
   */
  setCopyMaterialVisible(copy: object, visible: boolean): void {
    if (!this.#visibleCopies.has(copy)) return
    this.#visibleCopies.set(copy, visible)
    this.#updateLoadingCopy()
    this.#readDraftIfVisible()
  }

  /**
   * @param copy - The visible copy committing material, not a read callback.
   * @param step - The exact material this copy rendered; settlement may have superseded it.
   */
  acknowledgeStepDisplay(copy: object | null, step: StepReadState | null): void {
    const { materialLoadingCopy } = this.#snapshot
    const opening = this.#placeOpening
    if (!copy || copy !== materialLoadingCopy || !opening || opening.shown) return
    if (step !== this.#snapshot.step || !this.#currentPlace(opening.address)) return
    const send = this.#saveLastPlace
    if (!send) return
    opening.shown = true
    this.#pendingPlace = opening.address
    if (!this.#placeWriting) void this.#flushPlaces(send)
  }

  #currentPlace(address: StepAddress): ReadyStep | undefined {
    if (this.#placeOpening?.address !== address) return
    const { step, program } = this.#snapshot
    const material = currentPlaceMaterial(step)
    if (material?.address !== address || !program) return
    if (admitsPlace(program, material)) return material
  }

  /**
   * Taking the latest shown address consumes one opening, not every intermediate selection.
   * @param send - The current window's scoped native writer.
   */
  async #flushPlaces(send: PlaceRemote['saveLastPlace']): Promise<void> {
    this.#placeWriting = true
    const { signal } = this.#placeLifetime
    while (this.#pendingPlace && !signal.aborted) {
      const address = this.#pendingPlace
      this.#pendingPlace = undefined
      let outcome = await savePlace(send, address, signal)
      if (outcome?.kind === 'write-failed' && this.#mayRetryPlace(address)) {
        outcome = await savePlace(send, address, signal)
      }
      if (outcome?.kind === 'saved') {
        // A return read may have captured the old place while the write was still pending.
        this.#libraryProjectionDirty = true
        if (this.#queueLibraryProjection()) this.#readIfVisible()
      } else {
        const step = this.#currentPlace(address)
        if (step) this.#recoverPlace(step, outcome)
      }
    }
    this.#placeWriting = false
  }

  #mayRetryPlace(address: StepAddress): boolean {
    if (this.#pendingPlace) return false
    return (
      this.#snapshot.materialLoadingCopy !== undefined && this.#currentPlace(address) !== undefined
    )
  }

  #recoverPlace(step: ReadyStep, refusal: Awaited<ReturnType<typeof savePlace>>): void {
    const { courseId } = step.address
    if (refusal?.kind === 'gone') this.#refreshProgram(courseId)
    if (refusal?.kind !== 'failed') return
    switch (refusal.reason) {
      case 'record-newer':
        // The place can be newer even when the displayed material can still be read.
        this.#publish({ step: settleStep(step, refusal) })
        break
      case 'diagnostic-required':
        this.#invalidateStep()
        break
      case 'not-prepared':
        this.#publish({ programNotice: 'not-prepared' })
        this.#refreshProgram(courseId)
        break
      case 'removed':
        this.#refreshProgram(courseId)
        break
    }
  }

  /** @param view - Library view intent. */
  setView(view: LibraryView): void {
    this.#mayRestoreCourse = false
    if (view === this.#snapshot.selection.view) return
    this.#cancelQueuedSearch()
    this.#select({ view, offset: 0, searchDraft: null }, 'view')
  }

  /**
   * Fence a superseded read now, but wait to submit the new query.
   * @param search - Literal title text being edited.
   */
  queueSearch(search: string): void {
    this.#mayRestoreCourse = false
    const selection = { ...this.#snapshot.selection, searchDraft: search }
    const differentQuery = hasDifferentSearchDraft(selection)
    if (differentQuery && this.#pending) {
      this.#cancelRead()
      // Reverting the draft still needs the submitted read if it had not settled.
      this.#dirty = true
    }
    this.#cancelQueuedSearch()
    this.#searchTimer = setTimeout(() => {
      this.setSearch(search)
    }, TITLE_SEARCH_PAUSE_MS)
    this.#publish({ selection })
    if (!differentQuery) this.#readIfVisible()
  }

  /** @param search - Submitted title query. */
  setSearch(search: string): void {
    this.#mayRestoreCourse = false
    this.#cancelQueuedSearch()
    const { selection } = this.#snapshot
    if (search !== selection.search) this.#select({ search, searchDraft: null }, 'search')
    else if (selection.searchDraft !== null) {
      this.#publish({ selection: { ...selection, searchDraft: null } })
      this.#readIfVisible()
    }
  }

  #cancelQueuedSearch(): void {
    clearTimeout(this.#searchTimer)
    this.#searchTimer = undefined
  }

  /**
   * The visible pager belongs to the confirmed list, not to an edit or an unsettled search.
   * @param offset - Requested page offset.
   */
  setOffset(offset: number): void {
    this.#mayRestoreCourse = false
    const confirmed = confirmedList(this.#snapshot)
    if (!confirmed) {
      this.#select({ offset }, 'page')
      return
    }
    this.#cancelQueuedSearch()
    this.#select({ offset, search: confirmed.search, searchDraft: null }, 'page')
  }

  /**
   * @param item - The course represented by the entry control.
   * @returns Whether the entry still belongs to the available rows or cards.
   */
  openAbout(item: CourseItem): boolean {
    const { rowItems, recentItems } = this.#snapshot
    if (!rowItems.includes(item) && !recentItems?.includes(item)) return false
    this.#selectAbout({ header: item, row: item })
    return true
  }

  /** @param header - A known course header when there is no originating row or card. */
  openCourseAbout(header: CourseHeader): void {
    this.#selectAbout({ header, row: null })
  }

  /**
   * Bind the return location and route together, without showing stale rows after a withdrawal.
   * @param about - Accepted entry, with a row only for explicit library navigation.
   */
  #selectAbout(about: AboutEntry): void {
    const { selection } = this.#snapshot
    const { courseId } = about.header
    if (selection.about?.header.courseId === courseId) {
      this.#publish({ selection: { ...selection, about }, returnedAbout: null })
      return
    }
    this.#mayRestoreCourse = false
    this.#courseToSave = courseId
    this.#cancelQueuedSearch()
    this.#cancelAbout()
    this.#cancelProgramRead()
    const origin = about.row === null ? undefined : this.#restoreRetainedList()
    this.#publish({
      ...origin,
      selection: { ...(origin?.selection ?? selection), searchDraft: null, about, courseId: null },
      program: null,
      step: null,
      programNotice: undefined,
      outline: { ...this.#snapshot.outline, overlay: false },
      returnedAbout: null,
      courseView: null,
      aboutPending: true,
      aboutError: null,
      goneNotice: null,
    })
    this.#invalidateAbout()
    if (this.#dirty && (origin || hasDifferentSearchDraft(selection))) this.#readIfVisible()
  }

  #restoreRetainedList():
    Pick<Snapshot, 'selection' | 'effectiveQuery' | 'readIntent' | 'result'> | undefined {
    const { result, selection } = this.#snapshot
    if (result.kind !== 'loading' || !result.previous) return

    // A newer row activation supersedes navigation away from the displayed page. Keep the
    // filtered rowItems (including any removals) and still honor outstanding watch invalidations.
    const { page, effectiveQuery, search, readIntent } = result.previous
    this.#cancelRead()
    this.#dirty = this.#contentsDirty
    return {
      selection: { ...selection, search, offset: page.offset },
      effectiveQuery,
      readIntent,
      result: { kind: 'ready', page },
    }
  }

  #invalidateAbout(): void {
    this.#aboutDirty = true
    this.#readAboutIfVisible()
  }

  #readAboutIfVisible(): void {
    const { loadingCopy, selection } = this.#snapshot
    if (!selection.about || loadingCopy === undefined || !this.#aboutDirty || this.#aboutRead)
      return
    if (this.#aboutCarrier === 'interrupted' && this.#watchState !== 'opened') return
    const { courseId } = selection.about.header
    const pending = { abort: new AbortController(), interrupted: this.#watchState === 'waiting' }
    this.#aboutRead = pending
    this.#aboutDirty = false
    this.#aboutCarrier = null
    this.#aboutDelay.start(this.#publishElapsedDelay)
    this.#publish({ aboutPending: true })
    void this.#loadAbout(courseId, pending)
  }

  /**
   * A unary reply can race both route changes and watch notices. Match the attempt before touching
   * window state, and close a withdrawn selection before starting the broader list refresh.
   * @param courseId - Selection addressed at dispatch, not a later panel selection.
   * @param pending - Attempt identity and its stream-interruption evidence.
   */
  async #loadAbout(courseId: string, pending: CarrierRead): Promise<void> {
    const result = await loadCourse(this.#readCourse, { courseId }, pending.abort.signal)
    if (this.#aboutRead !== pending) return
    this.#aboutDelay.cancel()
    this.#aboutRead = undefined
    // Withdrawal of the still-selected course is authoritative even after an invalidation.
    if (result.kind === 'gone') {
      this.#forgetRemovedCourse(courseId, result.reason)
      this.#invalidateContents()
      return
    }
    if (result.kind === 'carrier-possible' && pending.interrupted) {
      this.#interruptAbout()
      this.#readAboutIfVisible()
      return
    }
    // A confirmed change arrived after dispatch and may not be in this response.
    if (this.#aboutDirty) {
      this.#readAboutIfVisible()
      return
    }
    if (result.kind === 'carrier-possible') {
      this.#aboutCarrier = 'possible'
      this.#publish({ aboutPending: false, aboutError: 'unavailable' })
    } else if (result.kind === 'ready') {
      this.#acceptAboutView(courseId, result.course)
    } else this.#publish({ aboutPending: false, aboutError: result.reason })
  }

  #acceptAboutView(courseId: string, course: CourseView): void {
    const { courseView } = this.#snapshot
    if (course.courseId !== courseId) {
      this.#publish({ aboutPending: false, aboutError: 'unavailable' })
    } else if (courseView && course.changeNumber < courseView.changeNumber) {
      this.#publish({ aboutPending: false })
    } else {
      this.#publish({ aboutPending: false, aboutError: null, courseView: course })
      this.#saveCourseChoice(courseId)
    }
  }

  #cancelAbout(): void {
    this.#aboutDelay.cancel()
    this.#aboutRead?.abort.abort()
    this.#aboutRead = undefined
    this.#aboutDirty = false
    this.#aboutCarrier = null
  }

  returnToLibrary(): void {
    const { selection } = this.#snapshot
    if (!selection.about) return
    this.#courseToSave = undefined
    this.#cancelAbout()
    this.#publish({
      selection: { ...selection, about: null },
      returnedAbout: selection.about.row,
      courseView: null,
      aboutPending: false,
      aboutError: null,
    })
    this.#readIfVisible()
  }

  retryAbout(): void {
    const { selection, aboutError } = this.#snapshot
    if (!selection.about || aboutError !== 'retryable' || this.#aboutRead) return
    this.#invalidateAbout()
  }

  /** @param courseId - Selected course, independently of the active conversation. */
  setCourse(courseId: string | null): void {
    this.#mayRestoreCourse = false
    this.#courseToSave = undefined
    if (this.#snapshot.selection.courseId === courseId) return
    this.#cancelProgramRead()
    this.#publish({
      program: null,
      step: null,
      programNotice: undefined,
      outline: { ...this.#snapshot.outline, overlay: false },
      selection: { ...this.#snapshot.selection, courseId },
    })
  }

  /** @param course - Known title and any summary facts of the selected course. */
  openProgram(course: CourseSummary): void {
    this.#mayRestoreCourse = false
    this.#selectCourseChoice(course.courseId)
    this.#openCourseRoute(course)
  }

  /**
   * @param item - The still-present row, card, or summary providing confirmed eligibility.
   * @param onArrival - Update focus in the initiating copy only, before committing a new heading.
   * @returns Whether this entry still owns a usable Continue action.
   */
  continueCourse(item: CourseItem | CourseView, onArrival: ResumeArrival): boolean {
    const remote = this.#resumeRemote
    if (!remote || !item.canContinue) return false
    const { selection, rowItems, recentItems, courseView } = this.#snapshot
    if (selection.about) {
      if (item !== (courseView ?? selection.about.row)) return false
    } else {
      const current = (entry: CourseItem) => entry === item
      if (!rowItems.some(current) && !recentItems?.some(current)) return false
    }
    this.#mayRestoreCourse = false
    this.#selectCourseChoice(item.courseId)
    onArrival('program')
    this.#openCourseRoute(item, { remote, onArrival })
    return true
  }

  /**
   * Share the ordinary program arrival and reserve its one wait for an optional target lookup.
   * @param course - Header and metrics already known in the selected entry.
   * @param resume - The initiating copy's Continue intent, if resuming.
   */
  #openCourseRoute(course: CourseSummary, resume?: ResumeIntent): void {
    const { courseId, title, metrics } = course
    const { selection } = this.#snapshot
    const fromList = resume !== undefined && !selection.about
    if (fromList) this.#cancelQueuedSearch()
    const restored = fromList ? this.#restoreRetainedList() : undefined
    this.#startProgram(
      courseId,
      {
        ...restored,
        selection: { ...(restored?.selection ?? selection), about: null, courseId },
        returnedAbout: null,
        courseView: null,
        aboutPending: false,
        aboutError: null,
        goneNotice: null,
        outline: { ...this.#snapshot.outline, overlay: false },
        program: {
          course: { title, metrics },
          result: { kind: 'loading' },
          target: null,
          pending: true,
        },
        programNotice: undefined,
        step: null,
      },
      resume,
    )
  }

  returnToLearning(): void {
    // Last-place writes have no stream event. Refresh the retained list and cards on return.
    this.#flagContents()
    this.setCourse(null)
    this.setView(learningView)
    this.#readIfVisible()
  }

  retryProgram(): void {
    const { program, selection } = this.#snapshot
    if (!program || program.pending) return
    if (program.result.kind === 'retryable' || program.refreshFailure?.kind === 'retryable') {
      this.#refreshProgram(selection.courseId)
    }
  }

  /**
   * @param moduleId - Stable module identity.
   * @param lessonId - Stable lesson identity; never a displayed ordinal.
   * @param onOutcome - Only the initiating copy handles focus or a diagnostic refusal.
   */
  selectLesson(
    moduleId: string,
    lessonId: string,
    onOutcome?: (outcome: 'selected' | 'diagnostic-required') => void,
  ): void {
    const route = this.#snapshot.program
    if (!isReadyProgram(route)) return
    let verify = false
    if (route.refreshFailure !== undefined) {
      const desired = locateLessonStart(route.result.program, moduleId, lessonId)
      verify = desired?.stepId !== route.target?.stepId
    }
    this.#navigateProgram(route, verify, (current) => {
      const { program } = current.result
      const target = locateLessonStart(program, moduleId, lessonId)
      if (!target) {
        this.#reportUnavailableTarget(!verify)
        return
      }
      if (program.awaitingDiagnostic) {
        onOutcome?.('diagnostic-required')
        return
      }
      onOutcome?.('selected')
      this.#showStep(target.stepId, current.target, {
        program: { ...current, target },
        outline: { ...this.#snapshot.outline, overlay: false },
        programNotice: undefined,
      })
    })
  }

  /** @param stepId - A marker of the lesson held in the current reading frame. */
  selectStep(stepId: string): void {
    const route = this.#snapshot.program
    if (!isReadyProgram(route) || route.target === null) return
    const verify = route.refreshFailure !== undefined && stepId !== route.target.stepId
    this.#navigateProgram(route, verify, (current) => {
      const target = locateStep(current.result.program, stepId)
      if (target?.lesson.lessonId !== current.target?.lesson.lessonId) {
        this.#reportUnavailableTarget(!verify)
        return
      }
      this.#showStep(stepId, current.target, {
        program: { ...current, target },
        programNotice: undefined,
      })
    })
  }

  #showStep(stepId: string, priorTarget: ProgramRoute['target'], patch: Partial<Snapshot>): void {
    const { selection, step } = this.#snapshot
    const { courseId } = selection
    if (this.#stepRead === undefined || courseId === null || step?.address.stepId === stepId) {
      this.#publish(patch)
      return
    }
    const previous = retainedStep(step)
    if (previous && previous.address.stepId === step?.address.stepId) {
      this.#previousStepTarget = priorTarget
    }
    const loading = { kind: 'loading', address: { courseId, stepId }, previous } as const
    this.#restartStep(loading, 'opening', patch)
  }

  replaceStep(): void {
    const { step } = this.#snapshot
    if (step?.kind !== 'ready' || (step.notice !== 'version' && step.notice !== 'presentation'))
      return
    this.#restartStep({ kind: 'loading', address: { ...step.address }, previous: step }, 'opening')
  }

  #studyPresentation({ step, program }: Snapshot): Pick<Snapshot, 'studyBusy' | 'study'> {
    if (step === null) return { studyBusy: false, study: undefined }
    const attempt = this.#studyAttempts.get(studyKey(step.address))
    const studyBusy = attempt?.phase === 'saving' || attempt?.phase === 'checking'
    if (step.kind !== 'ready' || step.notice === 'removed') return { studyBusy, study: undefined }
    // Eligibility may change while a scoped operation is still saving or checking.
    const canOffer = this.#canOfferStudy(step, program?.target)
    return { studyBusy, study: studyDisplay(attempt, step.view.studied, canOffer) }
  }

  #canOfferStudy(step: ReadyStep, target: ProgramRoute['target'] | undefined): boolean {
    if (!this.#markStudied || step.notice !== undefined || !step.view.isCurrentVersion) return false
    return isTextTarget(target, step.address)
  }

  /**
   * @param shown - The still-current material whose explicit control was pressed.
   * @param origin - Its invoking control, captured before the asynchronous status dialog.
   */
  async markStep(shown: StepReadState | null, origin: HTMLButtonElement): Promise<void> {
    const send = this.#markStudied
    const read = this.#getStep
    const { step, program, study } = this.#snapshot
    if (
      !send ||
      !read ||
      step !== shown ||
      shown?.kind !== 'ready' ||
      !isReadyProgram(program) ||
      (study !== 'idle' && study !== 'write-failed')
    )
      return
    const { address, view } = shown
    const key = studyKey(address)
    const attempt: StudyAttempt = {
      shown,
      read,
      origin,
      abort: new AbortController(),
      phase: 'saving',
      dialog: false,
    }
    this.#studyAttempts.set(key, attempt)
    this.#publish({})
    const reply = await saveStudied(
      send,
      { ...address, stepVersion: view.stepVersion },
      attempt.abort.signal,
    )
    if (this.#studyAttempts.get(key) !== attempt) return
    await this.#finishStudy(attempt, reply, program.result.program)
  }

  async #finishStudy(
    attempt: StudyAttempt,
    result: Awaited<ReturnType<typeof saveStudied>>,
    program: ProgramView,
  ): Promise<void> {
    if (result.kind === 'saved') {
      // Neither a plain read nor the progress stream identifies this reply's commit. When
      // absence arrived first, only a read sent after the reply can settle their ordering.
      if (attempt.observedAbsence) await this.#checkStudy(attempt)
      else this.#acceptStudy(attempt, result.value, program)
    } else if (result.kind === 'unknown') await this.#checkStudy(attempt)
    else this.#refuseStudy(attempt, result)
  }

  /**
   * @param attempt - The original action, whose refusal only affects that still-open material.
   * @param reply - A known refusal and the applicable recovery, never a repeated write.
   */
  #refuseStudy(
    attempt: StudyAttempt,
    reply: Exclude<Awaited<ReturnType<typeof saveStudied>>, { kind: 'saved' | 'unknown' }>,
  ): void {
    const { address } = attempt.shown
    const key = studyKey(address)
    const step = this.#selectedStudyStep(key)
    // An edition notice retains the old body; only a version refusal should replace it.
    if (
      !step ||
      !isUnmarkedEdition(step, attempt.shown) ||
      !canApplyStudyRefusal(step, reply.kind === 'version')
    ) {
      this.#studyAttempts.delete(key)
      this.#publish({})
      return
    }
    if (reply.kind === 'write-failed') {
      attempt.phase = 'write-failed'
      this.#publish({})
      return
    }
    this.#studyAttempts.delete(key)
    if (reply.kind === 'gone') {
      this.#forgetRemovedCourse(address.courseId, reply.reason)
      this.#invalidateContents()
    } else if (reply.kind === 'version') {
      this.#restartStep({ kind: 'loading', address, previous: step }, 'refresh')
    } else if (reply.reason === 'removed') {
      this.#acceptMissingStep(step, settleStep(step, reply))
    } else {
      this.#publish({
        step: reply.reason === 'record-newer' ? settleStep(step, reply) : { ...reply, address },
      })
    }
  }

  dismissStudyFailure(): void {
    const { step } = this.#snapshot
    if (!step || this.#snapshot.study !== 'write-failed') return
    this.#studyAttempts.delete(studyKey(step.address))
    this.#publish({})
  }

  dismissStudyStatus(): HTMLButtonElement | undefined {
    const { step } = this.#snapshot
    if (!step) return
    const attempt = this.#studyAttempts.get(studyKey(step.address))
    if (!attempt?.dialog) return
    attempt.dialog = false
    this.#publish({})
    return attempt.origin
  }

  recheckStudy(): void {
    const { step } = this.#snapshot
    if (!step) return
    const attempt = this.#studyAttempts.get(studyKey(step.address))
    if (attempt?.phase === 'unknown' && attempt.dialog) void this.#checkStudy(attempt)
  }

  /**
   * Never pin the former edition when checking a durable step identity. A failure to read is not
   * evidence of absence; a later accepted ordinary read can resolve the same uncertainty.
   * @param attempt - The original scoped intent, even if another step is shown now.
   */
  async #checkStudy(attempt: StudyAttempt): Promise<void> {
    const automatic = attempt.phase === 'saving'
    const { address } = attempt.shown
    const key = studyKey(address)
    const before = this.#snapshot.step
    attempt.phase = 'checking'
    this.#publish({})
    const result = await loadStep(attempt.read, address, attempt.abort.signal)
    if (this.#studyAttempts.get(key) !== attempt || attempt.abort.signal.aborted) return
    const current = this.#selectedStudyStep(key)
    const accepted =
      result.kind === 'ready' && acceptsStepEdition(current, result.view) ? result.view : undefined
    if (!accepted && !current?.view.studied) {
      attempt.phase = 'unknown'
      if (automatic) attempt.dialog = true
      this.#publish({})
      return
    }
    this.#acceptStudyCheck(attempt, accepted, current, before)
  }

  #selectedStudyStep(key: string): ReadyStep | undefined {
    const { step } = this.#snapshot
    if (step?.kind === 'ready' && studyKey(step.address) === key) return step
  }

  /**
   * Reconcile a check without replacing an intervening ordinary read's material or mark.
   * @param attempt - The old action that this read checks.
   * @param view - Non-regressing scoped readback, if one is available.
   * @param current - Matching step, if it is still shown.
   * @param before - Material snapshot at check dispatch.
   */
  #acceptStudyCheck(
    attempt: StudyAttempt,
    view: ReadyStep['view'] | undefined,
    current: ReadyStep | undefined,
    before: StepReadState | null,
  ): void {
    const observed = current?.view.studied ?? view?.studied ?? null
    const studied = view && current === before ? view.studied : observed
    this.#finishStudyFeedback(attempt, studied, current)
    this.#applyStudyReadback(current, before, view, studied)
    if (studied) this.#refreshStudySurfaces(attempt.shown.address.courseId)
  }

  #applyStudyReadback(
    current: ReadyStep | undefined,
    before: StepReadState | null,
    view: ReadyStep['view'] | undefined,
    studied: ReadyStep['view']['studied'],
  ): void {
    if (view && current && current === before) {
      // The admitted readback already projects its own mark and completion.
      const step = settleStep(current, { kind: 'ready', view })
      // Reconciliation can retain the displayed edition but must also keep its new notice.
      this.#publishStudyMark(retainedStep(step), studied, { step })
    } else this.#publishStudyMark(current, studied)
  }

  #finishStudyFeedback(
    attempt: StudyAttempt,
    studied: ReadyStep['view']['studied'],
    current: ReadyStep | undefined,
  ): void {
    const { address } = attempt.shown
    if (studied) attempt.confirmed = studied
    if (studied && current?.address === address) {
      attempt.phase = 'saved'
      attempt.dialog = false
    } else this.#studyAttempts.delete(studyKey(address))
  }

  #publishStudyMark(
    step: ReadyStep | undefined,
    studied: ReadyStep['view']['studied'],
    patch: Partial<Snapshot> = {},
  ): void {
    let updated = patch
    if (step?.view.kind === 'text' && step.notice !== 'removed') {
      const { view } = step
      if (studied && !view.studied)
        updated = { ...patch, step: { ...step, view: { ...view, studied, completed: true } } }
      if (!studied && view.studied)
        updated = { ...patch, step: { ...step, view: { ...view, studied, completed: false } } }
    }
    this.#publish(updated)
  }

  /**
   * Accept the mark for its stable step, and replace only still-relevant lesson and metric facts.
   * @param attempt - The writing intent and the edition originally shown.
   * @param value - Confirmed native mark and resulting projections.
   * @param before - Program read accepted at dispatch; an intervening read takes precedence.
   */
  #acceptStudy(attempt: StudyAttempt, value: StudiedResult, before: ProgramView): void {
    const { address } = attempt.shown
    const current = this.#selectedStudyStep(studyKey(address))
    const { program } = this.#snapshot
    this.#finishStudyFeedback(attempt, value.studied, current)
    let updated = program
    // The returned lesson can have moved; only a whole program read may update that placement.
    if (isReadyProgram(program) && program.result.program === before) {
      const previous = locateStep(before, address.stepId)
      if (previous && sameLessonSteps(previous.lesson, value.lesson))
        updated = studyProgram(program, value)
    }
    this.#publishStudyMark(current, value.studied, { program: updated })
    this.#refreshStudySurfaces(address.courseId)
  }

  /** @param onAccepted - The initiating copy's destination lesson, or null for the program. */
  nextStep(onAccepted?: (lessonId: string | null) => void): void {
    const { step, program, studyBusy } = this.#snapshot
    if (studyBusy) return
    if (step?.kind !== 'ready' || step.notice === 'removed' || !program) return
    this.#navigateProgram(program, true, (current) => {
      const active = this.#snapshot.step
      if (
        active?.kind !== 'ready' ||
        active.address !== step.address ||
        active.notice === 'removed' ||
        this.#snapshot.studyBusy
      )
        return
      this.#followNext(current, active, (target) => {
        onAccepted?.(target?.lesson.lessonId ?? null)
      })
    })
  }

  /**
   * Confirm the successor against the current program rather than following a stale material
   * link. Tell the initiating copy where to focus before publishing the new route.
   * @param route - Program accepted for the navigation attempt.
   * @param step - Shown material, possibly carrying newer navigation than its displayed edition.
   * @param onAccepted - Prepare the initiating copy for the destination; null means the program.
   */
  #followNext(
    route: ReadyProgramRoute,
    step: Extract<StepReadState, { kind: 'ready' }>,
    onAccepted: (target: ProgramRoute['target']) => void,
  ): void {
    const { program } = route.result
    const { stepId } = step.address
    const { next } = step.publishedNavigation ?? step.view
    const expected = next.kind === 'step' ? next.stepId : null
    const target = program.awaitingDiagnostic ? undefined : publishedSuccessor(program, stepId)
    // undefined means there is no accessible current step; null means the end of the order.
    if (target === undefined || (target?.stepId ?? null) !== expected) {
      this.#reportUnavailableTarget(false)
      return
    }
    onAccepted(target)
    if (target === null) {
      this.returnToProgram()
      return
    }
    this.#showStep(target.stepId, route.target, {
      program: { ...route, target },
      programNotice: undefined,
    })
  }

  /**
   * Keep the failed slot until the current program confirms the same step address again.
   * @param onArrival - The initiating copy's focus handoff when no lesson heading exists yet.
   */
  retryStep(onArrival?: StepArrival): void {
    const { step, program, stepRetrying } = this.#snapshot
    if (stepRetrying || step?.kind !== 'failed' || !canRetryStep(step.reason)) return
    if (!isReadyProgram(program)) {
      this.#restartStep({ kind: 'loading', address: step.address }, 'opening', undefined, onArrival)
      return
    }
    // A background read already in flight must not settle or bypass this explicit validation.
    this.#cancelStepAttempt()
    this.#stepDirty = false
    this.#navigateProgram(
      program,
      true,
      (verified) => {
        this.#retryVerifiedStep(verified.result.program, step)
      },
      true,
    )
  }

  /**
   * Retry can establish a new opening only after the current program admits the same address.
   * @param program - A fresh program accepted for this course.
   * @param step - The failed destination of the still-current explicit retry.
   */
  #retryVerifiedStep(program: ProgramView, step: Extract<StepReadState, { kind: 'failed' }>): void {
    // Admission takes precedence over a missing step, as in the material read itself.
    if (program.awaitingDiagnostic) {
      this.#previousStepTarget = null
      this.#publish({
        step: settleStep(step, { kind: 'failed', reason: 'diagnostic-required' }),
        programNotice: undefined,
      })
      return
    }
    if (!locateStep(program, step.address.stepId)) {
      const previous = step.previous
      if (
        previous?.address.courseId === program.courseId &&
        locateStep(program, previous.address.stepId) !== null
      ) {
        this.#acceptMissingStep(step, previous)
      } else this.#reportUnavailableTarget(false)
      return
    }
    this.#restartStep(
      { kind: 'loading', address: step.address, previous: step.previous },
      'opening',
    )
  }

  /** @param shown - Material whose source asked for a fresh read, not a replacement. */
  rereadStep(shown: StepReadState | null): void {
    if (shown?.kind !== 'ready' || this.#snapshot.step !== shown) return
    this.#stepDirty = false
    this.#loadStep(shown)
  }

  returnToProgram(): void {
    const { program, outline, step } = this.#snapshot
    if (!program || (!program.target && !step)) return
    this.#cancelStepRead()
    this.#programIntent = undefined
    this.#publish({
      program: { ...program, target: null },
      step: null,
      programNotice: undefined,
      outline: { ...outline, overlay: false },
    })
  }

  #restartStep(
    loading: Extract<StepReadState, { kind: 'loading' }>,
    intent: 'opening' | 'refresh',
    patch?: Partial<Snapshot>,
    onArrival?: StepArrival,
  ): void {
    this.#stepDirty = false
    this.#stepArrival = onArrival
    this.#placeIntent = intent === 'opening' ? loading : undefined
    this.#loadStep(loading, patch)
  }

  /**
   * Capture draft authority before publishing the pending view; its old editable form then leaves.
   * @param shown - Material or exact addressed opening owned by this read.
   * @param patch - Companion route update for a foreground opening.
   * @param progressAttempt - Optional attempt whose study facts this read can confirm.
   */
  #loadStep(shown: StepReadState, patch?: Partial<Snapshot>, progressAttempt?: StudyAttempt): void {
    const { address } = shown
    const previous = retainedStep(shown)
    const opening =
      this.#placeIntent === shown && (!previous || !sameStepAddress(previous.address, address))
    this.#retireOpeningDraft()
    const draftRead = this.#captureDraftRead(address, opening)
    if (shown.kind === 'loading') {
      this.#placeOpening = undefined
      this.#stepDelay.start(this.#publishElapsedDelay)
      this.#publish({ ...patch, step: shown })
    }
    const dispatch = (adoptDraft: DraftRead) => {
      const study = this.#studyReadContext(address, progressAttempt)
      void this.#stepRead?.load(address, (result) => {
        const readDraft = this.#readingDraft
        this.#readingDraft = undefined
        const minimum = this.#drafts?.minimumVersion(address)
        const admitted = admittedDraftRead(result, minimum)
        if (this.#openingDraftChanged(readDraft, admitted)) {
          dispatch(this.#captureDraftRead(address, opening))
          return
        }
        this.#acceptLoadedStep(shown, admitted, study, adoptDraft, minimum)
        this.#retireOpeningDraft()
        if (readDraft) this.#readDraftIfVisible()
      })
    }
    dispatch(draftRead)
  }

  #draftReadScope(address: StepAddress, opening: boolean): DraftScope | undefined {
    if (opening) return this.#drafts ? address : undefined
    const current = this.#currentDraftStep()
    const matched = current && sameStepAddress(current.address, address)
    if (matched && this.#drafts?.canRefresh()) return current.view
  }

  /**
   * Capture the independent draft and choice observations for this one material read.
   * @param address Stable step, before semantic edition admission.
   * @param opening Whether this starts a foreground opening without a retained slot.
   * @returns A settlement callback from the window's current read only.
   */
  #captureDraftRead(address: StepAddress, opening: boolean): DraftRead {
    const scope = this.#draftReadScope(address, opening)
    const pending = this.#draftRefresh
    const invalidation =
      scope && pending && matchesDraftScope(scope, pending.scope) ? pending : undefined
    // The address stays eligible even when its first invalidation arrives during loading.
    this.#readingDraft = scope ? { scope, invalidation } : undefined
    const read = this.#drafts?.trackRead(address)
    const readChoice = this.#choiceSubmissions?.trackRead(address)
    const adopt: DraftRead = (step, view, removed) => {
      const latest = this.#draftRefresh
      const matching = latest !== undefined && matchesDraftScope(view, latest.scope)
      // A newer event is a barrier for the whole draft slot, not for rendering the step.
      if (matching && latest !== pending) return
      const causal = matching && latest === invalidation
      // Reopening reads durable state anew. Repairs while away need not reach this scope.
      const adopted = read?.(step, view, removed, opening || causal)
      if (causal && adopted) this.#draftRefresh = undefined
      return adopted
    }
    return (step, view, removed) => {
      if (step.kind === 'ready' && (step.view === view || step.notice === 'presentation'))
        readChoice?.(view)
      return adopt(step, view, removed)
    }
  }

  #retireOpeningDraft(): void {
    if (this.#draftRefresh?.scope.stepVersion === undefined) this.#draftRefresh = undefined
  }

  /**
   * Without a displayed slot to retain, keep the same foreground wait until the addressed
   * snapshot is at least as fresh as the last event. A retained edition uses its existing path.
   * @param read - The current material read and the invalidation observed at dispatch.
   * @param result - The candidate reply after address and minimum-version admission.
   * @returns Whether to replace this pre-event snapshot without retiring the foreground wait.
   */
  #openingDraftChanged(read: ScopedDraftRead | undefined, result: StepResult): boolean {
    const pending = this.#draftRefresh
    if (!read || read.scope.stepVersion !== undefined || !pending || read.invalidation === pending)
      return false
    if (result.kind !== 'ready') return false
    const { view } = result
    if (
      view.kind !== 'exercise' ||
      !view.isCurrentVersion ||
      !matchesDraftScope(view, pending.scope)
    )
      return false
    return this.#drafts?.canRefreshOpening(view) === true
  }

  #studyReadContext(address: StepAddress, progressAttempt?: StudyAttempt): StudyReadContext {
    const attempt = this.#studyAttempts.get(studyKey(address))
    const pending = attempt?.confirmed ? undefined : attempt
    const checksUnknown = pending?.phase === 'checking' || pending?.phase === 'unknown'
    // A generic change can precede the write; only matching scoped progress proves ordering.
    const surfacesInvalidated = pending !== undefined && pending === progressAttempt
    return { pending, checksUnknown, surfacesInvalidated }
  }

  #offerPlaceDisplay(shown: StepReadState, step: StepReadState): void {
    // A pending opening can survive a repeated read, but loading alone can be automatic recovery.
    if (this.#placeIntent !== shown) return
    this.#placeIntent = undefined
    if (currentPlaceMaterial(step)?.address !== shown.address) return
    this.#placeOpening = { address: shown.address, shown: false }
  }

  /**
   * Accept only the ordinary read's own address and correlate it with the original study attempt.
   * @param shown - Material or pending route whose read was started.
   * @param result - The current ordinary read outcome, already gated by the read owner.
   * @param study - Causal study and surface invalidation facts captured at dispatch.
   * @param draftRead - Authority to adopt a stored draft only if no local change raced the read.
   * @param minimum - The semantic-version floor from a scoped save refusal, if present.
   */
  #acceptLoadedStep(
    shown: StepReadState,
    result: StepResult,
    study: StudyReadContext,
    draftRead: DraftRead,
    minimum: number | undefined,
  ): void {
    this.#stepDelay.cancel()
    const onArrival = this.#stepArrival
    this.#stepArrival = undefined
    if (result.kind === 'gone') {
      this.#forgetRemovedCourse(shown.address.courseId, result.reason)
      this.#invalidateContents()
      return
    }
    const basis = stepReadBasis(shown, this.#snapshot.step)
    const step = settleStep(basis, result, minimum)
    this.#offerPlaceDisplay(shown, step)
    // A regressing edition cannot settle status or replace a mark learned while it was in flight.
    if (result.kind === 'ready' && step === basis) {
      this.#publish({})
      return
    }
    if (result.kind === 'failed' && result.reason === 'removed')
      this.#acceptMissingStep(shown, step)
    else {
      if (step.kind === 'ready' || step.previous === undefined) this.#previousStepTarget = null
      if (result.kind === 'ready') {
        this.#adoptDraftRead(draftRead, step, result.view, this.#snapshot.program)
        const studied = this.#acceptStudyFromRead(shown, result.view, study)
        onArrival?.(step)
        this.#publishStudyMark(retainedStep(step), studied, { step })
      } else this.#publish({ step })
    }
  }

  #adoptDraftRead(
    draftRead: DraftRead,
    step: StepReadState,
    view: ReadyStep['view'],
    program: ProgramRoute | null,
  ): void {
    if (view.kind === 'exercise') draftRead(step, view, withdrawnStep(program, step))
  }

  #acceptStudyFromRead(
    shown: StepReadState,
    view: ReadyStep['view'],
    { pending, checksUnknown, surfacesInvalidated }: StudyReadContext,
  ): ReadyStep['view']['studied'] {
    const key = studyKey(shown.address)
    const attempt = this.#studyAttempts.get(key)
    if (attempt?.phase === 'saving' && view.isCurrentVersion) {
      attempt.observedAbsence = view.studied === null
    }
    const selected = this.#selectedStudyStep(key)
    // Capture the attempt with the read: an acknowledgement while A is loading on return from B
    // retires its feedback, but a pre-acknowledgement load must still keep the durable fact.
    const studied = view.studied ?? markConfirmedDuringRead(shown, selected, pending)
    const confirmedUnknown = this.#resolveUncertainRead(
      shown.address,
      studied,
      selected,
      checksUnknown ? pending : undefined,
    )
    if (confirmedUnknown && !surfacesInvalidated) this.#refreshStudySurfaces(shown.address.courseId)
    return studied
  }

  #resolveUncertainRead(
    address: StepAddress,
    studied: ReadyStep['view']['studied'],
    current: ReadyStep | undefined,
    checking: StudyAttempt | undefined,
  ): boolean {
    const key = studyKey(address)
    const attempt = this.#studyAttempts.get(key)
    // An older read can prove a durable mark, but its absence says nothing about this write.
    const uncertain = attempt?.phase === 'checking' || attempt?.phase === 'unknown'
    if (uncertain && (studied || attempt === checking)) {
      this.#finishStudyFeedback(attempt, studied, current)
      attempt.abort.abort()
      return studied !== null
    }
    if (!studied && attempt?.phase === 'saved') this.#studyAttempts.delete(key)
    return false
  }

  #acceptMissingStep(shown: StepReadState, step: StepReadState): void {
    const route = this.#snapshot.program
    const previous = this.#previousStepTarget
    const confirm =
      isReadyProgram(route) &&
      !route.pending &&
      locateStep(route.result.program, shown.address.stepId) !== null
    if (step.address !== shown.address && previous && isReadyProgram(route)) {
      const { program } = route.result
      const target = locateStep(program, previous.stepId) ?? { ...previous, removed: true }
      this.#previousStepTarget = null
      this.#reportUnavailableTarget(confirm, { step, program: { ...route, target } })
    } else this.#reportUnavailableTarget(confirm, { step })
  }

  #invalidateStep(progressAttempt?: StudyAttempt): void {
    const { step, stepRetrying } = this.#snapshot
    // The queued retry reads the latest step only after fresh navigation has confirmed its ID.
    if (step === null || stepRetrying) return
    this.#cancelStepAttempt()
    this.#stepDirty = { progressAttempt }
    this.#readStepIfVisible()
  }

  #readStepIfVisible(): void {
    const { step, loadingCopy } = this.#snapshot
    const dirty = this.#stepDirty
    if (!dirty || step === null || loadingCopy === undefined) return
    this.#stepDirty = false
    this.#loadStep(step, undefined, dirty.progressAttempt)
  }

  #cancelStepRead(): void {
    this.#stepArrival = undefined
    this.#placeIntent = undefined
    this.#placeOpening = undefined
    this.#cancelStepAttempt()
    this.#stepDirty = false
    this.#draftRefresh = undefined
    this.#previousStepTarget = null
  }

  #cancelStepAttempt(): void {
    this.#stepDelay.cancel()
    this.#stepRead?.cancel()
    this.#readingDraft = undefined
  }

  /**
   * @param layout - Persist only the beside-step choice, not the transient overlay.
   * @param open - Whether to show this form of the outline.
   */
  setOutlineOpen(layout: 'beside' | 'overlay', open: boolean): void {
    if (this.#snapshot.outline[layout] === open) return
    this.#publish({ outline: { ...this.#snapshot.outline, [layout]: open } })
    if (layout === 'beside') void this.#savePreference('outlineVisible', { outlineVisible: open })
  }

  #saveCourseChoice(courseId: string): void {
    if (this.#courseToSave !== courseId) return
    this.#courseToSave = undefined
    void this.#savePreference('lastCourseId', { lastCourseId: courseId })
  }

  #selectCourseChoice(courseId: string): void {
    if (this.#snapshot.selection.about?.header.courseId !== courseId) this.#courseToSave = courseId
  }

  #settleCourseChoice(
    courseId: string,
    outcome: Awaited<ReturnType<typeof loadProgram>>,
    resumed?: ResumeMaterial,
  ): void {
    if (outcome.kind === 'missing' || outcome.kind === 'deleting') {
      if (this.#courseToSave === courseId) this.#courseToSave = undefined
    } else if (outcome.kind === 'ready' || resumed?.material.kind === 'ready')
      this.#saveCourseChoice(courseId)
  }

  /**
   * A native reply acknowledges a choice; its full view does not own this window's route.
   * @param field - The field this intent owns, independently of other in-flight edits.
   * @param request - Only the supplied value.
   */
  async #savePreference(
    field: keyof SavePanelPreferencesRequest,
    request: SavePanelPreferencesRequest,
  ): Promise<void> {
    const remote = this.#savePanelPreferences
    if (!remote) return
    const revision = ++this.#preferenceWrites[field]
    if (field === 'outlineVisible') this.#outlineSaving = true
    const { signal } = this.#preferencesLifetime
    // Transport timing must not reorder two quick choices made in this window.
    const pending = this.#preferenceWriteTail.then(() =>
      signal.aborted ? false : savePanelPreferences(remote, request, signal),
    )
    this.#preferenceWriteTail = pending
    const saved = await pending
    if (signal.aborted || revision !== this.#preferenceWrites[field]) return
    if (field === 'outlineVisible') this.#outlineSaving = false
    if (saved) this.#failedPreferenceWrites.delete(field)
    else this.#failedPreferenceWrites.add(field)
    this.#publish({ preferenceSaveFailed: this.#failedPreferenceWrites.size > 0 })
    this.#readPreferencesIfVisible()
  }

  #readPreferencesIfVisible(): void {
    if (!this.#getPanelPreferences || this.#watchState !== 'opened') return
    if (this.#snapshot.loadingCopy === undefined || !this.#preferencesDirty) return
    if (this.#preferencesReading || this.#outlineSaving) return
    this.#preferencesDirty = false
    this.#preferencesReading = true
    void this.#loadPreferences(this.#getPanelPreferences)
  }

  #canApplyOutline(revision: number): boolean {
    return (
      revision === this.#preferenceWrites.outlineVisible &&
      !this.#failedPreferenceWrites.has('outlineVisible')
    )
  }

  /**
   * A superseded opening read cannot route; a fresh reply can confirm the same selection.
   * @param remote - The scoped native preference read.
   */
  async #loadPreferences(remote: PreferencesRemote['getPanelPreferences']): Promise<void> {
    const revision = this.#preferenceWrites.outlineVisible
    const { signal } = this.#preferencesLifetime
    const value = await loadPanelPreferences(remote, signal)
    if (signal.aborted) return
    this.#preferencesReading = false
    const courseId = value?.lastCourseId
    if (this.#preferencesDirty) {
      this.#rememberInitialCourse(courseId ?? null)
      this.#readIfVisible()
      return
    }
    const restore = this.#acceptInitialPreferences(courseId)
    if (value && this.#canApplyOutline(revision)) {
      this.#publish({ outline: { ...this.#snapshot.outline, beside: value.outlineVisible } })
    }
    const remoteResume = this.#resumeRemote
    if (restore && courseId && remoteResume) {
      this.#openCourseRoute({ courseId, title: '' }, { remote: remoteResume, onArrival: () => {} })
      return
    }
    this.#readIfVisible()
  }

  #rememberInitialCourse(courseId: string | null): void {
    if (!this.#preferencesInitial || !this.#mayRestoreCourse) return
    if (this.#supersededInitialCourse === undefined) this.#supersededInitialCourse = courseId
  }

  #acceptInitialPreferences(courseId: string | null | undefined): boolean {
    const restore = this.#preferencesInitial && this.#mayRestoreCourse
    this.#preferencesInitial = false
    const initialCourse = this.#supersededInitialCourse
    this.#supersededInitialCourse = undefined
    return restore && (initialCourse === undefined || initialCourse === courseId)
  }

  retry(): void {
    const { result, selection } = this.#snapshot
    if (result.kind !== 'failed') return
    if (selection.searchDraft !== null) {
      // Explicit Retry keeps the failed request, not the unsubmitted edit.
      this.#cancelQueuedSearch()
      this.#publish({ selection: { ...selection, searchDraft: null } })
    }
    this.#invalidate()
  }

  #refreshSelectedCourse(courseId: string, compositionChanged = false): void {
    if (this.#snapshot.selection.about?.header.courseId === courseId) this.#invalidateAbout()
    this.#refreshProgram(courseId, compositionChanged)
  }

  #currentDraftStep(): ReadyStep | undefined {
    const { step } = this.#snapshot
    if (step?.kind !== 'ready' || step.view.kind !== 'exercise' || !step.view.isCurrentVersion)
      return
    if (step.notice === undefined || step.notice === 'presentation') return step
  }

  #refreshDraft({ courseId, stepId }: Extract<ChangeNotice, { kind: 'draft' }>): void {
    const step = this.#currentDraftStep()
    const scope = step?.view ?? this.#loadingDraftScope()
    if (!scope || !sameStepAddress(scope, { courseId, stepId })) return
    if (step && this.#snapshot.materialLoadingCopy !== undefined && !this.#drafts?.canRefresh())
      return
    // Revision orders writes to one readable record, not events across resets or semantic editions.
    this.#queueDraftRefresh(scope)
  }

  #queueDraftRefresh({ courseId, stepId, stepVersion }: DraftScope): void {
    this.#draftRefresh = { scope: { courseId, stepId, stepVersion }, attempted: false }
    this.#readDraftIfVisible()
  }

  #readDraftIfVisible(): void {
    const pending = this.#draftRefresh
    if (!pending || this.#snapshot.materialLoadingCopy === undefined) return
    if (this.#readingDraft?.invalidation === pending || this.#loadingDraftScope()) return
    const step = this.#draftRefreshStep(pending)
    if (!step) {
      this.#draftRefresh = undefined
      return
    }
    if (pending.attempted || !this.#drafts?.canRefresh()) return
    // Keep an unproved invalidation, but do not spin on an unavailable read during this exposure.
    pending.attempted = true
    this.#loadStep(step)
  }

  #draftRefreshStep({ scope }: DraftRefresh): ReadyStep | undefined {
    const step = this.#currentDraftStep()
    if (step && matchesDraftScope(step.view, scope)) return step
  }

  #loadingDraftScope(): DraftScope | undefined {
    // Continue owns its addressed material even while it awaits the companion outline.
    if (this.#resumeRead || this.#snapshot.step?.kind === 'loading')
      return this.#readingDraft?.scope
  }

  readonly #onDraftChanged = (): void => {
    this.#publish({})
    this.#readDraftIfVisible()
  }

  readonly #refreshChoice = (address: StepAddress): void => {
    const step = this.#currentDraftStep()
    if (step && sameStepAddress(step.address, address)) this.#queueDraftRefresh(step.view)
  }

  readonly #onDraftRefusal = (step: StepReadState, refusal: 'version' | 'removed'): void => {
    if (refusal === 'version') this.#loadStep(step)
    else {
      this.#cancelStepAttempt()
      this.#acceptMissingStep(step, settleStep(step, { kind: 'failed', reason: 'removed' }))
    }
  }

  /** @param notice - Result of handling a change frame or a stream lifecycle transition. */
  readonly onChange = (notice: ChangeNotice): void => {
    switch (notice.kind) {
      case 'invalidated':
        this.#onInvalidated(notice)
        break
      case 'preparation':
        this.#refreshSelectedCourse(notice.courseId)
        break
      case 'draft':
        this.#refreshDraft(notice)
        break
      case 'submission':
        this.#choiceSubmissions?.invalidated(notice)
        break
      case 'preferences':
        this.#preferencesDirty = true
        this.#readPreferencesIfVisible()
        break
      default:
        this.#onWatchLifecycle(notice)
    }
  }

  #onWatchLifecycle(
    notice: Extract<ChangeNotice, { kind: 'waiting' | 'failed' | 'opened' }>,
  ): void {
    const { result } = this.#snapshot
    if (notice.kind === 'opened') {
      this.#acceptOpening(notice.resumed)
      return
    }
    if (notice.kind === 'waiting') {
      this.#waitForOpening()
      return
    }
    this.#watchState = 'closed'
    this.#choiceSubmissions?.disconnected()
    if (result.kind === 'fatal') return
    if (this.#pending) this.#dirty = true
    this.#cancelRead()
    this.#cancelRecent()
    this.#publish({ result: { kind: 'watch-failed', previous: listResult(result) } })
  }

  /** @param resumed Whether replay, rather than a new baseline, covers missed changes. */
  #acceptOpening(resumed: boolean): void {
    // Replay can repair a resumed snapshot; without replay, invalidate reads that may have missed changes.
    this.#watchState = 'opened'
    this.#drafts?.reopen()
    this.#choiceSubmissions?.opened()
    if (!resumed) this.#preferencesDirty = true
    if (resumed) this.#readAboutIfVisible()
    else if (this.#snapshot.selection.about) this.#invalidateAbout()
    const { result } = this.#snapshot
    if (result.kind !== 'fatal') {
      if (result.kind === 'watch-failed') this.#publish({ result: result.previous })
      if (resumed) this.#readIfVisible()
      else {
        this.#cancelRead()
        this.#invalidateContents()
      }
    }
    if (resumed) this.#recoverProgram()
    else {
      this.#refreshProgram(this.#snapshot.selection.courseId, true)
      this.#invalidateBaselineStep()
    }
  }

  #invalidateBaselineStep(): void {
    const step = this.#currentDraftStep()
    if (step && this.#drafts) this.#queueDraftRefresh(step.view)
    else this.#invalidateStep()
  }

  dispose(): void {
    this.#choiceSubmissions?.close()
    this.#drafts?.close()
    this.#watchState = 'closed'
    this.#cancelQueuedSearch()
    this.#cancelRead()
    this.#cancelRecent()
    this.#cancelAbout()
    this.#cancelProgramRead()
    for (const { abort } of this.#studyAttempts.values()) abort.abort()
    this.#studyAttempts.clear()
    this.#placeLifetime.abort()
    this.#preferencesLifetime.abort()
    this.#pendingPlace = undefined
    this.#document.removeEventListener('visibilitychange', this.#updatePageVisibility)
    this.#document.defaultView?.removeEventListener('pagehide', this.flushDraft)
    this.#listeners.clear()
    this.#visibleCopies.clear()
  }

  #waitForOpening(): void {
    this.#watchState = 'waiting'
    this.#choiceSubmissions?.disconnected()
    if (this.#pending) this.#pending.interrupted = true
    if (this.#programRead) this.#programRead.interrupted = true
    if (this.#programRecovery === 'possible') this.#programRecovery = 'retry'
    if (this.#possibleCarrierFailure) {
      this.#dirty = true
      this.#possibleCarrierFailure = false
    }
    // The unary reply and waiting notice can arrive in either order.
    if (this.#aboutRead) this.#aboutRead.interrupted = true
    if (this.#aboutCarrier === 'possible') this.#interruptAbout()
  }

  #interruptAbout(): void {
    this.#aboutCarrier = 'interrupted'
    this.#aboutDirty = true
    this.#publish({ aboutPending: false, aboutError: 'retryable' })
  }

  readonly #updatePageVisibility = (): void => {
    this.#pageVisible = !this.#document.hidden
    if (!this.#pageVisible) this.flushDraft()
    this.#updateLoadingCopy()
    this.#readIfVisible()
  }

  #updateLoadingCopy(): void {
    const loadingCopy = this.#pageVisible ? this.#visibleCopies.keys().next().value : undefined
    const materialLoadingCopy = this.#pageVisible ? this.#firstMaterialCopy() : undefined
    const previous = this.#snapshot
    if (materialLoadingCopy === undefined && this.#draftRefresh)
      this.#draftRefresh.attempted = false
    if (
      previous.loadingCopy !== loadingCopy ||
      previous.materialLoadingCopy !== materialLoadingCopy
    ) {
      this.#publish({ loadingCopy, materialLoadingCopy })
    }
  }

  #firstMaterialCopy(): object | undefined {
    for (const [copy, materialVisible] of this.#visibleCopies) {
      if (materialVisible) return copy
    }
  }

  /**
   * Compare effective requests rather than raw controls so an equivalent selection keeps its
   * read. If the watch has failed, changing selection must not mask that failure as loading.
   * @param patch - Changed view controls; not all changes affect the Host request.
   * @param intent - Which action determines the page and the loading message.
   */
  #select(patch: Partial<Selection>, intent: 'view' | 'search' | 'page'): void {
    const current = this.#snapshot.selection
    const selection = { ...current, ...patch }
    const request = listRequest(selection)
    const effectiveQuery = displayQuery(request)
    const displayed = this.#snapshot.result
    const result = listResult(displayed)
    const { kind } = result
    if (selection.view !== learningView) this.#cancelRecent()
    let keepRead = kind === 'fatal'
    if (!keepRead) {
      const previousRequest = listRequest(current)
      keepRead = equalRequests(previousRequest, request)
    }
    if (keepRead) {
      const readIntent =
        intent === 'view' ? ({ kind: 'initial' } as const) : this.#snapshot.readIntent
      this.#publish({ selection, effectiveQuery, readIntent, goneNotice: null })
      this.#readIfVisible()
      return
    }
    this.#cancelRead()
    this.#showListIntent(selection, intent, effectiveQuery)
    this.#invalidate()
  }

  /**
   * Keep a page and its original query together while the selection addresses the next read.
   * A different view must not present the old view's rows under its heading.
   * @param selection - Next library controls.
   * @param intent - The navigation action, before applying a search's page reset.
   * @param effectiveQuery - Display query for the requested selection.
   */
  #showListIntent(
    selection: Selection,
    intent: 'view' | 'search' | 'page',
    effectiveQuery: string,
  ): void {
    const { result: displayed, selection: current, rowItems } = this.#snapshot
    const inSameView = selection.view === current.view
    const previous = inSameView ? confirmedList(this.#snapshot) : undefined
    const loading: PendingList = previous ? { kind: 'loading', previous } : { kind: 'loading' }
    this.#publish({
      selection: intent === 'search' ? { ...selection, offset: 0 } : selection,
      effectiveQuery,
      goneNotice: null,
      readIntent: describeRead(
        intent === 'page' ? 'page' : 'initial',
        selection.offset,
        previous?.page.limit,
      ),
      result: displayed.kind === 'watch-failed' ? { ...displayed, previous: loading } : loading,
      rowItems: previous ? rowItems : [],
    })
  }

  #invalidate(): void {
    this.#dirty = true
    this.#revision++
    this.#readIfVisible()
  }

  #invalidateContents(): void {
    this.#flagContents()
    this.#readIfVisible()
  }

  #flagContents(): void {
    this.#libraryProjectionDirty = false
    this.#contentsDirty = true
    this.#cancelRecent()
    this.#recentDirty = true
    this.#dirty = true
    this.#revision++
  }

  #onInvalidated(notice: Extract<ChangeNotice, { kind: 'invalidated' }>): void {
    const { removed, courseId, step: affected } = notice
    if (removed !== undefined) this.#forgetRemovedCourse(removed)
    if (courseId !== undefined && affected && affected !== 'selected') {
      this.#refreshStudySurfaces(courseId, 'published')
      this.#invalidateAffectedStep(courseId, affected)
      return
    }
    if (courseId !== undefined) {
      this.#refreshSelectedCourse(courseId, affected === 'selected')
    }
    this.#invalidateAffectedStep(courseId, affected)
    if (this.#snapshot.result.kind !== 'fatal') this.#invalidateContents()
  }

  #invalidateAffectedStep(
    courseId: string | undefined,
    affected: Extract<ChangeNotice, { kind: 'invalidated' }>['step'],
  ): void {
    const selected = this.#snapshot.step?.address
    if (selected && affected && selected.courseId === courseId) {
      if (affected === 'selected') this.#invalidateStep()
      else if (affected.stepId === selected.stepId) {
        this.#invalidateStep(this.#studyAttempts.get(studyKey(selected)))
      }
    }
  }

  #refreshStudySurfaces(courseId: string, publication?: 'published'): void {
    if (this.#snapshot.selection.about?.header.courseId === courseId) this.#invalidateAbout()
    this.#invalidateStudyProgram(courseId, publication)
    this.#libraryProjectionDirty = true
    this.#readIfVisible()
  }

  #retireCourseStudy(courseId: string): void {
    for (const [key, attempt] of this.#studyAttempts) {
      if (attempt.shown.address.courseId !== courseId) continue
      this.#studyAttempts.delete(key)
      // Transport may not settle on abort; do not retain its invoking panel meanwhile.
      delete attempt.origin
      attempt.abort.abort()
    }
  }

  /**
   * Close a selected route only when it belongs to the withdrawn course. Cancel its outstanding
   * reads before publishing the closure so a late reply cannot restore it.
   * @param courseId - Confirmed withdrawal, which may affect only cached list entries.
   * @param reason - Distinguishes deletion in progress from a course that is already absent.
   */
  #forgetRemovedCourse(courseId: string, reason: CourseGoneReason = 'not-found'): void {
    this.#retireCourseStudy(courseId)
    const { selection, rowItems, recentItems, returnedAbout, program, outline } = this.#snapshot
    const keep = (item: CourseItem) => item.courseId !== courseId
    const rows = rowItems.filter(keep)
    const cards = recentItems?.filter(keep)
    const entries = {
      returnedAbout: returnedAbout?.courseId === courseId ? null : returnedAbout,
      rowItems: rows,
      recentItems: cards,
    }
    // Hide confirmed removals from the cached entries, leaving the server page and pager intact.
    if (selection.about?.header.courseId === courseId) {
      this.#cancelAbout()
      this.#publish({
        selection: { ...selection, about: null },
        courseView: null,
        aboutPending: false,
        aboutError: null,
        goneNotice: reason,
        ...entries,
        returnedAbout: null,
      })
    } else if (selection.courseId === courseId) {
      this.#cancelProgramRead('library')
      this.#publish({
        ...entries,
        selection: { ...selection, courseId: null },
        program: null,
        step: null,
        outline: { ...outline, overlay: false },
        programNotice:
          program === null
            ? this.#snapshot.programNotice
            : reason === 'deleting'
              ? 'deleting'
              : 'missing',
      })
    } else this.#publish(entries)
  }

  #cancelRead(): void {
    this.#listDelay.cancel()
    this.#pending?.abort.abort()
    this.#pending = undefined
  }

  #cancelRecent(): void {
    this.#recentRead?.abort()
    this.#recentRead = undefined
  }

  #cancelProgramRead(withdrawal?: 'library'): void {
    if (withdrawal) this.#resumeRead?.onArrival(withdrawal)
    this.#cancelStepRead()
    this.#programDelay.cancel()
    this.#programRead?.abort.abort()
    this.#programRead = undefined
    this.#programRecovery = undefined
    this.#programIntent = undefined
    this.#resumeRead = undefined
    this.#resumeRetry = undefined
    this.#studyProgramDirty = false
  }

  #navigateProgram(
    route: ProgramRoute,
    verify: boolean,
    accept: ProgramIntent['accept'],
    retryStep = false,
  ): void {
    const reading = this.#programRead !== undefined
    if (!reading && !verify && isReadyProgram(route)) {
      accept(route)
      return
    }
    // Validate the latest click against the next accepted tree, not the one still on screen.
    this.#programIntent = { accept, retryStep }
    if (reading) this.#publish({})
    else this.#refreshProgram(this.#snapshot.selection.courseId)
  }

  #reportUnavailableTarget(refresh: boolean, patch?: Partial<Snapshot>): void {
    this.#publish({ ...patch, programNotice: 'target-unavailable' })
    if (refresh) this.#refreshProgram(this.#snapshot.selection.courseId)
  }

  #refreshProgram(courseId: string | null, invalidateResume = false): void {
    const { program, selection } = this.#snapshot
    if (program === null || courseId === null || selection.courseId !== courseId) return
    const active = this.#resumeRead
    if (active) {
      // An authoritative invalidation supersedes the whole opening, not just its outline.
      // Keep the original foreground wait and focus intent; old replies lose their carrier.
      if (invalidateResume) {
        active.read.abort.abort()
        const read = this.#newProgramRead()
        this.#beginResume({ ...active, read })
      }
      return
    }
    this.#startProgram(courseId, { program: { ...program, pending: true } }, this.#resumeRetry)
  }

  #invalidateStudyProgram(courseId: string, publication?: 'published'): void {
    const { selection, program } = this.#snapshot
    if (selection.courseId !== courseId || program === null) return
    // Only the stream can invalidate a pending opening; local acknowledgement is reconciled
    // against the in-flight material read instead.
    if (publication && this.#resumeRead) {
      this.#refreshProgram(courseId, true)
      return
    }
    this.#studyProgramDirty = true
    this.#readStudyProgramIfVisible()
  }

  #readStudyProgramIfVisible(): void {
    const { loadingCopy, selection } = this.#snapshot
    if (!this.#studyProgramDirty || loadingCopy === undefined) return
    this.#studyProgramDirty = false
    this.#refreshProgram(selection.courseId)
  }

  #recoverProgram(): void {
    if (this.#watchState === 'opened' && this.#programRecovery === 'retry') {
      this.#refreshProgram(this.#snapshot.selection.courseId)
    }
  }

  #newProgramRead(): CarrierRead {
    const read = { abort: new AbortController(), interrupted: this.#watchState === 'waiting' }
    this.#programRead = read
    return read
  }

  #beginResume(intent: Omit<ResumeRead, 'inconsistent'>): void {
    const attempt = { ...intent, inconsistent: new Set<string>() }
    this.#resumeRead = attempt
    void this.#loadResume(attempt)
  }

  /**
   * A new foreground selection cancels every addressed read owned by the previous route.
   * @param courseId - Address of the course read.
   * @param patch - One publication of the pending route and its known summary.
   * @param resume - Present when the foreground read first resolves a Continue destination.
   */
  #startProgram(
    courseId: string,
    patch: Partial<Snapshot> & { program: ProgramRoute },
    resume?: ResumeIntent,
  ): void {
    const getProgram = this.#getProgram
    if (!getProgram) return
    if (patch.selection) {
      this.#cancelAbout()
      this.#cancelStepRead()
      this.#programIntent = undefined
      this.#studyProgramDirty = false
    }
    this.#programRead?.abort.abort()
    const read = this.#newProgramRead()
    this.#resumeRetry = undefined
    this.#programRecovery = undefined
    if (patch.program.result.kind === 'ready') this.#programDelay.cancel()
    else this.#programDelay.start(this.#publishElapsedDelay)
    this.#publish(patch)
    if (resume) this.#beginResume({ courseId, read, ...resume })
    else void this.#loadProgram(getProgram, courseId, read)
  }

  /**
   * Hold the existing program wait until both required reads settle. Recheck a vanished address
   * only while this carrier still owns the foreground; a repeated address is a real refusal.
   * @param attempt - The single foreground lifetime across lookup, material and program.
   */
  async #loadResume(attempt: ResumeRead): Promise<void> {
    this.#readingDraft = undefined
    this.#retireOpeningDraft()
    const { courseId, read, onArrival, remote } = attempt
    const { getProgram, getResumeTarget } = remote
    const target = await loadResumeTarget(getResumeTarget, courseId, read.abort.signal)
    if (this.#programRead !== read) return
    if (target.kind === 'step') await this.#loadResumeStep(attempt, target)
    else if (target.kind === 'program')
      await this.#loadProgram(getProgram, courseId, read, resumeNotice(target.reason))
    else if (target.kind === 'not-prepared')
      await this.#loadProgram(getProgram, courseId, read, 'not-prepared')
    else {
      this.#resumeRetry = { remote, onArrival }
      this.#finishProgram(courseId, read, target)
    }
  }

  /**
   * @param attempt - Foreground admission and addresses already refused after lookup.
   * @param target - The addressed material, with its local explanation.
   * @param outline - The existing outline when only the addressed draft must be reread.
   */
  async #loadResumeStep(
    attempt: ResumeRead,
    target: Extract<ResumeTarget, { kind: 'step' }>,
    outline?: Awaited<ReturnType<typeof loadProgram>>,
  ): Promise<void> {
    const { courseId, read, inconsistent, remote } = attempt
    const address = { courseId, stepId: target.stepId }
    const opening = { kind: 'loading', address } as const
    const study = this.#studyReadContext(address)
    const draftRead = this.#captureDraftRead(address, true)
    const reply = await loadStep(remote.getStep, address, read.abort.signal)
    if (this.#programRead !== read) return
    const material = admittedDraftRead(reply, this.#drafts?.minimumVersion(address))
    if (material.kind === 'gone') {
      this.#finishProgram(courseId, read, {
        kind: material.reason === 'deleting' ? 'deleting' : 'missing',
      })
    } else if (
      material.kind === 'failed' &&
      material.reason === 'removed' &&
      !inconsistent.has(address.stepId)
    ) {
      inconsistent.add(address.stepId)
      await this.#loadResume(attempt)
    } else
      await this.#loadResumeOutline(
        attempt,
        { opening, material, onArrival: attempt.onArrival, study, draftRead },
        target,
        outline,
      )
  }

  /**
   * Confirm the address across both reads before publishing material from this opening.
   * @param attempt - The original Continue lifetime, including contradictions already retried.
   * @param resumed - The addressed material and its readback context.
   * @param target - The addressed target and its local explanation.
   * @param knownOutline - The companion outline, reusable if only the draft changed.
   */
  async #loadResumeOutline(
    attempt: ResumeRead,
    resumed: ResumeMaterial,
    target: Extract<ResumeTarget, { kind: 'step' }>,
    knownOutline?: Awaited<ReturnType<typeof loadProgram>>,
  ): Promise<void> {
    const { courseId, remote, read, inconsistent } = attempt
    const {
      opening: { address },
      material,
    } = resumed
    const outline =
      knownOutline ?? (await loadProgram(remote.getProgram, { courseId }, read.abort.signal))
    if (this.#programRead !== read) return
    if (
      outline.kind === 'ready' &&
      material.kind === 'ready' &&
      !confirmsPlacement(outline.program, material.view)
    ) {
      if (inconsistent.has(address.stepId)) {
        this.#readingDraft = undefined
        this.#retireOpeningDraft()
        this.#finishProgram(courseId, read, outline, 'target-unavailable')
        return
      }
      inconsistent.add(address.stepId)
      await this.#loadResume(attempt)
    } else if (
      outline.kind !== 'missing' &&
      outline.kind !== 'deleting' &&
      this.#openingDraftChanged(this.#readingDraft, material)
    ) {
      await this.#loadResumeStep(attempt, target, outline)
    } else {
      this.#readingDraft = undefined
      this.#finishProgram(courseId, read, outline, resumeNotice(target.reason), resumed)
      this.#retireOpeningDraft()
    }
  }

  /**
   * A failed outline refresh need not replace readable material. Only confirmed course removal
   * closes the route; correlate other failures with the watch for possible recovery.
   * @param getProgram - Read capability captured when the attempt starts.
   * @param courseId - Course addressed by this attempt, also used for removal cleanup.
   * @param read - Attempt identity and evidence of a carrier interruption during the read.
   * @param notice - The Continue fallback explanation, if any.
   */
  async #loadProgram(
    getProgram: ProgramRemote['getProgram'],
    courseId: string,
    read: CarrierRead,
    notice?: ProgramNotice,
  ): Promise<void> {
    const outcome = await loadProgram(getProgram, { courseId }, read.abort.signal)
    this.#finishProgram(courseId, read, outcome, notice)
  }

  /**
   * Retire the shared wait only when its full outcome is ready or refused.
   * @param courseId - Address of the active or withdrawn course.
   * @param read - Foreground identity, checked before each publication.
   * @param outcome - Settled normal program read or a refusal of an earlier required read.
   * @param notice - Existing local message for a confirmed fallback.
   * @param resumed - The addressed material when both reads belong to Continue.
   */
  #finishProgram(
    courseId: string,
    read: CarrierRead,
    outcome: Awaited<ReturnType<typeof loadProgram>>,
    notice?: ProgramNotice,
    resumed?: ResumeMaterial,
  ): void {
    const { program, programNotice } = this.#snapshot
    if (this.#programRead !== read || program === null) return
    this.#settleCourseChoice(courseId, outcome, resumed)
    if (outcome.kind === 'missing' || outcome.kind === 'deleting') {
      this.#forgetRemovedCourse(courseId, programWithdrawal[outcome.kind])
      this.#invalidateContents()
      return
    }
    this.#programDelay.cancel()
    this.#programRead = undefined
    this.#resumeRead = undefined
    const intent = this.#programIntent
    this.#programIntent = undefined
    this.#programRecovery = correlateCarrierFailure(outcome.kind, read)
    const result = outcome.kind === 'carrier-possible' ? ({ kind: 'failed' } as const) : outcome
    const { result: previous } = program
    const nextNotice = notice ?? programNotice
    if (resumed) {
      this.#acceptResumeMaterial(program, result, resumed, notice)
      this.#recoverProgram()
      return
    }
    if (result.kind === 'ready') {
      this.#acceptProgram(program, result.program, intent, nextNotice)
      return
    }
    if (previous.kind === 'ready') {
      this.#publish({ program: { ...program, pending: false, refreshFailure: result } })
    } else
      this.#publish({ program: { ...program, pending: false, result }, programNotice: nextNotice })
    this.#recoverProgram()
  }

  /**
   * Compose one visible arrival without pretending a failed outline proved markers or totals.
   * @param route - Known course header reserved during the foreground wait.
   * @param result - The companion outline, possibly refused independently of the step.
   * @param resumed - The exact material reply and the initiating copy's focus callback.
   * @param notice - Reason for a removed saved target, if applicable.
   */
  #acceptResumeMaterial(
    route: ProgramRoute,
    result: Exclude<ProgramRoute['result'], { kind: 'loading' }>,
    resumed: ResumeMaterial,
    notice: ProgramNotice | undefined,
  ): void {
    const { opening, material, onArrival, study, draftRead } = resumed
    const { address } = opening
    const lesson = material.kind === 'ready' ? material.view.lesson : undefined
    const accepted =
      result.kind === 'ready'
        ? readyProgramRoute(result.program, locateStep(result.program, address.stepId))
        : { ...route, result, pending: false }
    const step = settleStep(opening, material)
    this.#placeIntent = opening
    this.#offerPlaceDisplay(opening, step)
    const lessonId = accepted.target?.lesson.lessonId ?? lesson?.lessonId
    if (lessonId !== undefined) onArrival({ lessonId })
    const patch = {
      program: accepted,
      programNotice: notice,
      step,
    }
    if (material.kind === 'ready') {
      this.#adoptDraftRead(draftRead, step, material.view, accepted)
      const studied = this.#acceptStudyFromRead(opening, material.view, study)
      this.#publishStudyMark(retainedStep(step), studied, patch)
    } else this.#publish(patch)
  }

  /**
   * Judge navigation only against a non-regressing revision. Keep a removed target attached to
   * the route so the window can report it without discarding the material already on screen.
   * @param route - Previous screen and last accepted program revision.
   * @param program - Candidate revision returned by the current read.
   * @param intent - A one-shot navigation action detached from the window before publication.
   * @param notice - The selected Continue reason, if an initial program fallback reached this route.
   */
  #acceptProgram(
    route: ProgramRoute,
    program: ProgramView,
    intent: ProgramIntent | undefined,
    notice: ProgramNotice | undefined,
  ): void {
    const { acceptedChangeNumber, target } = route
    if (acceptedChangeNumber !== undefined && program.changeNumber < acceptedChangeNumber) {
      this.#publish({ program: { ...route, pending: false } })
      return
    }
    const { step } = this.#snapshot
    const placement = programPlacement(program, target, step)
    const { removed } = placement
    const accepted = readyProgramRoute(program, placement.target)
    if (removed && !intent?.retryStep) {
      // When the initial outline was unavailable, there is no previous program target to mark.
      const retained =
        !target && step ? settleStep(step, { kind: 'failed', reason: 'removed' }) : step
      this.#publish({
        program: accepted,
        programNotice: unavailableProgramNotice(this.#snapshot.programNotice),
        step: retained,
      })
    } else this.#publish({ program: accepted, programNotice: notice })
    // Consume before running: an unavailable click can trigger one confirming read, not a loop.
    intent?.accept(accepted)
  }

  /**
   * Resume an empty section's unfinished classification before starting another list read.
   * Its unfiltered probe belongs to the original attempt and is discarded on revision change.
   * During a different draft, keep invalidations queued for the selection that survives the edit.
   */
  #readIfVisible(): void {
    this.#readPreferencesIfVisible()
    this.#readAboutIfVisible()
    this.#readStepIfVisible()
    this.#readDraftIfVisible()
    this.#readStudyProgramIfVisible()
    if (!this.#canReadLibrary()) return
    this.#queueLibraryProjection()
    const pending = this.#pending
    if (pending?.emptySection !== undefined) {
      if (pending.revision === this.#revision) {
        const page = pending.emptySection
        delete pending.emptySection
        pending.interrupted = false
        void this.#classifySection(pending, page)
        return
      }
      this.#cancelRead()
    }
    if (this.#pending) return
    if (this.#dirty) this.#startRead()
    else this.#readRecentIfNeeded()
  }

  #canReadLibrary(): boolean {
    const { loadingCopy, result, selection } = this.#snapshot
    const restoring =
      this.#getPanelPreferences && this.#preferencesInitial && this.#mayRestoreCourse
    return (
      this.#watchState === 'opened' &&
      loadingCopy !== undefined &&
      result.kind !== 'fatal' &&
      !restoring &&
      !hasDifferentSearchDraft(selection)
    )
  }

  #queueLibraryProjection(): boolean {
    const { selection } = this.#snapshot
    if (!this.#libraryProjectionDirty || selection.about || selection.courseId !== null)
      return false
    this.#flagContents()
    return true
  }

  #readRecentIfNeeded(): void {
    if (
      this.#snapshot.selection.view === learningView &&
      this.#snapshot.result.kind === 'ready' &&
      this.#recentDirty &&
      this.#recentRead === undefined
    ) {
      void this.#loadRecent()
    }
  }

  async #loadRecent(): Promise<void> {
    const abort = new AbortController()
    this.#recentRead = abort
    const result = await loadCourseList(this.#read, RECENT_REQUEST, abort.signal)
    if (this.#recentRead !== abort) return
    this.#recentRead = undefined
    this.#recentDirty = false
    // The optional cards must not mask a successful main list.
    this.#publish({
      recentItems: result.kind === 'ready' ? result.page.items.slice(0, RECENT_REQUEST.limit) : [],
    })
  }

  #startRead(): void {
    const pending = { abort: new AbortController(), revision: this.#revision, interrupted: false }
    this.#pending = pending
    this.#dirty = false
    this.#possibleCarrierFailure = false
    this.#listDelay.start(this.#publishElapsedDelay)
    const { result } = this.#snapshot
    this.#publish({ result: result.kind === 'failed' ? { kind: 'loading' } : result })
    void this.#performRead(listRequest(this.#snapshot.selection), pending)
  }

  async #performRead(request: ListCoursesRequest, pending: PendingRead): Promise<void> {
    const result = await loadCourseList(this.#read, request, pending.abort.signal)
    if (result.kind !== 'ready') {
      this.#finish(pending, result)
      return
    }
    const emptyWithoutSearch = isEmpty(result.page) && displayQuery(request) === ''
    if (emptyWithoutSearch && request.section !== undefined) {
      if (this.#pending !== pending || pending.revision !== this.#revision) {
        this.#finish(pending, result)
        return
      }
      pending.emptySection = result.page
      this.#readIfVisible()
      return
    }
    this.#finish(pending, result, emptyWithoutSearch)
  }

  async #classifySection(pending: PendingRead, page: CourseListPage): Promise<void> {
    const probe = await loadCourseList(this.#read, { limit: 1 }, pending.abort.signal)
    if (probe.kind === 'ready') {
      const sectionPage = { ...page, unreadable: probe.page.unreadable }
      this.#finish(pending, { kind: 'ready', page: sectionPage }, isEmpty(probe.page))
    } else this.#finish(pending, probe)
  }

  /**
   * Release the current read even if its answer is superseded, so queued invalidations can run.
   * Only a reply for the current revision may publish its page and server-adjusted offset.
   * @param pending - Attempt identity, revision and interruption evidence.
   * @param outcome - Read answer before carrier errors are classified for the window.
   * @param libraryEmpty - Unfiltered emptiness confirmed separately from a selected section.
   */
  #finish(pending: PendingRead, outcome: ReadOutcome, libraryEmpty = false): void {
    if (this.#pending !== pending) return
    this.#listDelay.cancel()
    this.#pending = undefined
    if (pending.revision === this.#revision) {
      const recovery = correlateCarrierFailure(outcome.kind, pending)
      if (recovery === 'retry') this.#dirty = true
      this.#possibleCarrierFailure = recovery === 'possible'
      const result =
        outcome.kind === 'carrier-possible'
          ? ({ kind: 'failed', reason: 'unavailable' } as const)
          : outcome
      if (result.kind === 'ready') {
        const { selection, readIntent } = this.#snapshot
        const { offset, limit, items } = result.page
        this.#contentsDirty = false
        this.#publish({
          selection: { ...selection, offset },
          readIntent: describeRead(readIntent.kind, offset, limit),
          result,
          libraryEmpty,
          rowItems: items,
        })
      } else this.#publish({ result, libraryEmpty, rowItems: [] })
    }
    this.#readIfVisible()
  }

  readonly #publishElapsedDelay = (): void => {
    this.#publish({})
  }

  #draftPresentation(
    patch: Partial<Snapshot>,
    { program, step }: Pick<Snapshot, 'program' | 'step'>,
  ) {
    if (patch.step !== undefined || patch.program !== undefined) {
      const removed = withdrawnStep(program, step)
      this.#drafts?.select(step, removed)
    }
    return { draft: this.#drafts?.surface, ...this.#choicePresentation(step) }
  }

  #choicePresentation(state: Snapshot['step']): Pick<Snapshot, 'choiceDraft' | 'choiceSubmission'> {
    const choiceDraft = this.#drafts?.choice
    const ready = state?.kind === 'ready' ? state : undefined
    const choiceSubmission =
      ready?.view.kind === 'exercise' && choiceDraft
        ? this.#choiceSubmissions?.present(ready.view, choiceDraft, ready.notice === 'presentation')
        : undefined
    return { choiceDraft, choiceSubmission }
  }

  #retireStudyFeedback(step: Snapshot['step'] | undefined): void {
    const previous = this.#snapshot.step?.address
    if (!previous || step === undefined || step?.address === previous) return
    const key = studyKey(previous)
    const phase = this.#studyAttempts.get(key)?.phase
    if (phase === 'saved' || phase === 'write-failed') this.#studyAttempts.delete(key)
  }

  /** @param patch State accepted by the owning window operation, before copy projection. */
  #publish(patch: Partial<Snapshot>): void {
    this.#retireStudyFeedback(patch.step)
    const next = {
      ...this.#snapshot,
      ...patch,
      listAnnouncement: this.#listDelay.takeAnnouncement,
      listPending: this.#pending !== undefined,
      aboutAnnouncement: this.#aboutDelay.takeAnnouncement,
      programAnnouncement: this.#programDelay.takeAnnouncement,
      stepAnnouncement: this.#stepDelay.takeAnnouncement,
      stepRetrying: this.#programIntent?.retryStep === true,
    }
    this.#snapshot = {
      ...next,
      ...this.#draftPresentation(patch, next),
      ...this.#studyPresentation(next),
    }
    this.#listeners.forEach((listener) => {
      listener()
    })
  }
}
