import assert from 'node:assert/strict'
import { mkdir, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'

import { expect, test, vi } from 'vitest'

import { readPlanVersion } from '../../../packages/learn/src/host/authoring/index.ts'
import { bindCourseAgentRecords } from '../../../packages/learn/src/host/authoring/storage/course-agent-records.ts'
import {
  bindAgentCourseListSnapshot,
  bindCourseListSnapshot,
  bindCourseSnapshots,
  bindSavedCoursePreferences,
  createLibraryService,
  listAgentCourses,
  projectCourseListItem,
} from '../../../packages/learn/src/host/library/index.ts'
import {
  bindPanelCourseAdmission,
  bindProgramSnapshot,
  bindPublishedProgress,
  bindStepSnapshot,
  createProgramService,
  readModuleComposition,
} from '../../../packages/learn/src/host/reading/index.ts'
import { putStudiedMark } from '../../../packages/learn/src/host/reading/storage/studied-mark-record.ts'
import { CourseWriteQueue } from '../../../packages/learn/src/host/storage/course-write-queue.ts'
import { createGenerationFence } from '../../../packages/learn/src/host/storage/generation-fence.ts'
import { nativeDomain } from '../../../packages/learn/src/host/storage/native-domain.ts'
import { bindPanelPreferences } from '../../../packages/learn/src/host/storage/panel-preferences.ts'
import { conversationLinkKey } from '../../../packages/learn/src/host/storage/record-formats.ts'
import { createRecordWriter } from '../../../packages/learn/src/host/storage/record-writer.ts'
import { StoreError } from '../../../packages/learn/src/host/storage/store-error.ts'
import { publication } from '../../fixtures/storage/course-crash-profile.ts'
import { withNativeStore } from '../fixtures/native-store.ts'

const id = (number: number) => `51673b19-052a-4b6a-9c25-${String(number).padStart(12, '0')}`
const courseId = id(1)
const preparedId = id(2)
const plannedId = id(3)
const fixture = publication('Fixture only', 'Not stored as step content', 0)
const { createdAt, preferences } = fixture
const rules = { ...fixture.plan.rules, passThreshold: 7 }
const courseData = {
  courseId,
  title: 'Geometry',
  shortDescription: 'Shapes and proofs',
  description: {
    about: '# Shapes',
    outcomes: '',
    audience: 'Beginners',
    prerequisites: '',
    learningFlow: '',
  },
  iconFileId: null,
  origin: { kind: 'created' },
  state: 'active',
  currentPlanVersion: 1,
  currentCompositions: [{ moduleId: preparedId, compositionNumber: 1 }],
  preferences,
  mainSessionId: null,
  lastPackageVersion: 0,
  rules,
  changeNumber: 1,
  createdAt,
  creationKey: 'fixture-course',
  deletion: null,
}
const planData = {
  ...fixture.plan,
  courseId,
  planVersion: 1,
  createdAt,
  rules,
  modules: [
    {
      ...fixture.plan.modules[0],
      moduleId: preparedId,
      title: 'Angles',
      weightPercent: 40,
      maxPoints: 6,
    },
    {
      ...fixture.plan.modules[0],
      moduleId: plannedId,
      title: 'Triangles',
      weightPercent: 60,
      maxPoints: 12,
    },
  ],
}
const compositionData = {
  courseId,
  moduleId: preparedId,
  compositionNumber: 1,
  planVersion: 1,
  lessons: [
    {
      lessonId: id(4),
      title: 'First lesson',
      steps: [5, 6].map((step) => ({
        stepId: id(step),
        stepVersion: 1,
        presentationRevision: 0,
        checkVersion: null,
        learnerActions: [],
      })),
    },
    {
      lessonId: id(7),
      title: 'Second lesson',
      steps: [
        {
          stepId: id(8),
          stepVersion: 1,
          presentationRevision: 0,
          checkVersion: null,
          learnerActions: [],
        },
      ],
    },
  ],
  reason: 'proposed-change',
  operationId: null,
  createdAt,
}
const row = (owner: string, data: unknown, v = 1) => ({ v, owner, data })
const authority = { plan: readPlanVersion, composition: readModuleComposition }
const agentReaders = {
  ...authority,
  agentRecords: bindCourseAgentRecords,
  pendingDeletionCourseIds: () => new Set<string>(),
}

/**
 * @param store Native test opening shared by program and library readers.
 * @returns Acknowledged all-text publication with a full module, a six-step module and one unprepared.
 */
async function seedWeightedStudy(store: Parameters<typeof createRecordWriter>[0]) {
  const firstModule = id(50)
  const firstStep = id(51)
  const otherCourse = id(60)
  const plan = {
    ...planData,
    modules: [
      { ...planData.modules[0], moduleId: firstModule, weightPercent: 20, maxPoints: 1 },
      { ...planData.modules[0], weightPercent: 50 },
      { ...planData.modules[1], weightPercent: 30 },
    ],
  }
  const courses = store.table('courses')
  await courses.put(
    courseId,
    row(courseId, {
      ...courseData,
      currentCompositions: [
        { moduleId: firstModule, compositionNumber: 1 },
        ...courseData.currentCompositions,
      ],
    }),
  )
  await courses.put(
    otherCourse,
    row(otherCourse, {
      ...courseData,
      courseId: otherCourse,
      title: 'Unrelated',
      currentCompositions: [],
    }),
  )
  await store.table('plan_versions').put(`${courseId}/1`, row(courseId, plan))
  await store
    .table('plan_versions')
    .put(`${otherCourse}/1`, row(otherCourse, { ...plan, courseId: otherCourse }))
  const step = (stepId: string) => ({
    stepId,
    stepVersion: 1,
    checkVersion: null,
    presentationRevision: 0,
    learnerActions: [],
  })
  const lesson = compositionData.lessons[0]
  const compositions = store.table('compositions')
  await compositions.put(
    `${courseId}/${firstModule}/1`,
    row(courseId, {
      ...compositionData,
      moduleId: firstModule,
      lessons: [{ ...lesson, lessonId: id(52), steps: [step(firstStep)] }],
    }),
  )
  await compositions.put(
    `${courseId}/${preparedId}/1`,
    row(courseId, {
      ...compositionData,
      lessons: [{ ...lesson, steps: [5, 6, 8, 53, 54, 55].map((n) => step(id(n))) }],
    }),
  )
  const marks = store.table('studied_marks')
  const mark = (stepId: string) => ({ courseId, stepId, stepVersion: 1, studiedAt: createdAt })
  for (const stepId of [firstStep, id(5), id(6)])
    await marks.put(`${courseId}/${stepId}`, row(courseId, mark(stepId)))
  return { marks, third: mark(id(8)), fourth: mark(id(53)), otherCourse }
}

// Failure changes course-list.ts or the Reading callback: marks are not course activity or points.
test('paired native library and program reads share weighted marks and refuse an unsettled visible course', async ({
  onTestFinished,
}) => {
  const home = await mkdtemp(join(tmpdir(), 'dsh-learn-study-list-'))
  onTestFinished(() => rm(home, { recursive: true, force: true }))
  await withNativeStore(join(home, 'courses.sqlite'), async (facility) => {
    const store = await facility.open(nativeDomain)
    const queue = new CourseWriteQueue()
    try {
      const { marks, third, fourth, otherCourse } = await seedWeightedStudy(store)
      const pending = new Set<string>()
      const readers = { ...authority, readProgress: bindPublishedProgress(store) }
      const ignore = () => {}
      const paired = bindCourseSnapshots(store, ignore, readers, {
        listPendingCourseIds: () => pending,
      })
      const library = createLibraryService(paired.readCourseListSnapshot, paired.readCourseSnapshot)
      const readAgent = bindAgentCourseListSnapshot(store, ignore, {
        ...agentReaders,
        ...readers,
        pendingDeletionCourseIds: () => pending,
      })
      const agentList = (query: Parameters<typeof listAgentCourses>[1] = {}) =>
        listAgentCourses(readAgent, query, 'en')
      const program = createProgramService(bindProgramSnapshot(store, ignore, readers))
      const get = vi.spyOn(store.table('courses'), 'get')
      for (const [progressPercent, modulePercent, completedSteps] of [
        [36, 33, 2],
        [45, 50, 3],
      ]) {
        const metrics = {
          progressPercent,
          score: 0,
          maxScore: 19,
          preparedMaxScore: 7,
          passThreshold: 7,
          passed: false,
        }
        get.mockClear()
        await expect(library.getCourse({ courseId })).resolves.toMatchObject({
          kind: 'view',
          view: { metrics },
        })
        expect(get).toHaveBeenCalledExactlyOnceWith(courseId)
        await expect(library.listCourses({})).resolves.toMatchObject({
          kind: 'page',
          page: {
            items: [
              { courseId, metrics, section: 'in-progress', lastActivityAt: null },
              { courseId: otherCourse },
            ],
          },
        })
        await expect(program.getProgram({ courseId })).resolves.toMatchObject({
          kind: 'program',
          program: {
            metrics,
            modules: [
              { progressPercent: 100 },
              {
                progressPercent: modulePercent,
                lessons: [{ completedSteps, totalSteps: 6, score: 0 }],
              },
              { progressPercent: 0, readiness: 'not-prepared' },
            ],
          },
        })
        if (completedSteps === 2)
          await marks.put(`${courseId}/${third.stepId}`, row(courseId, third))
      }

      await store
        .table('last_places')
        .put(
          courseId,
          row(courseId, { courseId, stepId: id(6), openedAt: '2026-03-04T05:06:07.008Z' }),
        )
      await expect(
        library.listCourses({
          section: 'in-progress',
          hasActivity: true,
          sort: '-lastActivityAt',
          limit: 2,
        }),
      ).resolves.toMatchObject({
        kind: 'page',
        page: {
          total: 1,
          items: [
            {
              courseId,
              lastActivityAt: '2026-03-04T05:06:07.008Z',
              currentLesson: {
                lesson: {
                  moduleId: preparedId,
                  lessonId: id(4),
                  number: '2.1',
                  title: 'First lesson',
                },
                completedSteps: 3,
                totalSteps: 6,
                nextLessonTitle: null,
              },
              metrics: { progressPercent: 45, score: 0, maxScore: 19 },
            },
          ],
        },
      })

      // Preferences need readable course authority, not the mark outcome that About needs.
      const fence = createGenerationFence({ kind: 'current' })
      const preferenceChanged = vi.fn()
      const panel = bindPanelPreferences(store, fence, queue, ignore, preferenceChanged)
      const readSelection = bindPanelCourseAdmission(store, ignore, authority, (id) =>
        pending.has(id) ? { lastFailure: 'Fixture cleanup failure' } : undefined,
      )
      await expect(panel.save({ lastCourseId: courseId }, readSelection)).resolves.toStrictEqual({
        lastCourseId: courseId,
        outlineVisible: true,
      })
      const put = marks.put.bind(marks)
      vi.spyOn(marks, 'put').mockImplementationOnce(async (key, value) => {
        await put(key, value)
        throw Object.assign(new Error('Fixture acknowledgement loss'), { code: 'unknown-state' })
      })
      const writer = createRecordWriter(store, createGenerationFence({ kind: 'current' }), () => [])
      const readFailed = { kind: 'storage-unavailable', reason: 'read-failed' }
      await expect(putStudiedMark(writer, fourth)).rejects.toMatchObject({ outcome: readFailed })
      await expect(library.getCourse({ courseId })).resolves.toStrictEqual(readFailed)
      const markRead = vi.spyOn(marks, 'get')
      await expect(panel.get(readSelection)).resolves.toStrictEqual({
        lastCourseId: courseId,
        outlineVisible: true,
      })
      const edit = { lastCourseId: courseId, outlineVisible: false }
      await expect(panel.save(edit, readSelection)).resolves.toStrictEqual(edit)
      expect(markRead).not.toHaveBeenCalled()
      markRead.mockRestore()
      expect(preferenceChanged).toHaveBeenCalledTimes(2)
      await expect(program.getProgram({ courseId })).resolves.toStrictEqual(readFailed)
      await expect(library.listCourses({})).resolves.toStrictEqual(readFailed)
      await expect(library.listCourses({ hasActivity: true })).resolves.toStrictEqual(readFailed)
      await expect(agentList()).resolves.toStrictEqual(readFailed)
      await expect(library.getCourse({ courseId: otherCourse })).resolves.toMatchObject({
        kind: 'view',
        view: { metrics: { progressPercent: 0 } },
      })
      const draftId = id(61)
      await store.table('courses').put(
        draftId,
        row(draftId, {
          ...courseData,
          courseId: draftId,
          title: 'Unrelated draft',
          state: 'draft',
          currentPlanVersion: null,
          currentCompositions: [],
          preferences: null,
          rules: null,
          changeNumber: 0,
        }),
      )
      const unrelatedItem = { courseId: otherCourse, metrics: { progressPercent: 0 } }
      await expect(library.listCourses({ search: 'unrelated' })).resolves.toMatchObject({
        kind: 'page',
        page: { total: 1, items: [unrelatedItem] },
      })
      await expect(library.listCourses({ offset: 9, limit: 1 })).resolves.toMatchObject({
        kind: 'page',
        page: { offset: 1, total: 2, hasMore: false, items: [unrelatedItem] },
      })
      await expect(agentList({ state: 'draft' })).resolves.toMatchObject({
        kind: 'page',
        page: { total: 1, items: [{ courseId: draftId, state: 'draft', metrics: null }] },
      })
      await expect(agentList({ state: 'active', offset: 1, limit: 1 })).resolves.toMatchObject({
        kind: 'page',
        page: { offset: 1, total: 2, hasMore: false, items: [unrelatedItem] },
      })
      pending.add(courseId)
      await expect(panel.get(readSelection)).resolves.toStrictEqual({
        lastCourseId: null,
        outlineVisible: false,
      })
      await expect(
        panel.save({ lastCourseId: courseId, outlineVisible: true }, readSelection),
      ).resolves.toStrictEqual({ kind: 'course-deleting', courseId, cleanupFailed: true })
      expect(preferenceChanged).toHaveBeenCalledTimes(2)
      await expect(library.listCourses({})).resolves.toMatchObject({
        kind: 'page',
        page: { total: 1, items: [{ courseId: otherCourse }] },
      })
      await expect(agentList({ state: 'active' })).resolves.toMatchObject({
        kind: 'page',
        page: { total: 1, items: [{ courseId: otherCourse }] },
      })
    } finally {
      await queue.dispose()
      await store.close()
    }
  })
})

// Failure changes the Library study binding or the synchronous publication proof it reuses.
test('projects the proved fallback lesson and only a strictly later prepared title', async ({
  onTestFinished,
}) => {
  const home = await mkdtemp(join(tmpdir(), 'dsh-learn-activity-'))
  onTestFinished(() => rm(home, { recursive: true, force: true }))
  await withNativeStore(join(home, 'courses.sqlite'), async (facility) => {
    const store = await facility.open(nativeDomain)
    try {
      const later = id(52)
      const replacementStep = id(9)
      const openedAt = '2026-03-04T05:06:07.008Z'
      const secondOpening = '2026-03-04T05:09:10.011Z'
      const [first, savedLesson] = compositionData.lessons
      assert(first && savedLesson)
      const next = {
        ...savedLesson,
        lessonId: id(53),
        title: 'After the unprepared module',
        steps: savedLesson.steps.map((step) => ({ ...step, stepId: id(54) })),
      }
      const published = {
        ...courseData,
        currentCompositions: [
          { moduleId: preparedId, compositionNumber: 2 },
          { moduleId: later, compositionNumber: 1 },
        ],
        changeNumber: 2,
      }
      const put = (
        table: keyof typeof nativeDomain.tables,
        key: string,
        value: unknown,
        version = 1,
      ) => store.table(table).put(key, row(courseId, value, version))
      await put('courses', courseId, published)
      await put('plan_versions', `${courseId}/1`, {
        ...planData,
        modules: [
          planData.modules[0],
          { ...planData.modules[1], weightPercent: 30 },
          { ...planData.modules[1], moduleId: later, weightPercent: 30 },
        ],
      })
      await put('compositions', `${courseId}/${preparedId}/1`, compositionData)
      await put('compositions', `${courseId}/${preparedId}/2`, {
        ...compositionData,
        compositionNumber: 2,
        lessons: [
          first,
          {
            ...savedLesson,
            steps: savedLesson.steps.map((step) => ({ ...step, stepId: replacementStep })),
          },
        ],
      })
      await put('compositions', `${courseId}/${later}/1`, {
        ...compositionData,
        moduleId: later,
        lessons: [next],
      })
      for (const changeNumber of [1, 2]) {
        await put('course_changes', `${courseId}/${String(changeNumber)}`, {
          courseId,
          changeNumber,
          planVersion: null,
          compositions: [{ moduleId: preparedId, compositionNumber: changeNumber }],
          removedModuleIds: [],
          rulesBefore: null,
          rulesAfter: null,
          regradedSubmissionIds: [],
          acceptedMaterials: [],
          infoChanges: [],
          basis: fixture.basis,
          createdAt,
        })
      }
      const marks = store.table('studied_marks')
      for (const stepId of [replacementStep, id(54)])
        await put('studied_marks', `${courseId}/${stepId}`, {
          courseId,
          stepId,
          stepVersion: 1,
          studiedAt: createdAt,
        })
      const before = [...marks.entries()]
      const place = { courseId, stepId: id(8), openedAt }
      await put('last_places', courseId, place)
      const report = vi.fn()
      const readers = { ...authority, readProgress: bindPublishedProgress(store) }
      const { readCourseListSnapshot, readCourseSnapshot } = bindCourseSnapshots(
        store,
        report,
        readers,
      )
      const library = createLibraryService(readCourseListSnapshot, readCourseSnapshot)
      const resume = bindStepSnapshot(store, report, readers, () => {
        throw new Error('No step body required')
      })
      const query = {
        section: 'in-progress',
        hasActivity: true,
        sort: '-lastActivityAt',
        limit: 2,
      } as const
      const expectItem = (
        lastActivityAt: string | null,
        currentLesson: Parameters<typeof projectCourseListItem>[0]['currentLesson'],
        filter = true,
      ) =>
        expect(library.listCourses({ ...query, hasActivity: filter })).resolves.toMatchObject({
          kind: 'page',
          page: {
            total: 1,
            items: [
              {
                courseId,
                lastActivityAt,
                currentLesson,
                metrics: { progressPercent: 43, score: 0, maxScore: 30 },
              },
            ],
          },
        })
      const readPlan = vi.spyOn(store.table('plan_versions'), 'get')
      const readCourse = vi.spyOn(store.table('courses'), 'get')
      const readMark = vi.spyOn(marks, 'get')
      await expectItem(openedAt, {
        lesson: { moduleId: preparedId, lessonId: id(7), number: '1.2', title: 'Second lesson' },
        completedSteps: 1,
        totalSteps: 1,
        nextLessonTitle: 'After the unprepared module',
      })
      expect(readPlan).toHaveBeenCalledExactlyOnceWith(`${courseId}/1`)
      expect(readCourse).not.toHaveBeenCalled()
      expect(readMark).toHaveBeenCalledTimes(4)
      await expect(resume.readResumeTarget({ courseId })).resolves.toEqual({
        kind: 'step',
        reason: 'step-removed',
        stepId: replacementStep,
      })

      await put('last_places', courseId, { ...place, stepId: id(54), openedAt: secondOpening })
      await expectItem(secondOpening, {
        lesson: {
          moduleId: later,
          lessonId: id(53),
          number: '3.1',
          title: 'After the unprepared module',
        },
        completedSteps: 1,
        totalSteps: 1,
        nextLessonTitle: null,
      })
      await put('last_places', courseId, place)
      await put('courses', courseId, {
        ...published,
        currentCompositions: [{ moduleId: later, compositionNumber: 1 }],
      })
      await expect(library.listCourses(query)).resolves.toMatchObject({
        kind: 'page',
        page: { items: [{ courseId, lastActivityAt: openedAt, currentLesson: null }] },
      })
      await put('courses', courseId, published)
      await store.table('course_changes').delete(`${courseId}/2`)
      await expectItem(openedAt, null)
      expect(report).toHaveBeenCalledWith({
        table: 'course_changes',
        key: `${courseId}/2`,
        problem: 'damaged',
      })
      await expect(resume.readResumeTarget({ courseId })).resolves.toEqual({
        kind: 'content-unavailable',
        entity: 'course',
        id: courseId,
        reason: 'record-damaged',
      })

      const awaiting = {
        ...published,
        origin: {
          kind: 'package',
          package: {
            packageId: id(55),
            sourceCourseId: courseId,
            packageVersion: 1,
            checksum: `sha256:${'a'.repeat(64)}`,
          },
          packageTitle: 'Geometry',
        },
      }
      report.mockClear()
      await put('courses', courseId, awaiting)
      await expectItem(openedAt, null)
      expect(report).not.toHaveBeenCalled()
      const readSelection = bindPanelCourseAdmission(store, report, authority, () => undefined)
      await expect(readSelection(courseId)).resolves.toStrictEqual({ kind: 'active' })
      await expect(resume.readResumeTarget({ courseId })).resolves.toStrictEqual({
        kind: 'program',
        reason: 'awaiting-diagnostic',
      })
      const unreadableCourse = {
        kind: 'content-unavailable',
        entity: 'course',
        id: courseId,
        reason: 'record-newer',
      }
      await put('diagnostics', id(56), null, 2)
      await expect(readSelection(courseId)).resolves.toStrictEqual(unreadableCourse)
      await store.table('diagnostics').delete(id(56))
      await put('courses', courseId, awaiting, 2)
      await expect(readSelection(courseId)).resolves.toStrictEqual(unreadableCourse)
      readCourse.mockImplementationOnce(() => {
        throw new Error('Fixture native row unavailable')
      })
      await expect(readSelection(courseId)).resolves.toStrictEqual({
        kind: 'storage-unavailable',
        reason: 'read-failed',
      })
      await put('courses', courseId, { ...awaiting, currentPlanVersion: 2 })
      await expect(readSelection(courseId)).resolves.toStrictEqual({
        kind: 'content-unavailable',
        entity: 'course',
        id: courseId,
        reason: 'record-damaged',
      })

      await put('courses', courseId, published)
      await put('last_places', courseId, place, 2)
      await expectItem(null, null, false)
      await expect(resume.readResumeTarget({ courseId })).resolves.toEqual({
        kind: 'step',
        reason: 'first-step',
        stepId: id(5),
      })
      expect(report).toHaveBeenCalledWith({
        table: 'last_places',
        key: courseId,
        problem: 'newer-version',
      })
      expect(store.table('last_places').get(courseId)).toStrictEqual(row(courseId, place, 2))
      expect([...marks.entries()]).toStrictEqual(before)
    } finally {
      await store.close()
    }
  })
})

// Failure changes reading/storage/course-read-facts.ts: only read failures become unavailability.
test.for([
  new Error('Fixture deletion status failed'),
  new StoreError({ kind: 'write-failed', reason: 'disk-full' }, 'Fixture wrong operation failure'),
])('panel admission propagates an unexpected deletion-status fault: $message', async (failure) => {
  const store = { table: () => ({ get: vi.fn(), entries: vi.fn() }) }
  const readSelection = bindPanelCourseAdmission(
    store,
    () => {},
    authority,
    () => {
      throw failure
    },
  )
  await expect(Promise.resolve().then(() => readSelection(courseId))).rejects.toBe(failure)
})

// Failure changes course-list.ts: only readable preferences are evidence, not draft fallbacks.
test('captures readable active preferences and reads draft overrides only by admitted address', () => {
  const pending = id(41)
  const broken = id(42)
  const draft = id(43)
  const damaged = id(44)
  const deleting = id(45)
  const tables = new Map<string, Map<string, unknown>>([
    [
      'courses',
      new Map([
        [courseId, row(courseId, courseData)],
        [pending, row(pending, { ...courseData, courseId: pending, title: 'Pending' })],
        [broken, row(broken, { ...courseData, courseId: broken, title: 'No current plan' })],
        [
          draft,
          row(draft, {
            ...courseData,
            courseId: draft,
            state: 'draft',
            currentPlanVersion: null,
            currentCompositions: [],
            preferences: null,
            rules: null,
            changeNumber: 0,
          }),
        ],
        [damaged, row(damaged, 'Unreadable authority')],
        [
          deleting,
          row(deleting, {
            ...courseData,
            courseId: deleting,
            title: 'Deleting',
            state: 'deleting',
            deletion: { confirmedAt: createdAt, sessionIds: [], lastFailure: null },
          }),
        ],
      ]),
    ],
    ['plan_versions', new Map([[`${courseId}/1`, row(courseId, planData)]])],
    ['compositions', new Map([[`${courseId}/${preparedId}/1`, row(courseId, compositionData)]])],
  ])
  const store = {
    table(name: string) {
      const selected = tables.get(name)
      if (!selected) throw new Error('Preference scan must not reach course drafts or diagnostics')
      return selected
    },
  }
  const observed = {
    pendingIds: () => new Set([pending]),
    courseSettled: () => true,
    draftPreferences(id: string) {
      expect(id).toBe(draft)
      return undefined
    },
  }
  const readers: typeof authority = {
    ...authority,
    plan(read, id, version) {
      expect(id).not.toBe(deleting)
      return authority.plan(read, id, version)
    },
  }
  const read = bindSavedCoursePreferences(
    store,
    ({ key }) => {
      expect(key).not.toBe(deleting)
    },
    readers,
    observed,
  )
  expect(read()).toStrictEqual([{ title: 'Geometry', preferences }])
  const unavailable = bindSavedCoursePreferences(store, () => {}, authority, {
    ...observed,
    pendingIds: () => {
      throw new Error('Pending effects cannot be settled in this opening')
    },
  })
  expect(unavailable).toThrow(
    expect.objectContaining({
      outcome: { kind: 'storage-unavailable', reason: 'read-failed' },
    }),
  )
})

test('reads profile authority and preserves unreadable rows without loading step texts', async ({
  onTestFinished,
}) => {
  const home = await mkdtemp(join(tmpdir(), 'dsh-learn-library-'))
  onTestFinished(() => rm(home, { recursive: true, force: true }))
  const database = (name: string) => join(home, 'profiles', name, 'dsh-learn', 'courses.sqlite')
  const foreign = database('another-profile')
  await mkdir(dirname(foreign), { recursive: true })
  await withNativeStore(foreign, async (facility) => {
    const store = await facility.open(nativeDomain)
    try {
      await store.table('courses').put(courseId, row(courseId, { ...courseData, title: 'Foreign' }))
    } finally {
      await store.close()
    }
  })

  const path = database('current-profile')
  await mkdir(dirname(path), { recursive: true })
  await withNativeStore(path, async (facility) => {
    const store = await facility.open(nativeDomain)
    try {
      await store.table('courses').put(
        courseId,
        row(courseId, {
          ...courseData,
          currentPlanVersion: 2,
          rules: { ...rules, passThreshold: 18 },
        }),
      )
      await store.table('plan_versions').put(
        `${courseId}/1`,
        row(courseId, {
          ...planData,
          modules: planData.modules.map((module) => ({ ...module, title: 'Historical title' })),
        }),
      )
      await store
        .table('plan_versions')
        .put(
          `${courseId}/2`,
          row(courseId, { ...planData, planVersion: 2, rules: { ...rules, passThreshold: 8 } }),
        )
      await store.table('plan_versions').put(`${courseId}/3`, row(courseId, 'Staged plan', 2))
      const compositionKey = `${courseId}/${preparedId}`
      await store.table('compositions').put(`${compositionKey}/1`, row(courseId, compositionData))
      await store
        .table('compositions')
        .put(`${compositionKey}/2`, row(courseId, 'Staged composition', 2))

      const diagnostics: unknown[] = []
      const accessedTables: string[] = []
      const readKeys: string[] = []
      const { readCourseListSnapshot: readSnapshot, readCourseSnapshot } = bindCourseSnapshots(
        {
          table(name) {
            accessedTables.push(name)
            const table = store.table(name)
            return {
              get(key) {
                readKeys.push(key)
                return table.get(key)
              },
              entries: () => table.entries(),
            }
          },
        },
        (detail) => diagnostics.push(detail),
        authority,
      )
      const snapshot = await readSnapshot()
      expect(snapshot).toMatchObject({ kind: 'snapshot', unreadable: [] })
      if (snapshot.kind !== 'snapshot') throw new Error('Expected the current profile snapshot')
      expect(snapshot.courses).toHaveLength(1)
      const [course] = snapshot.courses
      assert(course?.state === 'active')
      assert(course.progressPercent !== null)
      expect(projectCourseListItem(course)).toStrictEqual({
        courseId,
        title: 'Geometry',
        shortDescription: 'Shapes and proofs',
        createdAt: '2026-01-02T03:04:05.000Z',
        icon: null,
        section: 'in-progress',
        metrics: {
          score: 0,
          progressPercent: 0,
          maxScore: 18,
          preparedMaxScore: 6,
          passThreshold: 18,
          passed: false,
          thresholdReachable: false,
        },
        counts: { modules: 2, preparedModules: 1, preparedLessons: 2, preparedSteps: 3 },
        awaitingDiagnostic: false,
        canContinue: true,
        currentLesson: null,
        lastActivityAt: null,
      })
      // The course-list adapter owns which tables are read to project a list item.
      expect(accessedTables).not.toContain('step_contents')
      expect(accessedTables).not.toContain('course_files')
      expect(accessedTables).not.toContain('diagnostics')

      const readAgent = bindAgentCourseListSnapshot(store, () => {}, agentReaders)
      await expect(listAgentCourses(readAgent, {}, 'en')).resolves.toStrictEqual({
        kind: 'page',
        page: {
          items: [
            {
              courseId,
              title: 'Geometry',
              state: 'active',
              metrics: {
                score: 0,
                progressPercent: 0,
                maxScore: 18,
                preparedMaxScore: 6,
                passThreshold: 18,
                passed: false,
                thresholdReachable: false,
              },
              preparedModules: 1,
              totalModules: 2,
              activeOperation: null,
              lastActivityAt: null,
              createdAt: '2026-01-02T03:04:05.000Z',
            },
          ],
          total: 1,
          offset: 0,
          limit: 20,
          hasMore: false,
          unreadable: [],
          unreadableProfileRecords: [],
        },
      })

      // The addressed adapter must not look up any other course, file or plan.
      accessedTables.length = 0
      readKeys.length = 0
      const library = createLibraryService(readSnapshot, readCourseSnapshot)
      await expect(library.getCourse({ courseId })).resolves.toStrictEqual({
        kind: 'view',
        view: {
          courseId,
          title: 'Geometry',
          shortDescription: 'Shapes and proofs',
          description: {
            about: '# Shapes',
            outcomes: '',
            audience: 'Beginners',
            prerequisites: '',
            learningFlow: '',
          },
          icon: null,
          section: 'in-progress',
          metrics: {
            score: 0,
            progressPercent: 0,
            maxScore: 18,
            preparedMaxScore: 6,
            passThreshold: 18,
            passed: false,
            thresholdReachable: false,
          },
          counts: { modules: 2, preparedModules: 1, preparedLessons: 2, preparedSteps: 3 },
          rules: { passThreshold: 18, attemptLimit: null, countingRule: 'best' },
          topics: [
            { moduleId: preparedId, title: 'Angles', readiness: 'prepared', caption: 'none' },
            {
              moduleId: plannedId,
              title: 'Triangles',
              readiness: 'not-prepared',
              caption: 'not-prepared',
            },
          ],
          awaitingDiagnostic: false,
          canContinue: true,
          changeNumber: 1,
        },
      })
      expect(accessedTables).toStrictEqual(['courses', 'plan_versions', 'compositions'])
      expect(readKeys).toStrictEqual([courseId, `${courseId}/2`, `${courseId}/${preparedId}/1`])

      const damaged = id(9)
      const newer = id(10)
      const foreignOwner = id(11)
      const missingPlan = id(12)
      const newerPlan = id(13)
      const stagedPointer = id(14)
      const newerComposition = id(15)
      const unplannedPointer = id(16)
      const draft = id(17)
      const deleting = id(18)
      const replacement = (courseId: string, title: string) => ({ ...courseData, courseId, title })
      const rows = new Map([
        [damaged, row(damaged, { courseId: damaged, title: 'Unproven damaged title' })],
        [newer, row(newer, replacement(newer, 'Unproven newer title'), 2)],
        [foreignOwner, row(courseId, courseData)],
        ['untrusted-slot', row(courseId, courseData)],
        [missingPlan, row(missingPlan, replacement(missingPlan, 'Known missing plan'))],
        [newerPlan, row(newerPlan, replacement(newerPlan, 'Known newer plan'))],
        [stagedPointer, row(stagedPointer, replacement(stagedPointer, 'Known staged pointer'))],
        [
          newerComposition,
          row(newerComposition, replacement(newerComposition, 'Known newer composition')),
        ],
        [
          unplannedPointer,
          row(unplannedPointer, {
            ...replacement(unplannedPointer, 'Known unplanned pointer'),
            currentCompositions: [{ moduleId: id(99), compositionNumber: 1 }],
          }),
        ],
        [
          draft,
          row(draft, {
            ...replacement(draft, 'Draft'),
            state: 'draft',
            changeNumber: 0,
            currentPlanVersion: null,
            currentCompositions: [],
            preferences: null,
            rules: null,
          }),
        ],
        [
          deleting,
          row(deleting, {
            ...replacement(deleting, 'Deleting'),
            state: 'deleting',
            deletion: { confirmedAt: createdAt, sessionIds: [], lastFailure: null },
          }),
        ],
      ])
      for (const [id, value] of rows) await store.table('courses').put(id, value)
      for (const id of [stagedPointer, newerComposition, unplannedPointer, draft])
        await store.table('plan_versions').put(`${id}/1`, row(id, { ...planData, courseId: id }))
      await store.table('plan_versions').put(`${newerPlan}/1`, row(newerPlan, 'Future plan', 2))
      const staged = row(stagedPointer, {
        ...compositionData,
        courseId: stagedPointer,
        planVersion: 2,
      })
      const stagedKey = `${stagedPointer}/${preparedId}/1`
      await store.table('compositions').put(stagedKey, staged)
      const futureKey = `${newerComposition}/${preparedId}/1`
      const future = row(newerComposition, 'Future composition', 2)
      await store.table('compositions').put(futureKey, future)
      const unknownKey = `${unplannedPointer}/${id(99)}/1`
      await store.table('compositions').put(
        unknownKey,
        row(unplannedPointer, {
          ...compositionData,
          courseId: unplannedPointer,
          moduleId: id(99),
        }),
      )

      const excessThreshold = id(22)
      const excessRow = row(excessThreshold, {
        ...replacement(excessThreshold, 'Threshold above the plan'),
        rules: { ...rules, passThreshold: 19 },
        currentCompositions: [],
      })
      await store.table('courses').put(excessThreshold, excessRow)
      await store
        .table('plan_versions')
        .put(
          `${excessThreshold}/1`,
          row(excessThreshold, { ...planData, courseId: excessThreshold }),
        )
      await expect(library.getCourse({ courseId: excessThreshold })).resolves.toStrictEqual({
        kind: 'unreadable',
        problem: 'damaged',
      })

      const mixed = await readSnapshot()
      expect(mixed.kind).toBe('snapshot')
      if (mixed.kind !== 'snapshot')
        throw new Error('Expected healthy courses beside unreadable records')
      expect(mixed.courses).toHaveLength(3)
      expect(mixed.courses).toEqual(
        expect.arrayContaining([
          course,
          { courseId: draft, state: 'draft' },
          { courseId: deleting, state: 'deleting' },
        ]),
      )
      expect(
        [...mixed.unreadable].sort((a, b) => a.courseId.localeCompare(b.courseId)),
      ).toStrictEqual([
        { courseId: damaged, title: null, problem: 'damaged' },
        { courseId: newer, title: null, problem: 'newer-version' },
        { courseId: foreignOwner, title: null, problem: 'damaged' },
        { courseId: missingPlan, title: 'Known missing plan', problem: 'damaged' },
        { courseId: newerPlan, title: 'Known newer plan', problem: 'newer-version' },
        { courseId: stagedPointer, title: 'Known staged pointer', problem: 'damaged' },
        { courseId: newerComposition, title: 'Known newer composition', problem: 'newer-version' },
        { courseId: unplannedPointer, title: 'Known unplanned pointer', problem: 'damaged' },
        { courseId: excessThreshold, title: 'Threshold above the plan', problem: 'damaged' },
      ])
      for (const [id, value] of rows) expect(store.table('courses').get(id)).toStrictEqual(value)
      expect(store.table('courses').get(excessThreshold)).toStrictEqual(excessRow)
      expect(store.table('compositions').get(stagedKey)).toStrictEqual(staged)
      expect(store.table('compositions').get(futureKey)).toStrictEqual(future)
      expect(diagnostics).toContainEqual({
        table: 'compositions',
        key: futureKey,
        problem: 'newer-version',
      })
      expect(diagnostics).toContainEqual({
        table: 'courses',
        key: excessThreshold,
        problem: 'damaged',
      })
      const failures = [
        [damaged, 'damaged'],
        [foreignOwner, 'damaged'],
        [missingPlan, 'damaged'],
        [stagedPointer, 'damaged'],
        [unplannedPointer, 'damaged'],
        [newer, 'newer-version'],
        [newerPlan, 'newer-version'],
        [newerComposition, 'newer-version'],
      ] as const
      for (const [id, problem] of failures) {
        await expect(library.getCourse({ courseId: id })).resolves.toStrictEqual({
          kind: 'unreadable',
          problem,
        })
      }
      accessedTables.length = 0
      await expect(readCourseSnapshot(draft)).resolves.toStrictEqual({ kind: 'draft' })
      expect(accessedTables).toStrictEqual(['courses'])
      for (const id of [draft, '4f249567-524d-465c-811e-86a12ee512be']) {
        await expect(library.getCourse({ courseId: id })).resolves.toStrictEqual({
          kind: 'course-not-found',
        })
      }
      await expect(library.getCourse({ courseId: deleting })).resolves.toStrictEqual({
        kind: 'course-deleting',
        cleanupFailed: false,
      })
    } finally {
      await store.close()
    }
  })
})

// COURSE-02 is enforced by library/storage/course-list.ts at the snapshot boundary.
test.each(['lessonId', 'stepId'] as const)(
  'marks a course with a repeated %s across current compositions as damaged',
  async (repeated) => {
    const damaged = id(19)
    const lesson = compositionData.lessons[0]
    const step = lesson?.steps[0]
    if (!lesson || !step) throw new Error('Expected a prepared composition fixture')
    const first = { ...compositionData, courseId: damaged }
    const second = {
      ...first,
      moduleId: plannedId,
      lessons: [
        {
          ...lesson,
          lessonId: repeated === 'lessonId' ? lesson.lessonId : id(20),
          steps: [{ ...step, stepId: repeated === 'stepId' ? step.stepId : id(21) }],
        },
      ],
    }
    const tables = {
      courses: new Map([
        [
          damaged,
          row(damaged, {
            ...courseData,
            courseId: damaged,
            title: 'Conflicting modules',
            currentCompositions: [
              ...courseData.currentCompositions,
              { moduleId: plannedId, compositionNumber: 1 },
            ],
          }),
        ],
        [courseId, row(courseId, { ...courseData, currentCompositions: [] })],
      ]),
      plan_versions: new Map([
        [`${damaged}/1`, row(damaged, { ...planData, courseId: damaged })],
        [`${courseId}/1`, row(courseId, planData)],
      ]),
      compositions: new Map([
        [`${damaged}/${preparedId}/1`, row(damaged, first)],
        [`${damaged}/${plannedId}/1`, row(damaged, second)],
      ]),
    }
    const tablesByName = new Map(Object.entries(tables))
    type Store = NonNullable<Parameters<typeof bindCourseSnapshots>[0]>
    const store: Store = {
      table(name) {
        const rows = tablesByName.get(name)
        if (!rows) throw new Error(`Unexpected table read: ${name}`)
        return { get: (key) => rows.get(key), entries: () => rows.entries() }
      },
    }
    const snapshot = await bindCourseSnapshots(store, () => {}, authority).readCourseListSnapshot()
    expect(snapshot.kind).toBe('snapshot')
    if (snapshot.kind !== 'snapshot') throw new Error('Expected the current profile snapshot')
    expect(snapshot.unreadable).toStrictEqual([
      { courseId: damaged, title: 'Conflicting modules', problem: 'damaged' },
    ])
    expect(snapshot.courses.map(({ courseId }) => courseId)).toStrictEqual([courseId])
  },
)

test('reports an unavailable snapshot instead of an empty or partial library', async () => {
  const ignore = () => {}
  await expect(
    bindCourseSnapshots(undefined, ignore, authority).readCourseListSnapshot(),
  ).resolves.toStrictEqual({
    kind: 'storage-unavailable',
    reason: 'not-open',
  })
  const failed = {
    table() {
      throw new Error('Backend read interrupted')
    },
  }
  await expect(
    bindCourseSnapshots(failed, ignore, authority).readCourseSnapshot(courseId),
  ).resolves.toStrictEqual({
    kind: 'storage-unavailable',
    reason: 'read-failed',
  })
  await expect(bindAgentCourseListSnapshot(failed, ignore, agentReaders)()).resolves.toStrictEqual({
    kind: 'storage-unavailable',
    reason: 'read-failed',
  })
})

test('captures only classified course and profile metadata with a substitute domain', async () => {
  const future = id(22)
  const damaged = id(23)
  const draft = id(24)
  const profileConfirmation = id(25)
  const unownedDiagnostic = id(26)
  const preserved = id(27)
  const secretText = 'Untrusted fixture payload'
  const draftRecord = {
    ...courseData,
    courseId: draft,
    title: 'Draft geometry',
    state: 'draft',
    changeNumber: 0,
    currentPlanVersion: null,
    currentCompositions: [],
    preferences: null,
    rules: null,
  }
  const tables = new Map<string, Map<string, unknown>>([
    [
      'courses',
      new Map([
        [future, row(future, secretText, 2)],
        [damaged, row(damaged, secretText)],
        ['invalid course key', row('', secretText)],
        [draft, row(draft, draftRecord)],
      ]),
    ],
    [
      'confirmations',
      new Map([
        [profileConfirmation, row('', secretText, 2)],
        [id(28), row(draft, secretText, 2)],
      ]),
    ],
    ['conversation_links', new Map([[conversationLinkKey(draft, 'fixture'), row(future, {})]])],
    ['learner_profiles', new Map([['invalid profile key', row('', secretText)]])],
    ['diagnostics', new Map([[unownedDiagnostic, row('', secretText, 2)]])],
    ['set_aside_records', new Map([[preserved, row('', secretText)]])],
  ])
  const store = {
    table(name: string) {
      const values = tables.get(name)
      if (!values) throw new Error(`Unexpected table read: ${name}`)
      return values
    },
  }
  const pending = new Set([damaged])
  const reports: unknown[] = []
  const read = bindAgentCourseListSnapshot(store, (detail) => reports.push(detail), {
    ...agentReaders,
    pendingDeletionCourseIds: () => pending,
  })
  const { readCourseListSnapshot, readCourseSnapshot } = bindCourseSnapshots(
    store,
    () => {},
    authority,
    {
      listPendingCourseIds: () => pending,
      readPendingCourseDeletion: (id) => {
        if (id === courseId) throw new Error('Fixture unknown decision')
        if (pending.has(id)) return { lastFailure: 'scope-unverified' }
      },
    },
  )
  await expect(readCourseListSnapshot()).resolves.toStrictEqual({
    kind: 'snapshot',
    courses: [{ courseId: draft, state: 'draft' }],
    unreadable: [{ courseId: future, title: null, problem: 'newer-version' }],
  })
  await expect(readCourseSnapshot(damaged)).resolves.toStrictEqual({
    kind: 'course-deleting',
    cleanupFailed: true,
  })
  await expect(readCourseSnapshot(courseId)).resolves.toStrictEqual({
    kind: 'storage-unavailable',
    reason: 'read-failed',
  })
  await expect(readCourseSnapshot(future)).resolves.toStrictEqual({
    kind: 'unreadable',
    problem: 'newer-version',
  })

  const current = read()
  pending.clear()
  const panel = bindCourseListSnapshot(
    store,
    () => {},
    authority,
    () => pending,
  )
  await expect(panel()).resolves.toStrictEqual({
    kind: 'snapshot',
    courses: [{ courseId: draft, state: 'draft' }],
    unreadable: [
      { courseId: future, title: null, problem: 'newer-version' },
      { courseId: damaged, title: null, problem: 'damaged' },
    ],
  })
  await expect(current).resolves.toStrictEqual({
    kind: 'snapshot',
    courses: [{ courseId: draft, state: 'draft', title: 'Draft geometry', createdAt }],
    unreadable: [
      { courseId: future, title: null, problem: 'newer-version' },
      { courseId: damaged, title: null, problem: 'damaged' },
    ],
    unreadableProfileRecords: [
      { table: 'courses', key: '[invalid-key]', problem: 'damaged' },
      { table: 'conversation_links', key: '[redacted-key]', problem: 'damaged' },
      { table: 'learner_profiles', key: '[invalid-key]', problem: 'damaged' },
      { table: 'confirmations', key: profileConfirmation, problem: 'newer-version' },
      { table: 'diagnostics', key: unownedDiagnostic, problem: 'newer-version' },
      { table: 'set_aside_records', key: preserved, problem: 'damaged' },
    ],
    pendingDeletionCourseIds: new Set([damaged]),
  })
  expect(reports).toContainEqual({ table: 'courses', key: '[invalid-key]', problem: 'damaged' })
  expect(reports).toContainEqual({
    table: 'conversation_links',
    key: '[redacted-key]',
    problem: 'damaged',
  })
})
