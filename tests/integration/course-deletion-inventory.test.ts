import { linkSync, lstatSync } from 'node:fs'
import { link, mkdir, mkdtemp, readdir, readFile, realpath, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { expect, test, vi } from 'vitest'

import {
  emptyLearnerProfile,
  learnerProfileContract,
} from '../../packages/learn/src/host/authoring/storage/course-agent-records.ts'
import { bindPendingCourseDeletion } from '../../packages/learn/src/host/authoring/storage/course-deletion-decision.ts'
import {
  bindCourseDeletionInventory,
  hasRowsOutsideDeletionInventory,
  isRemainingDeletionScope,
} from '../../packages/learn/src/host/authoring/storage/course-deletion-inventory.ts'
import { bindCourseLearnerRecords } from '../../packages/learn/src/host/authoring/storage/course-learner-profile.ts'
import { directCourseChange } from '../../packages/learn/src/host/authoring/storage/course-rename-records.ts'
import * as registryOwner from '../../packages/learn/src/host/authoring/storage/publication-inventory.ts'
import { courseRecordContract } from '../../packages/learn/src/host/library/index.ts'
import * as stages from '../../packages/learn/src/host/reading/storage/capture-owned-course-stage.ts'
import * as receipts from '../../packages/learn/src/host/reading/storage/course-cleanup-receipt.ts'
import {
  bindCourseDeletionFileRemoval,
  bindCourseDeletionFiles,
} from '../../packages/learn/src/host/reading/storage/course-deletion-files.ts'
import { courseBytesFingerprint } from '../../packages/learn/src/host/reading/storage/owned-leftover-cleanup.ts'
import { createGenerationFence } from '../../packages/learn/src/host/storage/generation-fence.ts'
import {
  generationHistory,
  storeGeneration,
} from '../../packages/learn/src/host/storage/generation-history.ts'
import { openNativeDomain } from '../../packages/learn/src/host/storage/native-domain.ts'
import {
  captureDirectory,
  identityAt,
} from '../../packages/learn/src/host/storage/owned-directory-chain.ts'
import { createRecordWriter } from '../../packages/learn/src/host/storage/record-writer.ts'
import { withNativeStore } from './fixtures/native-store.ts'

const courseId = '93e371c6-5518-4d58-bf62-3b3667e2a41f'
const otherCourseId = '78933731-ade9-4414-95bf-d90a2766753b'
const fileId = '504fcbb5-f31d-4fed-9f7d-d981dd380bf0'
const stagedFileId = '8d8a07dd-f2aa-4ca3-839e-5d1af213362c'
const at = '2026-01-02T03:04:05.000Z'
const stamp = {
  v: 1,
  owner: '',
  data: { generation: storeGeneration, pluginVersion: '1.0.0', updatedAt: at },
}
const profileAnswer = {
  v: 1,
  owner: '',
  data: {
    confirmationId: '79c57e9d-77a0-4b9e-891b-454a23a36d42',
    courseId: null,
    subject: { kind: 'processing-environment-change', change: { kind: 'remove' } },
    shown: 'Remove locally installed processing parts.',
    answers: [{ kind: 'decision', part: 'main', approved: true }],
    sessionId: 'test-chat',
    callId: 'test-call',
    answeredAt: at,
  },
}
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
    changeNumber: 7,
    createdAt: at,
    creationKey: 'fixture-course',
    deletion: null,
  },
}
const rejectWrite = () => Promise.reject(new Error('Read-only test port'))
const file = {
  v: 1,
  owner: courseId,
  data: {
    courseId,
    fileId,
    role: 'step-text',
    audience: 'server',
    relativePath: `${fileId}.blob`,
    fileName: 'lesson.txt',
    mediaType: 'text/plain',
    byteSize: 3,
    checksum: 'sha256:ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    createdAt: at,
  },
}

type RegisterCleanup = (cleanup: () => Promise<void>) => void

async function temporaryFixture(onTestFinished: RegisterCleanup) {
  // Directory proofs require canonical ancestors, but the system temp path can be an alias.
  const root = await mkdtemp(join(await realpath(tmpdir()), 'dsh-learn-delete-proof-'))
  onTestFinished(() => rm(root, { recursive: true, force: true }))
  return root
}

test('captures one native snapshot of an authored course, managed files and owned rows only', async ({
  onTestFinished,
}) => {
  const root = await temporaryFixture(onTestFinished)
  const folder = join(root, 'course-files', courseId)
  await mkdir(folder, { recursive: true })
  await writeFile(join(folder, `${fileId}.blob`), 'abc')
  await writeFile(join(folder, `${stagedFileId}.tmp`), 'authored temporary')
  await writeFile(join(root, 'course-export.zip'), 'authored export')
  await withNativeStore(join(root, 'fixture.sqlite'), async (facility) => {
    const store = await openNativeDomain(facility, () => {})
    await store.table('store_state').put('profile', stamp)
    await store.table('courses').put(courseId, course)
    await store.table('confirmations').put(profileAnswer.data.confirmationId, profileAnswer)
    await store.table('courses').put(otherCourseId, {
      ...course,
      owner: otherCourseId,
      data: { ...course.data, courseId: otherCourseId },
    })
    await store.table('course_files').put(`${courseId}/${fileId}`, file)
    await store.table('conversation_links').put(`${courseId}/YQA`, {
      v: 1,
      owner: courseId,
      data: { courseId, sessionId: 'a', linkedAt: at },
    })
    const inventory = bindCourseDeletionInventory(
      store,
      bindCourseDeletionFiles(captureDirectory(root)),
    )
    const observed = inventory.previewEvidence(courseId)
    if (observed.kind !== 'readable') throw new Error('Expected readable course evidence')
    expect(observed.scope.authorityChecksum).toMatch(/^sha256:[a-f0-9]{64}$/)
    expect(observed).toMatchObject({
      kind: 'readable',
      title: 'Geometry',
      changeNumber: 7,
      links: [{ sessionId: 'a', linkedAt: at }],
      scope: {
        courseId,
        generation: 11,

        inventory: {
          rows: [
            { table: 'conversation_links', key: `${courseId}/YQA` },
            { table: 'course_files', key: `${courseId}/${fileId}` },
          ],
          files: [
            { fileId, name: `${fileId}.blob` },
            { fileId: stagedFileId, name: `${stagedFileId}.tmp` },
          ],
        },
      },
    })
  })
})

test('generation 10 cannot account for a processing answer in its shared v1 table', () => {
  const prior = generationHistory.find(({ generation }) => generation === 10)
  const live = generationHistory.find(({ generation }) => generation === 11)
  if (!prior || !live) throw new Error('Expected both published layouts')
  const priorStamp: RowSlot = [
    'store_state',
    'profile',
    { ...stamp, data: { ...stamp.data, generation: 10 } },
  ]
  const answer: RowSlot = ['confirmations', profileAnswer.data.confirmationId, profileAnswer]
  expect(hasRowsOutsideDeletionInventory(controlledStore([priorStamp, authoritySlot]), prior)).toBe(
    false,
  )
  expect(
    hasRowsOutsideDeletionInventory(controlledStore([priorStamp, authoritySlot, answer]), prior),
  ).toBe(true)
  expect(
    hasRowsOutsideDeletionInventory(controlledStore([stampSlot, authoritySlot, answer]), live),
  ).toBe(false)
  const disputed: RowSlot = [
    'confirmations',
    profileAnswer.data.confirmationId,
    {
      ...profileAnswer,
      owner: courseId,
      data: { ...profileAnswer.data, courseId },
    },
  ]
  expect(controlledInventory([stampSlot, authoritySlot, disputed]).capture(courseId)).toMatchObject(
    {
      kind: 'content-unavailable',
      reason: 'record-damaged',
    },
  )
})

type TablePort = Parameters<typeof bindCourseDeletionInventory>[0]['table']
type NativeTable = Parameters<TablePort>[0]
type RowSlot = [NativeTable, string, unknown]
const stampSlot: RowSlot = ['store_state', 'profile', stamp]
const authoritySlot: RowSlot = ['courses', courseId, course]
const fixtureFile = { fileId, name: `${fileId}.blob`, checksum: file.data.checksum }
const damage = { ...course, data: { courseId, state: 'broken' } }
const pending = {
  ...course,
  data: {
    ...course.data,
    state: 'deleting',
    deletion: { confirmedAt: at, sessionIds: [], lastFailure: 'disk-full' },
  },
}

function controlledInventory(
  slots: RowSlot[],
  files = () => [fixtureFile],
  overrideGet?: (table: NativeTable, key: string, value: unknown) => unknown,
) {
  return bindCourseDeletionInventory(controlledStore(slots, overrideGet), files)
}

/**
 * Substitute only the ordered table effects so an addressed put can expose bytes before ACK.
 * @param slots Rows visible in this opening.
 * @param overrideGet Controls reads after taking those rows.
 * @param put Ordinary writes are forbidden unless the test supplies an acknowledgement control.
 * @returns A fresh opening identity with the existing typed table port.
 */
function controlledStore(
  slots: RowSlot[],
  overrideGet?: (table: NativeTable, key: string, value: unknown) => unknown,
  put: (name: NativeTable, key: string, raw: unknown) => Promise<void> = rejectWrite,
) {
  function table(name: NativeTable): ReturnType<TablePort> {
    const rows = new Map(slots.filter(([slot]) => slot === name).map(([, key, raw]) => [key, raw]))
    return {
      get: (key) => (overrideGet ? overrideGet(name, key, rows.get(key)) : rows.get(key)),
      entries: () => rows.entries(),
      keys: () => rows.keys(),
      size: rows.size,
      put: (key, raw) => put(name, key, raw),
      delete: rejectWrite,
      deleteMany: rejectWrite,
      update: rejectWrite,
    }
  }
  // The domain describes each generic table with the same string key and unknown raw value.
  return { table: table as TablePort }
}

// Failure changes the deletion proof, not the native acknowledgement or deletion inventory tables.
test('withholds deletion proof for an unsettled profile slot until a new opening', async () => {
  const slots: RowSlot[] = [
    stampSlot,
    authoritySlot,
    [
      'courses',
      otherCourseId,
      {
        ...course,
        owner: otherCourseId,
        data: { ...course.data, courseId: otherCourseId },
      },
    ],
  ]
  const settle = Promise.withResolvers<undefined>()
  const store = controlledStore(slots, undefined, (name, key, raw) => {
    slots.push([name, key, raw])
    return settle.promise
  })
  const files = vi.fn(() => [])
  const inventory = bindCourseDeletionInventory(store, files)
  const writer = createRecordWriter(store, createGenerationFence({ kind: 'current' }), () => [])
  const data = { ...emptyLearnerProfile(courseId), goal: 'Reserved lesson', updatedAt: at }
  const put = writer.write({
    table: 'learner_profiles',
    key: courseId,
    courseId,
    contract: learnerProfileContract,
    value: { v: 1, owner: courseId, data },
  })
  const failure = put.catch((error: unknown) => error)
  const unavailable = { kind: 'storage-unavailable', reason: 'read-failed' }
  try {
    expect(inventory.previewEvidence(courseId)).toEqual(unavailable)
    expect(inventory.capture(courseId)).toEqual(unavailable)
    expect(files).not.toHaveBeenCalled()
  } finally {
    settle.reject({ code: 'unknown-state' })
    expect(await failure).toMatchObject({ outcome: { kind: 'storage-unavailable' } })
  }
  expect(inventory.capture(courseId)).toEqual(unavailable)
  expect(inventory.previewEvidence(otherCourseId)).toMatchObject({ kind: 'readable' })
  const reopened = bindCourseDeletionInventory(controlledStore(slots), files)
  expect(reopened.capture(courseId)).toMatchObject({
    inventory: { rows: [{ table: 'learner_profiles', key: courseId }] },
  })
})

// Failure changes approval and cleanup evidence for the addressed authority or owned history.
test.each(['visible authority', 'unseen history'] as const)(
  'withholds discard evidence over pending or unknown %s without blocking a proved sibling',
  async (slot) => {
    const sibling = {
      ...course,
      owner: otherCourseId,
      data: { ...course.data, courseId: otherCourseId },
    }
    const slots: RowSlot[] = [stampSlot, authoritySlot, ['courses', otherCourseId, sibling]]
    const ack = Promise.withResolvers<undefined>()
    const store = controlledStore(slots, undefined, (name, key, raw) => {
      if (slot === 'visible authority') slots.push([name, key, raw])
      return ack.promise
    })
    const files = vi.fn(() => [])
    const inventory = bindCourseDeletionInventory(store, files)
    const writer = createRecordWriter(store, createGenerationFence({ kind: 'current' }), () => [])
    const revision = directCourseChange({ courseId, sessionId: 'fixture-chat', createdAt: at }, 8, [
      { field: 'title', value: 'Unconfirmed revise' },
    ])
    const write =
      slot === 'unseen history'
        ? writer.write(revision)
        : writer.write({
            table: 'courses',
            key: courseId,
            courseId,
            contract: courseRecordContract,
            value: {
              ...course,
              data: { ...course.data, title: 'Unconfirmed revise', changeNumber: 8 },
            },
          })
    const outcome = write.catch((error: unknown) => error)
    const blocked = { kind: 'storage-unavailable', reason: 'read-failed' }
    try {
      expect(inventory.previewEvidence(courseId)).toEqual(blocked)
      expect(inventory.capture(courseId)).toEqual(blocked)
      expect(files).not.toHaveBeenCalled()
    } finally {
      ack.reject({ code: 'unknown-state' })
      await outcome
    }
    expect(inventory.previewEvidence(courseId)).toEqual(blocked)
    expect(inventory.capture(courseId)).toEqual(blocked)
    expect(inventory.previewEvidence(otherCourseId)).toMatchObject({ kind: 'readable' })
    const reopened = bindCourseDeletionInventory(controlledStore(slots), files)
    expect(reopened.previewEvidence(courseId)).toMatchObject({
      kind: 'readable',
      changeNumber: slot === 'visible authority' ? 8 : 7,
    })
  },
)

// Failure changes addressed admission: the existing deletion classifier can see provisional
// authority bytes, but a learner read cannot announce their state before the course ACK.
test('does not announce an unsettled deletion in an addressed learner read', async () => {
  const slots = [stampSlot, authoritySlot]
  const settle = Promise.withResolvers<undefined>()
  const store = controlledStore(slots, undefined, (name, key, raw) => {
    slots.push([name, key, raw])
    return settle.promise
  })
  const inventory = bindCourseDeletionInventory(store, () => [])
  const writer = createRecordWriter(store, createGenerationFence({ kind: 'current' }), () => [])
  const { readPending } = bindPendingCourseDeletion(store, inventory)
  const learner = bindCourseLearnerRecords(
    store,
    writer,
    readPending,
    () => true,
    () => () => Promise.resolve(undefined),
  )
  const put = writer.write({
    table: 'courses',
    key: courseId,
    courseId,
    contract: courseRecordContract,
    value: pending,
  })
  try {
    expect(() => learner.read(courseId)).toThrow(
      expect.objectContaining({
        outcome: { kind: 'storage-unavailable', reason: 'read-failed' },
      }),
    )
  } finally {
    settle.resolve(undefined)
    await expect(put).resolves.toBe(true)
  }
  expect(learner.read(courseId)).toEqual({
    kind: 'course-deleting',
    courseId,
    lastFailure: 'disk-full',
  })
})

test('requires known generation and refuses damaged scope with newer, shared or contradictory ownership', () => {
  const cases: { slots: RowSlot[]; reason: string; requiredVersion?: string }[] = [
    { slots: [authoritySlot], reason: 'record-damaged' },
    {
      slots: [
        [
          'store_state',
          'profile',
          { ...stamp, data: { ...stamp.data, generation: 12, pluginVersion: '9.0.0' } },
        ],
        authoritySlot,
      ],
      reason: 'record-newer',
      requiredVersion: '9.0.0',
    },
    {
      slots: [
        stampSlot,
        ['courses', courseId, damage],
        ['course_changes', `${courseId}/1`, { ...damage, v: 2 }],
      ],
      reason: 'record-newer',
    },
    {
      slots: [
        stampSlot,
        authoritySlot,
        ['last_places', courseId, { ...damage, owner: otherCourseId }],
      ],
      reason: 'record-damaged',
    },
    {
      slots: [stampSlot, authoritySlot, ['last_places', otherCourseId, damage]],
      reason: 'record-damaged',
    },
    {
      slots: [
        stampSlot,
        authoritySlot,
        [
          'set_aside_records',
          stagedFileId,
          {
            v: 1,
            owner: otherCourseId,
            data: { table: 'last_places', key: courseId },
          },
        ],
      ],
      reason: 'record-damaged',
    },
    {
      slots: [
        stampSlot,
        authoritySlot,
        [
          'set_aside_records',
          stagedFileId,
          {
            v: 1,
            owner: otherCourseId,
            data: { table: 'course_changes', key: `${courseId}/1` },
          },
        ],
      ],
      reason: 'record-damaged',
    },
    {
      slots: [
        stampSlot,
        authoritySlot,
        ['last_places', courseId, { ...damage, v: 2.5, owner: otherCourseId }],
      ],
      reason: 'record-damaged',
    },
    {
      slots: [
        stampSlot,
        authoritySlot,
        ['set_aside_records', stagedFileId, { ...damage, owner: courseId }],
      ],
      reason: 'record-damaged',
    },
    {
      slots: [
        stampSlot,
        authoritySlot,
        [
          'courses',
          otherCourseId,
          {
            ...course,
            owner: otherCourseId,
            data: { ...course.data, courseId: otherCourseId, iconFileId: fileId },
          },
        ],
      ],
      reason: 'record-damaged',
    },
  ]
  for (const { slots, reason, requiredVersion } of cases) {
    const expected = {
      kind: 'content-unavailable',
      entity: 'course',
      id: courseId,
      reason,
      ...(requiredVersion ? { requiredVersion } : {}),
    }
    const inventory = controlledInventory(slots)
    expect(inventory.previewEvidence(courseId)).toStrictEqual(expected)
    expect(inventory.capture(courseId)).toStrictEqual(expected)
  }
})

test('distinguishes proved damaged authority, known pending, absent and unreadable storage', () => {
  const damaged = controlledInventory([stampSlot, ['courses', courseId, damage]]).previewEvidence(
    courseId,
  )
  if (damaged.kind !== 'damaged') throw new Error('Expected damaged course evidence')
  expect(damaged.scope.authorityChecksum).toMatch(/^sha256:[a-f0-9]{64}$/)
  expect(damaged.scope).toMatchObject({ courseId, generation: 11 })
  expect(damaged).not.toHaveProperty('changeNumber')
  expect(
    controlledInventory([stampSlot, ['courses', courseId, pending]]).previewEvidence(courseId),
  ).toStrictEqual({ kind: 'course-deleting', courseId, lastFailure: 'disk-full' })
  expect(controlledInventory([stampSlot], () => []).previewEvidence(courseId)).toStrictEqual({
    kind: 'course-not-found',
    courseId,
  })
  const unavailable = bindCourseDeletionInventory(
    {
      table() {
        throw new Error('test backend unavailable')
      },
    },
    () => [],
  )
  expect(unavailable.previewEvidence(courseId)).toStrictEqual({
    kind: 'storage-unavailable',
    reason: 'read-failed',
  })
  const unproved = controlledInventory([stampSlot, authoritySlot], () => {
    throw new Error('test unproved placement')
  })
  expect(unproved.previewEvidence(courseId)).toMatchObject({
    kind: 'content-unavailable',
    reason: 'record-damaged',
  })
})

test('allows absent proved slots but rejects a new or moved placement and replaced evidence', () => {
  const original = controlledInventory([
    stampSlot,
    authoritySlot,
    ['course_files', `${courseId}/${fileId}`, file],
  ]).capture(courseId)
  const absent = controlledInventory([stampSlot], () => []).capture(courseId)
  if ('kind' in original || 'kind' in absent) throw new Error('Expected captured evidence')
  expect(isRemainingDeletionScope(original, absent)).toBe(true)
  expect(
    isRemainingDeletionScope(original, {
      ...original,
      inventory: { ...original.inventory, files: [{ ...fixtureFile, name: `${fileId}.tmp` }] },
    }),
  ).toBe(false)
  expect(
    isRemainingDeletionScope(original, {
      ...original,
      inventory: { ...original.inventory, files: [{ ...fixtureFile, checksum: 'changed' }] },
    }),
  ).toBe(false)
  expect(isRemainingDeletionScope(original, { ...original, generation: 9 })).toBe(false)
  expect(isRemainingDeletionScope(original, { ...original, courseId: otherCourseId })).toBe(false)
  expect(isRemainingDeletionScope(original, { ...original, authorityChecksum: 'changed' })).toBe(
    false,
  )
  expect(
    isRemainingDeletionScope(original, {
      ...original,
      inventory: {
        ...original.inventory,
        rows: [{ table: 'course_files', key: `${courseId}/${fileId}`, checksum: 'changed' }],
      },
    }),
  ).toBe(false)
})

test('a remaining generation 7 scope cannot substantiate a newer-family entry in the approval', () => {
  const prior = {
    courseId,
    generation: 7,
    authorityChecksum: file.data.checksum,
    inventory: { rows: [], files: [] },
  }
  const mixed = {
    ...prior,
    inventory: {
      ...prior.inventory,
      rows: [{ table: 'materials', key: `${courseId}/${fileId}`, checksum: file.data.checksum }],
    },
  }
  expect(isRemainingDeletionScope(mixed, prior)).toBe(false)
})

test('a live inventory entry cannot turn a profile slot into course authority', () => {
  const known = controlledInventory([stampSlot], () => []).capture(courseId)
  if ('kind' in known) throw new Error('Expected captured evidence')
  const invalid = {
    ...known,
    inventory: {
      ...known.inventory,
      rows: [{ table: 'practice_choice', key: 'profile', checksum: file.data.checksum }],
    },
  }
  expect(isRemainingDeletionScope(invalid, known)).toBe(false)
})

test('equal scope receipts cannot authorize cleanup under an unknown inventory', () => {
  const known = controlledInventory([stampSlot], () => []).capture(courseId)
  if ('kind' in known) throw new Error('Expected captured evidence')
  const unknown = { ...known, generation: 109 }

  expect(isRemainingDeletionScope(known, known)).toBe(true)
  expect(isRemainingDeletionScope(unknown, unknown)).toBe(false)
})

test('reports acknowledged normal deletion even when remaining cleanup is unsafe', () => {
  const authority: RowSlot = ['courses', courseId, pending]
  const issues: [RowSlot, string][] = [
    [['confirmations', 'invalid-slot', null], 'record-damaged'],
    [['practice_choice', courseId, { v: 1, owner: '', data: {} }], 'record-damaged'],
    [['learner_context', 'profile', null], 'record-damaged'],
    [['set_aside_records', otherCourseId, null], 'record-damaged'],
    [['course_changes', `${courseId}/1`, { ...damage, v: 99 }], 'record-newer'],
  ]
  for (const [issue, reason] of issues) {
    const inventory = controlledInventory([stampSlot, authority, issue], () => {
      throw new Error('Pending state must not require physical inventory')
    })
    expect(inventory.previewEvidence(courseId)).toStrictEqual({
      kind: 'course-deleting',
      courseId,
      lastFailure: 'disk-full',
    })
    expect(inventory.capture(courseId)).toMatchObject({ kind: 'content-unavailable', reason })
  }
})

const damagedRefusal = {
  kind: 'content-unavailable',
  entity: 'course',
  id: courseId,
  reason: 'record-damaged',
}

test('requires complete classification and never promotes inconsistent or unavailable evidence', () => {
  const inspect = registryOwner.inspectPublicationInventory
  using mock = vi.spyOn(registryOwner, 'inspectPublicationInventory')
  mock.mockImplementationOnce((store) => {
    const inventory = inspect(store)
    return {
      ...inventory,
      course(id) {
        const course = inventory.course(id)
        return { ...course, scope: course.scope.filter(({ table }) => table !== 'diagnostics') }
      },
    }
  })
  expect(controlledInventory([stampSlot, authoritySlot]).capture(courseId)).toStrictEqual(
    damagedRefusal,
  )
  mock.mockImplementationOnce((store) => {
    const inventory = inspect(store)
    return {
      ...inventory,
      course(id) {
        const observed = inventory.course(id)
        const row = observed.scope.find(({ table }) => table === 'courses')?.records[0]?.[1]
        if (!row) throw new Error('Missing fixture authority')
        row.owner = otherCourseId
        return observed
      },
    }
  })
  expect(controlledInventory([stampSlot, authoritySlot]).capture(courseId)).toStrictEqual(
    damagedRefusal,
  )
  expect(controlledInventory([stampSlot, authoritySlot]).previewEvidence('invalid')).toStrictEqual({
    kind: 'course-not-found',
    courseId: 'invalid',
  })
  expect(
    controlledInventory([
      stampSlot,
      authoritySlot,
      ['courses', 'unexpected', null],
    ]).previewEvidence(courseId),
  ).toStrictEqual(damagedRefusal)
  expect(
    controlledInventory([
      stampSlot,
      authoritySlot,
      ['confirmations', stagedFileId, null],
    ]).previewEvidence(courseId),
  ).toStrictEqual(damagedRefusal)
  const slots: RowSlot[] = [
    stampSlot,
    authoritySlot,
    ['course_files', `${courseId}/${fileId}`, file],
  ]
  expect(
    controlledInventory(slots, undefined, (table, _key, raw) =>
      table === 'course_files' ? undefined : raw,
    ).previewEvidence(courseId),
  ).toStrictEqual(damagedRefusal)
  expect(
    controlledInventory(slots, undefined, (table, _key, raw) => {
      if (table === 'course_files') throw new Error('test backend unavailable')
      return raw
    }).previewEvidence(courseId),
  ).toStrictEqual({ kind: 'storage-unavailable', reason: 'read-failed' })
})

test('keeps damaged known-address rows but requires foreign and opaque file references to be resolved', () => {
  const slots: RowSlot[] = [
    stampSlot,
    authoritySlot,
    [
      'conversation_links',
      `${courseId}/YQA`,
      { v: 1, owner: courseId, data: { courseId, sessionId: 'a', linkedAt: 'unreadable' } },
    ],
    ['conversation_links', `${courseId}/YgA`, { data: { courseId, sessionId: 'b' } }],
  ]
  const known = controlledInventory(slots).previewEvidence(courseId)
  expect(known).toMatchObject({
    kind: 'readable',
    links: [],
    scope: { inventory: { rows: [{ key: `${courseId}/YgA` }, { key: `${courseId}/YQA` }] } },
  })
  const anotherCourse = {
    ...course,
    owner: otherCourseId,
    data: { ...course.data, courseId: otherCourseId },
  }
  for (const raw of [
    null,
    { ...anotherCourse, v: 2 },
    { ...anotherCourse, data: { ...anotherCourse.data, original: { [fileId]: 'shared bytes' } } },
  ]) {
    expect(
      controlledInventory([...slots, ['courses', otherCourseId, raw]]).previewEvidence(courseId),
    ).toStrictEqual(damagedRefusal)
  }
  const onlyMetadata: RowSlot[] = [
    ...slots,
    ['course_files', `${courseId}/${fileId}`, file],
    [
      'courses',
      otherCourseId,
      { ...anotherCourse, data: { ...anotherCourse.data, iconFileId: fileId } },
    ],
  ]
  expect(controlledInventory(onlyMetadata, () => []).previewEvidence(courseId)).toStrictEqual(
    damagedRefusal,
  )
  const preservedId = '1046f024-7bee-48cc-89a5-5492657112bc'
  const preserved = {
    v: 1,
    owner: courseId,
    data: {
      setAsideId: preservedId,
      table: 'last_places',
      key: courseId,
      raw: null,
      problem: 'damaged',
      at,
    },
  }
  const diagnostic = {
    v: 1,
    owner: courseId,
    data: {
      diagnosticId: stagedFileId,
      courseId,
      kind: 'required',
      state: 'not-started',
      startedAt: null,
      finishedAt: null,
      usedObservations: [],
      premises: [],
      questions: [],
    },
  }
  const foreignPreservedId = '1046f024-7bee-48cc-89a5-5492657112bd'
  const result = controlledInventory([
    ...slots,
    [
      'set_aside_records',
      foreignPreservedId,
      {
        ...preserved,
        owner: otherCourseId,
        data: { ...preserved.data, setAsideId: foreignPreservedId, key: otherCourseId },
      },
    ],
    ['set_aside_records', preservedId, preserved],
    ['diagnostics', stagedFileId, diagnostic],
  ]).capture(courseId)
  if ('kind' in result) throw new Error('Expected scope with classified owned records')
  expect(result.inventory.rows.map(({ table }) => table)).toStrictEqual([
    'conversation_links',
    'conversation_links',
    'diagnostics',
    'set_aside_records',
  ])
})

test('reads only a matching synthetic already-acknowledged damaged deletion as pending', () => {
  const damaged: RowSlot = ['courses', courseId, damage]
  const link: RowSlot = [
    'conversation_links',
    `${courseId}/YQA`,
    {
      v: 1,
      owner: courseId,
      data: { courseId, sessionId: 'a', linkedAt: at },
    },
  ]
  const before = controlledInventory([stampSlot, damaged, link]).previewEvidence(courseId)
  if (before.kind !== 'damaged') throw new Error('Expected proof for the authored damaged fixture')
  const confirmationId = 'e050a2e3-bb7a-4bfc-bdc4-fb9b41cc70a8'
  const marker = {
    confirmationId,
    courseId,
    shown: 'Fixture prior state',
    sessionId: 'old-fixture',
    callId: 'fixture-call',
    answeredAt: at,
  }
  const subject = { kind: 'delete-damaged-course', basis: before.scope, sessionIds: [] }
  const prior = (storedSubject: unknown, approved = true): RowSlot => [
    'confirmations',
    confirmationId,
    {
      v: 1,
      owner: courseId,
      data: {
        ...marker,
        subject: storedSubject,
        answers: [{ kind: 'decision', part: 'main', approved }],
      },
    },
  ]
  const expected = { kind: 'course-deleting', courseId, lastFailure: null }
  const blocked = { kind: 'course-deleting', courseId, lastFailure: 'scope-unverified' }
  expect(
    controlledInventory([stampSlot, damaged, link, prior(subject)]).previewEvidence(courseId),
  ).toStrictEqual(expected)
  expect(
    controlledInventory([stampSlot, prior(subject)], () => []).previewEvidence(courseId),
  ).toStrictEqual(expected)
  const replaced: RowSlot = [
    'conversation_links',
    `${courseId}/YQA`,
    {
      v: 1,
      owner: courseId,
      data: { courseId, sessionId: 'a', linkedAt: '2026-01-03T03:04:05.000Z' },
    },
  ]
  const added: RowSlot = [
    'conversation_links',
    `${courseId}/YgA`,
    {
      v: 1,
      owner: courseId,
      data: { courseId, sessionId: 'b', linkedAt: at },
    },
  ]
  for (const remaining of [replaced, added]) {
    expect(
      controlledInventory([stampSlot, damaged, prior(subject), remaining]).previewEvidence(
        courseId,
      ),
    ).toStrictEqual(blocked)
    expect(
      controlledInventory([stampSlot, prior(subject), remaining]).previewEvidence(courseId),
    ).toStrictEqual(blocked)
  }
  expect(
    controlledInventory([stampSlot, damaged, prior(subject)], () => [
      { ...fixtureFile, checksum: `sha256:${'a'.repeat(64)}` },
    ]).previewEvidence(courseId),
  ).toStrictEqual(blocked)
  const secondId = 'c11db773-be7c-49df-a435-626082d28c9a'
  const second: RowSlot = [
    'confirmations',
    secondId,
    {
      v: 1,
      owner: courseId,
      data: {
        ...marker,
        confirmationId: secondId,
        subject,
        answers: [{ kind: 'decision', part: 'main', approved: true }],
      },
    },
  ]
  expect(
    controlledInventory([stampSlot, damaged, prior(subject), second]).previewEvidence(courseId),
  ).toStrictEqual(damagedRefusal)
  expect(
    controlledInventory([stampSlot, damaged, prior(null)]).previewEvidence(courseId),
  ).toStrictEqual(damagedRefusal)
  expect(
    controlledInventory([stampSlot, damaged, prior(subject, false)]).previewEvidence(courseId),
  ).toStrictEqual(damagedRefusal)
  expect(
    controlledInventory([stampSlot, authoritySlot, prior(subject)]).previewEvidence(courseId),
  ).toStrictEqual(damagedRefusal)
  const ordinary = { kind: 'delete-course', changeNumber: 1, sessionIds: [] }
  expect(
    controlledInventory([stampSlot, damaged, prior(ordinary)]).previewEvidence(courseId),
  ).toMatchObject({ kind: 'damaged' })
  for (const other of [
    { ...subject, basis: { ...before.scope, generation: 5 } },
    { ...subject, basis: { ...before.scope, authorityChecksum: file.data.checksum } },
    { ...subject, basis: { ...before.scope, authorityChecksum: null } },
  ]) {
    expect(
      controlledInventory([stampSlot, damaged, prior(other)]).previewEvidence(courseId),
    ).toStrictEqual(damagedRefusal)
  }
})

async function fileFixture(
  onTestFinished: RegisterCleanup,
  placements: readonly [name: string, contents: string][],
) {
  const root = await temporaryFixture(onTestFinished)
  const folder = join(root, 'course-files', courseId)
  await mkdir(folder, { recursive: true })
  for (const [name, contents] of placements) await writeFile(join(folder, name), contents)
  return { root, folder, observe: bindCourseDeletionFiles(captureDirectory(root)) }
}
const fileRows = new Map<string, unknown>([[`${courseId}/${fileId}`, file]])

test('rejects unknown names, foreign metadata, altered bytes and unrelated staging beside a final name', async ({
  onTestFinished,
}) => {
  const ordinary = await fileFixture(onTestFinished, [
    [`${fileId}.blob`, 'abd'],
    [`${fileId}.tmp`, 'abc'],
  ])
  expect(() => ordinary.observe(courseId, fileRows)).toThrow('Unknown managed file placement')
  const altered = await fileFixture(onTestFinished, [[`${fileId}.blob`, 'abd']])
  expect(() => altered.observe(courseId, fileRows)).toThrow(
    'Managed file checksum differs from its record',
  )
  expect(() => altered.observe(courseId, new Map())).toThrow('Unknown managed file placement')
  const unknown = await fileFixture(onTestFinished, [['learner-original.md', 'original']])
  expect(() => unknown.observe(courseId, new Map())).toThrow('Unknown managed file name')
  const surprising = { ...file, data: { ...file.data, relativePath: 'course-export.zip' } }
  expect(() =>
    ordinary.observe(courseId, new Map([[`${courseId}/${fileId}`, surprising]])),
  ).toThrow('Unknown file metadata placement')
  const foreign = { ...file, owner: otherCourseId, data: { ...file.data, courseId: otherCourseId } }
  expect(() =>
    ordinary.observe(courseId, new Map([[`${otherCourseId}/${fileId}`, foreign]])),
  ).toThrow('Unknown file metadata placement')
  expect(ordinary.observe(otherCourseId, new Map())).toStrictEqual([])
  expect(() => ordinary.observe('../another-course', new Map())).toThrow(
    'Invalid managed directory identity',
  )
  const empty = await temporaryFixture(onTestFinished)
  expect(bindCourseDeletionFiles(captureDirectory(empty))(courseId, fileRows)).toStrictEqual([])
})

async function placementSnapshot(folder: string) {
  const names = (await readdir(folder)).sort()
  return Promise.all(
    names.map(async (name) => {
      const path = join(folder, name)
      const { dev, ino, nlink, ctimeNs } = lstatSync(path, { bigint: true })
      return { name, bytes: await readFile(path), dev, ino, nlink, ctimeNs }
    }),
  )
}

test('checks a known interrupted pair and a retained receipt, without producing either during inspection', async ({
  onTestFinished,
}) => {
  const pair = await fileFixture(onTestFinished, [[`${fileId}.tmp`, 'abc']])
  await link(join(pair.folder, `${fileId}.tmp`), join(pair.folder, `${fileId}.blob`))
  const linkedBefore = await placementSnapshot(pair.folder)
  const [final, temporary] = linkedBefore
  expect(temporary).toMatchObject({ dev: final?.dev, ino: final?.ino, nlink: 2n })
  expect(pair.observe(courseId, fileRows).map(({ name }) => name)).toStrictEqual([
    `${fileId}.blob`,
    `${fileId}.tmp`,
  ])
  expect(await placementSnapshot(pair.folder)).toStrictEqual(linkedBefore)

  const receiptName = `${fileId}.cleanup`
  const partial = await fileFixture(onTestFinished, [
    [receiptName, 'fixture receipt'],
    [`${fileId}.tmp`, 'abc'],
  ])
  const retired = await fileFixture(onTestFinished, [[receiptName, 'fixture receipt']])
  const retiredSlot = identityAt(join(partial.folder, `${fileId}.tmp`))
  if (!retiredSlot) throw new Error('Missing fixture temporary file')
  const original = receipts.courseCleanupReceipt
  const receipt = vi
    .spyOn(receipts, 'courseCleanupReceipt')
    .mockImplementation((folder, id, path) => ({
      ...original(folder, id, path),
      capture: () => ({
        bytes: courseBytesFingerprint(retiredSlot),
        matches: (raw) => raw === file,
        unchanged: () => true,
      }),
    }))
  onTestFinished(() => {
    receipt.mockRestore()
  })
  const partialBefore = await placementSnapshot(partial.folder)
  expect(partial.observe(courseId, fileRows).map(({ name }) => name)).toStrictEqual([
    receiptName,
    `${fileId}.tmp`,
  ])
  expect(await placementSnapshot(partial.folder)).toStrictEqual(partialBefore)
  const retiredBefore = await placementSnapshot(retired.folder)
  expect(retired.observe(courseId, new Map()).map(({ name }) => name)).toStrictEqual([receiptName])
  expect(await placementSnapshot(retired.folder)).toStrictEqual(retiredBefore)
  const refusedBefore = await placementSnapshot(partial.folder)
  expect(() => partial.observe(courseId, new Map())).toThrow('Cleanup bytes lack recorded metadata')
  expect(await placementSnapshot(partial.folder)).toStrictEqual(refusedBefore)
})

test.for([false, true])(
  'a new sibling appearing at placement reproof is never removed (receipt: %s)',
  async (receipted, { onTestFinished }) => {
    const { root, folder, observe } = await fileFixture(onTestFinished, [[`${fileId}.tmp`, 'abc']])
    const temporary = join(folder, `${fileId}.tmp`)
    const sibling = join(folder, `${fileId}.blob`)
    const metadata = receipted ? fileRows : new Map<string, unknown>()
    if (receipted) {
      const receipt = receipts.courseCleanupReceipt(
        captureDirectory(folder),
        { courseId, fileId },
        join(folder, `${fileId}.cleanup`),
      )
      const identity = identityAt(temporary)
      if (!identity) throw new Error('Missing fixture file')
      if (!receipt.write(file, courseBytesFingerprint(identity)))
        throw new Error('Missing fixture receipt')
    }
    const approved = observe(courseId, metadata)
    const originalReceipt = receipts.courseCleanupReceipt
    const originalStage = stages.captureOwnedCourseStage
    let observations = 0
    function introduceSibling() {
      if (++observations === 2) linkSync(temporary, sibling)
    }
    using receiptRead = vi.spyOn(receipts, 'courseCleanupReceipt').mockImplementation((...args) => {
      const receipt = originalReceipt(...args)
      return {
        ...receipt,
        capture: () => {
          introduceSibling()
          return receipt.capture()
        },
      }
    })
    using stageRead = vi.spyOn(stages, 'captureOwnedCourseStage').mockImplementation((...args) => {
      introduceSibling()
      return originalStage(...args)
    })
    const remove = bindCourseDeletionFileRemoval(captureDirectory(root))
    let refused = false
    try {
      remove(courseId, metadata, approved)
    } catch {
      refused = true
    }
    await expect(readFile(sibling, 'utf8')).resolves.toBe('abc')
    await expect(readFile(temporary, 'utf8')).resolves.toBe('abc')
    expect(refused).toBe(true)
    expect(receipted ? receiptRead : stageRead).toHaveBeenCalled()
  },
)
