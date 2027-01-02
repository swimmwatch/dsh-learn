import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { mkdtemp, realpath, rm } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setImmediate } from 'node:timers/promises'
import { pathToFileURL } from 'node:url'

import type { TypertGateway, TypertGatewayService } from '@deepseek-ai/dsh-api-gateway'
import type { ClientRemote } from '@deepseek-ai/dsh-api-gateway/client'
import {
  type PeerScope,
  RemoteError,
  type RemoteResult,
  type RemoteStreamHandle,
} from '@deepseek-ai/dsh-typert-protocol'
import { expect, test, vi } from 'vitest'

import manifest from '../../../packages/learn/package.json' with { type: 'json' }
import * as Host from '../../../packages/learn/src/host/index.ts'
import { parseCourseRecord } from '../../../packages/learn/src/host/library/storage/course-record.ts'
import { parseModuleCompositionRecord } from '../../../packages/learn/src/host/reading/storage/composition-record.ts'
import type { DshLearnService } from '../../../packages/learn/src/host/rpc.ts'
import { nativeDomain } from '../../../packages/learn/src/host/storage/native-domain.ts'
import { envelopeSchema } from '../../../packages/learn/src/host/storage/record-envelope.ts'
import type {
  ChangeEvent,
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
} from '../../../packages/learn/src/host/types.ts'
import { initializeReadingFixture } from '../../fixtures/sample-course/reading-fixture.ts'
import {
  courseId,
  initializeProfile,
  publication,
  stepId as draftCourseId,
} from '../../fixtures/storage/course-crash-profile.ts'
import { type Context, withNativeStore } from '../fixtures/native-store.ts'

type Plugin = { default: (ctx: Context) => void }
type ClientConnection = {
  installConnection(
    ctx: Context,
    options: {
      transport: {
        fetch(input: string | URL, init: RequestInit): Promise<Response>
        openStream: (
          endpoint: string,
          payload: unknown,
          signal: AbortSignal,
          uplink?: AsyncIterable<unknown>,
        ) => AsyncIterable<unknown>
      }
    },
  ): void
}
type HostConnection = {
  browserPeer: PeerScope
  createSharedFetchHandler(channel: '/api'): {
    fetch(request: Request, peer: PeerScope): Promise<Response>
  }
}

function matchesRelease(value: unknown): boolean {
  return (
    value !== null &&
    typeof value === 'object' &&
    'name' in value &&
    'version' in value &&
    value.name === '@deepseek-ai/dsh' &&
    value.version === manifest.engines.dsh
  )
}

function nativeEntries() {
  const dir = process.env.DSH_INSTALL_DIR
  if (!dir) return
  try {
    const path = join(dir, 'package.json')
    if (!matchesRelease(JSON.parse(readFileSync(path, 'utf8')))) return
    const resolve = createRequire(path).resolve
    return {
      registry: resolve('@deepseek-ai/dsh-typert-registry'),
      access: resolve('@deepseek-ai/dsh-api-remote-access'),
      gateway: resolve('@deepseek-ai/dsh-api-gateway'),
      remote: resolve('@deepseek-ai/dsh-api-gateway/client'),
      host: resolve('@deepseek-ai/dsh-client-connection'),
      client: resolve('@deepseek-ai/dsh-client-connection/client'),
    }
  } catch (error) {
    if (error instanceof Error && 'code' in error) {
      if (['ENOENT', 'MODULE_NOT_FOUND'].includes(String(error.code))) return
    }
    throw error
  }
}

const entries = nativeEntries()
const load = async <T>(path: string) => (await import(pathToFileURL(path).href)) as T
const product = new URL('../../../packages/learn/', import.meta.url)

const stepId = '0eb337a4-d7da-4576-afc7-e090e6e5c7bf'
const moduleId = '799f85d4-daec-4d51-8487-0c99a72672cb'
const movedLesson = '82cfb5de-bb8d-4c64-9e83-64f2983780ef'
const materialId = '93e371c6-5518-4d58-bf62-3b3667e2a41e'
const at = '2026-01-02T03:04:05.000Z'
const ref = {
  materialId,
  materialVersion: 1,
  resultNumber: null,
  locator: { kind: 'whole', label: 'Whole source', start: null, end: null },
  fragmentKind: 'verbatim',
} as const

/**
 * The sample writer does not accept refs. Install the source records, then pin them from the
 * test-owned published step so the native read sees a reference, not just stored material.
 * @param facility - Open native storage containing the fixture publication.
 */
async function seedPublishedSource(facility: Context['storageDomain']) {
  const store = facility.get('dsh_learn')
  assert.ok(store)
  const materialKey = `${courseId}/${materialId}`
  await store.table('materials').put(materialKey, {
    v: 1,
    owner: courseId,
    data: {
      courseId,
      materialId,
      title: 'Geometry notes',
      kind: 'link',
      addedBy: 'learner',
      purpose: 'basis',
      storedState: 'recorded',
      packageTransfer: 'forbidden',
      packagedState: null,
      firstReadVersion: 1,
      acceptedVersions: [],
      sourceLocation: null,
      transcriptOf: null,
      addedAt: at,
    },
  })
  await store.table('material_versions').put(`${materialKey}/1`, {
    v: 1,
    owner: courseId,
    data: {
      courseId,
      materialId,
      materialVersion: 1,
      origin: { address: 'https://example.test/geometry', readAt: at },
      checksum: `sha256:${'42'.repeat(32)}`,
      copyState: 'none',
      copyFileIds: [],
      noCopyReason: 'No local copy',
      volume: { pages: null, durationSeconds: null, byteSize: null },
      storedState: 'received',
      erasedResultNumber: null,
      createdAt: at,
    },
  })
  const owner = `${courseId}/${stepId}`
  const key = `${owner}/1/0`
  const table = store.table('step_contents')
  const record = table.get(key) as { v: number; owner: string; data: { blocks: object[] } }
  const blocks = record.data.blocks.map((block) => ({ ...block, sources: [ref] }))
  await table.put(key, { ...record, data: { ...record.data, blocks } })
}

type StepAndSource = {
  getStep(request: GetStepRequest): Promise<RemoteResult<NativeStepView>>
  getSource(request: GetSourceRequest): Promise<RemoteResult<SourceView>>
}

type ReadingClient = StepAndSource & {
  getPanelPreferences(): Promise<RemoteResult<PanelPreferencesView>>
  savePanelPreferences(
    request: SavePanelPreferencesRequest,
  ): Promise<RemoteResult<PanelPreferencesView>>
  getProgram(request: GetProgramRequest): Promise<RemoteResult<ProgramView>>
  getResumeTarget(request: GetResumeTargetRequest): Promise<RemoteResult<ResumeTarget>>
  listCourses(request: ListCoursesRequest): Promise<RemoteResult<CourseListPage>>
  getCourse(request: GetCourseRequest): Promise<RemoteResult<CourseView>>
  markStudied(request: MarkStudiedRequest): Promise<RemoteResult<StudiedResult>>
  saveLastPlace(request: SaveLastPlaceRequest): Promise<RemoteResult<LastPlaceView>>
  saveDraft(request: NativeSaveDraftRequest): Promise<RemoteResult<NativeDraftView>>
  resetDraft(request: ResetDraftRequest): Promise<RemoteResult<ExerciseView>>
  watchChanges(request: WatchChangesRequest): RemoteStreamHandle<ChangeEvent, never>
}

/** @param rpc The same authenticated generated owner contribution as the ordinary reading calls. */
async function expectPanelPreferences(rpc: ReadingClient) {
  await expect(rpc.getPanelPreferences()).resolves.toStrictEqual({
    ok: true,
    value: { lastCourseId: null, outlineVisible: true },
  })
  // @ts-expect-error Deliberately pass the wrong wire type to the generated contribution.
  await expect(rpc.savePanelPreferences({ outlineVisible: 'false' })).resolves.toMatchObject({
    ok: false,
    error: { code: 'gateway/input-invalid' },
  })
  await expect(rpc.savePanelPreferences({})).resolves.toMatchObject({
    ok: false,
    error: {
      code: 'dsh-learn/invalid-input',
      details: {
        issues: [
          { path: 'lastCourseId', reason: 'required', limit: null },
          { path: 'outlineVisible', reason: 'required', limit: null },
        ],
      },
    },
  })
  await expect(
    rpc.savePanelPreferences({ lastCourseId: draftCourseId, outlineVisible: false }),
  ).resolves.toMatchObject({
    ok: false,
    error: { code: 'dsh-learn/course-not-found', details: { courseId: draftCourseId } },
  })
  const expected = { ok: true, value: { lastCourseId: courseId, outlineVisible: false } }
  await expect(
    rpc.savePanelPreferences({ lastCourseId: courseId, outlineVisible: false }),
  ).resolves.toStrictEqual(expected)
  await expect(rpc.savePanelPreferences({ outlineVisible: false })).resolves.toStrictEqual(expected)
  await expect(rpc.getPanelPreferences()).resolves.toStrictEqual(expected)
}

// eslint-disable-next-line jsdoc-length/require-jsdoc -- Two independent literal wire expectations; neither reply drives the other.
async function expectReading(rpc: StepAndSource) {
  await expect(rpc.getStep({ courseId, stepId })).resolves.toStrictEqual({
    ok: true,
    value: {
      courseId,
      courseTitle: 'Native geometry',
      stepId,
      stepVersion: 1,
      presentationRevision: 0,
      isCurrentVersion: true,
      lesson: {
        moduleId: '799f85d4-daec-4d51-8487-0c99a72672cb',
        lessonId: 'b98e60f6-c9ba-45cb-9f2d-2ae78cb48334',
        title: 'Native geometry',
        number: '1.1',
      },
      position: 1,
      next: { kind: 'program' },
      kind: 'text',
      completed: false,
      studied: null,
      video: null,
      exercise: null,
      blocks: [
        {
          kind: 'text',
          blockId: 'body',
          markdown: 'Triangle',
          modelSupplement: false,
          sources: [{ ref, title: 'Geometry notes', olderVersion: false, available: true }],
        },
      ],
    },
  })
  await expect(rpc.getSource({ courseId, stepId, ref })).resolves.toStrictEqual({
    ok: true,
    value: {
      ref,
      title: 'Geometry notes',
      olderVersion: false,
      availability: 'original-only',
      files: [],
      originalUrl: 'https://example.test/geometry',
      excerpt: null,
      noCopyReason: 'No local copy',
      readAt: at,
    },
  })
}

/**
 * Check the confirmed mark against the deciding record and its independent consumers.
 * @param rpc The generated contribution connected to the native owner endpoint.
 * @param store The isolated profile's actual native domain.
 */
async function expectMark(rpc: ReadingClient, store: Context['storageDomain']) {
  const marks = store.get('dsh_learn')?.table('studied_marks')
  assert.ok(marks)
  const request = { courseId, stepId, stepVersion: 1 }
  for (const id of [draftCourseId, materialId]) {
    await expect(rpc.markStudied({ ...request, courseId: id })).resolves.toMatchObject({
      ok: false,
      error: { code: 'dsh-learn/course-not-found', details: { courseId: id } },
    })
  }
  await expect(rpc.markStudied({ ...request, stepVersion: 0 })).resolves.toMatchObject({
    ok: false,
    error: {
      code: 'dsh-learn/invalid-input',
      details: { issues: [{ path: 'stepVersion', reason: 'too-small', limit: 1 }] },
    },
  })
  await expect(rpc.markStudied({ ...request, stepVersion: 2 })).resolves.toMatchObject({
    ok: false,
    error: {
      code: 'dsh-learn/step-version-outdated',
      details: { stepId, requestedVersion: 2, currentVersion: 1 },
    },
  })
  // @ts-expect-error A dynamic caller can send the wrong field type, but the Gateway must refuse it.
  await expect(rpc.markStudied({ ...request, stepVersion: '1' })).resolves.toMatchObject({
    ok: false,
    error: { code: 'gateway/input-invalid' },
  })
  expect([...marks.entries()]).toEqual([])
  const startedAt = Date.now()
  const result = await rpc.markStudied(request)
  assert.ok(result.ok)
  const { studiedAt } = result.value.studied
  expect(new Date(studiedAt).toISOString()).toBe(studiedAt)
  expect(Date.parse(studiedAt)).toBeGreaterThanOrEqual(startedAt)
  expect(Date.parse(studiedAt)).toBeLessThanOrEqual(Date.now())
  const studied = { stepVersion: 1, studiedAt }
  const metrics = {
    progressPercent: 100,
    score: 0,
    maxScore: 1,
    preparedMaxScore: 1,
    passThreshold: 1,
    passed: false,
    thresholdReachable: true,
  }
  const lesson = {
    lessonId: 'b98e60f6-c9ba-45cb-9f2d-2ae78cb48334',
    number: '1.1',
    title: 'Native geometry',
    completedSteps: 1,
    totalSteps: 1,
    score: 0,
    maxPoints: 0,
    completed: true,
    steps: [{ stepId, position: 1, kind: 'text', exerciseType: null, completed: true }],
  }
  expect(result.value).toStrictEqual({ studied, lesson, metrics })
  expect([...marks.entries()]).toStrictEqual([
    [
      `${courseId}/${stepId}`,
      {
        v: 1,
        owner: courseId,
        data: { courseId, stepId, ...studied },
      },
    ],
  ])
  await expect(rpc.getStep({ courseId, stepId })).resolves.toMatchObject({
    ok: true,
    value: {
      courseId,
      stepId,
      stepVersion: 1,
      presentationRevision: 0,
      position: 1,
      completed: true,
      studied,
    },
  })
  await expect(rpc.getProgram({ courseId })).resolves.toMatchObject({
    ok: true,
    value: { changeNumber: 1, metrics, modules: [{ lessons: [lesson] }] },
  })
  await expect(rpc.getCourse({ courseId })).resolves.toMatchObject({
    ok: true,
    value: { changeNumber: 1, metrics, section: 'in-progress' },
  })
  await expect(rpc.listCourses({ search: 'geometry' })).resolves.toMatchObject({
    ok: true,
    value: { items: [{ courseId, metrics, section: 'in-progress' }] },
  })
  await expect(rpc.markStudied({ ...request, stepVersion: 2 })).resolves.toStrictEqual(result)
}

/**
 * @param rpc The generated contribution using the native owner endpoint.
 * @returns The last acknowledged opening, for the reopened native domain.
 */
async function expectLastPlace(rpc: ReadingClient) {
  const place = { courseId, stepId }
  // @ts-expect-error This intentionally exercises native wire decoding, not the typed service.
  await expect(rpc.saveLastPlace({ ...place, stepId: 1 })).resolves.toMatchObject({
    ok: false,
    error: { code: 'gateway/input-invalid' },
  })
  await expect(rpc.saveLastPlace({ ...place, stepId: 'invalid' })).resolves.toMatchObject({
    ok: false,
    error: {
      code: 'dsh-learn/invalid-input',
      details: { issues: [{ path: 'stepId', reason: 'format', limit: null }] },
    },
  })
  await expect(rpc.saveLastPlace({ ...place, stepId: draftCourseId })).resolves.toMatchObject({
    ok: false,
    error: { code: 'dsh-learn/entity-not-found', details: { entity: 'step', id: draftCourseId } },
  })
  const startedAt = Date.now()
  const first = await rpc.saveLastPlace(place)
  assert.ok(first.ok)
  const { openedAt } = first.value
  expect(new Date(openedAt).toISOString()).toBe(openedAt)
  expect(Date.parse(openedAt)).toBeGreaterThanOrEqual(startedAt)
  expect(Date.parse(openedAt)).toBeLessThanOrEqual(Date.now())
  expect(first.value).toStrictEqual({ ...place, openedAt })
  const repeat = await rpc.saveLastPlace(place)
  assert.ok(repeat.ok)
  expect(Date.parse(repeat.value.openedAt)).toBeGreaterThan(Date.parse(openedAt))
  expect(repeat.value).toStrictEqual({ ...place, openedAt: repeat.value.openedAt })
  return repeat.value
}

/** @param rpc The normal generated owner contribution, before the first confirmed opening. */
async function expectResumeBeforePlace(rpc: ReadingClient) {
  // @ts-expect-error Deliberately test the native decoder with the wrong wire type.
  await expect(rpc.getResumeTarget({ courseId: 1 })).resolves.toMatchObject({
    ok: false,
    error: { code: 'gateway/input-invalid' },
  })
  await expect(rpc.getResumeTarget({ courseId: 'invalid' })).resolves.toMatchObject({
    ok: false,
    error: {
      code: 'dsh-learn/invalid-input',
      details: { issues: [{ path: 'courseId', reason: 'format', limit: null }] },
    },
  })
  await expect(rpc.getResumeTarget({ courseId: draftCourseId })).resolves.toMatchObject({
    ok: false,
    error: { code: 'dsh-learn/course-not-found', details: { courseId: draftCourseId } },
  })
  await expect(rpc.getResumeTarget({ courseId })).resolves.toStrictEqual({
    ok: true,
    value: { kind: 'step', reason: 'first-step', stepId },
  })
}

/**
 * The old lesson and newer moved lesson disagree about ancestry; only the last committed pointer
 * containing the step can establish that the lesson survives the next publication.
 * @param rpc The normal generated owner contribution with a saved opening.
 * @param learner The native publisher on the same profile opening.
 * @param facility The fixture's native store, used only to stage unreadable evidence.
 */
async function expectResumeAfterMove(
  rpc: ReadingClient,
  learner: DshLearnService,
  facility: Context['storageDomain'],
) {
  await expect(
    learner.publishCourseContent(
      publication('Native geometry', 'Moved', 1, {
        moduleId,
        lessonId: movedLesson,
        stepId,
      }),
    ),
  ).resolves.toEqual({ kind: 'confirmed', changeNumber: 2 })
  await expect(rpc.getResumeTarget({ courseId })).resolves.toStrictEqual({
    ok: true,
    value: { kind: 'step', reason: 'last-place', stepId },
  })
  await expect(
    learner.publishCourseContent(
      publication('Native geometry', 'Replacement', 2, {
        moduleId,
        lessonId: movedLesson,
        stepId: draftCourseId,
      }),
    ),
  ).resolves.toEqual({ kind: 'confirmed', changeNumber: 3 })
  const store = facility.get('dsh_learn')
  assert.ok(store)
  // This occupied slot is above the deciding publication number and cannot invalidate its proof.
  await store.table('course_changes').put(`${courseId}/4`, { v: 1, owner: courseId, data: {} })
  await expect(rpc.getResumeTarget({ courseId })).resolves.toStrictEqual({
    ok: true,
    value: { kind: 'step', reason: 'step-removed', stepId: draftCourseId },
  })
  const changes = store.table('course_changes')
  const moved = changes.get(`${courseId}/2`)
  assert.ok(moved)
  const place = store.table('last_places').get(courseId)
  // Without change 2, the earlier composition can name the wrong lesson for this same step.
  await changes.delete(`${courseId}/2`)
  await expect(rpc.getResumeTarget({ courseId })).resolves.toMatchObject({
    ok: false,
    error: {
      code: 'dsh-learn/content-unavailable',
      details: { entity: 'course', id: courseId, reason: 'record-damaged' },
    },
  })
  expect(changes.get(`${courseId}/2`)).toBeUndefined()
  expect(store.table('last_places').get(courseId)).toStrictEqual(place)
  await changes.put(`${courseId}/2`, moved)

  const older = changes.get(`${courseId}/1`)
  assert.ok(older)
  await changes.delete(`${courseId}/1`)
  // Change 2 already proves the latest ancestry. A gap below it is not consumed by this read.
  await expect(rpc.getResumeTarget({ courseId })).resolves.toStrictEqual({
    ok: true,
    value: { kind: 'step', reason: 'step-removed', stepId: draftCourseId },
  })
  await changes.put(`${courseId}/1`, older)
}

/**
 * @param rpc The same owner route after the course's publication changed.
 * @param facility The fixture's native opening whose occupied place remains unchanged by lookup.
 */
async function expectUnreadablePlaceFallback(
  rpc: ReadingClient,
  facility: Context['storageDomain'],
) {
  const store = facility.get('dsh_learn')
  assert.ok(store)
  const table = store.table('last_places')
  const saved = table.get(courseId)
  assert.ok(saved)
  const unreadable = { v: 1, owner: courseId, data: { courseId, stepId: 'damaged', openedAt: at } }
  await table.put(courseId, unreadable)
  await expect(rpc.getResumeTarget({ courseId })).resolves.toStrictEqual({
    ok: true,
    value: { kind: 'step', reason: 'first-step', stepId: draftCourseId },
  })
  expect(table.get(courseId)).toStrictEqual(unreadable)
  await table.put(courseId, saved)
}

const exerciseCourse = 'f5b0d12e-bc67-4a81-b800-000000100000'
const exerciseStep = 'f5b0d12e-bc67-4a81-b800-000000100215'
const exerciseAddress = { courseId: exerciseCourse, stepId: exerciseStep }
const exerciseOwner = `${exerciseCourse}/${exerciseStep}`
const exerciseDraftKey = `${exerciseOwner}/1`
type ChoiceRpc = Pick<ReadingClient, 'getStep' | 'getProgram' | 'saveDraft' | 'resetDraft'>
type SubmissionRpc = {
  submitAnswer(request: SubmitAnswerRequest): Promise<RemoteResult<SubmissionView>>
  resolveSubmission(request: ResolveSubmissionRequest): Promise<RemoteResult<SubmissionView>>
}

/**
 * @param facility Test-owned SQLite opening containing the published exercise address.
 * @param mode Preserve the sample maximum or author a zero-point shuffled condition.
 * @returns The original records for tests which restore the exercise after their assertions.
 */
async function installChoice(facility: Context['storageDomain'], mode: 'fixed' | 'zero-shuffle') {
  const store = facility.get('dsh_learn')
  assert(store)
  const checks = store.table('exercise_checks')
  const contents = store.table('step_contents')
  const contentKey = `${exerciseDraftKey}/0`
  const checkKey = `${exerciseDraftKey}/1`
  const edition = envelopeSchema.parse(contents.get(contentKey))
  const check = envelopeSchema.parse(checks.get(checkKey))
  assert(edition.data && typeof edition.data === 'object' && 'exercise' in edition.data)
  assert(check.data && typeof check.data === 'object' && 'content' in check.data)
  assert(check.data.content && typeof check.data.content === 'object')
  const spec = edition.data.exercise
  assert(spec && typeof spec === 'object')
  const options = [
    { itemId: 'b', markdown: '**Second**' },
    { itemId: 'a', markdown: 'First' },
  ]
  const shuffled = mode === 'zero-shuffle'
  const form = { kind: 'single-choice', options, shuffled, shownCount: null }
  const exercise = { ...spec, form, ...(shuffled ? { hasVariants: true, maxPoints: 0 } : {}) }
  await contents.put(contentKey, {
    ...edition,
    v: 3,
    data: { ...edition.data, exercise },
  })
  await checks.put(checkKey, {
    ...check,
    v: 2,
    data: {
      ...check.data,
      content: {
        ...check.data.content,
        key: { kind: 'single-choice', correctIds: ['a'] },
        correctComment: 'private acknowledgement',
      },
    },
  })
  const drafts = store.table('drafts')
  const originalDraft = drafts.get(exerciseDraftKey)
  await drafts.delete(exerciseDraftKey)
  return {
    store,
    contents,
    checks,
    drafts,
    contentKey,
    checkKey,
    edition,
    check,
    spec,
    form,
    originalDraft,
  }
}

/**
 * @param rpc Native Reading calls, either direct or generated.
 * @param facility The isolated opening containing the published exercise address.
 * @param seam The built wire needs the ordinary path; source probes the distinct failure rules.
 * @param checkWire Native submission assertions while this authored choice remains installed.
 */
async function expectFixedChoice(
  rpc: ChoiceRpc,
  facility: Context['storageDomain'],
  seam: 'source' | 'wire',
  checkWire?: () => Promise<void>,
) {
  const {
    store,
    contents,
    checks,
    drafts,
    contentKey,
    checkKey,
    edition,
    check,
    spec,
    form,
    originalDraft,
  } = await installChoice(facility, 'fixed')
  try {
    const reply = await rpc.getStep(exerciseAddress)
    expect(reply).toMatchObject({
      ok: true,
      value: { exercise: { spec: { form }, variant: null, draft: { state: 'none' } } },
    })
    expect(JSON.stringify(reply)).not.toMatch(/correctIds|mistakeNotes|private acknowledgement/u)
    if (seam === 'wire') {
      await expectChoiceWireWrite(rpc)
      await checkWire?.()
      return
    }
    await expectChoiceEditionRefusals(rpc, store)
    await expectChoiceInputRefusals(rpc)
    await expect(
      rpc.saveDraft({
        ...exerciseAddress,
        stepVersion: 1,
        revision: 0,
        variantId: null,
        answer: { kind: 'single-choice', optionIds: ['b'] },
      }),
    ).resolves.toMatchObject({
      ok: true,
      value: { revision: 1, answer: { kind: 'single-choice', optionIds: ['b'] } },
    })
    await expect(
      rpc.saveDraft({
        ...exerciseAddress,
        stepVersion: 1,
        revision: 1,
        variantId: null,
        answer: { kind: 'single-choice', optionIds: [] },
      }),
    ).resolves.toMatchObject({
      ok: true,
      value: { revision: 2, variantId: null, answer: { kind: 'single-choice', optionIds: [] } },
    })
    await expectChoiceDraftCorrection(rpc, store, 'save')
    await expectChoiceDraftCorrection(rpc, store, 'reset')
    const future = { v: 3, owner: exerciseOwner, data: { opaque: true } }
    await drafts.put(exerciseDraftKey, future)
    await expect(
      rpc.resetDraft({ ...exerciseAddress, stepVersion: 1, revision: 1 }),
    ).resolves.toMatchObject({
      ok: false,
      error: {
        code: 'dsh-learn/content-unavailable',
        message: 'Обновите плагин.',
        details: { entity: 'course', id: exerciseCourse, reason: 'record-newer' },
      },
    })
    expect(drafts.get(exerciseDraftKey)).toStrictEqual(future)
    await drafts.delete(exerciseDraftKey)
    await contents.put(contentKey, {
      ...edition,
      v: 3,
      data: {
        ...edition.data,
        exercise: { ...spec, hasVariants: true, form: { ...form, shuffled: true } },
      },
    })
    await expectChoiceReset(rpc, store)
  } finally {
    await contents.put(contentKey, edition)
    await checks.put(checkKey, check)
    if (originalDraft === undefined) await drafts.delete(exerciseDraftKey)
    else await drafts.put(exerciseDraftKey, originalDraft)
  }
}

const nativeSubmissionId = 'c65af7ea-a64c-4c7a-a59a-e5716f720398'
const nativeChoiceRequest = {
  ...exerciseAddress,
  submissionId: nativeSubmissionId,
  stepVersion: 1,
  presentationRevision: 0,
  variantId: null,
  answer: { kind: 'single-choice', optionIds: ['a'] },
}

/** @param rpc The mounted generated Client, including the actual native stream. */
async function expectChoiceSubmissionWire(rpc: ReadingClient & SubmissionRpc) {
  const stream = rpc.watchChanges({ after: null })
  const events = stream[Symbol.asyncIterator]()
  try {
    const opening = await events.next()
    assert(!opening.done && opening.value.topic === 'opened')
    const { epoch, sequence } = opening.value.cursor
    const value = await rpc.submitAnswer(nativeChoiceRequest)
    expect(value).toMatchObject({
      ok: true,
      value: {
        submissionId: nativeSubmissionId,
        status: 'accepted',
        rejection: null,
        stepVersion: 1,
        presentationRevision: 0,
        answer: {
          answer: { kind: 'single-choice', optionIds: ['a'] },
          variant: null,
          shownForm: null,
        },
        attempt: null,
        metrics: null,
        budget: { used: 0, reserved: 1 },
      },
    })
    expect(JSON.stringify(value)).not.toMatch(/correctIds|mistakeNotes|private acknowledgement/u)
    for (const [offset, status] of ['accepted', 'checking', 'graded'].entries()) {
      await expect(events.next()).resolves.toStrictEqual({
        done: false,
        value: {
          topic: 'submission',
          ...exerciseAddress,
          submissionId: nativeSubmissionId,
          status,
          cursor: { epoch, sequence: sequence + offset + 1 },
        },
      })
    }
    await expect(events.next()).resolves.toStrictEqual({
      done: false,
      value: {
        topic: 'progress',
        ...exerciseAddress,
        cursor: { epoch, sequence: sequence + 4 },
      },
    })
    const resolved = await rpc.resolveSubmission({
      ...exerciseAddress,
      submissionId: nativeSubmissionId,
    })
    const effective = { points: 1, completed: true, bestAttemptNumber: 1, lastAttemptNumber: 1 }
    expect(resolved).toMatchObject({
      ok: true,
      value: {
        status: 'graded',
        presentationRevision: 0,
        budget: { used: 1, reserved: 0 },
        effective,
        attempt: {
          attemptNumber: 1,
          presentationRevision: 0,
          verdict: 'correct',
          result: {
            points: 1,
            success: true,
            checkVersion: 1,
            comment: 'private acknowledgement',
            assessedBy: 'formal',
            correctParts: null,
          },
        },
      },
    })
    expect(JSON.stringify(resolved)).not.toMatch(/correctIds|mistakeNotes/u)
    const outline = await rpc.getProgram({ courseId: exerciseCourse })
    assert(outline.ok)
    const theory = outline.value.modules
      .flatMap(({ lessons }) => lessons.flatMap(({ steps }) => steps))
      .find(({ kind }) => kind === 'text')
    assert(theory)
    await expect(
      rpc.submitAnswer({ ...nativeChoiceRequest, stepId: theory.stepId }),
    ).resolves.toMatchObject({
      ok: false,
      error: {
        code: 'dsh-learn/entity-not-found',
        details: { entity: 'submission', id: nativeSubmissionId },
      },
    })
    await expect(
      rpc.submitAnswer({
        ...nativeChoiceRequest,
        stepId: theory.stepId,
        submissionId: '4a576b47-f670-4a3f-99ba-f9db6d2fb22a',
      }),
    ).resolves.toMatchObject({
      ok: false,
      error: {
        code: 'dsh-learn/wrong-step-kind',
        details: { stepId: theory.stepId, kind: 'text' },
      },
    })
    await expect(
      rpc.resolveSubmission({ ...exerciseAddress, submissionId: 'invalid' }),
    ).resolves.toMatchObject({
      ok: false,
      error: {
        code: 'dsh-learn/invalid-input',
        details: { issues: [{ path: 'submissionId', reason: 'format', limit: null }] },
      },
    })
    await expect(
      rpc.submitAnswer({ ...nativeChoiceRequest, submissionId: 'invalid' }),
    ).resolves.toMatchObject({
      ok: false,
      error: {
        code: 'dsh-learn/invalid-input',
        details: { issues: [{ path: 'submissionId', reason: 'format', limit: null }] },
      },
    })
    const changedPayload = {
      ...nativeChoiceRequest,
      stepVersion: 0,
      presentationRevision: -1,
      answer: { kind: 'text', optionIds: [] },
    }
    await expect(rpc.submitAnswer(changedPayload)).resolves.toStrictEqual(resolved)
    await expect(
      rpc.submitAnswer({ ...changedPayload, submissionId: '4a576b47-f670-4a3f-99ba-f9db6d2fb22a' }),
    ).resolves.toMatchObject({
      ok: false,
      error: {
        code: 'dsh-learn/invalid-input',
        details: {
          issues: [
            { path: 'stepVersion', reason: 'too-small', limit: 1 },
            { path: 'presentationRevision', reason: 'too-small', limit: 0 },
          ],
        },
      },
    })
    await expect(rpc.getStep(exerciseAddress)).resolves.toMatchObject({
      ok: true,
      value: {
        completed: true,
        exercise: { lastSubmission: { submissionId: nativeSubmissionId }, effective },
      },
    })
    const course = await rpc.getCourse({ courseId: exerciseCourse })
    const program = await rpc.getProgram({ courseId: exerciseCourse })
    expect(course).toMatchObject({ ok: true, value: { metrics: { score: 1 } } })
    assert(course.ok && program.ok)
    expect(course.value.metrics).toStrictEqual(program.value.metrics)
    await expect(
      rpc.resetDraft({ ...exerciseAddress, stepVersion: 1, revision: 2 }),
    ).resolves.toMatchObject({
      ok: true,
      value: { effective, budget: { used: 1, reserved: 0 } },
    })
    await expect(events.next()).resolves.toStrictEqual({
      done: false,
      value: {
        topic: 'draft',
        ...exerciseAddress,
        revision: 3,
        cursor: { epoch, sequence: sequence + 5 },
      },
    })
  } finally {
    stream.dispose()
  }
}

/** @param rpc The built service through the actual generated Client. */
async function expectChoiceWireWrite(rpc: ChoiceRpc) {
  const address = { ...exerciseAddress, stepVersion: 1 }
  await expect(rpc.resetDraft({ ...address, revision: 0 })).resolves.toMatchObject({
    ok: true,
    value: {
      variant: null,
      draft: {
        state: 'loaded',
        draft: {
          revision: 1,
          answer: { kind: 'single-choice', optionIds: [] },
        },
      },
    },
  })
  await expect(
    rpc.saveDraft({
      ...address,
      variantId: null,
      revision: 1,
      answer: { kind: 'single-choice', optionIds: ['b'] },
    }),
  ).resolves.toMatchObject({
    ok: true,
    value: { revision: 2, variantId: null, answer: { kind: 'single-choice', optionIds: ['b'] } },
  })
}

function choiceEditionFixture(rawEdition: unknown, rawCheck: unknown) {
  const edition = envelopeSchema.parse(rawEdition)
  const check = envelopeSchema.parse(rawCheck)
  assert(edition.data && typeof edition.data === 'object' && 'exercise' in edition.data)
  assert(check.data && typeof check.data === 'object' && 'content' in check.data)
  const editionData = edition.data
  const checkData = check.data
  const { exercise } = editionData
  const { content } = checkData
  assert(exercise && typeof exercise === 'object' && 'form' in exercise)
  assert(exercise.form && typeof exercise.form === 'object' && 'options' in exercise.form)
  assert(content && typeof content === 'object')
  return { edition, check, editionData, checkData, exercise, content, form: exercise.form }
}

/**
 * Check structural editions as well as a readable key that disagrees with its form.
 * @param rpc Native Reading service for the published fixed choice.
 * @param store Its isolated native store.
 */
async function expectChoiceEditionRefusals(
  rpc: ChoiceRpc,
  store: NonNullable<ReturnType<Context['storageDomain']['get']>>,
) {
  const contents = store.table('step_contents')
  const checks = store.table('exercise_checks')
  const key = `${exerciseDraftKey}/0`
  const checkKey = `${exerciseDraftKey}/1`
  const { edition, check, editionData, checkData, exercise, content, form } = choiceEditionFixture(
    contents.get(key),
    checks.get(checkKey),
  )
  const options = [
    { itemId: 'a', markdown: 'A' },
    { itemId: 'b', markdown: 'B' },
    { itemId: 'c', markdown: 'C' },
  ]
  const parts = { kind: 'per-part', pointsPerPart: 2 }
  const multiple = { kind: 'multiple-choice', options, shuffled: false, shownCount: 2 }
  const putEdition = (patch: object, version = 3) =>
    contents.put(key, {
      ...edition,
      v: version,
      data: { ...editionData, exercise: { ...exercise, ...patch } },
    })
  const putCheck = (patch: object, version = 2) =>
    checks.put(checkKey, {
      ...check,
      v: version,
      data: { ...checkData, content: { ...content, ...patch } },
    })
  const refuse = () =>
    expect(rpc.getStep(exerciseAddress)).resolves.toMatchObject({
      ok: false,
      error: {
        code: 'dsh-learn/content-unavailable',
        details: { entity: 'step-version', reason: 'record-damaged' },
      },
    })
  try {
    await putEdition({}, 2)
    await refuse()
    for (const patch of [
      { hasVariants: true },
      { hasVariants: true, form: { ...form, shownCount: 3 } },
      { grading: parts, maxPoints: 2 },
      { form: multiple, grading: parts, hasVariants: true, maxPoints: 0 },
      { form: multiple, grading: parts, hasVariants: true, maxPoints: 3 },
    ]) {
      await putEdition(patch)
      await refuse()
    }
    await contents.put(key, edition)
    await putCheck({}, 1)
    await refuse()
    await putCheck({ key: { kind: 'multiple-choice', correctIds: ['a'] } })
    await refuse()
    await expect(rpc.getProgram({ courseId: exerciseCourse })).resolves.toMatchObject({
      ok: false,
      error: { code: 'dsh-learn/content-unavailable', details: { reason: 'record-damaged' } },
    })
    for (const patch of [
      { key: { kind: 'single-choice', correctIds: ['a', 'b'] } },
      { key: { kind: 'single-choice', correctIds: ['absent'] } },
      { mistakeNotes: [{ itemId: 'absent', message: 'Not an option' }] },
    ]) {
      await putCheck(patch)
      await refuse()
    }
    await putEdition({ form: multiple, grading: parts, hasVariants: true, maxPoints: 4 })
    await putCheck({ key: { kind: 'multiple-choice', correctIds: ['a'] } })
    await refuse()
    await putEdition({
      form: { ...multiple, shownCount: null, shuffled: true },
      grading: parts,
      hasVariants: true,
      maxPoints: 2,
    })
    await putCheck({ key: { kind: 'multiple-choice', correctIds: ['a', 'b'] } })
    await refuse()
    // A compatible per-part edition has exactly one correct and one wrong option shown.
    await putEdition({ form: multiple, grading: parts, hasVariants: true, maxPoints: 2 })
    const read = await rpc.getStep(exerciseAddress)
    assert(read.ok && read.value.kind === 'exercise')
    const { spec, variant } = read.value.exercise
    expect(spec.form.kind).toBe('multiple-choice')
    assert('options' in spec.form && variant)
    expect([
      ['a', 'c'],
      ['b', 'c'],
    ]).toContainEqual(spec.form.options.map(({ itemId }) => itemId))
    await store.table('condition_variants').delete(`${exerciseDraftKey}/${variant.variantId}`)
  } finally {
    await contents.put(key, edition)
    await checks.put(checkKey, check)
  }
}

/**
 * Transport accepts the fields; Reading rejects invalid structure and out-of-form selections.
 * @param rpc Authenticated Reading client for the published fixed choice.
 */
async function expectChoiceInputRefusals(rpc: ChoiceRpc) {
  const request = { ...exerciseAddress, stepVersion: 1, revision: 0, variantId: null }
  const single = { kind: 'single-choice' as const, optionIds: ['b'] }
  const reject = (variantId: string | null, answer: NativeSaveDraftRequest['answer']) =>
    rpc.saveDraft({ ...request, variantId, answer })
  await expect(reject('invalid', { ...single, optionIds: ['b', 'b'] })).resolves.toMatchObject({
    ok: false,
    error: {
      code: 'dsh-learn/invalid-input',
      details: {
        issues: [
          { path: 'variantId', reason: 'unknown-value', limit: null },
          { path: 'answer.optionIds', reason: 'too-large', limit: 1 },
          { path: 'answer.optionIds.1', reason: 'duplicate', limit: null },
        ],
      },
    },
  })
  for (const [variantId, answer, path] of [
    [null, { kind: 'text', value: 'b' }, 'answer.kind'],
    [null, { kind: 'multiple-choice', optionIds: ['b'] }, 'answer.kind'],
    ['c17416dd-2dad-41ed-a16d-da3bed82b5e0', single, 'variantId'],
    [null, { ...single, optionIds: ['unshown'] }, 'answer.optionIds.0'],
  ] satisfies [string | null, NativeSaveDraftRequest['answer'], string][]) {
    await expect(reject(variantId, answer)).resolves.toMatchObject({
      ok: false,
      error: {
        code: 'dsh-learn/invalid-input',
        details: { issues: [{ path, reason: 'unknown-value', limit: null }] },
      },
    })
  }
  await expect(rpc.getStep(exerciseAddress)).resolves.toMatchObject({
    ok: true,
    value: { exercise: { draft: { state: 'none' } } },
  })
}

/**
 * A failed read is correctable even when the occupied row decodes, and does not authorize
 * replacement until the native preservation write has acknowledged the original JSON.
 * @param rpc Authenticated Reading client for the fixed choice form.
 * @param store Its isolated native store.
 * @param correction The draft operation replacing the unreadable answer.
 */
async function expectChoiceDraftCorrection(
  rpc: ChoiceRpc,
  store: NonNullable<ReturnType<Context['storageDomain']['get']>>,
  correction: 'save' | 'reset',
) {
  const address = { ...exerciseAddress, stepVersion: 1 }
  const broken = {
    v: 2,
    owner: exerciseOwner,
    data: {
      ...address,
      variantId: null,
      answer: { kind: 'single-choice', optionIds: ['unshown'] },
      revision: correction === 'save' ? 7 : 8,
      updatedAt: at,
      resetFromRevision: null,
    },
  }
  const drafts = store.table('drafts')
  const originals = store.table('set_aside_records')
  await drafts.put(exerciseDraftKey, broken)
  await expect(rpc.getStep(exerciseAddress)).resolves.toMatchObject({
    ok: true,
    value: { exercise: { variant: null, draft: { state: 'failed' } } },
  })
  const answer = { kind: 'single-choice', optionIds: correction === 'save' ? ['b'] : [] } as const
  const correct = () =>
    correction === 'save'
      ? rpc.saveDraft({ ...address, revision: 0, variantId: null, answer: { ...answer } })
      : rpc.resetDraft({ ...address, revision: 17 })
  const before = new Map(originals.entries())
  using preserve = vi.spyOn(originals, 'put').mockRejectedValueOnce({ code: 'ERR_SQLITE_ERROR' })
  await expect(correct()).resolves.toMatchObject({
    ok: false,
    error: { code: 'dsh-learn/write-failed', details: { reason: 'backend-error' } },
  })
  expect(preserve).toHaveBeenCalledOnce()
  expect(drafts.get(exerciseDraftKey)).toStrictEqual(broken)
  const putDraft = drafts.put.bind(drafts)
  using put = vi.spyOn(drafts, 'put').mockImplementationOnce(async (key, value) => {
    expect(drafts.get(key)).toStrictEqual(broken)
    const saved = [...originals.entries()]
    expect(saved).toHaveLength(before.size + 1)
    const archived = saved.find(([id]) => !before.has(id))
    assert(archived)
    expect(archived[1]).toMatchObject({
      v: 6,
      owner: exerciseCourse,
      data: { table: 'drafts', key: exerciseDraftKey, raw: broken, problem: 'damaged' },
    })
    await putDraft(key, value)
  })
  await expect(correct()).resolves.toMatchObject({ ok: true })
  expect(put).toHaveBeenCalledOnce()
  await expect(rpc.getStep(exerciseAddress)).resolves.toMatchObject({
    ok: true,
    value: { exercise: { draft: { state: 'loaded', draft: { answer, revision: 1 } } } },
  })
}

/**
 * @param rpc Authenticated owner calls for a published shuffled choice.
 * @param store The temporary native opening where the deciding write can refuse.
 */
async function expectChoiceReset(
  rpc: ChoiceRpc,
  store: NonNullable<ReturnType<Context['storageDomain']['get']>>,
) {
  const opened = await rpc.getStep(exerciseAddress)
  assert(opened.ok && opened.value.kind === 'exercise')
  const first = opened.value.exercise
  expect(first.variant).toMatchObject({
    orders: [{ list: 'options', gapId: null }],
  })
  assert(first.variant)
  expect(typeof first.variant.variantId).toBe('string')
  assert('options' in first.spec.form)
  expect(first.spec.form.options.map(({ itemId }) => itemId)).toStrictEqual(
    first.variant.orders[0].itemIds,
  )
  await expectInterruptedFirstReset(rpc, store, first.variant)
  const address = { ...exerciseAddress, stepVersion: 1 }
  const request = {
    ...address,
    revision: 0,
    variantId: first.variant.variantId,
    answer: { kind: 'single-choice', optionIds: ['b'] },
  } satisfies NativeSaveDraftRequest
  await expect(
    rpc.saveDraft({ ...request, variantId: 'c17416dd-2dad-41ed-a16d-da3bed82b5e0' }),
  ).resolves.toMatchObject({
    ok: false,
    error: {
      code: 'dsh-learn/invalid-input',
      details: { issues: [{ path: 'variantId', reason: 'unknown-value', limit: null }] },
    },
  })
  const saved = await rpc.saveDraft(request)
  assert(saved.ok)
  await expect(rpc.saveDraft(request)).resolves.toStrictEqual(saved)
  await expect(rpc.getStep(exerciseAddress)).resolves.toMatchObject({
    ok: true,
    value: {
      exercise: {
        spec: first.spec,
        variant: first.variant,
        draft: { state: 'loaded', draft: saved.value },
      },
    },
  })
  await expect(
    rpc.saveDraft({ ...request, answer: { ...request.answer, optionIds: ['a'] } }),
  ).resolves.toMatchObject({
    ok: false,
    error: { code: 'dsh-learn/draft-conflict', details: { current: saved.value } },
  })
  await expect(rpc.resetDraft({ ...address, revision: 0 })).resolves.toMatchObject({
    ok: false,
    error: { code: 'dsh-learn/draft-conflict', details: { current: saved.value } },
  })
  await expectActiveChoiceResetRefusal(rpc, store, first.variant.variantId)
  await expectInterruptedReset(rpc, store, saved.value, first.variant)
  const reset = await rpc.resetDraft({ ...address, revision: 1 })
  assert(reset.ok)
  expect(reset.value).toMatchObject({
    draft: {
      state: 'loaded',
      draft: { revision: 2, answer: { kind: 'single-choice', optionIds: [] } },
    },
    effective: first.effective,
    budget: first.budget,
    lastSubmission: null,
  })
  expect(reset.value.variant?.variantId).not.toBe(first.variant.variantId)
  await expect(rpc.resetDraft({ ...address, revision: 1 })).resolves.toStrictEqual(reset)
  await expect(
    rpc.resetDraft({ ...address, revision: 2, languageProfileId: 'not-applicable' }),
  ).resolves.toMatchObject({
    ok: false,
    error: {
      code: 'dsh-learn/invalid-input',
      details: { issues: [{ path: 'languageProfileId', reason: 'unknown-value', limit: null }] },
    },
  })
  await expect(rpc.resetDraft({ ...address, stepVersion: 2, revision: 2 })).resolves.toMatchObject({
    ok: false,
    error: {
      code: 'dsh-learn/step-version-outdated',
      details: { requestedVersion: 2, currentVersion: 1 },
    },
  })
  await expectUnknownChoiceDraft(rpc, store, first.variant.variantId)
}

const choiceSubmissionId = 'c17416dd-2dad-41ed-a16d-da3bed82b5e1'
/**
 * Seed only persisted state; submission and outcome projection do not belong to reset.
 * @param variantId The condition of the submitted snapshot.
 * @returns The same native submission envelope for the active and graded cases.
 */
const choiceSubmissionFixture = (variantId: string) => ({
  v: 1,
  owner: exerciseOwner,
  data: {
    ...exerciseAddress,
    stepVersion: 1,
    submissionId: choiceSubmissionId,
    presentationRevision: 0,
    acceptedCheckVersion: 1,
    variantId,
    answer: { kind: 'single-choice', optionIds: ['b'] },
    acceptedOrder: 1,
    acceptedAt: at,
    state: 'accepted',
    failureReason: null,
    runLanguageProfileId: null,
    runnerCheckId: null,
    checkRound: 1,
    reviewedBy: null,
    attemptNumber: null,
    result: null,
    gradedAt: null,
    regrades: [],
  },
})

/**
 * @param rpc Authenticated owner reset operation.
 * @param store Temporary native opening containing the accepted fixture record.
 * @param variantId The condition of the submitted snapshot.
 */
async function expectActiveChoiceResetRefusal(
  rpc: ChoiceRpc,
  store: NonNullable<ReturnType<Context['storageDomain']['get']>>,
  variantId: string,
) {
  const submissions = store.table('submissions')
  const recorded = choiceSubmissionFixture(variantId)
  await submissions.put(choiceSubmissionId, recorded)
  try {
    await expect(
      rpc.resetDraft({ ...exerciseAddress, stepVersion: 1, revision: 1 }),
    ).resolves.toMatchObject({
      ok: false,
      error: {
        code: 'dsh-learn/action-not-allowed',
        details: { reason: 'already-checking', activeSubmissionId: choiceSubmissionId },
      },
    })
    expect(submissions.get(choiceSubmissionId)).toStrictEqual(recorded)
  } finally {
    await submissions.delete(choiceSubmissionId)
  }
}

/**
 * With no draft to decide authority, an interruption leaves the newest confirmed variant
 * available, without touching the result rows the later submission workflow will project.
 * @param rpc Authenticated generated choice operations.
 * @param store Temporary native opening used to refuse the draft write.
 * @param variant The first issued variant, before any draft.
 */
async function expectInterruptedFirstReset(
  rpc: ChoiceRpc,
  store: NonNullable<ReturnType<Context['storageDomain']['get']>>,
  variant: NonNullable<ExerciseView['variant']>,
) {
  const accepted = choiceSubmissionFixture(variant.variantId)
  const graded = {
    ...accepted,
    data: {
      ...accepted.data,
      answer: { kind: 'single-choice', optionIds: ['a'] },
      state: 'graded',
      attemptNumber: 1,
      gradedAt: at,
      result: {
        points: 1,
        success: true,
        checkVersion: 1,
        message: 'Confirmed earlier result',
        comment: null,
        assessedBy: 'formal',
        correctParts: null,
        wrongGapIds: null,
        criteria: [],
        code: null,
      },
    },
  }
  const submissions = store.table('submissions')
  await submissions.put(choiceSubmissionId, graded)
  const prior = [...submissions.entries()]
  try {
    await expectInterruptedReset(rpc, store, null, variant)
    expect([...submissions.entries()]).toStrictEqual(prior)
  } finally {
    await submissions.delete(choiceSubmissionId)
  }
}

/**
 * A refused second put preserves the deciding draft, or leaves the latest variant when absent.
 * @param rpc Authenticated generated choice operations.
 * @param store Temporary native opening used to refuse the second write.
 * @param draft Previously confirmed public draft, or none before the first save.
 * @param variant Previously authoritative public order.
 */
async function expectInterruptedReset(
  rpc: ChoiceRpc,
  store: NonNullable<ReturnType<Context['storageDomain']['get']>>,
  draft: NativeDraftView | null,
  variant: NonNullable<ExerciseView['variant']>,
) {
  const rows = store.table('condition_variants')
  const before = new Map(rows.entries())
  const drafts = store.table('drafts')
  const original = drafts.get(exerciseDraftKey)
  using put = vi.spyOn(drafts, 'put').mockRejectedValueOnce({ code: 'ERR_SQLITE_ERROR' })
  await expect(
    rpc.resetDraft({ ...exerciseAddress, stepVersion: 1, revision: draft ? 1 : 0 }),
  ).resolves.toMatchObject({
    ok: false,
    error: { code: 'dsh-learn/write-failed', details: { reason: 'backend-error' } },
  })
  expect(put).toHaveBeenCalledOnce()
  const entries = [...rows.entries()]
  expect(entries).toHaveLength(before.size + 1)
  expect(drafts.get(exerciseDraftKey)).toStrictEqual(original)
  const appended = entries.find(([key]) => !before.has(key))
  assert(appended)
  const shown = draft ? variant : { variantId: appended[0].split('/').at(-1) }
  const slot = draft ? { state: 'loaded', draft } : { state: 'none' }
  if (!draft) expect(original).toBeUndefined()
  await expect(rpc.getStep(exerciseAddress)).resolves.toMatchObject({
    ok: true,
    value: { exercise: { variant: shown, draft: slot } },
  })
}
/**
 * A lost acknowledgement cannot release new input or permit another write in this opening.
 * @param rpc Authenticated generated choice operations.
 * @param store The temporary opening used to lose the deciding acknowledgement.
 * @param variantId The first issued variant, still admitted for the same edition.
 */
async function expectUnknownChoiceDraft(
  rpc: ChoiceRpc,
  store: NonNullable<ReturnType<Context['storageDomain']['get']>>,
  variantId: string,
) {
  const rows = store.table('drafts')
  const write = rows.put.bind(rows)
  using put = vi.spyOn(rows, 'put').mockImplementationOnce(async (key, value) => {
    await write(key, value)
    throw Object.assign(new Error('Lost acknowledgement'), { code: 'unknown-state' })
  })
  const request = {
    ...exerciseAddress,
    stepVersion: 1,
    revision: 2,
    variantId,
    answer: { kind: 'single-choice', optionIds: ['b'] },
  } satisfies NativeSaveDraftRequest
  const refused = {
    ok: false,
    error: { code: 'dsh-learn/storage-unavailable', details: { reason: 'read-failed' } },
  }
  await expect(rpc.saveDraft(request)).resolves.toMatchObject(refused)
  await expect(rpc.getStep(exerciseAddress)).resolves.toMatchObject(refused)
  await expect(rpc.saveDraft(request)).resolves.toMatchObject(refused)
  expect(put).toHaveBeenCalledOnce()
}

const answerView = {
  stepVersion: 1,
  variantId: null,
  revision: 3,
  updatedAt: at,
  answer: { kind: 'text', value: '  цикл событий 🧩  ' },
}
const answerRow = {
  v: 1,
  owner: exerciseOwner,
  data: { ...exerciseAddress, ...answerView, resetFromRevision: null },
}

/**
 * Prove both generated consumers require the exact matching check without exposing its key.
 * @param rpc Authenticated generated Reading calls.
 * @param store Scoped native fixture opening used to vary one exact check row.
 */
async function expectFixtureCheckRefusals(
  rpc: ReadingClient,
  store: NonNullable<ReturnType<Context['storageDomain']['get']>>,
) {
  const checks = store.table('exercise_checks')
  const key = `${exerciseDraftKey}/1`
  const check = envelopeSchema.parse(checks.get(key))
  assert(check.data && typeof check.data === 'object')
  for (const [row, reason] of [
    [undefined, 'record-damaged'],
    [
      { ...check, data: { ...check.data, content: { key: { kind: 'numeric' } } } },
      'record-damaged',
    ],
    [{ ...check, data: { ...check.data, checkVersion: 2 } }, 'record-damaged'],
    [{ ...check, v: 3 }, 'record-newer'],
  ] as const) {
    if (row === undefined) await checks.delete(key)
    else await checks.put(key, row)
    await expect(rpc.getStep(exerciseAddress)).resolves.toMatchObject({
      ok: false,
      error: {
        code: 'dsh-learn/content-unavailable',
        details: {
          entity: 'step-version',
          id: `${exerciseStep}/1`,
          reason,
        },
      },
    })
    await expect(rpc.getProgram({ courseId: exerciseCourse })).resolves.toMatchObject({
      ok: false,
      error: {
        code: 'dsh-learn/content-unavailable',
        details: { entity: 'course', id: exerciseCourse, reason },
      },
    })
    expect(checks.get(key)).toStrictEqual(row)
  }
  await checks.put(key, check)
}

/**
 * A proved practice pointer cannot make theory or future content a fixture form.
 * @param rpc Authenticated generated Reading calls.
 * @param store Scoped native fixture opening used to vary one exact body row.
 */
async function expectFixtureContentRefusals(
  rpc: ReadingClient,
  store: NonNullable<ReturnType<Context['storageDomain']['get']>>,
) {
  const contents = store.table('step_contents')
  const key = `${exerciseDraftKey}/0`
  const edition = envelopeSchema.parse(contents.get(key))
  assert(edition.data && typeof edition.data === 'object')
  for (const [row, reason] of [
    [{ ...edition, data: { ...edition.data, kind: 'text', exercise: null } }, 'record-damaged'],
    [{ ...edition, v: 4 }, 'record-newer'],
  ] as const) {
    await contents.put(key, row)
    await expect(rpc.getStep(exerciseAddress)).resolves.toMatchObject({
      ok: false,
      error: {
        code: 'dsh-learn/content-unavailable',
        details: { entity: 'step-version', id: `${exerciseStep}/1`, reason },
      },
    })
    await expect(rpc.getProgram({ courseId: exerciseCourse })).resolves.toMatchObject({
      ok: false,
      error: {
        code: 'dsh-learn/content-unavailable',
        details: { entity: 'course', id: exerciseCourse, reason },
      },
    })
  }
  await contents.put(key, edition)
}

/**
 * Prove the ordinary fixture publication through the same generated owner contribution.
 * @param rpc Authenticated generated Reading calls.
 * @param facility The isolated native profile used to vary the exact draft slot.
 */
async function expectFixtureExercise(rpc: ReadingClient, facility: Context['storageDomain']) {
  const request = exerciseAddress
  const getProgram = () => rpc.getProgram({ courseId: exerciseCourse })
  const program = await getProgram()
  assert.ok(program.ok)
  expect(program.value.modules[1]?.lessons[0]?.steps[4]).toStrictEqual({
    stepId: exerciseStep,
    position: 5,
    kind: 'exercise',
    exerciseType: 'text',
    completed: false,
  })
  await expect(rpc.getStep(request)).resolves.toMatchObject({
    ok: true,
    value: {
      ...request,
      kind: 'exercise',
      stepVersion: 1,
      presentationRevision: 0,
      completed: false,
      studied: null,
      exercise: { checkVersion: 1, draft: { state: 'none' } },
    },
  })
  const store = facility.get('dsh_learn')
  assert.ok(store)
  const table = store.table('drafts')
  const key = exerciseDraftKey
  const row = answerRow
  await table.put(key, row)
  await expect(rpc.getStep(request)).resolves.toMatchObject({
    ok: true,
    value: {
      exercise: {
        draft: { state: 'loaded', draft: answerView },
        budget: { used: 0, reserved: 0 },
        effective: { points: 0, completed: false },
        lastSubmission: null,
      },
    },
  })
  expect(table.get(key)).toStrictEqual(row)
  const damaged = { ...row, data: { ...row.data, answer: { kind: 'text', value: 42 } } }
  await table.put(key, damaged)
  await expect(rpc.getStep(request)).resolves.toMatchObject({
    ok: true,
    value: { exercise: { draft: { state: 'failed' } } },
  })
  expect(table.get(key)).toStrictEqual(damaged)
  for (const [unusable, reason] of [
    [{ ...row, v: 3 }, 'record-newer'],
    [{ ...row, owner: `${courseId}/${stepId}` }, 'record-damaged'],
    [{ ...row, data: { ...row.data, stepVersion: 2 } }, 'record-damaged'],
  ] as const) {
    await table.put(key, unusable)
    await expect(rpc.getStep(request)).resolves.toMatchObject({
      ok: false,
      error: {
        code: 'dsh-learn/content-unavailable',
        details: {
          entity: 'step-version',
          id: `${exerciseStep}/1`,
          reason,
        },
      },
    })
    expect(table.get(key)).toStrictEqual(unusable)
  }
  await table.put(key, row)
  await expect(getProgram()).resolves.toStrictEqual(program)
  expect([...store.table('studied_marks').entries()].map(([key]) => key)).not.toContain(
    exerciseOwner,
  )
  await expectFixtureCheckRefusals(rpc, store)
  await expectFixtureContentRefusals(rpc, store)
}

/**
 * @param rpc Authenticated generated Reading calls, after the fixture's original draft is read.
 * @returns The acknowledged draft to verify after the native opening shuts down.
 */
async function expectDraftSave(rpc: ReadingClient) {
  const { stepVersion, revision, variantId } = answerView
  const request = {
    ...exerciseAddress,
    stepVersion,
    revision,
    variantId,
    answer: { kind: 'text', value: '  ожидание 🧩  ' },
  }
  const program = await rpc.getProgram({ courseId: exerciseCourse })
  const before = rpc.watchChanges({ after: null })
  const baseline = before[Symbol.asyncIterator]()
  const opened = await baseline.next()
  assert.ok(!opened.done && opened.value.topic === 'opened')
  const { epoch, sequence } = opened.value.cursor
  try {
    // Transport type and owned field-rule failures stay distinct.
    // @ts-expect-error This intentionally exercises native wire decoding, not the typed service.
    await expect(rpc.saveDraft({ ...request, revision: '3' })).resolves.toMatchObject({
      ok: false,
      error: { code: 'gateway/input-invalid' },
    })
    await expect(rpc.saveDraft({ ...request, revision: -1 })).resolves.toMatchObject({
      ok: false,
      error: {
        code: 'dsh-learn/invalid-input',
        details: {
          issues: [{ path: 'revision', reason: 'too-small', limit: 0 }],
        },
      },
    })
    const reply = await rpc.saveDraft(request)
    assert.ok(reply.ok)
    expect(reply.value).toStrictEqual({
      stepVersion: 1,
      revision: 4,
      variantId: null,
      answer: { kind: 'text', value: '  ожидание 🧩  ' },
      updatedAt: reply.value.updatedAt,
    })
    expect(Date.parse(reply.value.updatedAt)).toBeGreaterThan(Date.parse(answerView.updatedAt))
    await expect(baseline.next()).resolves.toStrictEqual({
      done: false,
      value: {
        topic: 'draft',
        ...exerciseAddress,
        revision: 4,
        cursor: { epoch, sequence: sequence + 1 },
      },
    })
    await expect(rpc.saveDraft(request)).resolves.toStrictEqual(reply)
    await expect(
      rpc.saveDraft({ ...request, answer: { kind: 'text', value: 'different' } }),
    ).resolves.toMatchObject({
      ok: false,
      error: { code: 'dsh-learn/draft-conflict', details: { current: reply.value } },
    })
    await expect(rpc.getStep(exerciseAddress)).resolves.toMatchObject({
      ok: true,
      value: {
        exercise: {
          draft: { state: 'loaded', draft: reply.value },
          lastSubmission: null,
          budget: { used: 0, reserved: 0 },
          effective: { points: 0, completed: false },
        },
        studied: null,
        completed: false,
      },
    })
    await expect(rpc.getProgram({ courseId: exerciseCourse })).resolves.toStrictEqual(program)
    const after = rpc.watchChanges({ after: null })
    try {
      await expect(after[Symbol.asyncIterator]().next()).resolves.toMatchObject({
        value: { topic: 'opened', cursor: { epoch, sequence: sequence + 1 } },
      })
    } finally {
      after.dispose()
    }
    return reply.value
  } finally {
    before.dispose()
  }
}

// Failure changes host/index.ts, host/rpc.ts, host/types.ts or the package's generated exports.
test(`the generated Client receives the profile page, course, program, step, source and stream opening${entries ? '' : ' (requires the native DSH 0.3.0-rc.4 installation)'}`, async ({
  skip,
}) => {
  if (!entries) return skip()
  const [
    registry,
    access,
    gateway,
    remote,
    hostConnection,
    connection,
    host,
    contribution,
    generated,
  ] = await Promise.all([
    load<Plugin>(entries.registry),
    load<Plugin>(entries.access),
    load<{ default: typeof TypertGatewayService }>(entries.gateway),
    load<{ apply(ctx: Context): void }>(entries.remote),
    load<{ apply(ctx: Context): void }>(entries.host),
    load<ClientConnection>(entries.client),
    import(new URL(manifest.exports['.'].default, product).href) as Promise<typeof Host>,
    import(new URL(manifest.exports['./typert'].default, product).href) as Promise<{
      TYPERT: unknown
    }>,
    import(new URL(manifest.exports['./remote'].default, product).href) as Promise<{
      default: Parameters<ClientRemote['$mount']>[0]
    }>,
  ])
  const home = await realpath(await mkdtemp(join(tmpdir(), 'dsh Learn native RPC ')))
  const dir = join(home, 'profiles', 'test-profile')
  try {
    await initializeProfile(home)
    await withNativeStore(join(dir, 'dsh-learn', 'courses.sqlite'), async (facility, ctx) => {
      let savedPlace: LastPlaceView | undefined
      let savedDraft: NativeDraftView | undefined
      ctx.provide('profileContext', { home, name: 'test-profile', dir })
      const owner = ctx.plugin(async (hostCtx) => {
        await hostCtx.plugin(registry.default)
        const typert = hostCtx.get('typert') as typeof hostCtx.typert & {
          register(value: unknown): () => Promise<void>
        }
        hostCtx.effect(() => typert.register(contribution.TYPERT))
        await hostCtx.plugin(hostConnection)
        await hostCtx.plugin(access.default)
        await hostCtx.plugin(gateway.default, {})
        await hostCtx.plugin(host)
      })
      try {
        await owner
        const native = ctx.get('connection') as HostConnection
        const gate = ctx.get('typertGateway') as TypertGateway
        const peer = native.browserPeer
        const shared = native.createSharedFetchHandler('/api')
        const client = ctx.isolate('typert').isolate('connection')
        const clientMount = client.plugin(async (clientCtx) => {
          await clientCtx.plugin(registry.default)
          await clientCtx.plugin((scope) => {
            connection.installConnection(scope, {
              transport: {
                // These hooks connect the native Fetch and wire-stream endpoints in process.
                fetch: (input, init) =>
                  shared.fetch(new Request(new URL(input, 'http://localhost'), init), peer),
                async *openStream(endpoint, payload, signal, uplink = (async function* () {})()) {
                  yield* await gate.wireStream.open(endpoint, payload, uplink, peer, signal)
                },
              },
            })
          })
          await clientCtx.plugin(remote)
          const api = clientCtx.get('remote') as ClientRemote
          const unmount = await api.$mount(generated.default)
          clientCtx.effect(() => unmount)
        })
        try {
          await clientMount
          const rpc = client.get('remote.dsh-learn') as ReadingClient & SubmissionRpc
          assert.ok(rpc)
          const stream = rpc.watchChanges({ after: null })
          try {
            const events = stream[Symbol.asyncIterator]()
            const opening = await events.next()
            assert.ok(!opening.done && opening.value.topic === 'opened')
            const { epoch } = opening.value.cursor
            expect(epoch).not.toBe('')
            expect(opening.value).toStrictEqual({
              topic: 'opened',
              cursor: { epoch, sequence: 0 },
              resumed: false,
            })
            const learner = ctx.get('dshLearn') as DshLearnService
            const readiness = ctx.get('dshLearnStoreReadiness') as { wait(): Promise<unknown> }
            await expect(readiness.wait()).resolves.toBe('ready')
            await expect(
              learner.publishCourseContent(
                publication('Native geometry', 'Triangle', 0, {
                  moduleId: '799f85d4-daec-4d51-8487-0c99a72672cb',
                  lessonId: 'b98e60f6-c9ba-45cb-9f2d-2ae78cb48334',
                  stepId: '0eb337a4-d7da-4576-afc7-e090e6e5c7bf',
                }),
              ),
            ).resolves.toEqual({ kind: 'confirmed', changeNumber: 1 })
            await seedPublishedSource(facility)
            await expect(events.next()).resolves.toEqual({
              done: false,
              value: {
                topic: 'library',
                cursor: { epoch, sequence: 1 },
              },
            })
            await expectPanelPreferences(rpc)
            await expect(events.next()).resolves.toStrictEqual({
              done: false,
              value: { topic: 'preferences', cursor: { epoch, sequence: 2 } },
            })
            await expect(rpc.listCourses({ search: 'geometry' })).resolves.toEqual({
              ok: true,
              value: {
                items: [
                  {
                    courseId,
                    title: 'Native geometry',
                    shortDescription: null,
                    icon: null,
                    section: 'in-progress',
                    metrics: {
                      score: 0,
                      maxScore: 1,
                      preparedMaxScore: 1,
                      passThreshold: 1,
                      progressPercent: 0,
                      passed: false,
                      thresholdReachable: true,
                    },
                    counts: {
                      modules: 1,
                      preparedModules: 1,
                      preparedLessons: 1,
                      preparedSteps: 1,
                    },
                    canContinue: true,
                    awaitingDiagnostic: false,
                    currentLesson: null,
                    lastActivityAt: null,
                    createdAt: '2026-01-02T03:04:05.000Z',
                  },
                ],
                total: 1,
                offset: 0,
                limit: 5,
                hasMore: false,
                unreadable: [],
              },
            })
            await expect(rpc.getCourse({ courseId })).resolves.toStrictEqual({
              ok: true,
              value: {
                courseId,
                title: 'Native geometry',
                shortDescription: null,
                description: null,
                icon: null,
                section: 'in-progress',
                metrics: {
                  score: 0,
                  maxScore: 1,
                  preparedMaxScore: 1,
                  passThreshold: 1,
                  progressPercent: 0,
                  passed: false,
                  thresholdReachable: true,
                },
                counts: { modules: 1, preparedModules: 1, preparedLessons: 1, preparedSteps: 1 },
                rules: { passThreshold: 1, attemptLimit: null, countingRule: 'best' },
                topics: [
                  {
                    moduleId: '799f85d4-daec-4d51-8487-0c99a72672cb',
                    title: 'Native geometry',
                    readiness: 'prepared',
                    caption: 'none',
                  },
                ],
                canContinue: true,
                awaitingDiagnostic: false,
                changeNumber: 1,
              },
            })
            // Failure changes Host/RPC composition or the native Reading snapshot.
            await expect(rpc.getProgram({ courseId })).resolves.toStrictEqual({
              ok: true,
              value: {
                courseId,
                title: 'Native geometry',
                changeNumber: 1,
                awaitingDiagnostic: false,
                metrics: {
                  progressPercent: 0,
                  score: 0,
                  maxScore: 1,
                  preparedMaxScore: 1,
                  passThreshold: 1,
                  passed: false,
                  thresholdReachable: true,
                },
                modules: [
                  {
                    moduleId: '799f85d4-daec-4d51-8487-0c99a72672cb',
                    number: '1',
                    title: 'Native geometry',
                    readiness: 'prepared',
                    caption: 'none',
                    weightPercent: 100,
                    maxPoints: 1,
                    progressPercent: 0,
                    score: 0,
                    completed: false,
                    lessons: [
                      {
                        lessonId: 'b98e60f6-c9ba-45cb-9f2d-2ae78cb48334',
                        number: '1.1',
                        title: 'Native geometry',
                        completedSteps: 0,
                        totalSteps: 1,
                        score: 0,
                        maxPoints: 0,
                        completed: false,
                        steps: [
                          {
                            stepId: '0eb337a4-d7da-4576-afc7-e090e6e5c7bf',
                            position: 1,
                            kind: 'text',
                            exerciseType: null,
                            completed: false,
                          },
                        ],
                      },
                    ],
                  },
                ],
              },
            })
            await expectReading(rpc)
            await expectResumeBeforePlace(rpc)
            savedPlace = await expectLastPlace(rpc)
            await expect(rpc.getResumeTarget({ courseId })).resolves.toStrictEqual({
              ok: true,
              value: { kind: 'step', reason: 'last-place', stepId },
            })
            await expect(rpc.getStep({ courseId, stepId })).resolves.toMatchObject({
              ok: true,
              value: { studied: null, completed: false },
            })
            await expect(rpc.getProgram({ courseId })).resolves.toMatchObject({
              ok: true,
              value: { changeNumber: 1, metrics: { progressPercent: 0, score: 0 } },
            })
            await expectMark(rpc, facility)
            await expect(events.next()).resolves.toStrictEqual({
              done: false,
              value: { topic: 'progress', courseId, stepId, cursor: { epoch, sequence: 3 } },
            })
            const afterRepeat = rpc.watchChanges({ after: null })
            try {
              await expect(afterRepeat[Symbol.asyncIterator]().next()).resolves.toMatchObject({
                value: { topic: 'opened', cursor: { epoch, sequence: 3 } },
              })
            } finally {
              afterRepeat.dispose()
            }
            await expectResumeAfterMove(rpc, learner, facility)
            await expectUnreadablePlaceFallback(rpc, facility)
            const seedReading = () =>
              initializeReadingFixture(
                (name) => ctx.get(name),
                dir,
                AbortSignal.timeout(10_000),
                learner,
              )
            await seedReading()
            await seedReading()
            await expectFixtureExercise(rpc, facility)
            savedDraft = await expectDraftSave(rpc)
            await expect(
              rpc.resetDraft({
                ...exerciseAddress,
                stepVersion: 1,
                revision: 3,
                languageProfileId: 'not-applicable',
              }),
            ).resolves.toMatchObject({
              ok: false,
              error: {
                code: 'dsh-learn/invalid-input',
                details: {
                  issues: [{ path: 'languageProfileId', reason: 'unknown-value', limit: null }],
                },
              },
            })
            await expectFixedChoice(rpc, facility, 'wire', () => expectChoiceSubmissionWire(rpc))
            // Resolve uses placement, not current form admission, and closes an absent ID.
            const submissionId = '0644eb8d-4c47-449c-b2ad-d7ed83a5657a'
            await expect(
              rpc.resolveSubmission({ ...exerciseAddress, submissionId }),
            ).resolves.toStrictEqual({
              ok: true,
              value: {
                submissionId,
                stepId: exerciseStep,
                status: 'rejected',
                rejection: {
                  reason: 'not-found',
                  issues: [],
                  currentStepVersion: null,
                  activeSubmissionId: null,
                  practiceReason: null,
                },
                stepVersion: null,
                presentationRevision: null,
                acceptedAt: null,
                answer: null,
                failureReason: null,
                checkRound: null,
                canRetryCheck: false,
                reviewedBy: null,
                attempt: null,
                effective: null,
                budget: null,
                warnBeforeSubmit: null,
                metrics: null,
              },
            })
          } finally {
            stream.dispose()
          }
        } finally {
          await clientMount.dispose()
        }
      } finally {
        await owner.dispose()
      }
      assert.ok(savedPlace)
      assert.ok(savedDraft)
      const reopened = await facility.open(nativeDomain)
      try {
        expect([...reopened.table('last_places').entries()]).toStrictEqual([
          [courseId, { v: 1, owner: courseId, data: savedPlace }],
        ])
        expect([...reopened.table('panel_preferences').entries()]).toMatchObject([
          ['profile', { v: 1, owner: '', data: { lastCourseId: courseId, outlineVisible: false } }],
        ])
        expect(reopened.table('drafts').get(exerciseDraftKey)).toStrictEqual({
          v: 2,
          owner: exerciseOwner,
          data: { ...exerciseAddress, ...savedDraft, resetFromRevision: null },
        })
      } finally {
        await reopened.close()
      }
    })
  } finally {
    await rm(home, { recursive: true, force: true })
  }
})

/**
 * Capture only Host remote errors; anything else is a real test failure.
 * @param call Direct native service call, without the generated transport.
 * @returns The same success or typed failure envelope used by the choice assertions.
 */
async function sourceResult<T>(call: Promise<T>): Promise<RemoteResult<T>> {
  try {
    return { ok: true, value: await call }
  } catch (error) {
    if (error instanceof RemoteError) return { ok: false, error }
    throw error
  }
}

test('the source Host restores and resets choice drafts in native SQLite without a host installation', async () => {
  const home = await realpath(await mkdtemp(join(tmpdir(), 'dsh Learn choice RPC ')))
  const dir = join(home, 'profiles', 'test-profile')
  try {
    await initializeProfile(home)
    await withNativeStore(join(dir, 'dsh-learn', 'courses.sqlite'), async (facility, ctx) => {
      ctx.provide('profileContext', { home, name: 'test-profile', dir })
      const owner = ctx.plugin(Host)
      try {
        await owner
        const learner = ctx.get('dshLearn') as DshLearnService
        const readiness = ctx.get('dshLearnStoreReadiness') as { wait(): Promise<unknown> }
        await expect(readiness.wait()).resolves.toBe('ready')
        await initializeReadingFixture(
          (name) => ctx.get(name),
          dir,
          AbortSignal.timeout(10_000),
          learner,
        )
        await expect(
          learner.saveDraft({
            ...exerciseAddress,
            stepVersion: 1,
            revision: 0,
            variantId: null,
            answer: { kind: 'single-choice', optionIds: ['a'] },
          }),
        ).rejects.toMatchObject({
          code: 'dsh-learn/invalid-input',
          details: { issues: [{ path: 'answer.kind', reason: 'unknown-value', limit: null }] },
        })
        await expect(
          learner.resetDraft({ ...exerciseAddress, stepVersion: 1, revision: 0 }),
        ).rejects.toMatchObject({
          code: 'dsh-learn/wrong-step-kind',
          details: { kind: 'exercise' },
        })
        // A readable text exercise does not supply a choice form for a new check.
        await expect(learner.submitAnswer(nativeChoiceRequest)).rejects.toMatchObject({
          code: 'dsh-learn/invalid-input',
          details: {
            issues: [{ path: 'presentationRevision', reason: 'unknown-value', limit: null }],
          },
        })
        const store = facility.get('dsh_learn')
        assert(store)
        expect(store.table('submissions').get(nativeSubmissionId)).toBeUndefined()
        expect(store.table('closed_submissions').get(nativeSubmissionId)).toBeUndefined()
        await expectFixedChoice(
          {
            getStep: (request) => sourceResult(learner.getStep(request)),
            getProgram: (request) => sourceResult(learner.getProgram(request)),
            saveDraft: (request) => sourceResult(learner.saveDraft(request)),
            resetDraft: (request) => sourceResult(learner.resetDraft(request)),
          },
          facility,
          'source',
        )
      } finally {
        await owner.dispose()
      }
    })
  } finally {
    await rm(home, { recursive: true, force: true })
  }
})

/**
 * @param home Only this test's isolated profile root.
 * @param use The work between real Host mount, readiness, and disposal.
 * @param prepare Optional storage fault injection before the Host opens SQLite.
 */
async function withChoiceBoot(
  home: string,
  use: (owner: DshLearnService, ctx: Context, dir: string) => Promise<void>,
  prepare?: (facility: Context['storageDomain']) => void,
) {
  const dir = join(home, 'profiles', 'test-profile')
  await withNativeStore(join(dir, 'dsh-learn', 'courses.sqlite'), async (facility, ctx) => {
    prepare?.(facility)
    ctx.provide('profileContext', { home, name: 'test-profile', dir })
    const mounted = ctx.plugin(Host)
    try {
      await mounted
      const readiness = ctx.get('dshLearnStoreReadiness') as { wait(): Promise<unknown> }
      await expect(readiness.wait()).resolves.toBe('ready')
      await use(ctx.get('dshLearn') as DshLearnService, ctx, dir)
    } finally {
      await mounted.dispose()
    }
  })
}

const seenVariant = 'a77a31ae-e35c-42d2-8b99-ee3fa7c9a13f'
const laterVariant = 'd837972f-57ef-4265-9d6d-e5cf33c8ebf3'
const bootRequest = { ...nativeChoiceRequest, variantId: seenVariant }
const damagedId = '93bdfaad-c532-4ae1-b31f-8edea7634650'
const absentId = '4a576b47-f670-4a3f-99ba-f9db6d2fb22a'

test('native submission routes refuse malformed addresses and out-of-range fresh pins without claiming the UUID', async () => {
  const home = await realpath(await mkdtemp(join(tmpdir(), 'dsh Learn choice input ')))
  try {
    await initializeProfile(home)
    await withChoiceBoot(home, async (rpc, ctx, dir) => {
      const badAddress = { ...bootRequest, stepId: 'not a UUID' }
      const malformed = {
        code: 'dsh-learn/invalid-input',
        details: { issues: [{ path: 'stepId', reason: 'format', limit: null }] },
      }
      await expect(rpc.submitAnswer(badAddress)).rejects.toMatchObject(malformed)
      await expect(rpc.resolveSubmission(badAddress)).rejects.toMatchObject(malformed)

      const store = await seedBootChoice(ctx, dir, rpc)
      await expect(
        rpc.submitAnswer({ ...bootRequest, stepVersion: 0, presentationRevision: -1 }),
      ).rejects.toMatchObject({
        code: 'dsh-learn/invalid-input',
        details: {
          issues: [
            { path: 'stepVersion', reason: 'too-small', limit: 1 },
            { path: 'presentationRevision', reason: 'too-small', limit: 0 },
          ],
        },
      })
      expect(store.table('submissions').get(nativeSubmissionId)).toBeUndefined()
      expect(store.table('closed_submissions').get(nativeSubmissionId)).toBeUndefined()
    })
  } finally {
    await rm(home, { recursive: true, force: true })
  }
})

/**
 * @param ctx Freshly mounted native Host before the test-owned exercise is authored.
 * @param dir Its private profile directory.
 * @param rpc Live native service used to publish the fixture.
 * @returns The profile's active SQLite domain for interrupted write injection.
 */
async function seedBootChoice(ctx: Context, dir: string, rpc: DshLearnService) {
  await initializeReadingFixture((name) => ctx.get(name), dir, AbortSignal.timeout(10_000), rpc)
  const { store } = await installChoice(ctx.storageDomain, 'zero-shuffle')
  const variants = store.table('condition_variants')
  const writeVariant = (variantId: string, itemIds: string[], createdAt: string) =>
    variants.put(`${exerciseDraftKey}/${variantId}`, {
      v: 1,
      owner: exerciseOwner,
      data: {
        ...exerciseAddress,
        stepVersion: 1,
        variantId,
        createdAt,
        values: [],
        orders: [{ list: 'options', gapId: null, itemIds }],
      },
    })
  await writeVariant(seenVariant, ['a', 'b'], '2026-01-02T03:04:05.001Z')
  await writeVariant(laterVariant, ['b', 'a'], '2026-01-02T03:04:05.002Z')
  return store
}

/**
 * Publish a new choice edition without removing the preceding publication records.
 * @param store Exact test-owned SQLite opening that retains the preceding publication records.
 * @param version Advance only the presentation or advance the semantic version as well.
 */
async function advanceBootChoice(
  store: Awaited<ReturnType<typeof seedBootChoice>>,
  version: 'presentation' | 'semantic' = 'presentation',
) {
  const courses = store.table('courses')
  const course = envelopeSchema.parse(courses.get(exerciseCourse))
  const active = parseCourseRecord(exerciseCourse, course.data)
  assert(active?.state === 'active')
  const compositions = store.table('compositions')
  const old = active.currentCompositions
    .map(({ moduleId, compositionNumber }) => {
      const key = `${exerciseCourse}/${moduleId}/${String(compositionNumber)}`
      const envelope = envelopeSchema.parse(compositions.get(key))
      return { envelope, composition: parseModuleCompositionRecord(key, envelope.data) }
    })
    .find(({ composition }) =>
      composition?.lessons.some(({ steps }) => steps.some(({ stepId }) => stepId === exerciseStep)),
    )
  assert(old?.composition)
  const { composition } = old
  const compositionNumber = composition.compositionNumber + 1
  const stepVersion = version === 'semantic' ? 2 : 1
  const presentationRevision = version === 'semantic' ? 0 : 1
  const nextEdition = { stepVersion, presentationRevision, checkVersion: 2 }
  const newComposition = {
    ...composition,
    compositionNumber,
    reason: 'proposed-change',
    lessons: composition.lessons.map((lesson) => ({
      ...lesson,
      steps: lesson.steps.map((step) =>
        step.stepId === exerciseStep ? { ...step, ...nextEdition } : step,
      ),
    })),
  }
  const contents = store.table('step_contents')
  const checks = store.table('exercise_checks')
  const { edition, check, editionData, checkData, exercise, content } = choiceEditionFixture(
    contents.get(`${exerciseDraftKey}/0`),
    checks.get(`${exerciseDraftKey}/1`),
  )
  const editionKey = `${exerciseOwner}/${String(stepVersion)}`
  await contents.put(`${editionKey}/${String(presentationRevision)}`, {
    ...edition,
    data: {
      ...editionData,
      stepVersion,
      presentationRevision,
      exercise: { ...exercise, scoringText: 'New presentation' },
    },
  })
  await checks.put(`${editionKey}/2`, {
    ...check,
    data: {
      ...checkData,
      stepVersion,
      checkVersion: 2,
      content: {
        ...content,
        key: { kind: 'single-choice', correctIds: ['b'] },
        correctComment: 'new key',
      },
    },
  })
  const pointer = { moduleId: composition.moduleId, compositionNumber }
  await compositions.put(`${exerciseCourse}/${composition.moduleId}/${String(compositionNumber)}`, {
    ...old.envelope,
    data: newComposition,
  })
  const changes = store.table('course_changes')
  const prior = envelopeSchema.parse(
    changes.get(`${exerciseCourse}/${String(active.changeNumber)}`),
  )
  assert(typeof prior.data === 'object' && prior.data !== null)
  const changeNumber = active.changeNumber + 1
  await changes.put(`${exerciseCourse}/${String(changeNumber)}`, {
    ...prior,
    data: { ...prior.data, changeNumber, compositions: [pointer] },
  })
  const currentCompositions = active.currentCompositions.map((candidate) =>
    candidate.moduleId === pointer.moduleId ? pointer : candidate,
  )
  await courses.put(exerciseCourse, {
    ...course,
    data: {
      ...active,
      changeNumber,
      currentCompositions,
      rules: version === 'semantic' ? { ...active.rules, countingRule: 'last' } : active.rules,
    },
  })
}

test('historical choice reads keep the old attempt totals but expose no submission or send warning', async () => {
  const home = await realpath(await mkdtemp(join(tmpdir(), 'dsh Learn choice history ')))
  try {
    await initializeProfile(home)
    await withChoiceBoot(home, async (rpc, ctx, dir) => {
      const store = await seedBootChoice(ctx, dir, rpc)
      await rpc.submitAnswer(bootRequest)
      await expect
        .poll(() => rpc.resolveSubmission(bootRequest))
        .toMatchObject({ status: 'graded' })
      await advanceBootChoice(store, 'semantic')
      await expect(rpc.getStep({ ...exerciseAddress, stepVersion: 1 })).resolves.toMatchObject({
        stepVersion: 1,
        isCurrentVersion: false,
        exercise: {
          countingRule: 'last',
          budget: { used: 1, reserved: 0 },
          effective: { completed: true, completedByAttemptNumber: 1 },
          lastSubmission: null,
          warnBeforeSubmit: false,
        },
      })
      await expect(rpc.resolveSubmission(bootRequest)).resolves.toMatchObject({
        status: 'graded',
        stepVersion: 1,
        attempt: { attemptNumber: 1, isCurrentVersion: false },
      })
    })
  } finally {
    await rm(home, { recursive: true, force: true })
  }
})

test('native admission distinguishes unproved addresses, editions, and conditions without claiming a fresh UUID', async () => {
  const home = await realpath(await mkdtemp(join(tmpdir(), 'dsh Learn choice admission proof ')))
  try {
    await initializeProfile(home)
    await withChoiceBoot(home, async (rpc, ctx, dir) => {
      await expect(rpc.submitAnswer(bootRequest)).rejects.toMatchObject({
        code: 'dsh-learn/course-not-found',
      })
      const store = await seedBootChoice(ctx, dir, rpc)
      await expect(
        rpc.resolveSubmission({ ...bootRequest, stepId: absentId }),
      ).rejects.toMatchObject({
        code: 'dsh-learn/entity-not-found',
        details: { entity: 'step', id: absentId },
      })
      await expect(
        rpc.submitAnswer({ ...bootRequest, variantId: 'not a UUID' }),
      ).resolves.toMatchObject({
        status: 'rejected',
        rejection: { reason: 'variant-unknown' },
      })
      const fresh = { ...bootRequest, submissionId: absentId }
      await expect(rpc.submitAnswer({ ...fresh, presentationRevision: 7 })).rejects.toMatchObject({
        code: 'dsh-learn/invalid-input',
        details: {
          issues: [{ path: 'presentationRevision', reason: 'unknown-value', limit: null }],
        },
      })
      const outdated = { ...fresh, submissionId: damagedId, stepVersion: 9, variantId: null }
      await expect(rpc.submitAnswer(outdated)).resolves.toMatchObject({
        status: 'rejected',
        rejection: { reason: 'step-version-outdated', currentStepVersion: 1 },
      })
      await expect(
        rpc.submitAnswer({ ...bootRequest, submissionId: choiceSubmissionId, variantId: null }),
      ).resolves.toMatchObject({
        status: 'rejected',
        rejection: { reason: 'variant-unknown' },
      })
      const checks = store.table('exercise_checks')
      const key = `${exerciseDraftKey}/1`
      const confirmed = checks.get(key)
      assert(confirmed !== undefined)
      const damaged = { v: 2, owner: exerciseOwner, data: {} }
      await checks.put(key, damaged)
      await expect(rpc.submitAnswer(fresh)).rejects.toMatchObject({
        code: 'dsh-learn/content-unavailable',
        details: { reason: 'record-damaged' },
      })
      expect(checks.get(key)).toStrictEqual(damaged)
      expect(store.table('closed_submissions').get(absentId)).toBeUndefined()
      expect(store.table('submissions').get(absentId)).toBeUndefined()
      await checks.put(key, confirmed)
      await expect(rpc.submitAnswer(fresh)).resolves.toMatchObject({ status: 'accepted' })
      await expect.poll(() => rpc.resolveSubmission(fresh)).toMatchObject({ status: 'graded' })
    })
  } finally {
    await rm(home, { recursive: true, force: true })
  }
})

test('native status preserves course read failures distinct from unreadable course authority', async () => {
  const home = await realpath(await mkdtemp(join(tmpdir(), 'dsh Learn choice authority ')))
  try {
    await initializeProfile(home)
    await withChoiceBoot(home, async (rpc, ctx, dir) => {
      const store = await seedBootChoice(ctx, dir, rpc)
      const courses = store.table('courses')
      const original = envelopeSchema.parse(courses.get(exerciseCourse))
      const opaque = { ...original, data: {} }
      await courses.put(exerciseCourse, opaque)
      await expect(rpc.resolveSubmission(bootRequest)).rejects.toMatchObject({
        code: 'dsh-learn/content-unavailable',
        details: { entity: 'course', id: exerciseCourse, reason: 'record-damaged' },
      })
      expect(courses.get(exerciseCourse)).toStrictEqual(opaque)
      await courses.put(exerciseCourse, original)
      vi.spyOn(courses, 'get').mockImplementationOnce(() => {
        throw new Error('Synthetic native read refusal')
      })
      await expect(rpc.resolveSubmission(bootRequest)).rejects.toMatchObject({
        code: 'dsh-learn/storage-unavailable',
        details: { reason: 'read-failed' },
      })
      expect(store.table('closed_submissions').get(nativeSubmissionId)).toBeUndefined()
      expect(store.table('submissions').get(nativeSubmissionId)).toBeUndefined()
    })
  } finally {
    await rm(home, { recursive: true, force: true })
  }
})

test('a recipient diagnostic gates first submit but not status of an acknowledged choice', async () => {
  const home = await realpath(await mkdtemp(join(tmpdir(), 'dsh Learn choice diagnostic ')))
  try {
    await initializeProfile(home)
    await withChoiceBoot(home, async (rpc, ctx, dir) => {
      const store = await seedBootChoice(ctx, dir, rpc)
      await expect(rpc.submitAnswer(bootRequest)).resolves.toMatchObject({ status: 'accepted' })
      const resolved = () => rpc.resolveSubmission(bootRequest)
      await expect.poll(resolved).toMatchObject({ status: 'graded' })
      const result = await resolved()
      const courses = store.table('courses')
      const original = envelopeSchema.parse(courses.get(exerciseCourse))
      const active = parseCourseRecord(exerciseCourse, original.data)
      assert(active?.state === 'active')
      const origin = {
        kind: 'package',
        packageTitle: 'Original choice course',
        package: {
          packageId: absentId,
          sourceCourseId: damagedId,
          packageVersion: 1,
          checksum: `sha256:${'ab'.repeat(32)}`,
        },
      }
      await courses.put(exerciseCourse, { ...original, data: { ...active, origin } })
      const fresh = { ...bootRequest, submissionId: absentId }
      await expect(rpc.submitAnswer(fresh)).rejects.toMatchObject({
        code: 'dsh-learn/diagnostic-required',
        details: { courseId: exerciseCourse },
      })
      const diagnostics = store.table('diagnostics')
      const future = { v: 2, owner: exerciseCourse, data: {} }
      await diagnostics.put(damagedId, future)
      await expect(rpc.submitAnswer(fresh)).rejects.toMatchObject({
        code: 'dsh-learn/content-unavailable',
        details: { entity: 'course', id: exerciseCourse, reason: 'record-newer' },
      })
      await expect(resolved()).resolves.toStrictEqual(result)
      expect(diagnostics.get(damagedId)).toStrictEqual(future)
      expect(store.table('submissions').get(absentId)).toBeUndefined()
      expect(store.table('closed_submissions').get(absentId)).toBeUndefined()
    })
  } finally {
    await rm(home, { recursive: true, force: true })
  }
})

test('native multiple choice gives partial points without completing the step', async () => {
  const home = await realpath(await mkdtemp(join(tmpdir(), 'dsh Learn multiple choice ')))
  try {
    await initializeProfile(home)
    await withChoiceBoot(home, async (rpc, ctx, dir) => {
      await initializeReadingFixture((name) => ctx.get(name), dir, AbortSignal.timeout(10_000), rpc)
      const { contents, checks, contentKey, checkKey } = await installChoice(
        ctx.storageDomain,
        'fixed',
      )
      const { edition, check, editionData, checkData, exercise, content } = choiceEditionFixture(
        contents.get(contentKey),
        checks.get(checkKey),
      )
      const options = [
        { itemId: 'a', markdown: 'A' },
        { itemId: 'b', markdown: 'B' },
        { itemId: 'c', markdown: 'C' },
      ]
      await contents.put(contentKey, {
        ...edition,
        data: {
          ...editionData,
          exercise: {
            ...exercise,
            form: { kind: 'multiple-choice', options, shuffled: false, shownCount: null },
            grading: { kind: 'per-part', pointsPerPart: 2 },
            maxPoints: 4,
          },
        },
      })
      await checks.put(checkKey, {
        ...check,
        data: {
          ...checkData,
          content: { ...content, key: { kind: 'multiple-choice', correctIds: ['a', 'b'] } },
        },
      })
      const request = {
        ...nativeChoiceRequest,
        answer: { kind: 'multiple-choice', optionIds: ['a'] },
      }
      await expect(rpc.submitAnswer(request)).resolves.toMatchObject({
        status: 'accepted',
        attempt: null,
      })
      await expect
        .poll(() => rpc.resolveSubmission(request))
        .toMatchObject({
          status: 'graded',
          attempt: { attemptNumber: 1, result: { points: 2, success: false } },
          effective: { points: 2, completed: false },
        })
    })
  } finally {
    await rm(home, { recursive: true, force: true })
  }
})

test('boot does not grade an acknowledged answer outside its proved choice options', async () => {
  const home = await realpath(
    await mkdtemp(join(tmpdir(), 'dsh Learn inconsistent choice answer ')),
  )
  try {
    await initializeProfile(home)
    const answer = { kind: 'single-choice', optionIds: ['unshown'] }
    const pending = choiceSubmissionFixture(seenVariant)
    const address = { ...exerciseAddress, submissionId: choiceSubmissionId }
    await withChoiceBoot(home, async (rpc, ctx, dir) => {
      const store = await seedBootChoice(ctx, dir, rpc)
      await advanceBootChoice(store)
      await store.table('submissions').put(choiceSubmissionId, {
        ...pending,
        data: { ...pending.data, answer },
      })
    })
    await withChoiceBoot(home, async (rpc) => {
      await expect(rpc.getStep(exerciseAddress)).resolves.toMatchObject({ presentationRevision: 1 })
      await expect
        .poll(() => rpc.resolveSubmission(address))
        .toMatchObject({
          status: 'failed',
          presentationRevision: 0,
          failureReason: 'checker-error',
          answer: { answer, variant: { variantId: seenVariant } },
          attempt: null,
          budget: { used: 0, reserved: 0 },
          effective: { points: 0, completed: false },
        })
      const currentRequest = {
        ...bootRequest,
        presentationRevision: 1,
        answer: { kind: 'single-choice', optionIds: ['b'] },
      }
      await expect(rpc.submitAnswer(currentRequest)).resolves.toMatchObject({
        status: 'accepted',
        presentationRevision: 1,
      })
      await expect
        .poll(() => rpc.resolveSubmission(currentRequest))
        .toMatchObject({
          status: 'graded',
          presentationRevision: 1,
          attempt: { attemptNumber: 1, result: { success: true } },
        })
    })
  } finally {
    await rm(home, { recursive: true, force: true })
  }
})

test('refused numbered recovery leaves the prior publication active for choice study', async () => {
  const home = await realpath(await mkdtemp(join(tmpdir(), 'dsh Learn choice recovery refusal ')))
  try {
    await initializeProfile(home)
    let interrupted: { key: string; raw: unknown } | undefined
    await withChoiceBoot(home, async (rpc, ctx, dir) => {
      const store = await seedBootChoice(ctx, dir, rpc)
      await expect(rpc.submitAnswer(bootRequest)).resolves.toMatchObject({ status: 'accepted' })
      await expect
        .poll(() => rpc.resolveSubmission(bootRequest))
        .toMatchObject({ status: 'graded' })
      const courses = store.table('courses')
      const original = envelopeSchema.parse(courses.get(exerciseCourse))
      const active = parseCourseRecord(exerciseCourse, original.data)
      assert(active?.state === 'active')
      await advanceBootChoice(store)
      await courses.put(exerciseCourse, original)
      const key = `${exerciseCourse}/${String(active.changeNumber + 1)}`
      interrupted = { key, raw: store.table('course_changes').get(key) }
    })
    assert(interrupted?.raw)
    const { key, raw } = interrupted
    await withChoiceBoot(
      home,
      async (rpc, ctx) => {
        await expect(rpc.resolveSubmission(bootRequest)).resolves.toMatchObject({
          status: 'graded',
          attempt: { attemptNumber: 1 },
        })
        const fresh = { ...bootRequest, submissionId: choiceSubmissionId }
        await expect(rpc.submitAnswer(fresh)).resolves.toMatchObject({ status: 'accepted' })
        await expect
          .poll(() => rpc.resolveSubmission(fresh))
          .toMatchObject({
            status: 'graded',
            attempt: { attemptNumber: 2, result: { success: true, checkVersion: 1 } },
          })
        const absent = { ...bootRequest, submissionId: absentId }
        const closed = await rpc.resolveSubmission(absent)
        expect(closed).toMatchObject({ status: 'rejected', rejection: { reason: 'not-found' } })
        await expect(rpc.submitAnswer(absent)).resolves.toStrictEqual(closed)
        const store = ctx.storageDomain.get('dsh_learn')
        assert(store)
        expect(store.table('course_changes').get(key)).toStrictEqual(raw)
        expect(store.table('submissions').get(absentId)).toBeUndefined()
      },
      (facility) => {
        const open = facility.open.bind(facility)
        vi.spyOn(facility, 'open').mockImplementationOnce(async (definition) => {
          const store = await open(definition)
          const rows = store.table('course_changes')
          const remove = rows.delete.bind(rows)
          vi.spyOn(rows, 'delete').mockImplementation(async (id) => {
            if (id === key) throw new Error('Synthetic native recovery write refusal')
            return remove(id)
          })
          return store
        })
      },
    )
  } finally {
    await rm(home, { recursive: true, force: true })
  }
})

test('first choice variant is issued after refused numbered recovery', async () => {
  const home = await realpath(await mkdtemp(join(tmpdir(), 'dsh Learn first choice recovery ')))
  try {
    await initializeProfile(home)
    let unpublished: { key: string; raw: unknown } | undefined
    await withChoiceBoot(home, async (rpc, ctx, dir) => {
      await initializeReadingFixture((name) => ctx.get(name), dir, AbortSignal.timeout(10_000), rpc)
      const { store } = await installChoice(ctx.storageDomain, 'zero-shuffle')
      const courses = store.table('courses')
      const original = envelopeSchema.parse(courses.get(exerciseCourse))
      const active = parseCourseRecord(exerciseCourse, original.data)
      assert(active?.state === 'active')
      await advanceBootChoice(store, 'semantic')
      await courses.put(exerciseCourse, original)
      const key = `${exerciseCourse}/${String(active.changeNumber + 1)}`
      unpublished = { key, raw: store.table('course_changes').get(key) }
    })
    assert(unpublished?.raw)
    const { key, raw } = unpublished
    const refused = vi.fn()
    await withChoiceBoot(
      home,
      async (rpc, ctx) => {
        expect(refused).toHaveBeenCalledOnce()
        const store = ctx.storageDomain.get('dsh_learn')
        assert(store)
        expect([...store.table('condition_variants').entries()]).toStrictEqual([])
        const step = await rpc.getStep(exerciseAddress)
        expect(step).toMatchObject({ kind: 'exercise', stepVersion: 1, presentationRevision: 0 })
        assert(step.kind === 'exercise' && step.exercise)
        const { variant, spec } = step.exercise
        assert(variant && spec.form.kind === 'single-choice')
        expect(spec.form.options.map(({ itemId }) => itemId).sort()).toStrictEqual(['a', 'b'])
        const draftAddress = { ...exerciseAddress, stepVersion: 1 }
        await expect(
          rpc.saveDraft({
            ...draftAddress,
            revision: 0,
            variantId: variant.variantId,
            answer: { kind: 'single-choice', optionIds: ['a'] },
          }),
        ).resolves.toMatchObject({ variantId: variant.variantId, revision: 1 })
        const reset = await rpc.resetDraft({ ...draftAddress, revision: 1 })
        expect(reset).toMatchObject({
          draft: { state: 'loaded', draft: { revision: 2, answer: { optionIds: [] } } },
          budget: { used: 0, reserved: 0 },
        })
        assert(reset.variant)
        expect(reset.variant.variantId).not.toBe(variant.variantId)
        await expect(rpc.getStep(exerciseAddress)).resolves.toMatchObject({
          stepVersion: 1,
          presentationRevision: 0,
          exercise: { draft: reset.draft, variant: reset.variant },
        })
        expect(store.table('course_changes').get(key)).toStrictEqual(raw)
      },
      (facility) => {
        const open = facility.open.bind(facility)
        vi.spyOn(facility, 'open').mockImplementationOnce(async (definition) => {
          const store = await open(definition)
          const rows = store.table('course_changes')
          const remove = rows.delete.bind(rows)
          vi.spyOn(rows, 'delete').mockImplementation(async (id) => {
            if (id !== key) return remove(id)
            refused()
            throw new Error('Synthetic native recovery write refusal')
          })
          return store
        })
      },
    )
  } finally {
    await rm(home, { recursive: true, force: true })
  }
})

test.each(['check', 'variant', 'missing variant'] as const)(
  'an accepted choice with an unavailable pinned %s retains the answer but spends no attempt',
  async (damaged) => {
    const home = await realpath(await mkdtemp(join(tmpdir(), 'dsh Learn damaged choice proof ')))
    try {
      await initializeProfile(home)
      await withChoiceBoot(home, async (rpc, ctx, dir) => {
        const store = await seedBootChoice(ctx, dir, rpc)
        const dependency =
          damaged === 'check' ? store.table('exercise_checks') : store.table('condition_variants')
        const key =
          damaged === 'check' ? `${exerciseDraftKey}/1` : `${exerciseDraftKey}/${seenVariant}`
        const original = dependency.get(key)
        const { v, owner } = envelopeSchema.parse(original)
        const opaque = { v, owner, data: {} }
        const submissions = store.table('submissions')
        const put = submissions.put.bind(submissions)
        vi.spyOn(submissions, 'put').mockImplementationOnce(async (recordKey, value) => {
          await put(recordKey, value)
          if (damaged === 'missing variant') await dependency.delete(key)
          else await dependency.put(key, opaque)
        })
        await expect(rpc.submitAnswer(bootRequest)).resolves.toMatchObject({ status: 'accepted' })
        await expect
          .poll(() => rpc.resolveSubmission(bootRequest))
          .toMatchObject({
            status: 'failed',
            failureReason: 'host-restarted',
            canRetryCheck: false,
            attempt: null,
            answer: {
              answer: { kind: 'single-choice', optionIds: ['a'] },
              shownForm: null,
              variant: null,
            },
            budget: { used: 0, reserved: 0 },
          })
        expect(dependency.get(key)).toStrictEqual(
          damaged === 'missing variant' ? undefined : opaque,
        )
        await dependency.put(key, original)
        const next = { ...bootRequest, submissionId: absentId }
        await expect(rpc.submitAnswer(next)).resolves.toMatchObject({ status: 'accepted' })
        await expect
          .poll(() => rpc.resolveSubmission(next))
          .toMatchObject({
            status: 'graded',
            attempt: { attemptNumber: 1, result: { success: true } },
          })
      })
    } finally {
      await rm(home, { recursive: true, force: true })
    }
  },
)

test('a UUID present in both tables is unreadable, contributes no attempt or active check, and remains occupied', async () => {
  const home = await realpath(await mkdtemp(join(tmpdir(), 'dsh Learn choice collision ')))
  try {
    await initializeProfile(home)
    await withChoiceBoot(home, async (rpc, ctx, dir) => {
      await initializeReadingFixture((name) => ctx.get(name), dir, AbortSignal.timeout(10_000), rpc)
      const { store } = await installChoice(ctx.storageDomain, 'fixed')
      await rpc.submitAnswer(nativeChoiceRequest)
      await expect
        .poll(() => rpc.resolveSubmission(nativeChoiceRequest))
        .toMatchObject({
          status: 'graded',
          attempt: { result: { points: 1 } },
        })
      const submissions = store.table('submissions')
      const closures = store.table('closed_submissions')
      const graded = envelopeSchema.parse(submissions.get(nativeSubmissionId))
      assert(typeof graded.data === 'object' && graded.data !== null)
      const checking = {
        ...graded,
        data: {
          ...graded.data,
          submissionId: damagedId,
          state: 'checking',
          acceptedOrder: 2,
          attemptNumber: null,
          result: null,
          gradedAt: null,
        },
      }
      await submissions.put(damagedId, checking)
      for (const [id, row] of [
        [nativeSubmissionId, graded],
        [damagedId, checking],
      ] as const) {
        const closed = {
          v: 1,
          owner: exerciseOwner,
          data: {
            ...exerciseAddress,
            submissionId: id,
            closedAt: '2026-01-02T03:04:05.001Z',
            rejection: {
              reason: 'not-found',
              issues: [],
              currentStepVersion: null,
              activeSubmissionId: null,
              practiceReason: null,
            },
          },
        }
        await closures.put(id, closed)
        const address = { ...nativeChoiceRequest, submissionId: id }
        const damage = {
          code: 'dsh-learn/content-unavailable',
          details: { entity: 'submission', id, reason: 'record-damaged' },
        }
        await expect(rpc.resolveSubmission(address)).rejects.toMatchObject(damage)
        await expect(rpc.submitAnswer(address)).rejects.toMatchObject(damage)
        expect(submissions.get(id)).toStrictEqual(row)
        expect(closures.get(id)).toStrictEqual(closed)
      }
    })
    await withChoiceBoot(home, async (rpc, ctx) => {
      await expect(rpc.getStep(exerciseAddress)).resolves.toMatchObject({
        completed: false,
        exercise: {
          unreadableCount: 2,
          lastSubmission: null,
          budget: { used: 0, reserved: 0 },
          effective: { points: 0, completed: false },
        },
      })
      await expect(rpc.getCourse({ courseId: exerciseCourse })).resolves.toMatchObject({
        metrics: { score: 0 },
      })
      await expect(
        rpc.resetDraft({ ...exerciseAddress, stepVersion: 1, revision: 0 }),
      ).resolves.toMatchObject({
        budget: { used: 0, reserved: 0 },
      })
      const next = { ...nativeChoiceRequest, submissionId: absentId }
      await expect(rpc.submitAnswer(next)).resolves.toMatchObject({ status: 'accepted' })
      await expect
        .poll(() => rpc.resolveSubmission(next))
        .toMatchObject({
          status: 'graded',
          attempt: { attemptNumber: 3 },
        })
      const reopened = ctx.storageDomain.get('dsh_learn')
      assert(reopened)
      expect(reopened.table('submissions').get(damagedId)).toMatchObject({
        data: { state: 'checking' },
      })
      expect([...reopened.table('closed_submissions').entries()]).toHaveLength(2)
    })
  } finally {
    await rm(home, { recursive: true, force: true })
  }
})

// Failure changes Practice's strict addressed reads or the observed native deciding slots.
test('damaged and newer IDs stay occupied, and a lost closing acknowledgement does not authorize a late submit', async () => {
  const home = await realpath(await mkdtemp(join(tmpdir(), 'dsh Learn choice status ')))
  try {
    await initializeProfile(home)
    await withChoiceBoot(home, async (rpc, ctx, dir) => {
      const store = await seedBootChoice(ctx, dir, rpc)
      const submissions = store.table('submissions')
      const closures = store.table('closed_submissions')
      const unknown = { ...exerciseAddress, submissionId: absentId }
      const occupied = { ...exerciseAddress, submissionId: damagedId }
      const raw = { v: 1, owner: exerciseOwner, data: { unreadable: true } }
      await submissions.put(damagedId, raw)
      const damaged = {
        code: 'dsh-learn/content-unavailable',
        details: {
          entity: 'submission',
          id: damagedId,
          reason: 'record-damaged',
        },
      }
      await expect(rpc.resolveSubmission(occupied)).rejects.toMatchObject(damaged)
      await expect(rpc.submitAnswer({ ...bootRequest, ...occupied })).rejects.toMatchObject(damaged)
      expect(submissions.get(damagedId)).toStrictEqual(raw)
      expect(closures.get(damagedId)).toBeUndefined()
      await expect(rpc.getStep(exerciseAddress)).resolves.toMatchObject({
        exercise: { unreadableCount: 1, budget: { used: 0, reserved: 0 } },
      })
      const future = { ...raw, v: 2 }
      await submissions.put(damagedId, future)
      await expect(rpc.resolveSubmission(unknown)).rejects.toMatchObject({
        code: 'dsh-learn/content-unavailable',
        details: { entity: 'course', id: exerciseCourse, reason: 'record-newer' },
      })
      expect(submissions.get(damagedId)).toStrictEqual(future)
      await submissions.put(damagedId, raw)
      const put = closures.put.bind(closures)
      const write = vi.spyOn(closures, 'put').mockRejectedValueOnce(
        Object.assign(new Error('Synthetic SQLite full'), {
          code: 'ERR_SQLITE_ERROR',
          errcode: 13,
        }),
      )
      await expect(rpc.resolveSubmission(unknown)).rejects.toMatchObject({
        code: 'dsh-learn/write-failed',
        details: { reason: 'disk-full' },
      })
      expect(closures.get(absentId)).toBeUndefined()
      write.mockImplementationOnce(async (key, value) => {
        await put(key, value)
        throw Object.assign(new Error('Synthetic lost acknowledgement'), { code: 'unknown-state' })
      })
      const unsettled = {
        code: 'dsh-learn/storage-unavailable',
        details: { reason: 'read-failed' },
      }
      await expect(rpc.resolveSubmission(unknown)).rejects.toMatchObject(unsettled)
      await expect(rpc.submitAnswer({ ...bootRequest, ...unknown })).rejects.toMatchObject(
        unsettled,
      )
      expect(write).toHaveBeenCalledTimes(2)
      expect(submissions.get(absentId)).toBeUndefined()
    })
    await withChoiceBoot(home, async (rpc) => {
      const address = { ...exerciseAddress, submissionId: absentId }
      const closed = await rpc.resolveSubmission(address)
      expect(closed).toMatchObject({
        status: 'rejected',
        rejection: { reason: 'not-found' },
        attempt: null,
      })
      await expect(rpc.submitAnswer({ ...bootRequest, ...address })).resolves.toStrictEqual(closed)
    })
  } finally {
    await rm(home, { recursive: true, force: true })
  }
})

test('a result with lost native acknowledgement cannot expose the provisional attempt or publish progress', async () => {
  const home = await realpath(await mkdtemp(join(tmpdir(), 'dsh Learn choice uncertain result ')))
  try {
    await initializeProfile(home)
    await withChoiceBoot(home, async (rpc, ctx, dir) => {
      const store = await seedBootChoice(ctx, dir, rpc)
      const table = store.table('submissions')
      const put = table.put.bind(table)
      const admissionRelease = Promise.withResolvers<undefined>()
      const admissionDispatched = Promise.withResolvers<undefined>()
      const release = Promise.withResolvers<undefined>()
      const dispatched = Promise.withResolvers<undefined>()
      const refused = vi.spyOn(table, 'put').mockImplementation(async (id, value) => {
        await put(id, value)
        const { data } = envelopeSchema.parse(value)
        assert(typeof data === 'object' && data !== null && 'state' in data)
        if (data.state === 'accepted') {
          admissionDispatched.resolve(undefined)
          await admissionRelease.promise
        }
        if (data.state === 'graded') {
          dispatched.resolve(undefined)
          await release.promise
          throw Object.assign(new Error('Synthetic native ACK loss'), { code: 'unknown-state' })
        }
      })
      const stream = rpc.watchChanges({ after: null })[Symbol.asyncIterator]()
      try {
        const opening = await stream.next()
        assert(!opening.done && opening.value.topic === 'opened')
        const { sequence, epoch } = opening.value.cursor
        const admission = rpc.submitAnswer(bootRequest)
        await admissionDispatched.promise
        const program = await rpc.getProgram({ courseId: exerciseCourse })
        const steps = program.modules.flatMap(({ lessons }) =>
          lessons.flatMap(({ steps }) => steps),
        )
        expect(steps).toContainEqual(
          expect.objectContaining({ stepId: exerciseStep, completed: false }),
        )
        await expect(rpc.resolveSubmission(bootRequest)).rejects.toMatchObject({
          code: 'dsh-learn/storage-unavailable',
          details: { reason: 'read-failed' },
        })
        admissionRelease.resolve(undefined)
        await expect(admission).resolves.toMatchObject({
          status: 'accepted',
          attempt: null,
        })
        await expect(stream.next()).resolves.toMatchObject({
          value: {
            topic: 'submission',
            status: 'accepted',
            cursor: { sequence: sequence + 1, epoch },
          },
        })
        await expect(stream.next()).resolves.toMatchObject({
          value: {
            topic: 'submission',
            status: 'checking',
            cursor: { sequence: sequence + 2, epoch },
          },
        })
        await dispatched.promise
        const checking = {
          status: 'checking',
          attempt: null,
          metrics: null,
          budget: { used: 0, reserved: 1 },
        }
        await expect(rpc.resolveSubmission(bootRequest)).resolves.toMatchObject(checking)
        release.resolve(undefined)
        await expect(rpc.getStep(exerciseAddress)).resolves.toMatchObject({
          completed: false,
          exercise: {
            lastSubmission: checking,
            effective: { completed: false },
            budget: { used: 0, reserved: 1 },
          },
        })
        const baseline = rpc.watchChanges({ after: null })[Symbol.asyncIterator]()
        try {
          await expect(baseline.next()).resolves.toMatchObject({
            value: {
              topic: 'opened',
              cursor: { sequence: sequence + 2, epoch },
            },
          })
        } finally {
          await baseline.return?.()
        }
        expect(refused).toHaveBeenCalledTimes(3)
      } finally {
        admissionRelease.resolve(undefined)
        release.resolve(undefined)
        await stream.return?.()
      }
    })
    await withChoiceBoot(home, async (rpc) => {
      await expect(rpc.resolveSubmission(bootRequest)).resolves.toMatchObject({
        status: 'graded',
        attempt: { attemptNumber: 1, result: { points: 0, success: true } },
        effective: { completed: true },
        budget: { used: 1, reserved: 0 },
      })
    })
  } finally {
    await rm(home, { recursive: true, force: true })
  }
})

test('a closure with lost acknowledgement on another step does not stop an accepted choice', async () => {
  const home = await realpath(await mkdtemp(join(tmpdir(), 'dsh Learn parallel choice status ')))
  try {
    await initializeProfile(home)
    await withChoiceBoot(home, async (rpc, ctx, dir) => {
      const store = await seedBootChoice(ctx, dir, rpc)
      const program = await rpc.getProgram({ courseId: exerciseCourse })
      const sibling = program.modules
        .flatMap(({ lessons }) => lessons.flatMap(({ steps }) => steps))
        .find(({ kind }) => kind === 'text')
      assert(sibling)
      const other = { courseId: exerciseCourse, stepId: sibling.stepId, submissionId: absentId }
      await expect(rpc.submitAnswer({ ...bootRequest, ...other })).rejects.toMatchObject({
        code: 'dsh-learn/wrong-step-kind',
        details: { stepId: sibling.stepId, kind: 'text' },
      })
      const closures = store.table('closed_submissions')
      const putClosure = closures.put.bind(closures)
      vi.spyOn(closures, 'put').mockImplementationOnce(async (key, value) => {
        await putClosure(key, value)
        throw Object.assign(new Error('Synthetic native ACK loss'), { code: 'unknown-state' })
      })
      const submissions = store.table('submissions')
      const putSubmission = submissions.put.bind(submissions)
      let closing: ReturnType<typeof rpc.resolveSubmission> | undefined
      vi.spyOn(submissions, 'put').mockImplementationOnce(async (key, value) => {
        await putSubmission(key, value)
        // Queue the closing decision behind acceptance but before its background check starts.
        closing = rpc.resolveSubmission(other)
        void closing.catch(() => {})
      })
      await expect(rpc.submitAnswer(bootRequest)).resolves.toMatchObject({ status: 'accepted' })
      assert(closing)
      const unknown = {
        code: 'dsh-learn/storage-unavailable',
        details: { reason: 'read-failed' },
      }
      await expect(closing).rejects.toMatchObject(unknown)
      await expect
        .poll(() => rpc.resolveSubmission(bootRequest))
        .toMatchObject({
          status: 'graded',
          attempt: { attemptNumber: 1, result: { success: true } },
          budget: { used: 1, reserved: 0 },
        })
      await expect(
        rpc.submitAnswer({ ...bootRequest, stepId: sibling.stepId }),
      ).rejects.toMatchObject({
        code: 'dsh-learn/entity-not-found',
        details: { entity: 'submission', id: nativeSubmissionId },
      })
      await expect(rpc.resolveSubmission(other)).rejects.toMatchObject(unknown)
      await expect(
        rpc.submitAnswer({ ...bootRequest, submissionId: damagedId }),
      ).rejects.toMatchObject(unknown)
      expect([...submissions.entries()]).toHaveLength(1)
    })
  } finally {
    await rm(home, { recursive: true, force: true })
  }
})

test('a later unconfirmed submission on the same step leaves the older check pending', async () => {
  const home = await realpath(await mkdtemp(join(tmpdir(), 'dsh Learn uncertain choice edition ')))
  try {
    await initializeProfile(home)
    await withChoiceBoot(home, async (rpc, ctx, dir) => {
      const store = await seedBootChoice(ctx, dir, rpc)
      const next = {
        ...bootRequest,
        submissionId: absentId,
        stepVersion: 2,
        variantId: laterVariant,
      }
      const submissions = store.table('submissions')
      const put = submissions.put.bind(submissions)
      let admission: ReturnType<typeof rpc.submitAnswer> | undefined
      vi.spyOn(submissions, 'put').mockImplementation(async (key, value) => {
        await put(key, value)
        if (key === absentId)
          throw Object.assign(new Error('Synthetic native ACK loss'), { code: 'unknown-state' })
        const { data } = envelopeSchema.parse(value)
        assert(typeof data === 'object' && data !== null && 'state' in data)
        if (data.state !== 'checking') return
        await advanceBootChoice(store, 'semantic')
        const variants = store.table('condition_variants')
        const old = envelopeSchema.parse(variants.get(`${exerciseDraftKey}/${laterVariant}`))
        assert(typeof old.data === 'object' && old.data !== null)
        await variants.put(`${exerciseOwner}/2/${laterVariant}`, {
          ...old,
          data: { ...old.data, stepVersion: 2 },
        })
        admission = rpc.submitAnswer(next)
        void admission.catch(() => {})
      })
      await rpc.submitAnswer(bootRequest)
      await expect.poll(() => Boolean(admission)).toBe(true)
      const unknown = { code: 'dsh-learn/storage-unavailable', details: { reason: 'read-failed' } }
      await expect(admission).rejects.toMatchObject(unknown)
      await setImmediate()
      await expect(rpc.resolveSubmission(next)).rejects.toMatchObject(unknown)
      await expect(rpc.resolveSubmission(bootRequest)).resolves.toMatchObject({
        status: 'checking',
        attempt: null,
        budget: { used: 0, reserved: 1 },
      })
    })
    await withChoiceBoot(home, async (rpc) => {
      await expect
        .poll(() => rpc.resolveSubmission(bootRequest))
        .toMatchObject({
          status: 'graded',
          attempt: { attemptNumber: 1, result: { success: true } },
        })
    })
  } finally {
    await rm(home, { recursive: true, force: true })
  }
})

// Failure changes the real Host's pre-ready recovery handoff or the guarded result write.
test.each(['accepted', 'checking'] as const)(
  'a fresh SQLite Host resumes a persisted %s snapshot without changing the seen order',
  async (interrupted) => {
    const home = await realpath(await mkdtemp(join(tmpdir(), 'dsh Learn choice boot ')))
    try {
      await initializeProfile(home)
      let before: ProgramView['metrics'] | undefined
      await withChoiceBoot(home, async (rpc, ctx, dir) => {
        const store = await seedBootChoice(ctx, dir, rpc)
        before = (await rpc.getProgram({ courseId: exerciseCourse })).metrics
        const table = store.table('submissions')
        const put = table.put.bind(table)
        const refusal = Object.assign(new Error('Synthetic SQLite full'), {
          code: 'ERR_SQLITE_ERROR',
          errcode: 13,
        })
        const witness = vi.spyOn(table, 'put').mockImplementation(async (id, value) => {
          const { data } = envelopeSchema.parse(value)
          if (typeof data === 'object' && data !== null && 'state' in data) {
            if (interrupted === 'accepted' && data.state === 'checking') throw refusal
            if (interrupted === 'checking' && data.state === 'graded') throw refusal
          }
          await put(id, value)
        })
        const accepted = await rpc.submitAnswer(bootRequest)
        expect(accepted).toMatchObject({
          status: 'accepted',
          attempt: null,
          metrics: null,
          answer: {
            variant: { variantId: seenVariant },
            shownForm: { options: [{ itemId: 'a' }, { itemId: 'b' }] },
          },
        })
        await expect.poll(() => witness.mock.calls.length).toBe(interrupted === 'accepted' ? 2 : 4)
        expect(table.get(nativeSubmissionId)).toMatchObject({
          data: {
            state: interrupted,
            presentationRevision: 0,
            acceptedCheckVersion: 1,
            variantId: seenVariant,
            answer: { kind: 'single-choice', optionIds: ['a'] },
            attemptNumber: null,
            result: null,
          },
        })
        await advanceBootChoice(store)
      })
      assert(before)
      await withChoiceBoot(home, async (rpc, ctx) => {
        const graded = async () => rpc.resolveSubmission(bootRequest)
        await expect.poll(graded).toMatchObject({
          status: 'graded',
          attempt: {
            attemptNumber: 1,
            result: { points: 0, success: true, checkVersion: 1 },
            verdict: 'correct',
            presentationRevision: 0,
          },
          effective: { points: 0, completed: true, completedByAttemptNumber: 1 },
          answer: {
            variant: { variantId: seenVariant },
            shownForm: { options: [{ itemId: 'a' }, { itemId: 'b' }] },
          },
        })
        const result = await graded()
        await expect(
          rpc.submitAnswer({
            ...bootRequest,
            answer: { kind: 'single-choice', optionIds: ['b'] },
            variantId: laterVariant,
          }),
        ).resolves.toStrictEqual(result)
        assert(result.metrics && before)
        expect(result.metrics).toMatchObject({
          score: before.score,
          passThreshold: before.passThreshold,
        })
        // The large sample course can round a single step's weighted increment to zero.
        const program = await rpc.getProgram({ courseId: exerciseCourse })
        const steps = program.modules.flatMap(({ lessons }) =>
          lessons.flatMap(({ steps }) => steps),
        )
        expect(steps).toContainEqual(
          expect.objectContaining({ stepId: exerciseStep, completed: true }),
        )
        const reopened = ctx.storageDomain.get('dsh_learn')
        assert(reopened)
        expect([...reopened.table('submissions').entries()]).toHaveLength(1)
      })
    } finally {
      await rm(home, { recursive: true, force: true })
    }
  },
)
