import { mkdtemp, rm } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

import { expect, test } from 'vitest'

import { linkCourseConversation } from '../../packages/learn/src/host/authoring/service/link-course-conversation.ts'
import { bindCourseAgentRecords } from '../../packages/learn/src/host/authoring/storage/course-agent-records.ts'
import { bindCourseConversationLinks } from '../../packages/learn/src/host/authoring/storage/course-conversation-links.ts'
import { inspectPublicationInventory } from '../../packages/learn/src/host/authoring/storage/publication-inventory.ts'
import { bindCourseConversationFacts } from '../../packages/learn/src/host/authoring/tools/course-conversation-facts.ts'
import {
  bindAuthoredCourseDrafts,
  bindCourseRecords,
} from '../../packages/learn/src/host/library/index.ts'
import { CourseWriteQueue } from '../../packages/learn/src/host/storage/course-write-queue.ts'
import { createGenerationFence } from '../../packages/learn/src/host/storage/generation-fence.ts'
import { openNativeDomain } from '../../packages/learn/src/host/storage/native-domain.ts'
import { createRecordWriter } from '../../packages/learn/src/host/storage/record-writer.ts'
import { type Context, withNativeStore } from './fixtures/native-store.ts'

const report = () => {}
const at = '2026-01-02T03:04:05.000Z'
const courseId = '93e371c6-5518-4d58-bf62-3b3667e2a41f'
const sessionId = '45a0347b-87a2-4feb-98a1-587ecf15a5aa'

async function nativeQuery(ctx: Context, install: string) {
  const resolve = createRequire(join(install, 'package.json')).resolve
  const url = pathToFileURL(resolve('@deepseek-ai/dsh-session-query')).href
  type Query = Parameters<typeof bindCourseConversationFacts>[0]['sessionQuery']
  const { default: QueryEngine } = (await import(url)) as {
    default: new (ctx: Context) => Query
  }
  const session = {
    id: sessionId,
    header: { id: sessionId },
    get events(): never {
      throw new Error('Linking must not read conversation history')
    },
  }
  ctx.provide('sessions', { list: () => [session] })
  ctx.provide('sessionProjections', { register: () => Promise.resolve({}) })
  const mount = ctx.plugin(QueryEngine)
  await mount
  return { query: ctx.get('sessionQuery') as Query, dispose: () => mount.dispose() }
}

test('links a native profile conversation and preserves its acknowledged authority on reopen', async ({
  onTestFinished,
  skip,
}) => {
  const install = process.env.DSH_INSTALL_DIR
  if (!install) return skip()
  const root = await mkdtemp(join(tmpdir(), 'dsh-learn-link-'))
  onTestFinished(() => rm(root, { recursive: true, force: true }))
  await withNativeStore(join(root, 'fixture.sqlite'), async (facility, ctx) => {
    const native = await nativeQuery(ctx, install)
    try {
      const store = await openNativeDomain(facility, report)
      const queue = new CourseWriteQueue()
      try {
        const writer = createRecordWriter(
          store,
          createGenerationFence({ kind: 'current' }),
          (id) => inspectPublicationInventory(store).course(id).scope,
        )
        await bindAuthoredCourseDrafts(writer)
          .draft({ courseId, createdAt: at }, { creationKey: 'fixture', title: 'Draft' }, undefined)
          .establish?.(queue.signal)
        const facts = bindCourseConversationFacts({
          sessionQuery: native.query,
          workspaceRegistry: { archivedSessionIds: [] },
        })
        const link = linkCourseConversation(
          bindCourseConversationLinks(store, writer, queue),
          facts,
          () => at,
        )
        await expect(link({ courseId, role: 'main' }, sessionId)).resolves.toEqual({
          kind: 'linked',
          conversation: {
            sessionId,
            title: null,
            role: 'main',
            available: true,
            linkedAt: at,
            otherCourseTitles: [],
          },
        })
      } finally {
        await queue.dispose()
        await store.close()
      }
      const reopened = await openNativeDomain(facility, report)
      try {
        expect(bindCourseRecords(reopened, report).read(courseId)).toMatchObject({
          kind: 'readable',
          data: { mainSessionId: sessionId, changeNumber: 0 },
        })
        expect([...bindCourseAgentRecords(reopened, report).conversationLinks.entries()]).toEqual([
          [
            expect.any(String),
            { kind: 'readable', owner: courseId, data: { courseId, sessionId, linkedAt: at } },
          ],
        ])
      } finally {
        await reopened.close()
      }
    } finally {
      await native.dispose()
    }
  })
})
