import { expect, test } from 'vitest'

import { previewCourseDeletion } from '../../../packages/learn/src/host/authoring/service/preview-course-deletion.ts'

const courseId = '93e371c6-5518-4d58-bf62-3b3667e2a41f'
const linkedAt = '2026-01-02T03:04:05.000Z'
const checksum = `sha256:${'1'.repeat(64)}`
const scope = {
  courseId,
  generation: 6,
  authorityChecksum: checksum,
  inventory: { rows: [], files: [{ fileId: courseId, name: `${courseId}.blob`, checksum }] },
}
const evidence = {
  kind: 'readable',
  scope,
  title: 'Concurrency',
  changeNumber: 8,
  links: ['current', 'shared', 'closed', 'unavailable'].map((sessionId) => ({
    sessionId,
    linkedAt,
  })),
} as const

// A substituted same-profile port returns facts for linked conversations only.
const metadata = {
  archiveSupported: true,
  conversations: [
    { sessionId: 'current', title: 'Current chat', canArchive: true, otherCourseTitles: [] },
    {
      sessionId: 'shared',
      title: 'Shared chat',
      canArchive: true,
      otherCourseTitles: ['Networking'],
    },
    { sessionId: 'closed', title: 'Archived chat', canArchive: false, otherCourseTitles: [] },
    { sessionId: 'unlinked', title: 'Unlinked chat', canArchive: true, otherCourseTitles: [] },
  ],
  operations: [{ operationId: 'test-op', title: 'Обработка главы' }],
  sentExternally: true,
  charged: true,
}

test('derives exact disclosure and archive options without offering the current or unverified chat', async () => {
  const preview = await previewCourseDeletion(
    { read: () => evidence, describe: () => metadata },
    courseId,
    'current',
  )
  expect(preview).toMatchObject({
    kind: 'preview',
    courseId,
    callingSessionId: 'current',
    changeNumber: 8,
    conversationRemoval: 'archive',
    conversations: [
      { sessionId: 'shared', title: 'Shared chat', linkedAt, otherCourseTitles: ['Networking'] },
    ],
    operations: [{ operationId: 'test-op', title: 'Обработка главы' }],
  })
  expect(preview).toHaveProperty('shown', expect.stringContaining('Concurrency'))
  expect(preview).toHaveProperty('shown', expect.stringContaining('Обработка главы'))
  expect(preview).toHaveProperty('shown', expect.stringContaining('Оплата не вернётся'))
  expect(preview).toHaveProperty('shown', expect.stringContaining('Оригиналы'))
  expect(preview).toHaveProperty('shown', expect.stringContaining('История переписки'))
  expect(preview).toHaveProperty('shown', expect.not.stringContaining('Unlinked chat'))
  expect(preview).toHaveProperty('shown', expect.not.stringContaining('Поисковый индекс'))
  expect(preview).toHaveProperty('shown', expect.not.stringContaining('Черновики ответов'))
})

test('discloses damage and irreversibility without inventing a change number or unsupported action', async () => {
  const step = `${courseId}/550e8400-e29b-41d4-a716-446655440000/1`
  const rows = [
    { table: 'diagnostics', key: 'one', checksum },
    { table: 'drafts', key: step, checksum },
    { table: 'exercise_checks', key: `${step}/1`, checksum },
    { table: 'conversation_links', key: 'two', checksum },
    { table: 'knowledge_bases', key: `${courseId}/1`, checksum },
  ] as const
  const preview = await previewCourseDeletion(
    {
      read: () => ({
        kind: 'damaged',
        scope: {
          ...scope,
          generation: 13,
          inventory: { files: [], rows },
        },
        links: evidence.links,
      }),
      describe: () => ({
        archiveSupported: false,
        conversations: [],
        operations: [],
        sentExternally: false,
        charged: false,
        lastSelected: true,
      }),
    },
    courseId,
    'current',
  )
  if (preview.kind !== 'preview') throw new Error('Expected the proved damaged-course preview')
  expect(preview).not.toHaveProperty('changeNumber')
  expect(preview.shown).toContain('Запись курса повреждена')
  expect(preview.shown).toContain('Удаление необратимо')
  expect(preview.shown).not.toContain('Оплата')
  expect(preview.removed).toContain('Диагностика этого курса')
  expect(preview.removed).toContain('Черновики ответов этого курса')
  expect(preview.removed).toContain('Модули, уроки и содержание шагов')
  expect(preview.shown).toContain('Черновики ответов этого курса')
  expect(preview.shown).not.toContain('550e8400-e29b-41d4-a716-446655440000')
  expect(preview.removed).toContain('Поисковый индекс базы знаний этого курса')
  expect(preview.removed).toContain('Выбор этого курса в панели')
  expect(preview.conversationRemoval).toBe('unsupported')
  expect(preview.conversations.map(({ sessionId }) => sessionId)).toStrictEqual([
    'shared',
    'closed',
    'unavailable',
  ])
})
