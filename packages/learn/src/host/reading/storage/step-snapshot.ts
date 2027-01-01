import assert from 'node:assert/strict'

import { RECORD_READ_REASON, type RecordReadReason } from '../../../shared/course-read-errors.ts'
import { readPublishedChanges } from '../../authoring/index.ts'
import {
  type PublishedCourseStore,
  type PublishedModuleReaders,
  readPublishedModules,
} from '../../library/index.ts'
import {
  type ChoiceCheckBasis,
  choiceHistory,
  choiceStudyResult,
  type ChoiceSubmissionSubject,
  choiceSubmissionView,
  readCheckingChoice,
  readChoiceSubmissions,
} from '../../practice/index.ts'
import { classifyRecord } from '../../storage/record-envelope.ts'
import { recordReadReason } from '../../storage/record-read-errors.ts'
import type { RecordDiagnosticSink } from '../../storage/record-reader.ts'
import { StoreError } from '../../storage/store-error.ts'
import { readConfirmed } from '../../storage/store-write-errors.ts'
import type {
  ChoiceSpec,
  ChoiceVariantView,
  ExerciseView,
  GetResumeTargetRequest,
  GetStepRequest as StepRequest,
  ResolveSubmissionRequest,
} from '../../types.ts'
import {
  type ChoiceEdition,
  classifyChoiceDraft,
  shownChoiceSpec,
} from '../model/choice-exercise.ts'
import type { CourseFileUse } from '../model/file-link.ts'
import { resolveResumeTarget } from '../model/resume-target.ts'
import { locateStep, type PublishedModules } from '../model/step-navigation.ts'
import type { ChoiceVariantPorts, DraftAddress } from '../service/save-draft.ts'
import type { ReadBlock, SnapshotFailure, StepRead } from '../service/step.ts'
import { compositionKey } from './composition-record.ts'
import { compositionRecordContract } from './course-inventory.ts'
import {
  type ActiveCourse,
  confirmedCourseTables,
  readCourseDiagnostic,
  readCourseState,
  type ReadPendingCourseDeletion,
} from './course-read-facts.ts'
import { lastPlaceContract } from './last-place-repository.ts'
import { readStudyMetrics } from './published-study.ts'
import { parseStepContentRecord, stepContentKey } from './step-content-record.ts'
import { readExerciseCheck, readFixtureDraft, readStepEdition } from './step-edition.ts'
import type { createStoredText } from './stored-text.ts'
import { readStudiedMark, studiedMarkKey } from './studied-mark-record.ts'

type Store = Parameters<typeof readPublishedChanges>[0]
type Place = ReturnType<typeof locateStep>
type Pair = NonNullable<Place>['step']
type Content = NonNullable<ReturnType<typeof parseStepContentRecord>>
type Ref = Content['blocks'][number]['sources'][number]
type ExerciseSpec = NonNullable<Content['exercise']>
const isChoiceSpec = (spec: ExerciseSpec): spec is ChoiceSpec => spec.form.kind !== 'text'

type CheckKey = Exclude<ReturnType<typeof readExerciseCheck>, string>['key']
function choiceEdition(spec: ExerciseSpec, key: CheckKey): ChoiceEdition | undefined {
  if (isChoiceSpec(spec) && key.kind !== 'text') return { spec, correctIds: key.correctIds }
}

function checkMatchesForm(
  spec: ExerciseSpec,
  check: Exclude<ReturnType<typeof readExerciseCheck>, string>,
) {
  if (check.key.kind !== spec.form.kind) return false
  const choice = choiceEdition(spec, check.key)
  if (!choice) return true
  const { options, shownCount } = choice.spec.form
  const optionIds = new Set(options.map(({ itemId }) => itemId))
  if (choice.correctIds.some((id) => !optionIds.has(id))) return false
  if (check.mistakeNotes.some(({ itemId }) => !optionIds.has(itemId))) return false
  const { grading, maxPoints } = choice.spec
  if (grading.kind === 'exact') return true
  const parts = maxPoints / grading.pointsPerPart
  const count = shownCount ?? options.length
  const correctCount = choice.correctIds.length
  return parts <= Math.min(count, correctCount) && count - parts <= options.length - correctCount
}
type MatchSource = (candidate: Ref) => boolean
type SavedResume = Extract<
  Parameters<typeof resolveResumeTarget>[0],
  { awaitingDiagnostic: false }
>['saved']

class StepUnavailable extends Error {
  readonly outcome: Extract<SnapshotFailure, { kind: 'content-unavailable' }>
  constructor(outcome: StepUnavailable['outcome']) {
    super('Published content unavailable')
    this.outcome = outcome
  }
}

function unavailable(entity: 'course' | 'step-version', id: string, reason: RecordReadReason) {
  return new StepUnavailable({ kind: 'content-unavailable', entity, id, reason })
}

const stepMissing = (id: string) => ({ kind: 'entity-not-found', entity: 'step', id }) as const
const revisionId = (stepId: string, version: number) => `${stepId}/${String(version)}`

function readStepMark(store: Store, courseId: string, pair: Pair, report: RecordDiagnosticSink) {
  const { stepId, stepVersion } = pair
  const mark = readStudiedMark(store, courseId, stepId)
  if (mark.kind === 'missing') return null
  if (mark.kind === 'readable') {
    const { stepVersion, studiedAt } = mark.data
    return { stepVersion, studiedAt }
  }
  const { problem } = mark
  report({ table: 'studied_marks', key: studiedMarkKey(courseId, stepId), problem })
  // Damage can be repaired by an explicit new mark; a newer record cannot be interpreted here.
  if (problem === 'newer-version')
    throw unavailable('step-version', revisionId(stepId, stepVersion), recordReadReason(problem))
  return null
}

function courseGate(
  opening: PublishedCourseStore,
  courseId: string,
  report: RecordDiagnosticSink,
  state: ReturnType<typeof readCourseState>,
) {
  if (state.kind === 'course-unreadable') throw unavailable('course', courseId, state.reason)
  if (state.kind !== 'active') return state
  const diagnostic = readCourseDiagnostic(opening, state.course, report)
  if (typeof diagnostic !== 'boolean') throw unavailable('course', courseId, diagnostic)
  return diagnostic ? ({ kind: 'diagnostic-required', courseId } as const) : state
}

/**
 * Keep published evidence separate from preparation records. An unpublished composition can
 * explain why a known step cannot open, but cannot supply its content or source proof.
 * @param store Opening that owns the confirmed metadata and change history.
 * @param report Receives classified failures without their stored contents.
 * @param readers Owners of plan and composition classification.
 * @param readPending Separately acknowledged deletion state, before following any pointers.
 * @returns Synchronous evidence readers bound to one opening, before any text I/O.
 */
function takeSnapshot(
  store: Store,
  report: RecordDiagnosticSink,
  readers: PublishedModuleReaders,
  readPending?: ReadPendingCourseDeletion,
) {
  const opening = confirmedCourseTables(store)
  const read = (table: Parameters<PublishedCourseStore['table']>[0], key: string) =>
    opening.table(table).get(key)
  const readCourse = (courseId: string) => readCourseState(opening, courseId, report, readPending)
  const published = (course: ActiveCourse) => readPublishedModules(opening, course, readers)

  /**
   * Follow only pointers covered by the course's published change number and plan, not occupied slots.
   * @param course Active authority supplying the historical read limits.
   * @param contiguous Whether every predecessor is evidence for the requested ancestry.
   * @yields {NonNullable<ReturnType<typeof compositionRecordContract.parse>> | StepUnavailable}
   * A usable composition or a classified proof failure.
   */
  function* historyCompositions(course: ActiveCourse, contiguous = false) {
    const { courseId, changeNumber, currentPlanVersion, currentCompositions } = course
    const visited = new Set(
      currentCompositions.map(({ moduleId, compositionNumber }) =>
        compositionKey(courseId, moduleId, compositionNumber),
      ),
    )
    for (const { table, key, record: row } of readPublishedChanges(
      store,
      courseId,
      changeNumber,
      contiguous,
    )) {
      if (row.kind === 'unreadable') {
        report({ table, key, problem: row.problem })
        yield unavailable('course', courseId, recordReadReason(row.problem))
        continue
      }
      const limit = row.data.planVersion ?? currentPlanVersion
      for (const pointer of row.data.compositions) {
        const address = compositionKey(courseId, pointer.moduleId, pointer.compositionNumber)
        if (visited.has(address)) continue
        const { table, key, record } = readers.composition(read, courseId, pointer)
        const problem = record.kind === 'unreadable' ? record.problem : 'damaged'
        if (
          record.kind === 'unreadable' ||
          record.data.planVersion > Math.min(limit, currentPlanVersion)
        ) {
          report({ table, key, problem })
          yield unavailable('course', courseId, recordReadReason(problem))
          continue
        }
        visited.add(address)
        yield record.data
      }
    }
  }

  function* history(course: ActiveCourse, stepId: string) {
    for (const composition of historyCompositions(course)) {
      if (composition instanceof StepUnavailable) yield composition
      else {
        const pair = composition.lessons
          .flatMap(({ steps }) => steps)
          .find((step) => step.stepId === stepId)
        if (pair) yield pair
      }
    }
  }

  function publishedAuthority(course: ActiveCourse) {
    const { courseId } = course
    const authority = published(course)
    if (!('modules' in authority)) {
      report(authority)
      throw unavailable('course', courseId, recordReadReason(authority.problem))
    }
    return authority
  }

  function publishedSubject(course: ActiveCourse, stepId: string) {
    const authority = publishedAuthority(course)
    return {
      kind: 'published',
      ...authority,
      course,
      current: locateStep(authority.modules, stepId),
      previous: () => history(course, stepId),
      diagnostic: () => readCourseDiagnostic(opening, course, report),
    } as const
  }

  function lastPublishedAncestors(course: ActiveCourse, stepId: string) {
    for (const composition of historyCompositions(course, true)) {
      // A broken newer pointer could conceal the last placement; never guess with an older one.
      if (composition instanceof StepUnavailable) return composition
      const lesson = composition.lessons.find(({ steps }) =>
        steps.some((step) => step.stepId === stepId),
      )
      if (lesson) return { moduleId: composition.moduleId, lessonId: lesson.lessonId }
    }
  }

  function resolvePlace(course: ActiveCourse, modules: PublishedModules, stepId?: string) {
    let saved: SavedResume
    if (stepId !== undefined) {
      if (locateStep(modules, stepId)) saved = { kind: 'current', stepId }
      else {
        const ancestors = lastPublishedAncestors(course, stepId)
        if (ancestors instanceof StepUnavailable) return ancestors
        saved = { kind: 'removed', ancestors }
      }
    }
    return resolveResumeTarget({
      awaitingDiagnostic: false,
      courseId: course.courseId,
      modules,
      saved,
    })
  }

  return {
    historyCompositions,
    published,
    readCourse,
    publishedSubject,
    resolvePlace,
    resumeTarget(courseId: string) {
      const state = courseGate(opening, courseId, report, readCourse(courseId))
      if (state.kind === 'diagnostic-required')
        return resolveResumeTarget({ awaitingDiagnostic: true })
      if (state.kind !== 'active') return state
      const { course } = state
      const { modules } = publishedAuthority(course)
      const saved = readPublishedPlace(store, courseId, report)
      const target = resolvePlace(course, modules, saved?.stepId)
      return target instanceof StepUnavailable ? target.outcome : target
    },
    publication(courseId: string, stepId: string) {
      const state = readCourse(courseId)
      const gate = courseGate(opening, courseId, report, state)
      if (gate.kind !== 'active') return gate
      return publishedSubject(gate.course, stepId)
    },
    content(courseId: string, pair: Pair) {
      const { stepId, stepVersion, checkVersion } = pair
      const id = revisionId(stepId, stepVersion)
      const content = readStepEdition(opening, courseId, pair, report)
      if (typeof content === 'string') return unavailable('step-version', id, content)
      if (content.kind === 'text' && checkVersion === null) return { content, checkVersion }
      if (content.kind !== 'exercise' || checkVersion === null)
        return unavailable('step-version', id, RECORD_READ_REASON.damaged)
      const check = readExerciseCheck(opening, courseId, { ...pair, checkVersion }, report)
      if (typeof check === 'string') return unavailable('step-version', id, check)
      if (!checkMatchesForm(content.exercise, check))
        return unavailable('step-version', id, RECORD_READ_REASON.damaged)
      return { content, checkVersion, check }
    },
    draft: (content: Content) => readFixtureDraft(store, content, report),
    unprepared(course: ActiveCourse, modules: PublishedModules, stepId: string) {
      const unprepared = new Set(
        modules.filter(({ lessons }) => lessons === null).map(({ moduleId }) => moduleId),
      )
      if (!unprepared.size) return undefined
      const table = 'compositions'
      for (const [key, value] of opening.table(table).entries()) {
        if (!key.startsWith(`${course.courseId}/`)) continue
        const row = classifyRecord(key, value, compositionRecordContract)
        if (row.kind !== 'readable') continue
        const { moduleId, reason, planVersion, lessons } = row.data
        const preparing =
          reason === 'first-preparation' && planVersion === course.currentPlanVersion
        if (!preparing || !unprepared.has(moduleId)) continue
        if (lessons.some(({ steps }) => steps.some((item) => item.stepId === stepId)))
          return moduleId
      }
      return undefined
    },
  }
}

function readPublishedPlace(store: Store, courseId: string, report: RecordDiagnosticSink) {
  const table = 'last_places'
  // The native opening exposes the new row only after durability, and refuses reads on unknown state.
  const raw = readConfirmed(() => store.table(table).get(courseId))
  if (raw === undefined) return
  const saved = classifyRecord(courseId, raw, lastPlaceContract)
  if (saved.kind === 'unreadable') {
    report({ table, key: courseId, problem: saved.problem })
    return
  }
  return saved.data
}

/**
 * @param store The original confirmed opening, shared with the publisher and mark reader.
 * @param course Already-classified course authority, including its committed history bound.
 * @param modules Already-captured ordered publication; do not reread it for the caption.
 * @param awaitingDiagnostic The same capture's diagnostic gate.
 * @param report Metadata-only diagnostics for broken place/history records.
 * @param readers Feature owners of plan and composition classification.
 * @returns The recorded opening time and, only when proved, the current Continue step's lesson.
 */
export function readPublishedActivity(
  store: Store,
  course: ActiveCourse,
  modules: PublishedModules,
  awaitingDiagnostic: boolean,
  report: RecordDiagnosticSink,
  readers: PublishedModuleReaders,
): { lastActivityAt: string | null; lesson?: NonNullable<Place>['lesson'] } {
  const saved = readPublishedPlace(store, course.courseId, report)
  if (!saved) return { lastActivityAt: null }
  const activity = { lastActivityAt: saved.openedAt }
  if (awaitingDiagnostic) return activity
  const target = takeSnapshot(store, report, readers).resolvePlace(course, modules, saved.stepId)
  // Broken ancestry prevents a caption, not the known activity or readable course row.
  if (target instanceof StepUnavailable || target.kind !== 'step') return activity
  const place = locateStep(modules, target.stepId)
  // Every step target is located in these same captured modules: either the current step was
  // already found, or the resolver took a first step directly from a prepared lesson.
  assert.ok(place, 'Resume target belongs to the captured publication')
  return { ...activity, lesson: place.lesson }
}

type Publication = Extract<
  ReturnType<ReturnType<typeof takeSnapshot>['publication']>,
  { kind: 'published' }
>
function select({ stepVersion, presentationRevision }: StepRequest, publication: Publication) {
  const current = publication.current?.step
  const matches = (pair: Pair) =>
    pair.stepVersion === stepVersion &&
    (presentationRevision === undefined || pair.presentationRevision === presentationRevision)
  if (current && (stepVersion === undefined || matches(current)))
    return { pair: current, known: true }
  let known = current !== undefined
  for (const pair of publication.previous()) {
    if (pair instanceof StepUnavailable) throw pair
    if (stepVersion === undefined) return { pair: undefined, known: true }
    if (matches(pair)) return { pair, known: true }
    known = true
  }
  return { pair: undefined, known }
}

function* candidates(publication: Publication) {
  if (publication.current) yield publication.current.step
  yield* publication.previous()
}

type Snapshot = ReturnType<typeof takeSnapshot>
type ChoicePins = Parameters<ChoiceSubmissionSubject['basis']>[0]
type PickedChoice = {
  edition: ChoiceEdition
  check: Exclude<ReturnType<typeof readExerciseCheck>, string>
  checkVersion: number
}

/**
 * @param selectEdition The exact published selection, not an occupied uncommitted row.
 * @param snapshot The same opening's form and private check reader.
 * @param courseId The owning course of the selected presentation.
 * @param pinnedCheck The accepted check version on recovery, not today's key.
 * @returns A proved choice edition, or absence without substituting a newer presentation.
 */
function pickedChoice(
  selectEdition: () => Pair | undefined,
  snapshot: Snapshot,
  courseId: string,
  pinnedCheck?: number,
): PickedChoice | undefined {
  try {
    const pair = selectEdition()
    if (!pair) return
    const read = snapshot.content(courseId, {
      ...pair,
      checkVersion: pinnedCheck ?? pair.checkVersion,
    })
    if (read instanceof StepUnavailable) throw read
    if (read.checkVersion === null) return
    const edition = choiceEdition(read.content.exercise, read.check.key)
    if (edition) return { edition, check: read.check, checkVersion: read.checkVersion }
  } catch (error) {
    if (!(error instanceof StepUnavailable)) throw error
    if (pinnedCheck !== undefined) return
    throw new StoreError(error.outcome, error.message)
  }
}

function exactVariant(
  address: DraftAddress,
  choice: ChoiceEdition,
  id: string | null,
  variants?: ChoiceVariantPorts,
) {
  if (choice.spec.hasVariants !== (id !== null)) return undefined
  return id === null ? null : variants?.exact(address, choice, id)
}

function gradePlan(edition: ChoiceEdition, form: ChoiceSpec['form']): ChoiceCheckBasis['check'] {
  const { maxPoints, grading } = edition.spec
  const { kind, options } = form
  const core = {
    maxPoints,
    shownIds: options.map(({ itemId }) => itemId),
    correctIds: edition.correctIds,
  }
  // Strict choice publication already proves exact grading for single choice.
  if (kind === 'single-choice') return { ...core, kind, grading: { kind: 'exact' } }
  return { ...core, kind, grading }
}

/**
 * @param publication The addressed step's confirmed publication and history.
 * @param address Stable course and step identity.
 * @param snapshot Same-opening confirmation readers.
 * @param variants Existing immutable condition records; this operation never issues one.
 * @returns One pinned-check reader for native status, admission, reset projection and recovery.
 */
function choiceProof(
  publication: Publication,
  address: Pick<ResolveSubmissionRequest, 'courseId' | 'stepId'>,
  snapshot: Snapshot,
  variants?: ChoiceVariantPorts,
) {
  const current = publication.current?.step
  const selectPair = (pins: Partial<ChoicePins>) =>
    select({ ...address, ...pins }, publication).pair
  /**
   * @param pins The seen presentation and condition.
   * @param acceptedCheckVersion Once accepted, recover only this immutable check version.
   * @returns Exact shown form and private grade plan, or no provable choice.
   */
  function basis(pins: ChoicePins, acceptedCheckVersion?: number): ChoiceCheckBasis | undefined {
    const checkVersion = acceptedCheckVersion ?? current?.checkVersion ?? undefined
    const selectEdition = () => {
      const selected = selectPair(pins)
      if (!selected || checkVersion === undefined) return selected
      return { ...selected, checkVersion }
    }
    const choice = pickedChoice(selectEdition, snapshot, address.courseId, acceptedCheckVersion)
    if (!choice) return
    const variantAddress = { ...address, stepVersion: pins.stepVersion }
    const variant = exactVariant(variantAddress, choice.edition, pins.variantId, variants)
    if (variant === undefined) return
    const { form, maxPoints } = shownChoiceSpec(choice.edition.spec, variant)
    const { correctComment, incorrectComment, mistakeNotes } = choice.check
    return {
      form,
      variant,
      maxPoints,
      sameForm:
        current?.stepVersion === pins.stepVersion &&
        current.presentationRevision === pins.presentationRevision &&
        variant === null,
      checkVersion: choice.checkVersion,
      check: gradePlan(choice.edition, form),
      correctComment,
      incorrectComment,
      mistakeNotes,
    }
  }
  return {
    basis,
    knownVariant: (pins: ChoicePins) => {
      const { stepVersion, variantId } = pins
      const choice = pickedChoice(() => selectPair({ stepVersion }), snapshot, address.courseId)
      if (!choice) return variantId === null
      return (
        exactVariant({ ...address, stepVersion }, choice.edition, variantId, variants) !== undefined
      )
    },
  }
}

/**
 * @param proof The confirmed choice edition lookup for this step.
 * @param submission Persisted immutable pins, including the key version.
 * @returns A proved snapshot, without treating damaged dependencies as a newer condition.
 */
function retainedChoice(
  proof: ReturnType<typeof choiceProof>,
  submission: ChoicePins & { acceptedCheckVersion: number },
) {
  try {
    return proof.basis(submission, submission.acceptedCheckVersion)
  } catch (error) {
    if (error instanceof StoreError && error.outcome.kind === 'content-unavailable') return
    throw error
  }
}

function choiceDiagnostic({ course, diagnostic }: Publication) {
  const outcome = diagnostic()
  if (typeof outcome !== 'boolean') {
    const error = unavailable('course', course.courseId, outcome)
    throw new StoreError(error.outcome, error.message)
  }
  if (outcome) return { kind: 'diagnostic-required', courseId: course.courseId } as const
}

function basisForStep(
  publication: Publication,
  address: Pick<ResolveSubmissionRequest, 'courseId' | 'stepId'>,
  snapshot: Snapshot,
  store: Store,
  report: RecordDiagnosticSink,
  variants?: ChoiceVariantPorts,
) {
  const proof = choiceProof(publication, address, snapshot, variants)
  const { course, modules } = publication
  return {
    knownVariant: proof.knownVariant,
    basis: proof.basis,
    retained: (pins: ChoicePins & { acceptedCheckVersion: number }) => retainedChoice(proof, pins),
    metrics: () => readStudyMetrics(store, course, modules, report),
  }
}

function choiceLearning(
  rows: ReturnType<typeof readChoiceSubmissions>,
  address: DraftAddress,
  spec: ChoiceSpec,
  rules: ActiveCourse['rules'],
  current: boolean,
  view: Pick<ChoiceSubmissionSubject, 'retained' | 'metrics'>,
) {
  const history = choiceHistory(rows, address)
  const study = choiceStudyResult(history, spec.maxPoints, rules)
  const { latest, unreadableCount } = history
  if (!current) return { ...study, warnBeforeSubmit: false, lastSubmission: null, unreadableCount }
  const metrics = latest?.state === 'graded' ? view.metrics() : null
  const lastSubmission = latest
    ? choiceSubmissionView(latest, view.retained(latest), study, current, metrics)
    : null
  return { ...study, lastSubmission, unreadableCount }
}

function matchContent({ blocks }: Content, matches: MatchSource) {
  for (const block of blocks) {
    const ref = block.sources.find(matches)
    if (ref) return ref
  }
  return undefined
}

type ContentReader = Pick<ReturnType<typeof takeSnapshot>, 'content'>

/**
 * @param publication Independently proved course history, never occupied draft addresses.
 * @param snapshot Exact form and draft readers in the same opening.
 * @param stepVersion The current semantic version, excluded from the earlier answer search.
 * @param variants Exact reads of previously issued choice conditions.
 * @returns A readable earlier answer with its own published form and condition, if proved.
 */
function previousAnswer(
  publication: Publication,
  snapshot: Pick<ReturnType<typeof takeSnapshot>, 'content' | 'draft'>,
  stepVersion: number,
  variants?: ChoiceVariantPorts,
): ExerciseView['previousAnswer'] {
  if (stepVersion === 1) return null
  try {
    return provePreviousAnswer(publication, snapshot, stepVersion, variants)
  } catch (error) {
    // History is optional; a native refusal here does not make the current edition unreadable.
    if (!(error instanceof StoreError)) throw error
    if (error.outcome.kind !== 'storage-unavailable' || error.outcome.reason !== 'read-failed') {
      throw error
    }
    return null
  }
}

/**
 * @param publication The independently proved publication trail of the selected step.
 * @param snapshot Readers from the same current opening.
 * @param stepVersion Exclude this semantic edition and anything newer.
 * @param variants Exact reads of previously issued choice conditions.
 * @returns The latest separately proved edition with a readable draft, if any.
 */
function provePreviousAnswer(
  publication: Publication,
  snapshot: Pick<ReturnType<typeof takeSnapshot>, 'content' | 'draft'>,
  stepVersion: number,
  variants?: ChoiceVariantPorts,
): ExerciseView['previousAnswer'] {
  for (const pair of publication.previous()) {
    if (pair instanceof StepUnavailable || pair.stepVersion >= stepVersion) continue
    const edition = snapshot.content(publication.course.courseId, pair)
    if (edition instanceof StepUnavailable || edition.checkVersion === null) continue
    const slot = snapshot.draft(edition.content)
    if (typeof slot === 'string' || slot.state !== 'loaded') continue
    const answer = previousDraft(edition.content, edition.check.key, slot.draft, variants)
    if (answer) return answer
  }
  return null
}

function previousDraft(
  content: Content & { exercise: ExerciseSpec },
  key: CheckKey,
  draft: Extract<ExerciseView['draft'], { state: 'loaded' }>['draft'],
  variants?: ChoiceVariantPorts,
) {
  const { answer, updatedAt, stepVersion } = draft
  const { exercise } = content
  if (answer.kind !== exercise.form.kind) return
  const previous = { answer, updatedAt, stepVersion }
  const choice = choiceEdition(exercise, key)
  if (!choice) return { ...previous, shownForm: exercise.form, variant: null }
  const { draft: slot, variant } = classifyChoiceDraft(
    { state: 'loaded', draft },
    choice.spec,
    (variantId) => previousVariant(content, choice, variantId, variants),
  )
  if (slot.state !== 'loaded') return
  return { ...previous, shownForm: shownChoiceSpec(choice.spec, variant).form, variant }
}

function previousVariant(
  address: DraftAddress,
  choice: ChoiceEdition,
  variantId: string,
  variants?: ChoiceVariantPorts,
) {
  try {
    return variants?.exact(address, choice, variantId)
  } catch (error) {
    if (error instanceof StoreError && error.outcome.kind === 'content-unavailable') return
    throw error
  }
}

function* publishedPairs(
  snapshot: ReturnType<typeof takeSnapshot>,
  course: ActiveCourse,
  modules: PublishedModules,
) {
  for (const module of modules) {
    for (const lesson of module.lessons ?? []) yield* lesson.steps
  }
  for (const composition of snapshot.historyCompositions(course)) {
    if (composition instanceof StepUnavailable) continue
    for (const lesson of composition.lessons) yield* lesson.steps
  }
}

function usesImage(
  snapshot: ReturnType<typeof takeSnapshot>,
  course: ActiveCourse,
  modules: PublishedModules,
  fileId: string,
) {
  const { courseId } = course
  const visited = new Set<string>()
  for (const pair of publishedPairs(snapshot, course, modules)) {
    const key = stepContentKey(courseId, pair.stepId, pair.stepVersion, pair.presentationRevision)
    if (visited.has(key)) continue
    visited.add(key)
    const content = snapshot.content(courseId, pair)
    if (content instanceof StepUnavailable) continue
    if (content.content.blocks.some((block) => block.kind === 'image' && block.fileId === fileId))
      return true
  }
  return false
}

/**
 * A valid match can stand despite unrelated damaged history; without a match, damage prevents
 * claiming the source was never published.
 * @param publication The current and past pointers proved by one course authority.
 * @param snapshot Exact content reader for those pointers in the same opening.
 * @param matches Tests the supplied reference against a stored candidate.
 * @returns Proved source identity, a definitive mismatch, or absence of readable candidates.
 */
function proveSource(publication: Publication, snapshot: ContentReader, matches: MatchSource) {
  const { courseId, changeNumber } = publication.course
  const visited = new Set<string>()
  let firstFailure: StepUnavailable | undefined
  for (const candidate of candidates(publication)) {
    if (candidate instanceof StepUnavailable) {
      firstFailure ??= candidate
      continue
    }
    const { stepId, stepVersion, presentationRevision } = candidate
    const key = stepContentKey(courseId, stepId, stepVersion, presentationRevision)
    if (visited.has(key)) continue
    const content = snapshot.content(courseId, candidate)
    if (content instanceof StepUnavailable) {
      firstFailure ??= content
      continue
    }
    visited.add(key)
    const ref = matchContent(content.content, matches)
    if (ref) return { kind: 'published', courseId, changeNumber, ref } as const
  }
  if (firstFailure) throw firstFailure
  return visited.size ? ({ kind: 'unmatched' } as const) : undefined
}

async function capture<T>(
  signal: AbortSignal | undefined,
  operation: () => T | Promise<T>,
): Promise<T | SnapshotFailure> {
  signal?.throwIfAborted()
  try {
    const outcome = await operation()
    signal?.throwIfAborted()
    return outcome
  } catch (error) {
    signal?.throwIfAborted()
    if (error instanceof StepUnavailable) return error.outcome
    if (error instanceof StoreError && error.outcome.kind === 'storage-unavailable')
      return error.outcome
    throw error
  }
}

/**
 * Attribute a broken stored text dependency to the opened step revision, not the private blob.
 * @param content The classified published presentation whose block order is retained.
 * @param text The same opening's verified text reader.
 * @param signal Cancellation checked before beginning each block read.
 * @returns Renderable blocks with text expanded and image references still unprojected.
 */
async function readBlocks(
  content: Content,
  text: ReturnType<typeof createStoredText>['read'],
  signal?: AbortSignal,
): Promise<ReadBlock[]> {
  const { courseId, stepId, stepVersion } = content
  try {
    const blocks: ReadBlock[] = []
    for (const block of content.blocks) {
      signal?.throwIfAborted()
      if (block.kind === 'image') blocks.push(block)
      else {
        const { text: stored, ...metadata } = block
        blocks.push({ ...metadata, markdown: await text(courseId, stored) })
      }
    }
    return blocks
  } catch (error) {
    if (!(error instanceof StoreError) || error.outcome.kind !== 'content-unavailable') throw error
    throw new StepUnavailable({
      ...error.outcome,
      entity: 'step-version',
      id: revisionId(stepId, stepVersion),
    })
  }
}

/**
 * No attempt or scoring workflow exists for the fixture; its result facts are empty.
 * @param spec Public fixture form, never the private check content.
 * @param checkVersion Proved version of the check.
 * @param draft The separate read outcome of the draft for this edition.
 * @param previousAnswer Separately proved earlier work, never used to initialize the draft.
 * @param rules Confirmed rules of the course.
 * @param variant The projected public condition, never a private check.
 * @returns The fixture's read-only exercise view.
 */
function fixtureView(
  spec: ExerciseView['spec'],
  checkVersion: number,
  draft: ExerciseView['draft'],
  previousAnswer: ExerciseView['previousAnswer'],
  rules: ActiveCourse['rules'],
  variant: ChoiceVariantView | null = null,
): ExerciseView {
  const { countingRule, attemptLimit: limit } = rules
  return {
    spec,
    checkVersion,
    draft,
    countingRule,
    openTests: [],
    dataset: null,
    variant,
    budget: { limit, used: 0, reserved: 0, remaining: limit },
    effective: {
      points: 0,
      maxPoints: spec.maxPoints,
      completed: false,
      bestAttemptNumber: null,
      lastAttemptNumber: null,
      lastPoints: null,
      completedByAttemptNumber: null,
    },
    warnBeforeSubmit: false,
    previousAnswer,
    lastSubmission: null,
    unreadableCount: 0,
    practice: null,
    review: null,
  }
}

/**
 * A historical read never issues a new variant or exposes its saved answer. A current draft's
 * exact variant wins even if an interrupted reset has already acknowledged a newer variant.
 * @param edition The proved authored form and grading inputs.
 * @param address Exact version to use for variant lookup or issuance.
 * @param draft Classified draft for this current version, or no draft for history.
 * @param current Whether the selected semantic edition is still current.
 * @param variants The same opening's condition variants, in the held course scope.
 * @param signal Bounds issuance before dispatch.
 * @returns Form and draft projected without exposing the private ordering inputs.
 */
async function choiceStudy(
  edition: ChoiceEdition,
  address: DraftAddress,
  draft: ExerciseView['draft'],
  current: boolean,
  variants: ChoiceVariantPorts | undefined,
  signal: AbortSignal,
) {
  const classified = classifyChoiceDraft(draft, edition.spec, (variantId) =>
    variants?.exact(address, edition, variantId),
  )
  let { variant } = classified
  if (edition.spec.hasVariants && variants && variant === null) {
    variant = variants.latest(address, edition) ?? null
    if (current && variant === null) variant = await variants.issue(address, edition, signal)
  }
  return { draft: classified.draft, variant, spec: shownChoiceSpec(edition.spec, variant) }
}

/**
 * Existing marks belong only to theory. Choice drafts follow the semantic version, not a pure
 * presentation revision; the existing text fixture keeps its exact-presentation rule.
 * @param edition The already proved content and check version.
 * @param current Whether the publication still points to this exact edition.
 * @param read Bound readers for mark and draft slots in the same opening.
 * @param read.studied Reads the first confirmed theory mark.
 * @param read.draft Reads the one draft for the proved semantic edition.
 * @param read.previousAnswer Reads a separate possible earlier answer.
 * @param read.variants Read and, if needed, issue the proved choice condition.
 * @param read.learning Reads confirmed attempt facts for the shown choice.
 * @param rules The same publication's course rules.
 * @param currentVersion Whether the proof is for the current semantic version.
 * @param signal Current course scope for issuance.
 * @returns The fixture exercise or theory's mark without reading the unrelated slot.
 */
async function readStepStudy(
  edition: Exclude<ReturnType<ReturnType<typeof takeSnapshot>['content']>, StepUnavailable>,
  current: boolean,
  read: {
    studied: () => ReturnType<typeof readStepMark>
    draft: () => ReturnType<typeof readFixtureDraft>
    previousAnswer: () => ExerciseView['previousAnswer']
    variants?: ChoiceVariantPorts | undefined
    learning: (
      address: DraftAddress,
      spec: ChoiceSpec,
    ) => Pick<
      ExerciseView,
      'budget' | 'effective' | 'lastSubmission' | 'unreadableCount' | 'warnBeforeSubmit'
    >
  },
  rules: ActiveCourse['rules'],
  currentVersion: boolean,
  signal: AbortSignal,
) {
  const { content, checkVersion } = edition
  if (checkVersion === null) return { studied: current ? read.studied() : null }
  const choice = choiceEdition(content.exercise, edition.check.key)
  const showInput = choice ? currentVersion : current
  const draft = showInput ? read.draft() : ({ state: 'none' } as const)
  if (typeof draft === 'string')
    throw unavailable('step-version', revisionId(content.stepId, content.stepVersion), draft)
  const earlier = showInput ? read.previousAnswer() : null
  const publicDraft =
    draft.state === 'loaded' ? { state: 'loaded' as const, draft: draft.draft } : draft
  if (choice) {
    const subject = await choiceStudy(
      choice,
      content,
      publicDraft,
      currentVersion,
      read.variants,
      signal,
    )
    return {
      studied: null,
      exercise: {
        ...fixtureView(subject.spec, checkVersion, subject.draft, earlier, rules, subject.variant),
        ...read.learning(content, choice.spec),
      },
    }
  }
  return {
    studied: null,
    exercise: fixtureView(content.exercise, checkVersion, publicDraft, earlier, rules),
  }
}

/**
 * @param store The ready native profile opening, held by Host composition during the read.
 * @param report The private record diagnostic sink.
 * @param readers The existing ordered metadata readers.
 * @param text The existing full StoredText reader for the same opening.
 * @param readPending The same opening's authoritative deletion status.
 * @param variants Condition variants already bound to this opening and course order.
 * @returns Step and source reads that capture their deciding facts synchronously before any await.
 */
export function bindStepSnapshot(
  store: Store,
  report: RecordDiagnosticSink,
  readers: PublishedModuleReaders,
  text: ReturnType<typeof createStoredText>['read'],
  readPending?: ReadPendingCourseDeletion,
  variants?: ChoiceVariantPorts,
) {
  const snapshot = takeSnapshot(store, report, readers, readPending)
  const missingSubject = ({ course, modules }: Publication, stepId: string, known: boolean) => {
    const courseId = course.courseId
    const moduleId = known ? undefined : snapshot.unprepared(course, modules, stepId)
    return moduleId
      ? ({ kind: 'module-not-prepared', courseId, moduleId } as const)
      : stepMissing(stepId)
  }
  return {
    readResumeTarget: ({ courseId }: GetResumeTargetRequest, signal?: AbortSignal) =>
      capture(signal, () => snapshot.resumeTarget(courseId)),
    /**
     * The mark action needs current placement, but a repeat must not run the diagnostic gate.
     * @param request The exact course and stable step addresses.
     * @param request.courseId The owning course address.
     * @param request.stepId The stable requested step address.
     * @param signal Bounds the decision facts to this operation's lifetime.
     * @returns Publication-only evidence and the deferred diagnostic check for a first mark.
     */
    readStudiedSubject: (
      { courseId, stepId }: Pick<StepRequest, 'courseId' | 'stepId'>,
      signal: AbortSignal,
    ) => {
      return capture(signal, () => {
        const state = snapshot.readCourse(courseId)
        if (state.kind === 'course-unreadable') throw unavailable('course', courseId, state.reason)
        if (state.kind !== 'active') return state
        const publication = snapshot.publishedSubject(state.course, stepId)
        const { current, diagnostic } = publication
        if (!current) {
          // A removed step is not restored by an unpublished preparation or its old mark.
          const { known } = select({ courseId, stepId }, publication)
          return missingSubject(publication, stepId, known)
        }
        const { step, lesson } = current
        return {
          kind: 'current',
          moduleId: lesson.moduleId,
          lessonId: lesson.lessonId,
          stepVersion: step.stepVersion,
          stepKind: step.checkVersion === null ? 'text' : 'exercise',
          diagnostic,
        } as const
      })
    },
    /**
     * @param address The stable step whose current placement, not current input, is required.
     * @param address.courseId Course whose confirmed placement and deletion status decide.
     * @param address.stepId Step, even for replay of a historical accepted version.
     * @returns Separate placement, diagnostic and pinned proof, with no learner write.
     */
    readChoiceSubject: ({ courseId, stepId }: ResolveSubmissionRequest) => {
      try {
        const state = snapshot.readCourse(courseId)
        if (state.kind === 'course-unreadable') throw unavailable('course', courseId, state.reason)
        if (state.kind !== 'active') return state
        const publication = snapshot.publishedSubject(state.course, stepId)
        const step = publication.current?.step
        if (!step) return stepMissing(stepId)
        return {
          kind: 'subject',
          stepVersion: step.stepVersion,
          stepKind: step.checkVersion === null ? 'text' : 'exercise',
          rules: state.course.rules,
          diagnostic: () => choiceDiagnostic(publication),
          ...basisForStep(publication, { courseId, stepId }, snapshot, store, report, variants),
        } satisfies ChoiceSubmissionSubject
      } catch (error) {
        if (error instanceof StepUnavailable) throw new StoreError(error.outcome, error.message)
        throw error
      }
    },
    /**
     * Resolve only the current published address; form proof runs after version and kind checks.
     * @param request The owning course and stable step addresses.
     * @param request.courseId The owning course address.
     * @param request.stepId The stable requested step address.
     * @param signal Bounds the decision facts to this operation's lifetime.
     * @returns Current draft admission or a scoped refusal without reading the answer.
     */
    readDraftSubject: (
      { courseId, stepId }: Pick<StepRequest, 'courseId' | 'stepId'>,
      signal: AbortSignal,
    ) =>
      capture(signal, () => {
        const publication = snapshot.publication(courseId, stepId)
        if (publication.kind !== 'published') return publication
        const step = publication.current?.step
        if (!step) {
          const { known } = select({ courseId, stepId }, publication)
          return missingSubject(publication, stepId, known)
        }
        return {
          kind: 'current',
          stepVersion: step.stepVersion,
          stepKind: step.checkVersion === null ? 'text' : 'exercise',
          /** @returns Private edition proof after the mutating request passes version admission. */
          proveForm() {
            const edition = snapshot.content(courseId, step)
            if (!(edition instanceof StepUnavailable)) {
              // The draft command admits only the exercise pointer from this same snapshot.
              assert(edition.checkVersion !== null)
              const { content, checkVersion } = edition
              const choice = choiceEdition(content.exercise, edition.check.key)
              if (!choice) return
              return {
                kind: 'choice',
                ...choice,
                checking: () => readCheckingChoice(store, content),
                /** @returns The reset projection retaining earlier confirmed learning facts. */
                prepareView() {
                  const earlier = previousAnswer(publication, snapshot, step.stepVersion, variants)
                  const view = basisForStep(publication, content, snapshot, store, report, variants)
                  const learning = choiceLearning(
                    readChoiceSubmissions(store),
                    content,
                    choice.spec,
                    publication.course.rules,
                    true,
                    view,
                  )
                  return (
                    draft: Extract<ExerciseView['draft'], { state: 'loaded' }>['draft'],
                    variant: ChoiceVariantView | null,
                  ): ExerciseView => ({
                    ...fixtureView(
                      shownChoiceSpec(choice.spec, variant),
                      checkVersion,
                      { state: 'loaded', draft },
                      earlier,
                      publication.course.rules,
                      variant,
                    ),
                    ...learning,
                  })
                },
              } as const
            }
            const { outcome } = edition
            // A newer form or check makes the course read-only for saving, not for step projection.
            if (outcome.reason === 'record-newer') {
              return { ...outcome, entity: 'course', id: courseId } as const
            }
            return outcome
          },
        } as const
      }),
    readStructuredImageUse(courseId: string, fileId: string): CourseFileUse | undefined {
      // The file's UUID identifies bytes, not a step; inspect the proved compositions.
      const state = snapshot.readCourse(courseId)
      if (state.kind !== 'active') return undefined
      const publication = snapshot.published(state.course)
      if (
        'modules' in publication &&
        usesImage(snapshot, state.course, publication.modules, fileId)
      )
        return { kind: 'structured-image', courseId, fileId }
      return undefined
    },
    /**
     * Resolve the precise current or historical pointer before awaiting text. Only a wholly unknown
     * step can use preparation evidence to explain why it is not published yet.
     * @param request The validated address and optional historical version selection.
     * @param signal Lifetime that bounds the evidence capture and the result of text I/O.
     * @returns Reading facts with the exact opened revision, or the boundary's refusal.
     */
    readStep: (request: StepRequest, signal?: AbortSignal): Promise<StepRead> => {
      return capture(signal, async () => {
        const { courseId, stepId, stepVersion } = request
        const publication = snapshot.publication(courseId, stepId)
        if (publication.kind !== 'published') return publication
        const { course, current } = publication
        const { pair, known } = select(request, publication)
        if (!pair) {
          if (known && stepVersion !== undefined)
            return {
              kind: 'entity-not-found',
              entity: 'step-version',
              id: revisionId(stepId, stepVersion),
            } as const
          return missingSubject(publication, stepId, known)
        }
        const edition = snapshot.content(courseId, pair)
        if (edition instanceof StepUnavailable) return edition.outcome
        const study = await readStepStudy(
          edition,
          pair === current?.step,
          {
            studied: () => readStepMark(store, courseId, pair, report),
            draft: () => snapshot.draft(edition.content),
            previousAnswer: () => previousAnswer(publication, snapshot, pair.stepVersion, variants),
            variants,
            learning: (address, spec) => {
              const rows = readChoiceSubmissions(store)
              const view = basisForStep(publication, address, snapshot, store, report, variants)
              return choiceLearning(
                rows,
                address,
                spec,
                course.rules,
                pair.stepVersion === current?.step.stepVersion,
                view,
              )
            },
          },
          course.rules,
          pair.stepVersion === current?.step.stepVersion,
          signal ?? new AbortController().signal,
        )
        const blocks = await readBlocks(edition.content, text, signal)
        return {
          kind: 'snapshot',
          authority: { courseId, changeNumber: course.changeNumber },
          courseTitle: course.title,
          current,
          stepVersion: pair.stepVersion,
          presentationRevision: pair.presentationRevision,
          blocks,
          ...study,
        } as const
      })
    },
    findPublishedSource: (
      courseId: string,
      stepId: string,
      matches: MatchSource,
      signal?: AbortSignal,
    ) => {
      return capture(signal, () => {
        const publication = snapshot.publication(courseId, stepId)
        if (publication.kind !== 'published') return publication
        return proveSource(publication, snapshot, matches) ?? stepMissing(stepId)
      })
    },
  }
}
