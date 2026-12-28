import { mkdtemp, readFile, realpath, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Readable } from 'node:stream'

import { expect, test } from 'vitest'

import {
  bindCourseChanges,
  bindPlanVersions,
} from '../../packages/learn/src/host/authoring/storage/course-inventory.ts'
import {
  bindCourseRecords,
  courseRecordContract,
} from '../../packages/learn/src/host/library/storage/course-record.ts'
import { bindCourseLeftovers } from '../../packages/learn/src/host/reading/storage/bind-course-leftovers.ts'
import { courseFileKey } from '../../packages/learn/src/host/reading/storage/course-file-record.ts'
import { bindReadingCourseRecords } from '../../packages/learn/src/host/reading/storage/course-inventory.ts'
import { createReadingWriter } from '../../packages/learn/src/host/reading/storage/course-writer.ts'
import { courseFileCleanupBlock } from '../../packages/learn/src/host/storage/course-file-references.ts'
import { CourseWriteQueue } from '../../packages/learn/src/host/storage/course-write-queue.ts'
import { storeGeneration } from '../../packages/learn/src/host/storage/generation-history.ts'
import { nativeDomain } from '../../packages/learn/src/host/storage/native-domain.ts'
import { captureDirectory } from '../../packages/learn/src/host/storage/owned-directory-chain.ts'
import { stageCourseFile } from '../../packages/learn/src/host/storage/stage-course-file.ts'
import { prepareStartupRecovery } from '../../packages/learn/src/host/storage/startup-recovery.ts'
import { initializeStoreState } from '../../packages/learn/src/host/storage/store-state.ts'
import { withNativeStore } from './fixtures/native-store.ts'

const newerBuild = {
  generation: storeGeneration + 1,
  domain: {
    ...nativeDomain,
    tables: { ...nativeDomain.tables, future_references: nativeDomain.tables.course_files },
  },
  stamp: { pluginVersion: '99.0.0', updatedAt: '2026-01-02T03:04:05.000Z' },
}
const olderBuild = {
  generation: storeGeneration,
  domain: nativeDomain,
  stamp: { pluginVersion: '1.0.0', updatedAt: '2026-02-03T04:05:06.000Z' },
}
const courseId = '93e371c6-5518-4d58-bf62-3b3667e2a41f'
const course = {
  v: 1,
  owner: courseId,
  data: {
    courseId,
    title: 'Geometry',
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
    changeNumber: 1,
    createdAt: '2026-01-02T03:04:05.000Z',
    creationKey: 'fixture-course',
    deletion: null,
  },
}
const content = 'Lesson retained by the newer inventory.'
type OpenReadingStore = Parameters<typeof createReadingWriter>[0]
type CourseInventory = Parameters<typeof createReadingWriter>[3]
const cases = [
  { kind: 'newer', generation: { kind: 'newer', pluginVersion: '99.0.0' } },
  { kind: 'unreadable', generation: { kind: 'unreadable' } },
  { kind: 'missing', generation: { kind: 'missing' } },
] as const

/**
 * Commit the future reference under a valid newer stamp before simulating a missing or damaged stamp.
 * @param path - Temporary database to reopen under both inventory versions.
 * @param directory - Verified placement of the file that the future row references.
 * @param stampKind - The stamp shape the older build should encounter, not the stamp used for seeding.
 * @returns The stored metadata, reference and stamp expected to survive downgrade.
 */
async function seed(
  path: string,
  directory: ReturnType<typeof captureDirectory>,
  stampKind: (typeof cases)[number]['kind'],
) {
  const { file, retire } = await stageCourseFile(
    directory,
    courseId,
    Readable.from([Buffer.from(content)]),
    {
      role: 'step-text',
      audience: 'server',
      fileName: 'lesson.txt',
      mediaType: 'text/plain',
    },
  )
  const key = courseFileKey(courseId, file.fileId)
  const metadata = { v: 1, owner: courseId, data: file }
  const reference = { v: 1, owner: courseId, data: { lesson: { fileId: file.fileId } } }
  const stamp =
    stampKind === 'missing'
      ? undefined
      : {
          v: 1,
          owner: '',
          data: {
            ...newerBuild.stamp,
            generation: stampKind === 'unreadable' ? 'damaged' : newerBuild.generation,
          },
        }
  await withNativeStore(path, async (facility) => {
    const store = await facility.open(newerBuild.domain)
    try {
      const state = store.table('store_state')
      await initializeStoreState(state, newerBuild.stamp, true, newerBuild.generation)
      await store.table('courses').put(courseId, course)
      await store.table('course_files').put(key, metadata)
      await store.table('future_references').put(courseId, reference)
      retire()
      if (stamp === undefined) await state.delete('profile')
      else if (stampKind === 'unreadable') await state.put('profile', stamp)
      expect(state.get('profile')).toStrictEqual(stamp)
    } finally {
      await store.close()
    }
  })
  return { file, key, metadata, reference, stamp }
}

/**
 * Reopen with the newer inventory to prove the reference hidden from the older build survived.
 * @param scenario - Defined downgrade view and expected generation interpretation.
 * @param scenario.kind - Persisted stamp state encountered on disk.
 * @param scenario.generation - Independent expected interpretation of that stamp state.
 * @param onTestFinished - Owns removal of the temporary profile after all three opens finish.
 * @returns Actual and expected future references for the final preservation assertion.
 */
async function verifyDowngrade(
  { kind, generation }: (typeof cases)[number],
  onTestFinished: (cleanup: () => Promise<void>) => void,
) {
  const root = await realpath(await mkdtemp(join(tmpdir(), 'dsh-learn-downgrade-')))
  onTestFinished(() => rm(root, { recursive: true, force: true }))
  const directory = captureDirectory(root)
  const path = join(root, 'fixture.sqlite')
  const { file, key, metadata, reference, stamp } = await seed(path, directory, kind)
  const filePath = join(root, 'course-files', courseId, file.relativePath)

  async function expectPreserved(store: OpenReadingStore) {
    expect(store.table('store_state').get('profile')).toStrictEqual(stamp)
    expect(store.table('courses').get(courseId)).toStrictEqual(course)
    expect(store.table('course_files').get(key)).toStrictEqual(metadata)
    expect([...store.table('set_aside_records').entries()]).toStrictEqual([])
    await expect(readFile(filePath, 'utf8')).resolves.toBe(content)
  }

  /**
   * Readable older data must not grant writes or cleanup when the full inventory cannot be proved.
   * @param tryChange - Also exercise mutation refusal on the first old-build opening.
   */
  async function startOlder(tryChange: boolean) {
    await withNativeStore(path, async (facility) => {
      const store = await facility.open(olderBuild.domain)
      try {
        const status = await initializeStoreState(
          store.table('store_state'),
          olderBuild.stamp,
          false,
          olderBuild.generation,
        )
        expect(status).toStrictEqual(generation)
        const snapshots: CourseInventory = (report) => [
          bindCourseRecords(store, report),
          bindPlanVersions(store, report),
          ...bindReadingCourseRecords(store, report),
          bindCourseChanges(store, report),
        ]
        const queue = new CourseWriteQueue()
        const ready = await prepareStartupRecovery(
          {
            captureLeftovers: bindCourseLeftovers({
              store,
              scope: { directory, queue },
              bindCourseInventory: snapshots,
            }),
          },
          status.kind,
          queue.signal,
        )
        expect(ready.eligibility.canChangeCourse(courseId)).toBe(false)
        await ready.removeLeftovers?.()
        expect(bindCourseRecords(store, () => {}).read(courseId)).toMatchObject({
          kind: 'readable',
          data: { title: 'Geometry' },
        })
        await expectPreserved(store)
        if (!tryChange) return

        const { writer } = createReadingWriter(store, status, () => {}, snapshots)
        await expect(
          writer.write({
            table: 'courses',
            key: courseId,
            courseId,
            contract: courseRecordContract,
            value: { ...course, data: { ...course.data, title: 'Topology' } },
          }),
        ).rejects.toMatchObject({ outcome: { kind: 'storage-unavailable', reason: 'not-open' } })
        const inventory = { tables: olderBuild.domain.tables, table: store.table.bind(store) }
        expect(Object.keys(inventory.tables)).not.toContain('future_references')
        const candidate = {
          key,
          fileId: file.fileId,
          metadata: store.table('course_files').get(key),
        }
        expect(
          courseFileCleanupBlock(inventory, candidate, {
            ownsCandidate: () => true,
            scope: () => snapshots(() => {}).map((reader) => reader.course(courseId)),
            isLeftover: () => false,
          }),
        ).toBe('unknown-generation')
        await expectPreserved(store)
      } finally {
        await store.close()
      }
    })
  }

  await startOlder(true)
  await startOlder(false)
  let reopenedReference: unknown
  await withNativeStore(path, async (facility) => {
    const store = await facility.open(newerBuild.domain)
    try {
      await expectPreserved(store)
      reopenedReference = store.table('future_references').get(courseId)
    } finally {
      await store.close()
    }
  })
  return { reopenedReference, reference }
}

for (const fixture of cases) {
  test(`preserves a file known only to the newer build across older starts (${fixture.kind} stamp)`, async ({
    onTestFinished,
  }) => {
    const { reopenedReference, reference } = await verifyDowngrade(fixture, onTestFinished)
    expect(reopenedReference).toStrictEqual(reference)
  })
}
