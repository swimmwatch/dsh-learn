import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

import { expect, test } from 'vitest'

import { updateCourse } from '../../packages/learn/src/host/authoring/service/update-course.ts'
import { bindCourseAgentRecords } from '../../packages/learn/src/host/authoring/storage/course-agent-records.ts'
import { bindCourseChanges } from '../../packages/learn/src/host/authoring/storage/course-inventory.ts'
import { bindCourseUpdate } from '../../packages/learn/src/host/authoring/storage/course-update.ts'
import { bindDraftLearnerFacts } from '../../packages/learn/src/host/authoring/storage/draft-learner-facts.ts'
import { bindLearnerContext } from '../../packages/learn/src/host/authoring/storage/learner-context-record.ts'
import { inspectPublicationInventory } from '../../packages/learn/src/host/authoring/storage/publication-inventory.ts'
import { readCourseIcon } from '../../packages/learn/src/host/authoring/tools/read-course-icon.ts'
import {
  bindAuthoredCourseDrafts,
  bindCourseRecords,
} from '../../packages/learn/src/host/library/index.ts'
import {
  bindAgentCourseSnapshot,
  createCourseFileRepository,
  readAgentCourse,
} from '../../packages/learn/src/host/reading/index.ts'
import { CourseWriteQueue } from '../../packages/learn/src/host/storage/course-write-queue.ts'
import { createGenerationFence } from '../../packages/learn/src/host/storage/generation-fence.ts'
import { openNativeDomain } from '../../packages/learn/src/host/storage/native-domain.ts'
import { captureDirectory } from '../../packages/learn/src/host/storage/owned-directory-chain.ts'
import { readCourseFile } from '../../packages/learn/src/host/storage/read-course-file.ts'
import { createRecordWriter } from '../../packages/learn/src/host/storage/record-writer.ts'
import { type Context, withNativeStore } from './fixtures/native-store.ts'

const report = () => {}
const at = '2026-01-02T03:04:05.000Z'
const courseId = '93e371c6-5518-4d58-bf62-3b3667e2a41f'
const sessionId = '45a0347b-87a2-4feb-98a1-587ecf15a5aa'
const tinyPng = Buffer.of(
  137,
  80,
  78,
  71,
  13,
  10,
  26,
  10,
  0,
  0,
  0,
  13,
  73,
  72,
  68,
  82,
  0,
  0,
  0,
  1,
  0,
  0,
  0,
  1,
  8,
  6,
  0,
  0,
  0,
  31,
  21,
  196,
  137,
  0,
  0,
  0,
  13,
  73,
  68,
  65,
  84,
  120,
  156,
  99,
  16,
  145,
  211,
  248,
  15,
  0,
  1,
  254,
  1,
  90,
  67,
  181,
  14,
  162,
  0,
  0,
  0,
  0,
  73,
  69,
  78,
  68,
  174,
  66,
  96,
  130,
)

type Agent = { session: { id: string }; ctx: { fiber: { assertActive(): void } } }
const readIcon = readCourseIcon<Agent, { targetKey: string }>
type Services = Parameters<typeof readIcon>[0]

/**
 * Use the native working-directory and file services so the icon reaches the tool via its real caller context.
 * @param ctx - Isolated caller context that provides native directory projections.
 * @param install - Package root used to resolve the native services for this scenario.
 * @param cwd - Owned working directory containing the source icon fixture.
 * @param run - Uses the adapters before the directory and filesystem mounts are disposed.
 */
async function nativeRead(
  ctx: Context,
  install: string,
  cwd: string,
  run: (services: Services) => Promise<void>,
) {
  const resolve = createRequire(join(install, 'package.json')).resolve
  const fsUrl = pathToFileURL(resolve('@deepseek-ai/dsh-fs-local')).href
  const directoryUrl = pathToFileURL(resolve('@deepseek-ai/dsh-working-directory')).href
  const { default: FileSystem } = (await import(fsUrl)) as {
    default: new (ctx: Context, config: { cwd: string }) => NonNullable<Services['fs']>
  }
  const { default: WorkingDirectory } = (await import(directoryUrl)) as {
    default: new (
      ctx: Context,
      config: { defaultDirectory: string },
    ) => NonNullable<Services['workingDirectory']>
  }
  ctx.provide('sessionProjections', {
    register: ({ key }: { key: string }) =>
      Promise.resolve({
        stateOf: () => (key === 'workingDirectory' ? cwd : null),
      }),
  })
  const files = ctx.plugin(FileSystem, { cwd })
  try {
    await files
    const directory = ctx.plugin(WorkingDirectory, { defaultDirectory: cwd })
    try {
      await directory
      await run({
        fs: ctx.get('fs') as Services['fs'],
        workingDirectory: ctx.get('workingDirectory') as Services['workingDirectory'],
      })
    } finally {
      await directory.dispose()
    }
  } finally {
    await files.dispose()
  }
}

test('publishes the canonical saved draft and its owned icon from the caller’s native workspace', async ({
  onTestFinished,
  skip,
}) => {
  const install = process.env.DSH_INSTALL_DIR
  if (!install) return skip()
  const root = await mkdtemp(join(tmpdir(), 'dsh-learn-update-'))
  onTestFinished(() => rm(root, { recursive: true, force: true }))
  const cwd = join(root, 'conversation')
  const owned = join(root, 'owned')
  await mkdir(cwd)
  await mkdir(owned)
  const original = join(cwd, 'source.png')
  await writeFile(original, tinyPng)
  await withNativeStore(join(root, 'fixture.sqlite'), async (facility, ctx) => {
    await nativeRead(ctx, install, cwd, async (services) => {
      const store = await openNativeDomain(facility, report)
      const queue = new CourseWriteQueue()
      try {
        const fence = createGenerationFence({ kind: 'current' })
        const writer = createRecordWriter(
          store,
          fence,
          (id) => inspectPublicationInventory(store).course(id).scope,
        )
        await bindAuthoredCourseDrafts(writer)
          .draft(
            { courseId, createdAt: at },
            { creationKey: 'fixture', title: 'Before' },
            undefined,
          )
          .establish?.(queue.signal)
        const directory = captureDirectory(owned)
        const port = bindCourseUpdate(
          writer,
          directory,
          { canChangeCourse: () => true },
          queue,
          () => undefined,
        )
        const update = updateCourse(
          port,
          port,
          () => null,
          () => at,
        )
        const records = () => bindCourseAgentRecords(store, report)
        const learner = bindLearnerContext(store, fence, report)
        const readSnapshot = bindAgentCourseSnapshot(store, {
          readLinks: () => records().conversationLinks.entries(),
          readDraftFacts: bindDraftLearnerFacts(store.table('learner_profiles'), learner.read),
        })
        const context = { sessionId, chatModelProvider: null }
        const caller = {
          sessionId,
          loadIcon: (path: string, signal: AbortSignal) =>
            readIcon(
              services,
              { session: { id: sessionId }, ctx: { fiber: { assertActive() {} } } },
              path,
              signal,
            ),
          readback: (id: string, signal: AbortSignal) =>
            readAgentCourse(
              { courseId: id },
              context,
              { readSnapshot, readConversations: () => Promise.resolve(new Map()) },
              signal,
            ),
        }
        const description = {
          about: 'About',
          outcomes: 'Outcomes',
          audience: 'Audience',
          prerequisites: 'Prerequisites',
          learningFlow: 'Flow',
        }
        const result = await update(
          {
            courseId,
            title: 'After',
            shortDescription: 'Short',
            description,
            language: 'fr',
            detail: 'Keep it brief',
            iconPath: 'source.png',
          },
          caller,
        )
        expect(result).toMatchObject({
          kind: 'readback',
          acknowledged: null,
          readback: {
            kind: 'course',
            view: {
              texts: { title: 'After', shortDescription: 'Short', description },
              preferences: null,
              changeNumber: 1,
            },
          },
        })
        const course = bindCourseRecords(store, report).read(courseId)
        expect(course).toMatchObject({
          kind: 'readable',
          data: { changeNumber: 1 },
        })
        if (course.kind !== 'readable' || course.data.iconFileId === null)
          throw new Error('No acknowledged icon')
        const { iconFileId } = course.data
        const icon = createCourseFileRepository(directory, writer).read(courseId, iconFileId)
        expect(icon).toMatchObject({ role: 'icon', audience: 'browser', mediaType: 'image/png' })
        await expect(readCourseFile(directory, courseId, icon)).resolves.toEqual(tinyPng)
        await expect(readFile(original)).resolves.toEqual(tinyPng)
        expect(records().learnerProfiles.read(courseId)).toMatchObject({
          kind: 'readable',
          data: { ownPreferences: { language: 'fr', detail: 'Keep it brief' } },
        })
        const history = bindCourseChanges(store, report).course(courseId).records
        expect(history).toHaveLength(1)
        expect(history[0]?.[1]).toMatchObject({
          kind: 'readable',
          data: {
            basis: { kind: 'direct-request', sessionId },
            infoChanges: [
              { field: 'title', value: 'After' },
              { field: 'short-description', value: 'Short' },
              { field: 'description', value: description },
              { field: 'icon', value: iconFileId },
            ],
          },
        })
        const sameIcon = () => Promise.resolve({ format: 'png' as const, bytes: tinyPng })
        await expect(
          update({ courseId, iconPath: 'another-name.png' }, { ...caller, loadIcon: sameIcon }),
        ).resolves.toEqual(result)
        expect(bindCourseChanges(store, report).course(courseId).records).toHaveLength(1)
      } finally {
        await queue.dispose()
        await store.close()
      }
    })
  })
})
