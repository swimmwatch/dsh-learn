import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { dirname, join } from 'node:path'

import type { createCommitAuthoredCourse } from '../../../packages/learn/src/host/authoring/storage/commit-authored-course.ts'
import type * as Host from '../../../packages/learn/src/host/index.ts'
import { nativeDomain } from '../../../packages/learn/src/host/storage/native-domain.ts'
import { initializeStoreState } from '../../../packages/learn/src/host/storage/store-state.ts'
import { type Context, withNativeStore } from '../../integration/fixtures/native-store.ts'

type Store = Awaited<ReturnType<Context['storageDomain']['open']>>
type Input = Parameters<ReturnType<typeof createCommitAuthoredCourse>>[0]['input']
type Unit = { putRecord(table: string, key: string, raw: unknown): Promise<void> }
type Publish = (input: Input & { expectedBasis: number }) => Promise<unknown>

export const courseId = '93e371c6-5518-4d58-bf62-3b3667e2a41f'
export const stepId = 'c0d0e35d-6390-4617-9620-48b328448a38'
const createdAt = '2026-01-02T03:04:05.000Z'
const name = 'test-profile'
const database = (home: string) => join(home, 'profiles', name, 'dsh-learn', 'courses.sqlite')
export const files = (home: string) => join(dirname(database(home)), 'course-files', courseId)

// eslint-disable-next-line jsdoc-length/require-jsdoc -- One literal synthetic publication request with the supplied title, basis and location.
export const publication = (
  title: string,
  text: string,
  expectedBasis: number,
  location = { moduleId: stepId, lessonId: stepId, stepId },
) =>
  ({
    courseId,
    createdAt,
    expectedBasis,
    preparedModules: [{ ...location, text }],
    plan: {
      modules: [
        {
          moduleId: location.moduleId,
          title,
          learnerActions: [],
          topics: [],
          prerequisites: [],
          sources: [],
          fromModelKnowledge: true,
          expectedPractice: '',
          workload: { minHours: 0, maxHours: 0 },
          weightPercent: 100,
          maxPoints: 1,
          execution: { required: false, languages: [] },
        },
      ],
      rules: { passThreshold: 1, attemptLimit: null, countingRule: 'best' },
      materials: [],
      courseTexts: { title, shortDescription: null, description: null },
      summary: null,
      limitations: [],
      coverage: [],
      withoutFullBase: false,
    },
    preferences: {
      language: 'en',
      detail: null,
      readingLanguages: [],
      exampleContext: null,
      formatLimits: null,
    },
    basis: { kind: 'confirmation', confirmationId: stepId, proposalId: stepId },
  }) satisfies Input & { expectedBasis: number }

/** @param home Owned temporary profile home. */
export async function initializeProfile(home: string) {
  await mkdir(dirname(database(home)), { recursive: true })
  await withNativeStore(database(home), async (facility) => {
    const store = await facility.open(nativeDomain)
    try {
      const state = { pluginVersion: '1.0.0', updatedAt: createdAt }
      await initializeStoreState(store.table('store_state'), state, true)
      for (const id of [courseId, stepId]) {
        await store.table('courses').put(id, {
          v: 1,
          owner: id,
          data: {
            courseId: id,
            title: 'Draft',
            shortDescription: null,
            description: null,
            iconFileId: null,
            origin: { kind: 'created' },
            state: 'draft',
            currentPlanVersion: null,
            currentCompositions: [],
            preferences: null,
            mainSessionId: null,
            lastPackageVersion: 0,
            rules: null,
            changeNumber: 0,
            createdAt,
            creationKey: 'fixture-course',
            deletion: null,
          },
        })
      }
    } finally {
      await store.close()
    }
  })
}

/**
 * @param home Owned temporary profile home.
 * @param exercise Work performed while the real Host store is mounted.
 */
export async function withCrashProfile(
  home: string,
  exercise: (store: Pick<Store, 'table'> & { unit: Unit }, publish: Publish) => Promise<void>,
) {
  await withNativeStore(database(home), async (facility, ctx) => {
    ctx.provide('profileContext', { home, name, dir: dirname(dirname(database(home))) })
    // The child runs directly in Node; use the build that lowers the Host's Remote decorators.
    const entry = new URL('../../../packages/learn/lib/index.js', import.meta.url).href
    const host = (await import(entry)) as typeof Host
    const mount = ctx.plugin(host)
    try {
      await mount
      const readiness = ctx.get('dshLearnStoreReadiness') as { wait(): Promise<unknown> }
      assert.equal(await readiness.wait(), 'ready')
      const native: unknown = facility.get('dsh_learn')
      assert.ok(native && typeof native === 'object' && 'unit' in native && 'table' in native)
      const { publishCourseContent } = ctx.get('dshLearnPrivateStore') as {
        publishCourseContent: Publish
      }
      await exercise(native as Pick<Store, 'table'> & { unit: Unit }, publishCourseContent)
    } finally {
      await mount.dispose()
    }
  })
}
