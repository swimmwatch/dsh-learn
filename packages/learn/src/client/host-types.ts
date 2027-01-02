/**
 * Narrow views of the Client services DSH Learn injects. Shapes follow the public
 * contracts of DSH 0.3.0-rc.4 (`dsh-client-locale`) and dsh-better-sidebar 0.36.0
 * (`TabDescriptor`); only the members this plugin uses are declared.
 */
import type {
  CourseListPage,
  CourseView,
  ExerciseView,
  GetCourseRequest,
  GetProgramRequest,
  GetResumeTargetRequest,
  GetSourceRequest,
  GetStepRequest,
  LastPlaceView,
  ListCoursesRequest,
  MarkStudiedRequest,
  NativeDraftView,
  NativeSaveDraftRequest,
  NativeStepView,
  PanelPreferencesView,
  ProgramView,
  ResetDraftRequest,
  ResolveSubmissionRequest,
  ResumeTarget,
  SaveLastPlaceRequest,
  SavePanelPreferencesRequest,
  SourceView,
  StudiedResult,
  SubmissionView,
  SubmitAnswerRequest,
  WatchChangesRequest,
} from 'dsh-learn/types'
import type { ReactNode } from 'react'

// The Gateway uses this for both remote carrier loss and genuine Host faults.
export const GATEWAY_INTERNAL = 'gateway/internal'
export type PossibleCarrierFailure = { readonly kind: 'carrier-possible' }

export type Translate = (key: string) => string

export interface LocaleService {
  register: (ns: string, dicts: Record<string, Record<string, string>>) => () => void
  bind: (ns: string) => Translate
  getSnapshot: () => unknown
  subscribe: (listener: () => void) => () => void
}

interface TabDescriptor {
  id: string
  title: () => string
  description: () => string
  icon?: (size: number) => ReactNode
  single: boolean
  component: (props: { visible: boolean }) => ReactNode
}

interface BetterSidebarService {
  registerTab: (descriptor: TabDescriptor) => () => void
}

interface PanelContext {
  effect: (create: () => () => void | Promise<void>) => void
  locale: LocaleService
  betterSidebar: BetterSidebarService
}

type ReadReply<T> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly error: { readonly code: string; readonly details?: unknown } }

export type ListReply = ReadReply<CourseListPage>
export type CourseReply = ReadReply<CourseView>
export type CourseHeader = Pick<CourseView, 'courseId' | 'title' | 'shortDescription' | 'icon'>
export type ProgramReply = ReadReply<ProgramView>
export type StepReply = ReadReply<NativeStepView>

export interface ProgramRemote {
  getProgram: (request: GetProgramRequest, signal: AbortSignal) => Promise<ProgramReply>
}

export interface ResumeRemote {
  getResumeTarget: (
    request: GetResumeTargetRequest,
    signal: AbortSignal,
  ) => Promise<ReadReply<ResumeTarget>>
}

export interface StepRemote {
  getStep: (request: GetStepRequest, signal: AbortSignal) => Promise<StepReply>
}

export interface PlaceRemote {
  saveLastPlace: (
    request: SaveLastPlaceRequest,
    signal: AbortSignal,
  ) => Promise<ReadReply<LastPlaceView>>
}

export interface DraftRemote {
  saveDraft: (
    request: Omit<NativeSaveDraftRequest, 'answer'> & Pick<NativeDraftView, 'answer'>,
    signal: AbortSignal,
  ) => Promise<ReadReply<NativeDraftView>>
}

export interface ChoiceRemote {
  submitAnswer: (
    request: SubmitAnswerRequest,
    signal: AbortSignal,
  ) => Promise<ReadReply<SubmissionView>>
  resolveSubmission: (
    request: ResolveSubmissionRequest,
    signal: AbortSignal,
  ) => Promise<ReadReply<SubmissionView>>
  resetDraft: (request: ResetDraftRequest, signal: AbortSignal) => Promise<ReadReply<ExerciseView>>
}

export interface StudyRemote {
  markStudied: (
    request: MarkStudiedRequest,
    signal: AbortSignal,
  ) => Promise<ReadReply<StudiedResult>>
}

export interface PreferencesRemote {
  getPanelPreferences: (signal: AbortSignal) => Promise<ReadReply<PanelPreferencesView>>
  savePanelPreferences: (
    request: SavePanelPreferencesRequest,
    signal: AbortSignal,
  ) => Promise<ReadReply<PanelPreferencesView>>
}

export interface SourceRemote {
  getSource: (request: GetSourceRequest, signal: AbortSignal) => Promise<ReadReply<SourceView>>
}

export interface LibraryRemote {
  listCourses: (request: ListCoursesRequest, signal: AbortSignal) => Promise<ListReply>
  getCourse: (request: GetCourseRequest, signal: AbortSignal) => Promise<CourseReply>
  watchChanges: (request: WatchChangesRequest, signal: AbortSignal) => AsyncIterable<unknown>
}

interface StreamItem {
  readonly value: unknown
  readonly generation: number
  readonly signal: AbortSignal
  accept(): void
}

interface StreamOptions {
  readonly name: string
  open(signal: AbortSignal): AsyncIterable<unknown>
  ended(accepted: boolean): Error
  carrierFailed(): void
}

export interface RemoteStream extends AsyncIterable<StreamItem> {
  restart(): void
  dispose(): Promise<void>
}

interface RemoteService {
  $mount: (
    contribution: typeof import('dsh-learn/remote').default,
  ) => Promise<() => void | Promise<void>>
  $stream: (options: StreamOptions) => RemoteStream
}

interface ScopedPanelContext extends PanelContext {
  remote: RemoteService
  get(
    key: 'remote.dsh-learn',
  ): LibraryRemote &
    Partial<
      ProgramRemote &
        StepRemote &
        SourceRemote &
        StudyRemote &
        PlaceRemote &
        DraftRemote &
        ChoiceRemote &
        ResumeRemote &
        PreferencesRemote
    >
}

export interface ClientContext extends PanelContext {
  remote: RemoteService
  inject: (
    deps: string[],
    bind: (scope: ScopedPanelContext) => void,
  ) => { dispose: () => Promise<void> }
}
