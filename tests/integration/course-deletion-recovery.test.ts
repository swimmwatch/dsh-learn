import assert from 'node:assert/strict'
import {
  link as hardLink,
  mkdir,
  mkdtemp,
  readFile,
  realpath,
  rm,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { expect, test, vi } from 'vitest'

import { decideCourseDeletion } from '../../packages/learn/src/host/authoring/service/decide-course-deletion.ts'
import {
  finishCourseDeletion,
  finishPreMaterialDeletions,
} from '../../packages/learn/src/host/authoring/service/finish-course-deletion.ts'
import { bindCourseDeletionCleanup } from '../../packages/learn/src/host/authoring/storage/cleanup-course-deletion.ts'
import {
  bindCourseDeletionDecision,
  readableDeletionChecksum,
} from '../../packages/learn/src/host/authoring/storage/course-deletion-decision.ts'
import { hasRowsOutsideDeletionInventory } from '../../packages/learn/src/host/authoring/storage/course-deletion-inventory.ts'
import { bindCourseDeletionStatus } from '../../packages/learn/src/host/authoring/storage/course-deletion-status.ts'
import { directCourseChange } from '../../packages/learn/src/host/authoring/storage/course-rename-records.ts'
import { bindPriorDeletions } from '../../packages/learn/src/host/authoring/storage/pre-material-deletions.ts'
import { inspectPublicationInventory } from '../../packages/learn/src/host/authoring/storage/publication-inventory.ts'
import { bindCourseIndexCleanup } from '../../packages/learn/src/host/authoring/tools/course-index-cleanup.ts'
import { apply } from '../../packages/learn/src/host/index.ts'
import { parseCourseRecord } from '../../packages/learn/src/host/library/storage/course-record.ts'
import { localCollectionSlot } from '../../packages/learn/src/host/materials/model/local-portion.ts'
import {
  bindCourseDeletionFileRemoval,
  bindCourseDeletionFiles,
} from '../../packages/learn/src/host/reading/storage/course-deletion-files.ts'
import {
  courseBytesFingerprint,
  leftoverCleanupPaths,
} from '../../packages/learn/src/host/reading/storage/owned-leftover-cleanup.ts'
import { CourseWriteQueue } from '../../packages/learn/src/host/storage/course-write-queue.ts'
import { deletionEvidenceChecksum } from '../../packages/learn/src/host/storage/deletion-scope-evidence.ts'
import { createGenerationFence } from '../../packages/learn/src/host/storage/generation-fence.ts'
import { generationHistory } from '../../packages/learn/src/host/storage/generation-history.ts'
import { openNativeDomain } from '../../packages/learn/src/host/storage/native-domain.ts'
import {
  captureDirectory,
  identityAt,
} from '../../packages/learn/src/host/storage/owned-directory-chain.ts'
import { createRecordWriter } from '../../packages/learn/src/host/storage/record-writer.ts'
import { prepareStartupRecovery } from '../../packages/learn/src/host/storage/startup-recovery.ts'
import type { StoreReadiness } from '../../packages/learn/src/host/storage/store-readiness.ts'
import { initializeStoreState } from '../../packages/learn/src/host/storage/store-state.ts'
import { withNativeStore } from './fixtures/native-store.ts'

const courseId = '93e371c6-5518-4d58-bf62-3b3667e2a41f'
const otherId = '78933731-ade9-4414-95bf-d90a2766753b'
const fileId = '504fcbb5-f31d-4fed-9f7d-d981dd380bf0'
const stageId = 'e75d4afb-f127-4cd7-975a-b76cc5e50bc8'
const receiptId = 'cc51b42c-f58b-4dd1-8c83-1043272a7850'
const singleId = '87d9095a-d612-48d0-908a-bc914ae6c5e0'
const questionId = '347d9d19-1a73-4306-9fd8-3287bfd59319'
const at = '2026-01-02T03:04:05.000Z'
const legacyStamp = {
  v: 1,
  owner: '',
  data: { generation: 7, pluginVersion: '1.0.0', updatedAt: at },
}
const materialStamp = { ...legacyStamp, data: { ...legacyStamp.data, generation: 8 } }
const stamp = { ...legacyStamp, data: { ...legacyStamp.data, generation: 17 } }
const draft = (id: string) => ({
  v: 1,
  owner: id,
  data: {
    courseId: id,
    title: 'Geometry',
    shortDescription: null,
    description: null,
    iconFileId: null,
    origin: { kind: 'created' as const },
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
})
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
const link = {
  v: 1,
  owner: courseId,
  data: { courseId, sessionId: 'a', linkedAt: at },
}
const describe = () => ({
  archiveSupported: true,
  conversations: [
    { sessionId: 'a', title: 'Synthetic chat', otherCourseTitles: [], canArchive: true },
  ],
  operations: [],
  sentExternally: false,
  charged: false,
})

type Store = Parameters<typeof bindCourseDeletionCleanup>[0]
type Capture = Parameters<typeof bindCourseDeletionCleanup>[2]
const active = () => new AbortController().signal

/**
 * Use the real decision writer for recovery evidence. Keep the shown question and caller
 * fixed across approve and decline so the answer, not a binding mismatch, drives the result.
 * @param store - Store in which the deciding record must be acknowledged.
 * @param capture - Fixture inventory comparison used by the real decision binding.
 * @param queue - Optional scope shared with the recovery side of the test.
 * @returns The decision port and a caller that answers the exact shown question.
 */
function decisionsFor(store: Store, capture: Capture, queue = new CourseWriteQueue()) {
  const writer = createRecordWriter(
    store,
    createGenerationFence({ kind: 'current' }),
    (id) => inspectPublicationInventory(store).course(id).scope,
  )
  const decisions = bindCourseDeletionDecision(store, capture, queue, writer)
  const decide = decideCourseDeletion(decisions, describe, () => at)
  const sessionId = 'current'
  const binding = { courseId, questionId, sessionId }
  return {
    decisions,
    decide: (approved = true) =>
      decide(courseId, {
        signal: active(),
        caller: () => ({ sessionId, callId: 'synthetic-call' }),
        prepare: () => ({
          kind: 'prepared',
          shown: 'Authored deletion confirmation',
          binding,
          ask: () =>
            Promise.resolve(
              approved
                ? { kind: 'approved', binding, archiveSessionIds: ['a'] }
                : { kind: 'declined', binding },
            ),
        }),
      }),
  }
}

/**
 * Keep published, staged, receipted and single-file placements distinct to exercise their separate proofs.
 * @param folder - Owned course-file directory created for the deletion scenario.
 * @returns Metadata for the receipted and single-file placements to add to the store.
 */
async function seedPlacements(folder: string) {
  const blob = join(folder, `${fileId}.blob`)
  await writeFile(blob, 'abc')
  await hardLink(blob, join(folder, `${fileId}.tmp`))
  const staged = join(folder, `${stageId}.tmp`)
  await writeFile(staged, 'Synthetic staged copy')
  await hardLink(staged, join(folder, `${stageId}.blob`))
  const receipted = {
    ...file,
    data: { ...file.data, fileId: receiptId, relativePath: `${receiptId}.blob` },
  }
  const paths = leftoverCleanupPaths(captureDirectory(folder), { courseId, fileId: receiptId })
  await writeFile(paths.temporary, 'abc')
  await hardLink(paths.temporary, paths.final)
  const observed = identityAt(paths.temporary)
  assert(observed)
  assert(paths.receipt.write(receipted, courseBytesFingerprint(observed)))
  const single = {
    ...file,
    data: { ...file.data, fileId: singleId, relativePath: `${singleId}.blob` },
  }
  await writeFile(join(folder, single.data.relativePath), 'abc')
  return [receipted, single]
}

test('startup finishes a native acknowledged deletion and leaves original and foreign records intact', async ({
  onTestFinished,
}) => {
  const root = await mkdtemp(join(await realpath(tmpdir()), 'dsh-learn-cleanup-'))
  onTestFinished(() => rm(root, { force: true, recursive: true }))
  const original = join(root, 'original.txt')
  const exported = join(root, 'export.zip')
  const courseFolder = join(root, 'course-files', courseId)
  const blob = join(courseFolder, `${fileId}.blob`)
  await mkdir(courseFolder, { recursive: true })
  const placements = await seedPlacements(courseFolder)
  await writeFile(original, 'original')
  await writeFile(exported, 'archive')
  const directory = captureDirectory(root)
  const capture = bindCourseDeletionFiles(directory)
  const database = join(root, 'fixture.sqlite')
  await withNativeStore(database, async (facility) => {
    const store = await openNativeDomain(facility, () => {})
    await store.table('store_state').put('profile', stamp)
    await store.table('courses').put(courseId, draft(courseId))
    await store.table('courses').put(otherId, draft(otherId))
    await store.table('course_files').put(`${courseId}/${fileId}`, file)
    for (const placement of placements)
      await store.table('course_files').put(`${courseId}/${placement.data.fileId}`, placement)
    await store.table('conversation_links').put(`${courseId}/YQA`, link)
    const { decisions, decide } = decisionsFor(store, capture)
    const result = await decide()
    expect(result).toMatchObject({ kind: 'decided' })
    expect(decisions.read(courseId)).toMatchObject({ kind: 'course-deleting' })
    await store.close()
  })
  await withNativeStore(database, async (facility) => {
    const store = await openNativeDomain(facility, () => {})
    const archiveConversation = vi.fn(() => Promise.resolve({ kind: 'archived' as const }))
    const clearLastSelectionIf = vi.fn(async () => {
      expect(store.table('courses').get(courseId)).toBeDefined()
      await expect(readFile(blob, 'utf8')).resolves.toBe('abc')
    })
    const repository = bindCourseDeletionCleanup(
      store,
      new CourseWriteQueue(),
      capture,
      bindCourseDeletionFileRemoval(directory),
    )
    const finish = finishCourseDeletion(repository, {
      stopCourseWork: async () => {},
      clearLastSelectionIf,
      archiveConversation,
    })
    await prepareStartupRecovery(
      { resumeDeletions: finish.recover },
      'current',
      new AbortController().signal,
    )
    expect(clearLastSelectionIf.mock.calls).toStrictEqual([[courseId, expect.any(AbortSignal)]])
    expect(archiveConversation).not.toHaveBeenCalled()
    expect(repository.read(courseId)).toStrictEqual({ kind: 'course-not-found', courseId })
    expect([...store.table('confirmations').entries()]).toStrictEqual([])
    expect([...store.table('course_files').entries()]).toStrictEqual([])
    expect([...store.table('conversation_links').entries()]).toStrictEqual([])
    expect(store.table('store_state').get('profile')).toStrictEqual(stamp)
    expect(store.table('courses').get(otherId)).toStrictEqual(draft(otherId))
    for (const [id, suffixes] of [
      [fileId, ['blob', 'tmp']],
      [stageId, ['blob', 'tmp']],
      [receiptId, ['blob', 'tmp', 'cleanup']],
      [singleId, ['blob']],
    ] as const) {
      for (const suffix of suffixes)
        await expect(readFile(join(courseFolder, `${id}.${suffix}`), 'utf8')).rejects.toMatchObject(
          { code: 'ENOENT' },
        )
    }
    await expect(readFile(original, 'utf8')).resolves.toBe('original')
    await expect(readFile(exported, 'utf8')).resolves.toBe('archive')
    await store.close()
  })
})

const deletionBase = (id: string, baseNumber: number) => ({
  v: 1,
  owner: id,
  data: {
    courseId: id,
    baseNumber,
    model: { processorId: 'fixture', location: 'local', modelName: 'fixture-model' },
    sources: [
      {
        version: { materialId: fileId, materialVersion: 1 },
        resultNumber: 1,
        fragmentCount: 1,
        indexedCount: baseNumber === 4 ? 0 : 1,
      },
    ],
    operationId: baseNumber === 4 ? stageId : receiptId,
    completedAt: baseNumber === 4 ? null : at,
    updatedAt: at,
  },
})

const successorModel = { ...deletionBase(courseId, 4).data.model, modelName: 'replacement-model' }
const successorVersion = { materialId: fileId, materialVersion: 1 }
const successorOperation = {
  kind: 'knowledge-base',
  operationId: stageId,
  courseId,
  baseNumber: 4,
  subject: {
    kind: 'knowledge-base',
    model: successorModel,
    materials: [successorVersion],
    scope: 'Replace the indexed source',
  },
  starts: [
    {
      sessionId: 'YQA',
      previewId: singleId,
      requestedAt: at,
      planVersion: null,
      shown: 'Replace',
      estimate: null,
    },
  ],
  state: 'done',
  stopReason: null,
  failure: null,
  executorSessionId: null,
  lessons: [],
  processingCounts: { total: 1, ready: 1, unfinished: 0, outcomeUnknown: 0 },
  repairs: [],
  actualCost: null,
  outcome: { kind: 'knowledge-base' },
  closure: null,
  createdAt: at,
  updatedAt: at,
  finishedAt: at,
}
const successorPart = {
  operationId: stageId,
  partId: 'p0001',
  courseId,
  version: successorVersion,
  locator: { kind: 'unknown', label: 'unknown', start: null, end: null },
  fragmentRange: { resultNumber: 1, first: 0, last: 0 },
  processingKind: 'search-data',
  processorId: successorModel.processorId,
  state: 'read',
  unreadReason: null,
  sends: [],
  repeatConfirmationId: null,
  contentFileId: null,
  imageFileIds: [],
  innerGaps: [],
  cost: null,
  updatedAt: at,
}

/**
 * Persist the independently described successor authority, with one defective input at a time.
 * @param store Native store of this deletion fixture.
 * @param defect One absent, malformed or foreign input, or a valid successor otherwise.
 */
async function saveSuccessor(store: Store, defect: string) {
  if (defect !== 'missing operation') {
    const owner = defect === 'foreign operation' ? otherId : courseId
    const state = defect === 'malformed operation' ? 'unknown-variant' : successorOperation.state
    await store.table('operations').put(stageId, {
      v: 1,
      owner,
      data: { ...successorOperation, courseId: owner, state },
    })
  }
  if (defect !== 'missing part') {
    const owner = defect === 'foreign part' ? otherId : courseId
    const state = defect === 'malformed part' ? 'unknown-variant' : successorPart.state
    await store.table('processing_parts').put(`${stageId}/p0001`, {
      v: 1,
      owner,
      data: { ...successorPart, courseId: owner, state },
    })
  }
}

test.for([
  'attempted',
  'absent',
  'cancelled during adoption',
  'file record changed during adoption',
  'unproved absent',
  'missing operation',
  'malformed operation',
  'foreign operation',
  'missing part',
  'malformed part',
  'foreign part',
  'incomplete counts',
] as const)(
  'does not issue a course DELETE for a superseded %s receipt',
  async (phase, { onTestFinished }) => {
    const root = await mkdtemp(join(tmpdir(), 'dsh-learn-retired-index-'))
    onTestFinished(() => rm(root, { force: true, recursive: true }))
    const old = deletionBase(courseId, 1)
    const current = deletionBase(courseId, 4)
    const key = `${courseId}/1`
    const adoptionInterrupted = phase.endsWith('during adoption')
    const proved = phase === 'absent' || adoptionInterrupted
    const changedAfterApproval = phase.startsWith('malformed ') || phase.startsWith('foreign ')
    const folder = join(root, 'course-files', courseId)
    const blob = join(folder, `${fileId}.blob`)
    if (adoptionInterrupted) {
      await mkdir(folder, { recursive: true })
      await writeFile(blob, 'abc')
    }
    const directory = captureDirectory(root)
    const capture = bindCourseDeletionFiles(directory)
    const removeFiles = bindCourseDeletionFileRemoval(directory)
    const inherited = {
      pointId: fileId,
      pointChecksum: file.data.checksum,
      phase: phase === 'attempted' ? 'attempted' : 'absent',
    }
    await withNativeStore(join(root, 'fixture.sqlite'), async (facility) => {
      const store = await openNativeDomain(facility, () => {})
      await store.table('store_state').put('profile', stamp)
      await store.table('courses').put(courseId, draft(courseId))
      await store.table('conversation_links').put(`${courseId}/YQA`, link)
      if (adoptionInterrupted) await store.table('course_files').put(`${courseId}/${fileId}`, file)
      const bases = store.table('knowledge_bases')
      await bases.put(key, {
        ...old,
        data: {
          ...old.data,
          retirement: {
            ...inherited,
            replacementBaseNumber: 4,
            replacementOperationId: phase === 'unproved absent' ? questionId : stageId,
          },
        },
      })
      await bases.put(`${courseId}/4`, {
        ...current,
        data: {
          ...current.data,
          model: successorModel,
          sources: [
            {
              version: successorVersion,
              resultNumber: 1,
              fragmentCount: 1,
              indexedCount: phase === 'incomplete counts' ? 0 : 1,
            },
          ],
          completedAt: at,
        },
      })
      await saveSuccessor(store, changedAfterApproval ? 'absent' : phase)
      const queue = new CourseWriteQueue()
      await acknowledged(decisionsFor(store, capture, queue).decide)
      const bind = (opened: Store, active: CourseWriteQueue) =>
        bindCourseDeletionCleanup(opened, active, capture, removeFiles)
      const repository = bind(store, queue)
      const scope = repository.indexScope(courseId)
      assert(scope)
      expect(scope.targets).toHaveLength(1)
      const [target] = scope.targets
      assert(target)
      expect(target.baseNumber).toBe(4)
      const attempt = {
        ...inherited,
        confirmationId: target.confirmationId,
        key: `${courseId}/4`,
        checksum: target.checksum,
        phase: 'attempted' as const,
      }
      expect(await repository.changeIndexRetirement(courseId, attempt, 'begin')).toBe(true)
      expect(await repository.changeIndexRetirement(courseId, attempt, 'settle')).toBe(true)
      const finish = (repo: typeof repository) =>
        finishCourseDeletion(repo, {
          stopCourseWork: async () => {},
          clearLastSelectionIf: async () => {},
          archiveConversation: () => Promise.resolve({ kind: 'archived' }),
        })
      if (adoptionInterrupted) {
        await interruptAdoption(
          store,
          repository,
          finish(repository).recover,
          blob,
          key,
          phase === 'file record changed during adoption',
        )
      }
      if (phase === 'absent') {
        const remove = bases.delete.bind(bases)
        using failAfterRemove = vi.spyOn(bases, 'delete').mockImplementationOnce(async (seen) => {
          expect(seen).toBe(key)
          await remove(seen)
          throw Object.assign(new Error('Fixture lost row removal acknowledgement'), {
            code: 'unknown-state',
          })
        })
        await finish(repository).recover(active())
        expect(failAfterRemove).toHaveBeenCalledOnce()
        expect(bases.get(key)).toBeUndefined()
      }
      if (changedAfterApproval) await saveSuccessor(store, phase)
      await store.close()
      const reopened = await openNativeDomain(facility, () => {})
      const resumed = bind(reopened, new CourseWriteQueue())
      expectRetirementProof(resumed, key, changedAfterApproval, proved)
      await finish(resumed).recover(active())
      expect(resumed.read(courseId)).toMatchObject({
        kind: proved ? 'course-not-found' : 'course-deleting',
      })
      const remaining = reopened.table('knowledge_bases').get(key)
      await expectFinalRetirement(
        remaining,
        inherited,
        proved,
        adoptionInterrupted ? blob : undefined,
      )
      await reopened.close()
    })
  },
)

type CleanupRepository = ReturnType<typeof bindCourseDeletionCleanup>
async function expectFinalRetirement(
  row: unknown,
  inherited: object,
  proved: boolean,
  blob: string | undefined,
) {
  if (proved) expect(row).toBeUndefined()
  else expect(row).toMatchObject({ data: { retirement: inherited } })
  if (blob) await expect(readFile(blob, 'utf8')).rejects.toMatchObject({ code: 'ENOENT' })
}
function expectRetirementProof(
  repository: CleanupRepository,
  key: string,
  damaged: boolean,
  proved: boolean,
) {
  const scope = repository.indexScope(courseId)
  if (damaged) expect(scope).toBeUndefined()
  else expect(scope?.receipts.some((receipt) => receipt.key === key)).toBe(proved)
}

/**
 * Revoke the queue invocation after the native put, but before removal can use that ACK.
 * @param store Same opening that holds the original approved files and rows.
 * @param repository The normal native cleanup repository.
 * @param recover The original decision's ordinary recovery entry point.
 * @param blob The real temporary owned file that may only be removed by a later invocation.
 * @param key Address of the original proven absent collection.
 * @param changeFile Whether the file record changes instead of the queue signal being cancelled.
 */
async function interruptAdoption(
  store: Store,
  repository: CleanupRepository,
  recover: ReturnType<typeof finishCourseDeletion>['recover'],
  blob: string,
  key: string,
  changeFile: boolean,
) {
  const courses = store.table('courses')
  const put = courses.put.bind(courses)
  const files = store.table('course_files')
  const fileKey = `${courseId}/${fileId}`
  const stop = new AbortController()
  const before = repository.prove(courseId, AbortSignal.abort())
  assert(before?.kind === 'verified')
  expect(await before.removeFiles()).toBe('interrupted')
  using inAck = vi.spyOn(courses, 'put').mockImplementationOnce(async (seen, record) => {
    expect(seen).toBe(courseId)
    await put(seen, record)
    if (changeFile)
      await files.put(fileKey, { ...file, data: { ...file.data, fileName: 'changed.txt' } })
    else stop.abort()
  })
  await recover(stop.signal)
  expect(inAck).toHaveBeenCalledOnce()
  if (changeFile) {
    expect(files.get(fileKey)).toMatchObject({ data: { fileName: 'changed.txt' } })
    await files.put(fileKey, file)
  }
  expect(repository.indexScope(courseId)?.receipts).toContainEqual(
    expect.objectContaining({ key, phase: 'absent' }),
  )
  await expect(readFile(blob, 'utf8')).resolves.toBe('abc')
  expect(files.get(fileKey)).toEqual(file)
  expect(store.table('knowledge_bases').get(key)).toBeDefined()
}

test('keeps a confirmed course hidden until its exact answering and replacement collections are independently absent', async ({
  onTestFinished,
}) => {
  const root = await mkdtemp(join(await realpath(tmpdir()), 'dsh-learn-index-cleanup-'))
  onTestFinished(() => rm(root, { force: true, recursive: true }))
  const database = join(root, 'fixture.sqlite')
  const answering = deletionBase(courseId, 1)
  const replacement = deletionBase(courseId, 4)
  const peer = deletionBase(otherId, 1)
  const archiveConversation = vi.fn(() => Promise.resolve({ kind: 'archived' as const }))
  const cleanup = (store: Store, queue: CourseWriteQueue) => {
    const repository = bindCourseDeletionCleanup(
      store,
      queue,
      () => [],
      () => true,
    )
    const finish = finishCourseDeletion(repository, {
      stopCourseWork: async () => {},
      clearLastSelectionIf: async () => {},
      archiveConversation,
    })
    return { repository, finish }
  }
  await withNativeStore(database, async (facility) => {
    const store = await openNativeDomain(facility, () => {})
    const bases = store.table('knowledge_bases')
    await store.table('store_state').put('profile', stamp)
    await store.table('courses').put(courseId, draft(courseId))
    await store.table('courses').put(otherId, draft(otherId))
    await bases.put(`${courseId}/1`, answering)
    await bases.put(`${courseId}/4`, replacement)
    await bases.put(`${otherId}/1`, peer)
    await store.table('conversation_links').put(`${courseId}/YQA`, link)
    const queue = new CourseWriteQueue()
    const { decisions, decide } = decisionsFor(store, () => [], queue)
    const approval = await acknowledged(decide)
    expect(decisions.read(courseId)).toMatchObject({ kind: 'course-deleting' })
    const { finish } = cleanup(store, queue)
    const handoff = await finish.live(approval)
    assert(handoff.kind === 'ready')
    await expect(handoff.cleanup()).resolves.toStrictEqual({
      kind: 'pending',
      lastFailure: 'record-cleanup-failed',
    })
    expect(archiveConversation.mock.calls).toHaveLength(1)
    await store.close()
  })
  // A local result can prove only its own addressed collection, not the next numbered one.
  await withNativeStore(database, async (facility) => {
    const store = await openNativeDomain(facility, () => {})
    const bases = store.table('knowledge_bases')
    const { repository, finish } = cleanup(store, new CourseWriteQueue())
    const scope = repository.indexScope(courseId)
    assert(scope)
    expect(scope.targets).toMatchObject([
      { courseId, baseNumber: 1 },
      { courseId, baseNumber: 4 },
    ])
    const [existing, next] = scope.targets
    assert(existing && next)
    const attempt = (target: typeof existing) => ({
      confirmationId: target.confirmationId,
      key: `${target.courseId}/${String(target.baseNumber)}`,
      checksum: target.checksum,
      pointId: fileId,
      pointChecksum: file.data.checksum,
      phase: 'attempted' as const,
    })
    const first = attempt(existing)
    const lastAttempt = attempt(next)
    expect(
      await repository.changeIndexRetirement(courseId, first, 'begin', active(), () => false),
    ).toBe(false)
    expect(await repository.changeIndexRetirement(otherId, first, 'begin')).toBe(false)
    expect(
      await repository.changeIndexRetirement(courseId, { ...first, pointId: 'damaged' }, 'begin'),
    ).toBe(false)
    expect(await repository.changeIndexRetirement(courseId, first, 'settle')).toBe(false)
    expect(
      await repository.changeIndexRetirement(courseId, { ...first, key: `${otherId}/1` }, 'begin'),
    ).toBe(false)
    expect(await repository.changeIndexRetirement(courseId, first, 'begin')).toBe(true)
    expect(await repository.changeIndexRetirement(courseId, first, 'begin')).toBe(false)
    expect(
      await repository.changeIndexRetirement(courseId, { ...first, pointId: stageId }, 'settle'),
    ).toBe(false)
    expect(await repository.changeIndexRetirement(courseId, first, 'settle')).toBe(true)
    expect(repository.read(courseId)).toMatchObject({
      kind: 'course-deleting',
      lastFailure: 'record-cleanup-failed',
    })
    await finish.recover(active())
    expect(repository.read(courseId)).toMatchObject({
      kind: 'course-deleting',
      lastFailure: 'record-cleanup-failed',
    })
    expect(bases.get(`${courseId}/1`)).toStrictEqual(answering)
    expect(bases.get(`${courseId}/4`)).toStrictEqual(replacement)
    expect(bases.get(`${otherId}/1`)).toStrictEqual(peer)
    expect(await repository.changeIndexRetirement(courseId, lastAttempt, 'begin')).toBe(true)
    expect(await repository.changeIndexRetirement(courseId, lastAttempt, 'settle')).toBe(true)
    await finish.recover(active())
    expect(repository.read(courseId)).toStrictEqual({ kind: 'course-not-found', courseId })
    expect([...bases.entries()]).toStrictEqual([[`${otherId}/1`, peer]])
    expect(store.table('courses').get(otherId)).toStrictEqual(draft(otherId))
    expect(archiveConversation.mock.calls).toHaveLength(1)
    await store.close()
  })
})

type TablePort = Store['table']
type Table = Parameters<TablePort>[0]
type Change = { action: 'put' | 'delete'; table: Table; key: string }
const fileKey = `${courseId}/${fileId}`
const linkKey = `${courseId}/YQA`
const materialId = 'c0d0e35d-6390-4617-9620-48b328448a38'

// eslint-disable-next-line jsdoc-length/require-jsdoc -- Three explicit owned fixture records; no storage or recovery runs here.
function materialRows(id: string) {
  const key = `${id}/${materialId}`
  const identity = { courseId: id, materialId }
  const revision = { ...identity, materialVersion: 1 }
  const row = <T>(data: T) => ({ v: 1, owner: id, data })
  return [
    [
      'materials',
      key,
      row({
        ...identity,
        title: 'Geometry notes',
        kind: 'chat-text',
        addedBy: 'learner',
        purpose: 'basis',
        storedState: 'recorded',
        packageTransfer: 'undecided',
        packagedState: null,
        firstReadVersion: 1,
        acceptedVersions: [],
        sourceLocation: null,
        transcriptOf: null,
        addedAt: at,
      }),
    ],
    [
      'material_versions',
      `${key}/1`,
      row({
        ...revision,
        origin: { address: 'Synthetic note', readAt: at },
        checksum: null,
        copyState: 'none',
        copyFileIds: [],
        noCopyReason: 'No local copy',
        volume: null,
        storedState: 'received',
        erasedResultNumber: null,
        createdAt: at,
      }),
    ],
    [
      'processing_results',
      `${key}/1/1`,
      row({
        ...revision,
        resultNumber: 1,
        operationId: null,
        contentFileId: null,
        text: null,
        imageFileIds: [],
        manifest: { processors: [], settings: '', coveredParts: [], transcriptFrom: null },
        gaps: [],
        includedPartCount: 0,
        createdAt: at,
      }),
    ],
  ] as const
}

function priorCourseAuthority(
  course: ReturnType<typeof draft>,
  damaged: boolean,
  opaque?: boolean,
) {
  if (!damaged) return course
  return { ...course, data: opaque ? null : { courseId, state: 'broken' } }
}

/**
 * Seed both forms of deciding authority at the predecessor generation. A damaged course is
 * proved by the answer's scope; a readable course carries proof that also covers the answer slot.
 * @param store Fixture storage that will be reopened by promotion or recovery.
 * @param damaged Choose damaged authority without a readable deleting row.
 * @param options Override the predecessor stamp, add rows to its proof, or make the course opaque.
 * @param options.stamp Select the historical inventory against which the authority was recorded.
 * @param options.extraRows Include exactly these additional rows in the retained proof.
 * @param options.opaque With a damaged course, leave no readable state or deletion discriminator.
 * @returns The approved answer for assertions after the attempted recovery.
 */
async function seedPriorDecision(
  store: Store,
  damaged: boolean,
  options: {
    stamp?: typeof legacyStamp
    extraRows?: readonly (readonly [Table, string, unknown])[]
    opaque?: boolean
  } = {},
) {
  const source = options.stamp ?? legacyStamp
  const extraRows = options.extraRows ?? []
  const course = draft(courseId)
  const authority = priorCourseAuthority(course, damaged, options.opaque)
  const scope = {
    courseId,
    generation: source.data.generation,
    authorityChecksum: deletionEvidenceChecksum(authority),
    inventory: {
      rows: [
        { table: 'conversation_links', key: linkKey, checksum: deletionEvidenceChecksum(link) },
        ...extraRows.map(([table, key, raw]) => ({
          table,
          key,
          checksum: deletionEvidenceChecksum(raw),
        })),
      ],
      files: [],
    },
  }
  const subject = damaged
    ? { kind: 'delete-damaged-course', basis: scope, sessionIds: [] }
    : { kind: 'delete-course', changeNumber: course.data.changeNumber, sessionIds: [] }
  const answer = {
    v: 1,
    owner: courseId,
    data: {
      courseId,
      confirmationId: questionId,
      subject,
      shown: 'Authored deletion confirmation',
      answers: [{ kind: 'decision', part: 'main', approved: true }],
      sessionId: 'current',
      callId: 'synthetic-call',
      answeredAt: at,
    },
  }
  await store.table('store_state').put('profile', source)
  await store.table('courses').put(otherId, draft(otherId))
  await store.table('conversation_links').put(linkKey, link)
  for (const [table, key, raw] of extraRows) await store.table(table).put(key, raw)
  await store.table('confirmations').put(questionId, answer)
  if (damaged) {
    await store.table('courses').put(courseId, authority)
    return answer
  }
  const proof = {
    confirmationId: questionId,
    callingSessionId: 'current',
    scope: {
      ...scope,
      inventory: {
        ...scope.inventory,
        rows: [
          { table: 'confirmations', key: questionId, checksum: deletionEvidenceChecksum(answer) },
          ...scope.inventory.rows,
        ],
      },
    },
  }
  const data = parseCourseRecord(courseId, {
    ...course.data,
    state: 'deleting',
    deletion: { confirmedAt: at, sessionIds: [], lastFailure: null, proof },
  })
  assert(data?.state === 'deleting' && data.deletion.proof)
  data.deletion.proof.scope.authorityChecksum = readableDeletionChecksum(data, data.deletion.proof)
  await store.table('courses').put(courseId, { ...course, data })
  return answer
}

test('rejects a foreign base named by retained deletion evidence even when its slot is absent', async () => {
  const { store, affected } = controlledStore()
  const peerKey = `${otherId}/1`
  await seedPriorDecision(store, false, {
    stamp,
    extraRows: [['knowledge_bases', peerKey, { owner: otherId }]],
  })
  await store.table('knowledge_bases').delete(peerKey)
  affected.length = 0
  const queue = new CourseWriteQueue()
  const repository = bindCourseDeletionCleanup(
    store,
    queue,
    () => [],
    () => true,
  )
  const finish = finishCourseDeletion(repository, {
    stopCourseWork: async () => {},
    clearLastSelectionIf: async () => {},
    archiveConversation: () => Promise.resolve({ kind: 'archived' }),
  })
  await finish.recover(active())
  expect(affected).toStrictEqual([])
  expect(repository.read(courseId)).toMatchObject({
    kind: 'course-deleting',
    lastFailure: 'scope-unverified',
  })
  expect(store.table('courses').get(otherId)).toStrictEqual(draft(otherId))
  expect(repository.indexScope(courseId)).toBeUndefined()
  await queue.dispose()
  expect(repository.indexScope(courseId)).toBeUndefined()
})

test('requires a point from the same proved store before deletion and independently reads back absence', async () => {
  const collection = 'dsh_learn__93e371c6-5518-4d58-bf62-3b3667e2a41f__4'
  const path = `/collections/${collection}`
  const target = {
    courseId,
    baseNumber: 4,
    checksum: file.data.checksum,
    confirmationId: questionId,
  }
  const point = { id: fileId, payload: { courseId, baseNumber: 4, batchId: 'original-portion' } }
  let live = true
  let recorded = true
  let stillOwned = true
  let available = true
  let fresh = true
  let owner = 'original'
  let writeAvailable = true
  type StoredReceipt = NonNullable<
    ReturnType<ReturnType<typeof bindCourseDeletionCleanup>['indexScope']>
  >['receipts'][number]
  const receipts = new Map<string, StoredReceipt>()
  const scope = () => ({
    targets: [stillOwned ? target : { ...target, checksum: 'changed' }],
    callingSessionId: owner,
    stillVerified: () => live,
    receipts: [...receipts.values()].filter(
      ({ checksum }) => checksum === (stillOwned ? target.checksum : 'changed'),
    ),
  })
  const resume = vi.fn(async () => {})
  const cleanup = bindCourseIndexCleanup({
    collectionSlot: localCollectionSlot,
    scope: () => (recorded ? scope() : undefined),
    change: (_course, receipt, effect) => {
      if (!writeAvailable) return Promise.resolve(false)
      switch (effect) {
        case 'begin':
          receipts.set(receipt.checksum, receipt)
          break
        case 'no-launch':
          receipts.delete(receipt.checksum)
          break
        case 'settle':
          receipts.set(receipt.checksum, { ...receipt, phase: 'absent' })
      }
      return Promise.resolve(true)
    },
    readPoint: () =>
      Promise.resolve(
        available ? { collection, point, pointChecksum: file.data.checksum } : undefined,
      ),
    resume,
  })
  const lease = {
    workspace: 'test',
    turn: active(),
    current: () => fresh,
    matches: ({ port }: { port: number }) => port === 19082,
  }
  const session = { id: 'original' }
  const command = (method: string, suffix = '', body?: object) => ({
    method,
    path: `${path}${suffix}`,
    body,
    port: 19082,
  })
  const attempt = (method: string, suffix = '', body?: object) =>
    cleanup.capture(session, command(method, suffix, body), lease)
  const captured = (method: string, suffix = '', body?: object) => {
    const intent = attempt(method, suffix, body)
    assert(intent)
    return intent
  }
  const prepared = async () => {
    const plan = await cleanup.prepare(courseId, session, active(), lease)
    assert(plan)
    return plan
  }
  expect(attempt('GET', '/exists')).toBeUndefined()
  recorded = false
  expect(await cleanup.prepare(courseId, session, active(), lease)).toBeUndefined()
  recorded = true
  expect(await cleanup.prepare(courseId, { id: 'other' }, active(), lease)).toBeUndefined()
  available = false
  expect(await cleanup.prepare(courseId, session, active(), lease)).toBeUndefined()
  available = true
  const [witness, aborted] = await Promise.all([
    cleanup.prepare(courseId, session, active(), lease),
    cleanup.prepare(courseId, session, AbortSignal.abort(), lease),
  ])
  expect(aborted).toBeUndefined()
  assert(witness)
  expect(witness.work).toStrictEqual([{ collection, pointId: fileId, phase: 'prove' }])
  fresh = false
  witness.release()
  expect(attempt('GET', '/exists')).toBeUndefined()
  fresh = true
  witness.release()
  expect(attempt('GET', '/exists')).toBeUndefined()
  const liveFrame = await prepared()
  liveFrame.release()
  expect(attempt('DELETE', '-peer')).toBeUndefined()
  expect(captured('DELETE', '', { other: true }).accept).toBeUndefined()
  const conclude = async (observed: ReturnType<typeof captured>, reply: object, status = 200) => {
    expect(observed.claim()).toBe(true)
    if (observed.before) expect(await observed.before(active())).toBe(true)
    observed.dispatched()
    await observed.accept?.({ kind: 'response', body: reply, status }, active())
    observed.release()
  }
  expect(captured('DELETE').accept).toBeUndefined()
  expect(captured('GET', '/exists').accept).toBeUndefined()
  const request = { ids: [fileId], with_payload: true, with_vector: false }
  expect(
    cleanup.capture(
      session,
      { ...command('POST', '/points', request), bodyFile: 'alternative.json' },
      lease,
    )?.accept,
  ).toBeUndefined()
  const held = captured('POST', '/points', request)
  expect(held.claim()).toBe(true)
  await held.noLaunch()
  expect((await prepared()).work).toStrictEqual([{ collection, pointId: fileId, phase: 'prove' }])
  const duplicate = captured('POST', '/points', request)
  expect(duplicate.claim()).toBe(false)
  duplicate.release()
  expect(captured('POST', '/points', request).claim()).toBe(false)
  held.release()
  await conclude(captured('POST', '/points', request), {}, 404)
  expect(captured('DELETE').accept).toBeUndefined()
  await conclude(captured('POST', '/points', request), { result: [point] })
  live = false
  expect(captured('DELETE').current()).toBe(false)
  expect(await cleanup.prepare(courseId, session, active(), lease)).toBeUndefined()
  live = true
  owner = 'other'
  expect(captured('DELETE').current()).toBe(false)
  owner = 'original'
  stillOwned = false
  expect(captured('DELETE').current()).toBe(false)
  stillOwned = true
  const alternate = { ...lease, matches: () => true }
  expect(
    cleanup.capture(session, { ...command('DELETE'), port: 19083 }, alternate)?.current(),
  ).toBe(false)
  const stale = captured('DELETE')
  fresh = false
  expect(stale.current()).toBe(false)
  expect(cleanup.capture(session, undefined)).toBeUndefined()
  fresh = true
  expect(cleanup.capture(session, command('DELETE'), undefined)?.current()).toBe(false)
  expect(captured('DELETE').current()).toBe(false)
  const reproof = await prepared()
  expect(reproof.work).toStrictEqual([{ collection, pointId: fileId, phase: 'prove' }])
  reproof.release()
  await conclude(captured('POST', '/points', request), { result: [point] })
  const old = captured('DELETE')
  const refreshed = await prepared()
  expect(refreshed.work).toStrictEqual([{ collection, pointId: fileId, phase: 'delete' }])
  refreshed.release()
  expect(old.current()).toBe(false)
  const notLaunched = captured('DELETE')
  expect(notLaunched.claim()).toBe(true)
  assert(notLaunched.before)
  expect(await notLaunched.before(active())).toBe(true)
  notLaunched.dispatched()
  await notLaunched.noLaunch()
  notLaunched.release()
  const ambiguous = captured('DELETE')
  expect(ambiguous.claim()).toBe(true)
  expect(await ambiguous.before?.(active())).toBe(true)
  ambiguous.dispatched()
  await ambiguous.cancelled()
  ambiguous.release()
  expect(old.claim()).toBe(false)
  expect(captured('DELETE').accept).toBeUndefined()
  expect(receipts.get(target.checksum)?.phase).toBe('attempted')
  const stored = receipts.get(target.checksum)
  assert(stored)
  receipts.set(target.checksum, { ...stored, pointId: stageId })
  expect(await cleanup.prepare(courseId, session, active(), lease)).toBeUndefined()
  receipts.set(target.checksum, stored)
  const resumeReadback = await prepared()
  expect(resumeReadback.work).toStrictEqual([{ collection, pointId: fileId, phase: 'readback' }])
  resumeReadback.release()
  await conclude(captured('GET', '/exists'), {}, 404)
  expect(resume).not.toHaveBeenCalled()
  writeAvailable = false
  await conclude(captured('GET', '/exists'), { result: { exists: false } })
  expect(receipts.get(target.checksum)?.phase).toBe('attempted')
  expect(resume).not.toHaveBeenCalled()
  writeAvailable = true
  const delayed = captured('GET', '/exists')
  recorded = false
  await conclude(delayed, { result: { exists: false } })
  expect(resume).not.toHaveBeenCalled()
  recorded = true
  await conclude(captured('GET', '/exists'), { result: { exists: false } })
  expect(receipts.get(target.checksum)?.phase).toBe('absent')
  expect(captured('GET', '/exists').current()).toBe(false)
  expect(resume).toHaveBeenCalledExactlyOnceWith(courseId)
  expect(await cleanup.prepare(courseId, session, active(), lease)).toBeUndefined()

  // A separate acknowledged approval no longer has a proved live origin after an ambiguous DELETE.
  stillOwned = false
  const secondApproval = await prepared()
  secondApproval.release()
  await conclude(captured('POST', '/points', request), { result: [point] })
  const freshArm = { ...lease, current: () => true }
  const sameTurnReply = await cleanup.prepare(courseId, session, active(), freshArm)
  assert(sameTurnReply)
  sameTurnReply.release()
  const candidate = captured('DELETE')
  fresh = false
  expect(candidate.current()).toBe(false)
  fresh = true
  const beforeDispatch = await prepared()
  beforeDispatch.release()
  await conclude(captured('POST', '/points', request), { result: [point] })
  const interrupted = captured('DELETE')
  expect(interrupted.claim()).toBe(true)
  expect(await interrupted.before?.(active())).toBe(true)
  interrupted.dispatched()
  writeAvailable = false
  await interrupted.noLaunch()
  writeAvailable = true
  interrupted.release()
  expect(captured('DELETE').accept).toBeUndefined()
  fresh = false
  expect(await cleanup.prepare(courseId, session, active(), freshArm)).toBeUndefined()
  expect(receipts.get('changed')?.phase).toBe('attempted')
  expect(resume).toHaveBeenCalledExactlyOnceWith(courseId)
})

test('the locked Host continues an ordinary generation 7 decision before promotion', async ({
  onTestFinished,
}) => {
  const home = await realpath(await mkdtemp(join(tmpdir(), 'dsh-learn-g7-')))
  onTestFinished(() => rm(home, { force: true, recursive: true }))
  const name = 'test-profile'
  const dir = join(home, 'profiles', name)
  const directory = join(dir, 'dsh-learn')
  await mkdir(directory, { recursive: true })
  await withNativeStore(join(directory, 'courses.sqlite'), async (facility, ctx) => {
    const before = await openNativeDomain(facility, () => {})
    await seedPriorDecision(before, false)
    await before.close()
    ctx.provide('profileContext', { home, name, dir })
    const mount = ctx.plugin({ apply })
    try {
      await mount
      const readiness = ctx.get('dshLearnStoreReadiness') as StoreReadiness
      expect(await readiness.wait()).toBe('ready')
      const after = facility.get('dsh_learn')
      assert(after)
      expect(after.table('courses').get(courseId)).toBeUndefined()
      expect(after.table('confirmations').get(questionId)).toBeUndefined()
      expect(after.table('conversation_links').get(linkKey)).toBeUndefined()
      expect(after.table('courses').get(otherId)).toStrictEqual(draft(otherId))
      expect(after.table('store_state').get('profile')).toMatchObject({ data: { generation: 17 } })
    } finally {
      await mount.dispose()
    }
  })
})
async function acknowledged(decide: ReturnType<typeof decisionsFor>['decide']) {
  const decision = await decide()
  assert(decision.kind === 'decided', 'Expected fixture acknowledgement')
  return decision.acknowledgement
}
const ready = () => Promise.resolve(undefined)

/**
 * Keep row state across simulated reopenings while allowing tests to separate rejection before a
 * mutation, a lost acknowledgement after it, and failure to observe a later read.
 * @returns The storage substitute, effects already applied and independent failure controls.
 */
function controlledStore() {
  const rows = new Map<Table, Map<string, unknown>>()
  const affected: Change[] = []
  const intercept: {
    before: (change: Change) => void
    after: (change: Change) => void
    read: (table: Table, key: string) => void
  } = {
    before: () => {},
    after: () => {},
    read: () => {},
  }
  /**
   * Record a mutation after it changes the rows and before calling the after-hook. A rejection
   * from that hook therefore leaves actual effects visible to recovery.
   * @param name - Table identity used by the interception and effect records.
   * @returns Access to the same rows on repeated reads of the table.
   */
  function table(name: Table): ReturnType<TablePort> {
    const entries = rows.get(name) ?? new Map<string, unknown>()
    rows.set(name, entries)
    function mutate(action: Change['action'], key: string, value?: unknown) {
      const change = { action, table: name, key }
      try {
        intercept.before(change)
        let removed = false
        if (action === 'put') entries.set(key, structuredClone(value))
        else removed = entries.delete(key)
        affected.push(change)
        intercept.after(change)
        return Promise.resolve(removed)
      } catch (error) {
        return Promise.reject(error instanceof Error ? error : new Error('Unknown fixture failure'))
      }
    }
    return {
      get(key) {
        intercept.read(name, key)
        return structuredClone(entries.get(key))
      },
      entries: () => entries.entries(),
      keys: () => entries.keys(),
      size: entries.size,
      put: (key, value) => mutate('put', key, value).then(() => undefined),
      delete: (key) => mutate('delete', key),
      deleteMany: () => Promise.reject(new Error('Unexpected bulk deletion')),
      update: () => Promise.reject(new Error('Unexpected generic update')),
    }
  }
  // Every native table in this domain has string keys and unknown raw values.
  return { store: { table: table as TablePort }, affected, intercept }
}

/**
 * Let the first cleanup share the deciding queue, then use a new lifetime over the same rows
 * on reopen so stale in-memory uncertainty cannot stand in for durable evidence.
 * @param damaged - Seed unreadable course authority before the decision.
 * @param capture - Substitute for the file evidence supplied to decision and cleanup.
 * @returns The deciding workflow, cleanup openings and effect controls.
 */
async function controlledFixture(damaged = false, capture: Capture = () => []) {
  const { store, affected, intercept } = controlledStore()
  await store.table('store_state').put('profile', stamp)
  await store
    .table('courses')
    .put(
      courseId,
      damaged ? { ...draft(courseId), data: { courseId, state: 'broken' } } : draft(courseId),
    )
  await store.table('course_files').put(fileKey, file)
  await store.table('conversation_links').put(linkKey, link)
  const effects = {
    stopCourseWork: vi.fn(ready),
    clearLastSelectionIf: vi.fn(ready),
    archiveConversation: vi.fn(() => Promise.resolve({ kind: 'archived' as const })),
  }
  const fileRemoval = vi.fn(() => true)
  const queue = new CourseWriteQueue()
  let first = true
  const open = () => {
    const lifetime = first ? queue : new CourseWriteQueue()
    first = false
    const repository = bindCourseDeletionCleanup(store, lifetime, capture, fileRemoval)
    return { repository, finish: finishCourseDeletion(repository, effects) }
  }
  return {
    store,
    affected,
    intercept,
    queue,
    effects,
    fileRemoval,
    open,
    decide: decisionsFor(store, capture, queue).decide,
  }
}

function promoteWithRecovery(store: Store, generation?: number) {
  const queue = new CourseWriteQueue()
  const removeFiles = vi.fn(() => true)
  const effects = {
    stopCourseWork: vi.fn(ready),
    clearLastSelectionIf: vi.fn(ready),
    archiveConversation: vi.fn(() => Promise.resolve({ kind: 'archived' as const })),
  }
  return {
    effects,
    removeFiles,
    promote: () =>
      initializeStoreState(store.table('store_state'), stamp.data, false, generation, {
        signal: queue.signal,
        recover: (prior) =>
          finishPreMaterialDeletions(
            bindPriorDeletions(store, queue, () => [], removeFiles, prior),
            effects,
          ),
      }),
  }
}

test('a higher target retires the generation 7 decision before the only stamp write', async () => {
  const { store, affected } = controlledStore()
  await seedPriorDecision(store, false)
  const { promote, effects } = promoteWithRecovery(store, 9)
  affected.length = 0

  await expect(promote()).resolves.toStrictEqual({ kind: 'current' })
  expect(store.table('courses').get(courseId)).toBeUndefined()
  expect(store.table('courses').get(otherId)).toStrictEqual(draft(otherId))
  expect(store.table('store_state').get('profile')).toMatchObject({ data: { generation: 9 } })
  expect(affected.slice(-2)).toStrictEqual([
    { action: 'delete', table: 'courses', key: courseId },
    { action: 'put', table: 'store_state', key: 'profile' },
  ])
  expect(affected.filter(({ table }) => table === 'store_state')).toHaveLength(1)
  expect(effects.archiveConversation).not.toHaveBeenCalled()
})

test('preserves a generation 14 pending index decision without starting promotion effects', async () => {
  const { store, affected } = controlledStore()
  const predecessor = { ...stamp, data: { ...stamp.data, generation: 14 } }
  const key = `${courseId}/1`
  const row = deletionBase(courseId, 1)
  await seedPriorDecision(store, false, {
    stamp: predecessor,
    extraRows: [['knowledge_bases', key, row]],
  })
  const decision = store.table('courses').get(courseId)
  const { promote, effects, removeFiles } = promoteWithRecovery(store)
  affected.length = 0
  const priorInventory = generationHistory.find(({ generation }) => generation === 14)
  assert(priorInventory)
  const prior = bindCourseDeletionCleanup(
    store,
    new CourseWriteQueue(),
    () => [],
    () => true,
    priorInventory,
  )
  expect(
    await prior.changeIndexRetirement(
      courseId,
      {
        confirmationId: questionId,
        key,
        checksum: deletionEvidenceChecksum(row),
        pointId: fileId,
        pointChecksum: file.data.checksum,
        phase: 'attempted',
      },
      'begin',
    ),
  ).toBe(false)
  await expect(promote()).rejects.toThrow('Legacy index retirement has no durable attempt evidence')
  expect(affected).toStrictEqual([])
  expect(effects.stopCourseWork).not.toHaveBeenCalled()
  expect(removeFiles).not.toHaveBeenCalled()
  expect(store.table('courses').get(courseId)).toStrictEqual(decision)
  expect(store.table('knowledge_bases').get(key)).toStrictEqual(row)
  expect(store.table('store_state').get('profile')).toStrictEqual(predecessor)
})

test('an uncertain receipt write on damaged authority fences this opening without permitting a new attempt', async () => {
  const { store, intercept } = controlledStore()
  const key = `${courseId}/1`
  const row = deletionBase(courseId, 1)
  const approval = await seedPriorDecision(store, true, {
    stamp,
    extraRows: [['knowledge_bases', key, row]],
  })
  const open = () =>
    bindCourseDeletionCleanup(
      store,
      new CourseWriteQueue(),
      () => [],
      () => true,
    )
  const first = open()
  const attempt = {
    confirmationId: questionId,
    key,
    checksum: deletionEvidenceChecksum(row),
    pointId: fileId,
    pointChecksum: file.data.checksum,
    phase: 'attempted' as const,
  }
  const answer = store.table('confirmations')
  const { subject } = approval.data
  assert('basis' in subject)
  const forged = { ...attempt, phase: 'absent' }
  for (const indexRetirement of [
    [{ ...forged, confirmationId: stageId }],
    [{ ...forged, key: `${otherId}/1` }],
    [{ ...forged, checksum: file.data.checksum }],
    [forged, forged],
  ]) {
    await answer.put(questionId, {
      ...approval,
      data: { ...approval.data, subject: { ...subject, indexRetirement } },
    })
    expect(first.indexScope(courseId)).toBeUndefined()
  }
  await answer.put(questionId, approval)
  intercept.after = (change) => {
    if (change.table === 'confirmations' && change.key === questionId)
      throw Object.assign(new Error('Fixture lost the receipt write acknowledgement'), {
        code: 'unknown-state',
      })
  }
  expect(await first.changeIndexRetirement(courseId, attempt, 'begin')).toBe(false)
  expect(first.indexScope(courseId)).toBeUndefined()
  expect(first.readPending(courseId)?.lastFailure).toBe('storage-outcome-unknown')
  intercept.after = () => {}
  const reopened = open()
  expect(reopened.indexScope(courseId)?.receipts).toStrictEqual([attempt])
  expect(await reopened.changeIndexRetirement(courseId, attempt, 'begin')).toBe(false)
  expect(store.table('knowledge_bases').get(key)).toStrictEqual(row)
  expect(store.table('courses').get(courseId)).toBeDefined()
})

test('promotion uses the generation 8 decision and retains another course’s material', async () => {
  const { store } = controlledStore()
  const owned = materialRows(courseId)
  const retained = materialRows(otherId)
  await seedPriorDecision(store, true, { stamp: materialStamp, extraRows: owned })
  for (const [table, key, value] of retained) await store.table(table).put(key, value)
  const { promote, effects } = promoteWithRecovery(store, 9)

  await expect(promote()).resolves.toStrictEqual({ kind: 'current' })
  expect(store.table('courses').get(courseId)).toBeUndefined()
  for (const [table, key] of owned) expect(store.table(table).get(key)).toBeUndefined()
  for (const [table, key, value] of retained)
    expect(store.table(table).get(key)).toStrictEqual(value)
  expect(store.table('store_state').get('profile')).toMatchObject({ data: { generation: 9 } })
  expect(effects.archiveConversation).not.toHaveBeenCalled()
})

test.for([
  { predecessor: 9, damaged: false },
  { predecessor: 9, damaged: true },
  { predecessor: 10, damaged: false },
  { predecessor: 10, damaged: true },
  { predecessor: 11, damaged: false },
  { predecessor: 11, damaged: true },
])(
  'promotion retires the exact generation $predecessor proof (damaged: $damaged)',
  async ({ predecessor, damaged }) => {
    const { store, affected } = controlledStore()
    const prior = { ...stamp, data: { ...stamp.data, generation: predecessor } }
    await seedPriorDecision(store, damaged, { stamp: prior })
    const { promote, effects } = promoteWithRecovery(store)
    affected.length = 0

    await expect(promote()).resolves.toStrictEqual({ kind: 'current' })
    expect(store.table('courses').get(courseId)).toBeUndefined()
    expect(store.table('confirmations').get(questionId)).toBeUndefined()
    expect(store.table('courses').get(otherId)).toStrictEqual(draft(otherId))
    expect(store.table('store_state').get('profile')).toStrictEqual(stamp)
    expect(affected.filter(({ table }) => table === 'store_state')).toHaveLength(1)
    expect(affected.at(-1)).toStrictEqual({ action: 'put', table: 'store_state', key: 'profile' })
    expect(effects.archiveConversation).not.toHaveBeenCalled()
  },
)

test('locked generation 8 cleanup rechecks the full prior inventory before effects', async () => {
  const { store, affected } = controlledStore()
  await seedPriorDecision(store, false, { stamp: materialStamp })
  const { promote, effects, removeFiles } = promoteWithRecovery(store, 9)
  const unsupported = { ...draft(otherId), v: 2 }
  effects.stopCourseWork.mockImplementationOnce(async () => {
    await store.table('courses').put(otherId, unsupported)
  })
  affected.length = 0

  await expect(promote()).rejects.toThrow('Legacy deletion cleanup is incomplete')
  expect(affected).toStrictEqual([{ action: 'put', table: 'courses', key: otherId }])
  expect(removeFiles).not.toHaveBeenCalled()
  expect(store.table('courses').get(courseId)).toMatchObject({ data: { state: 'deleting' } })
  expect(store.table('courses').get(otherId)).toStrictEqual(unsupported)
  expect(store.table('store_state').get('profile')).toStrictEqual(materialStamp)
})

test('ordinary owner deletion removes all three material families only for the approved course', async () => {
  const { store, open, decide } = await controlledFixture()
  const owned = materialRows(courseId)
  const retained = materialRows(otherId)
  await store.table('courses').put(otherId, draft(otherId))
  for (const [table, key, value] of [...owned, ...retained])
    await store.table(table).put(key, value)

  expect(await decide()).toMatchObject({ kind: 'decided' })
  await open().finish.recover(active())
  expect(store.table('courses').get(courseId)).toBeUndefined()
  expect(store.table('courses').get(otherId)).toStrictEqual(draft(otherId))
  for (const [table, key] of owned) expect(store.table(table).get(key)).toBeUndefined()
  for (const [table, key, value] of retained)
    expect(store.table(table).get(key)).toStrictEqual(value)
})

const profileChoice = { v: 1, owner: '', data: { choice: 'enabled', updatedAt: at } }
const sharedContext = { v: 1, owner: '', data: { facts: [], updatedAt: at } }
const profilePreserve = {
  v: 3,
  owner: '',
  data: {
    setAsideId: receiptId,
    table: 'practice_choice',
    key: 'profile',
    raw: { v: 1, owner: '', data: { choice: 'broken' } },
    problem: 'damaged',
    at,
  },
}

test('removes a course without taking either profile singleton or a profile preserve', async () => {
  const { store, open, decide, affected } = await controlledFixture()
  await store.table('learner_context').put('profile', sharedContext)
  await store.table('practice_choice').put('profile', profileChoice)
  await store.table('set_aside_records').put(receiptId, profilePreserve)

  await expect(decide()).resolves.toMatchObject({ kind: 'decided' })
  affected.length = 0
  await open().finish.recover(active())
  expect(store.table('courses').get(courseId)).toBeUndefined()
  expect(store.table('learner_context').get('profile')).toStrictEqual(sharedContext)
  expect(store.table('practice_choice').get('profile')).toStrictEqual(profileChoice)
  expect(store.table('set_aside_records').get(receiptId)).toStrictEqual(profilePreserve)
  expect(affected.map(({ table }) => table)).not.toContain('set_aside_records')
})

test.for([
  ['learner_context', 'profile', sharedContext],
  ['set_aside_records', receiptId, profilePreserve],
] as const)(
  'does not stamp a generation 8 profile already containing %s from a later layout',
  async ([table, key, row]) => {
    const { store, affected } = controlledStore()
    await store.table('store_state').put('profile', materialStamp)
    await store.table(table).put(key, row)
    const { promote, effects } = promoteWithRecovery(store)
    affected.length = 0

    await expect(promote()).rejects.toThrow('Rows outside the legacy inventory')
    expect(affected).toStrictEqual([])
    expect(effects.stopCourseWork).not.toHaveBeenCalled()
    expect(store.table('store_state').get('profile')).toStrictEqual(materialStamp)
    expect(store.table(table).get(key)).toStrictEqual(row)
  },
)

test('a live profile-slot owner conflict is not course authority or proved inventory', async () => {
  const { store, decide } = await controlledFixture()
  const inventory = generationHistory.find(({ generation }) => generation === 9)
  assert(inventory)
  await store.table('practice_choice').put('profile', profileChoice)
  expect(hasRowsOutsideDeletionInventory(store, inventory)).toBe(false)
  const misowned = { ...profileChoice, owner: courseId }
  await store.table('practice_choice').put('profile', misowned)
  expect(hasRowsOutsideDeletionInventory(store, inventory)).toBe(true)
  await expect(decide()).resolves.toMatchObject({
    kind: 'content-unavailable',
    reason: 'record-damaged',
  })
  expect(store.table('practice_choice').get('profile')).toStrictEqual(misowned)
  expect(store.table('courses').get(courseId)).toStrictEqual(draft(courseId))
})

test('a newer profile singleton blocks both approval and already confirmed cleanup', async () => {
  const { store, open, decide, affected, fileRemoval } = await controlledFixture()
  const choices = store.table('practice_choice')
  const newer = { v: 2, owner: '', data: { source: { fileId } } }
  await choices.put('profile', newer)
  affected.length = 0
  await expect(decide()).resolves.toMatchObject({
    kind: 'content-unavailable',
    reason: 'record-newer',
  })
  expect(affected).toStrictEqual([])

  await choices.put('profile', profileChoice)
  await acknowledged(decide)
  await choices.put('profile', newer)
  affected.length = 0
  const { repository, finish } = open()
  await finish.recover(active())
  expect(repository.read(courseId)).toMatchObject({ kind: 'course-deleting' })
  expect(fileRemoval).not.toHaveBeenCalled()
  expect(affected.filter(({ action }) => action === 'delete')).toStrictEqual([])
  expect(store.table('course_files').get(fileKey)).toStrictEqual(file)
  expect(store.table('conversation_links').get(linkKey)).toStrictEqual(link)
  expect(choices.get('profile')).toStrictEqual(newer)
})

test('promotes a stable older store without acting on an ordinary answer without a deciding record', async () => {
  const { store } = controlledStore()
  await seedPriorDecision(store, false)
  await store.table('courses').put(courseId, draft(courseId))
  const answer = store.table('confirmations').get(questionId)
  const healthy = draft(otherId)
  const unrelatedDamage = { ...healthy, data: { ...healthy.data, title: null } }
  await store.table('courses').put(otherId, unrelatedDamage)
  const { promote, effects } = promoteWithRecovery(store)
  await expect(promote()).resolves.toStrictEqual({ kind: 'current' })
  expect(effects.stopCourseWork).not.toHaveBeenCalled()
  expect(effects.archiveConversation).not.toHaveBeenCalled()
  expect(store.table('confirmations').get(questionId)).toStrictEqual(answer)
  expect(store.table('courses').get(courseId)).toStrictEqual(draft(courseId))
  expect(store.table('courses').get(otherId)).toStrictEqual(unrelatedDamage)
  expect(store.table('store_state').get('profile')).toStrictEqual(stamp)
})

test.for([
  ['set_aside_records', receiptId, { v: 1, owner: courseId, data: null }],
  [
    'set_aside_records',
    receiptId,
    { v: 1, owner: courseId, data: { table: 'materials', key: courseId } },
  ],
  [
    'set_aside_records',
    receiptId,
    { v: 1, owner: courseId, data: { table: 'last_places', key: courseId, setAsideId: fileId } },
  ],
  [
    'set_aside_records',
    receiptId,
    { v: 1, owner: courseId, data: { table: 'last_places', key: otherId } },
  ],
  ['diagnostics', receiptId, { v: 1, owner: courseId, data: null }],
  ['conversation_links', linkKey, { ...link, owner: otherId }],
  ['courses', otherId, { ...draft(courseId), owner: otherId }],
] as const)(
  'unproved ownership in %s blocks promotion even without a deletion candidate',
  async ([table, key, row]) => {
    const { store, affected } = controlledStore()
    await store.table('store_state').put('profile', legacyStamp)
    await store.table(table).put(key, row)
    const { promote, effects, removeFiles } = promoteWithRecovery(store)
    affected.length = 0

    await expect(promote()).rejects.toThrow('Rows outside the legacy inventory')
    expect(affected).toStrictEqual([])
    expect(effects.stopCourseWork).not.toHaveBeenCalled()
    expect(removeFiles).not.toHaveBeenCalled()
    expect(store.table(table).get(key)).toStrictEqual(row)
    expect(store.table('store_state').get('profile')).toStrictEqual(legacyStamp)
  },
)

test('preserves recognizable damage when prior source address and ownership agree', async () => {
  const { store, affected } = controlledStore()
  await store.table('store_state').put('profile', materialStamp)
  const preserved = { v: 1, owner: courseId, data: { table: 'last_places', key: courseId } }
  const diagnostic = { v: 1, owner: courseId, data: { courseId, diagnosticId: receiptId } }
  const [table, key, material] = materialRows(courseId)[0]
  const damagedMaterial = { ...material, data: null }
  await store.table('set_aside_records').put(receiptId, preserved)
  await store.table('diagnostics').put(receiptId, diagnostic)
  await store.table(table).put(key, damagedMaterial)
  const { promote } = promoteWithRecovery(store, 9)
  affected.length = 0

  await expect(promote()).resolves.toStrictEqual({ kind: 'current' })
  expect(affected).toStrictEqual([{ action: 'put', table: 'store_state', key: 'profile' }])
  expect(store.table('set_aside_records').get(receiptId)).toStrictEqual(preserved)
  expect(store.table('diagnostics').get(receiptId)).toStrictEqual(diagnostic)
  expect(store.table(table).get(key)).toStrictEqual(damagedMaterial)
})

test.for(['absent course', 'declined answer'] as const)(
  'an ordinary confirmation does not invent a decision for %s',
  async (scenario) => {
    const { store, affected } = controlledStore()
    const answer = await seedPriorDecision(store, false)
    if (scenario === 'absent course') await store.table('courses').delete(courseId)
    else {
      const nondeleting = draft(courseId)
      await store.table('courses').put(courseId, {
        ...nondeleting,
        data: { ...nondeleting.data, title: null },
      })
      await store.table('confirmations').put(questionId, {
        ...answer,
        data: { ...answer.data, answers: [{ kind: 'decision', part: 'main', approved: false }] },
      })
    }
    const { promote } = promoteWithRecovery(store)
    affected.length = 0

    await expect(promote()).resolves.toStrictEqual({ kind: 'current' })
    expect(affected).toStrictEqual([{ action: 'put', table: 'store_state', key: 'profile' }])
  },
)

test('an approved ordinary answer cannot rule out a decision in an opaque course row', async () => {
  const { store, affected } = controlledStore()
  const answer = await seedPriorDecision(store, false)
  const opaque = { ...draft(courseId), data: null }
  await store.table('courses').put(courseId, opaque)
  const { promote, effects, removeFiles } = promoteWithRecovery(store)
  affected.length = 0

  await expect(promote()).rejects.toThrow('Legacy deletion authority could not be established')
  expect(affected).toStrictEqual([])
  expect(effects.stopCourseWork).not.toHaveBeenCalled()
  expect(removeFiles).not.toHaveBeenCalled()
  expect(store.table('courses').get(courseId)).toStrictEqual(opaque)
  expect(store.table('confirmations').get(questionId)).toStrictEqual(answer)
  expect(store.table('store_state').get('profile')).toStrictEqual(legacyStamp)
})

test('an opaque ordinary authority vetoes promotion after cleanup retired its confirmation', async () => {
  const { store, affected } = controlledStore()
  await seedPriorDecision(store, false)
  await store.table('confirmations').delete(questionId)
  const opaque = { ...draft(courseId), data: null }
  await store.table('courses').put(courseId, opaque)
  const { promote, effects, removeFiles } = promoteWithRecovery(store)
  affected.length = 0

  await expect(promote()).rejects.toThrow('Legacy deletion authority could not be established')
  expect(affected).toStrictEqual([])
  expect(effects.stopCourseWork).not.toHaveBeenCalled()
  expect(removeFiles).not.toHaveBeenCalled()
  expect(store.table('courses').get(courseId)).toStrictEqual(opaque)
  expect(store.table('store_state').get('profile')).toStrictEqual(legacyStamp)
})

test('a proved damaged decision can retire an opaque course and an earlier ordinary answer', async () => {
  const { store, affected } = controlledStore()
  const ordinary = await seedPriorDecision(store, false, { stamp: materialStamp })
  const earlier = {
    ...ordinary,
    data: { ...ordinary.data, confirmationId: receiptId, callId: 'earlier-ordinary-call' },
  }
  await seedPriorDecision(store, true, {
    stamp: materialStamp,
    extraRows: [['confirmations', receiptId, earlier]],
    opaque: true,
  })
  const { promote, effects } = promoteWithRecovery(store, 9)
  affected.length = 0

  await expect(promote()).resolves.toStrictEqual({ kind: 'current' })
  expect(store.table('courses').get(courseId)).toBeUndefined()
  expect(store.table('courses').get(otherId)).toStrictEqual(draft(otherId))
  expect(store.table('confirmations').size).toBe(0)
  expect(affected.slice(-2)).toStrictEqual([
    { action: 'delete', table: 'confirmations', key: questionId },
    { action: 'put', table: 'store_state', key: 'profile' },
  ])
  expect(effects.archiveConversation).not.toHaveBeenCalled()
})

test('a later unproved ordinary authority vetoes promotion before any course cleanup', async () => {
  const { store, affected } = controlledStore()
  await seedPriorDecision(store, false)
  const retained = draft(otherId)
  const unproved = {
    ...retained,
    data: {
      ...retained.data,
      state: 'deleting',
      deletion: { confirmedAt: at, sessionIds: [], lastFailure: null },
    },
  }
  await store.table('courses').put(otherId, unproved)
  const before = store.table('courses').get(courseId)
  const { promote, effects, removeFiles } = promoteWithRecovery(store, 9)
  affected.length = 0

  await expect(promote()).rejects.toThrow('Legacy deletion authority could not be established')
  expect(affected).toStrictEqual([])
  expect(effects.stopCourseWork).not.toHaveBeenCalled()
  expect(removeFiles).not.toHaveBeenCalled()
  expect(store.table('courses').get(courseId)).toStrictEqual(before)
  expect(store.table('courses').get(otherId)).toStrictEqual(unproved)
  expect(store.table('store_state').get('profile')).toStrictEqual(legacyStamp)
})

test.for([
  { state: 'missing', answers: undefined },
  { state: 'empty', answers: [] },
])(
  'an unreadable damaged deletion authority with $state answers blocks promotion without effects',
  async ({ answers }) => {
    const { store, affected } = controlledStore()
    const prior = await seedPriorDecision(store, true)
    const unreadable = { ...prior, data: { ...prior.data, answers } }
    await store.table('confirmations').put(questionId, unreadable)
    const authority = store.table('courses').get(courseId)
    const { promote, effects, removeFiles } = promoteWithRecovery(store)
    affected.length = 0
    await expect(promote()).rejects.toThrow('Legacy deletion authority could not be established')
    expect(affected).toStrictEqual([])
    expect(effects.stopCourseWork).not.toHaveBeenCalled()
    expect(removeFiles).not.toHaveBeenCalled()
    expect(store.table('confirmations').get(questionId)).toStrictEqual(unreadable)
    expect(store.table('courses').get(courseId)).toStrictEqual(authority)
    expect(store.table('store_state').get('profile')).toStrictEqual(legacyStamp)
  },
)

test('preserves an opaque confirmation that could be a damaged deletion authority', async () => {
  const { store, affected } = controlledStore()
  await seedPriorDecision(store, true)
  const opaque = { v: 1, owner: courseId, data: null }
  await store.table('confirmations').put(questionId, opaque)
  const { promote, effects, removeFiles } = promoteWithRecovery(store, 9)
  affected.length = 0

  await expect(promote()).rejects.toThrow('Legacy deletion authority could not be established')
  expect(affected).toStrictEqual([])
  expect(effects.stopCourseWork).not.toHaveBeenCalled()
  expect(removeFiles).not.toHaveBeenCalled()
  expect(store.table('confirmations').get(questionId)).toStrictEqual(opaque)
  expect(store.table('store_state').get('profile')).toStrictEqual(legacyStamp)
})

test.for(['expired-scope', 'unproved-authority', 'new-table', 'newer-record'] as const)(
  'retains the old stamp and approved course records on %s',
  async (scenario) => {
    const { store, affected } = controlledStore()
    await seedPriorDecision(store, scenario === 'unproved-authority')
    if (scenario === 'expired-scope')
      await store.table('conversation_links').put(linkKey, {
        ...link,
        data: { ...link.data, linkedAt: '2026-01-03T03:04:05.000Z' },
      })
    if (scenario === 'unproved-authority')
      await store.table('courses').put(courseId, draft(courseId))
    if (scenario === 'new-table') {
      for (const [table, key, value] of materialRows(courseId))
        await store.table(table).put(key, value)
    }
    if (scenario === 'newer-record')
      await store.table('courses').put(otherId, { ...draft(otherId), v: 2 })
    const before = store.table('courses').get(courseId)
    const { promote, effects, removeFiles } = promoteWithRecovery(store)
    affected.length = 0
    await expect(promote()).rejects.toThrow(/legacy/i)
    expect(affected).toStrictEqual([])
    expect(effects.stopCourseWork).not.toHaveBeenCalled()
    expect(removeFiles).not.toHaveBeenCalled()
    expect(store.table('courses').get(courseId)).toStrictEqual(before)
    expect(store.table('store_state').get('profile')).toStrictEqual(legacyStamp)
  },
)

test('preserves an affirmative legacy answer with no proved course authority', async () => {
  const { store } = controlledStore()
  const prior = await seedPriorDecision(store, true)
  const detached = { ...prior, data: { ...prior.data, courseId: null } }
  await store.table('confirmations').put(questionId, detached)
  const { promote, effects } = promoteWithRecovery(store)
  await expect(promote()).rejects.toThrow('Legacy deletion authority could not be established')
  expect(effects.stopCourseWork).not.toHaveBeenCalled()
  expect(store.table('confirmations').get(questionId)).toStrictEqual(detached)
  expect(store.table('store_state').get('profile')).toStrictEqual(legacyStamp)
})

test.for(['scope-recheck', 'retirement-recheck'] as const)(
  'does not promote if an unexpected material row is observed at %s',
  async (point) => {
    const { store, intercept } = controlledStore()
    await seedPriorDecision(store, false)
    const { promote, effects } = promoteWithRecovery(store)
    const [table, key, value] = materialRows(courseId)[0]
    if (point === 'scope-recheck')
      effects.stopCourseWork.mockImplementationOnce(async () => {
        await store.table(table).put(key, value)
      })
    else
      intercept.after = (change) => {
        if (change.table === 'courses' && change.action === 'delete')
          void store.table(table).put(key, value)
      }
    await expect(promote()).rejects.toThrow(/legacy/i)
    expect(store.table(table).get(key)).toStrictEqual(value)
    expect(store.table('store_state').get('profile')).toStrictEqual(legacyStamp)
    expect(effects.archiveConversation).not.toHaveBeenCalled()
  },
)

test('a legacy stamp cannot advance without recovery or a confirmed post-recovery read', async () => {
  const { store } = controlledStore()
  const rows = store.table('store_state')
  await rows.put('profile', legacyStamp)
  await expect(initializeStoreState(rows, stamp.data, false)).rejects.toThrow(
    'Pending deletion recovery is required',
  )
  const read = vi.spyOn(rows, 'get')
  const unavailable = {
    signal: active(),
    async recover() {
      await Promise.resolve()
      read.mockReturnValueOnce(undefined)
    },
  }
  await expect(
    initializeStoreState(rows, stamp.data, false, undefined, unavailable),
  ).rejects.toThrow('Legacy profile generation changed')
  expect(rows.get('profile')).toStrictEqual(legacyStamp)
})

test.for([false, true])(
  'an interrupted generation 7 cleanup resumes without restamping or replaying effects (lost ACK: %s)',
  async (lostAck) => {
    const { store, intercept, affected } = controlledStore()
    await seedPriorDecision(store, true)
    const reject = ({ table, action }: Change) => {
      if (table !== 'confirmations' || action !== 'delete') return
      expect(store.table('store_state').get('profile')).toStrictEqual(legacyStamp)
      throw Object.assign(new Error('Synthetic final authority write failure'), {
        code: lostAck ? 'unknown-state' : 'ordinary-rejection',
      })
    }
    const phase = lostAck ? 'after' : 'before'
    intercept[phase] = reject
    const first = promoteWithRecovery(store, 9)
    await expect(first.promote()).rejects.toThrow('Legacy deletion cleanup is incomplete')
    expect(store.table('store_state').get('profile')).toStrictEqual(legacyStamp)
    expect(store.table('courses').get(courseId)).toBeUndefined()
    expect(store.table('courses').get(otherId)).toStrictEqual(draft(otherId))
    expect(first.effects.archiveConversation).not.toHaveBeenCalled()

    intercept[phase] = () => {}
    affected.length = 0
    const reopened = promoteWithRecovery(store, 9)
    await expect(reopened.promote()).resolves.toStrictEqual({ kind: 'current' })
    expect(affected).toStrictEqual([
      ...(lostAck ? [] : [{ action: 'delete', table: 'confirmations', key: questionId }]),
      { action: 'put', table: 'store_state', key: 'profile' },
    ])
    expect(reopened.effects.archiveConversation).not.toHaveBeenCalled()
    expect(store.table('confirmations').get(questionId)).toBeUndefined()
    expect(store.table('store_state').get('profile')).toMatchObject({ data: { generation: 9 } })
  },
)

test.for([6, 8])(
  'does not rebase a generation 7 decision onto generation %s',
  async (generation) => {
    const { store, affected } = controlledStore()
    await seedPriorDecision(store, false)
    const mismatched = { ...legacyStamp, data: { ...legacyStamp.data, generation } }
    await store.table('store_state').put('profile', mismatched)
    const { promote, effects, removeFiles } = promoteWithRecovery(store, 9)
    affected.length = 0

    await expect(promote()).rejects.toThrow('Legacy deletion authority could not be established')
    expect(affected).toStrictEqual([])
    expect(effects.stopCourseWork).not.toHaveBeenCalled()
    expect(removeFiles).not.toHaveBeenCalled()
    expect(store.table('store_state').get('profile')).toStrictEqual(mismatched)
  },
)

test.for([
  { raw: undefined, expected: { kind: 'missing' } },
  { raw: { ...stamp, v: 2 }, expected: { kind: 'unreadable' } },
  {
    raw: { ...stamp, data: { ...stamp.data, generation: 10 } },
    expected: { kind: 'newer', pluginVersion: '1.0.0' },
  },
])(
  'does not stamp or clean when the source generation is $expected.kind',
  async ({ raw, expected }) => {
    const { store, affected } = controlledStore()
    await seedPriorDecision(store, false)
    const rows = store.table('store_state')
    if (raw === undefined) await rows.delete('profile')
    else await rows.put('profile', raw)
    const { promote, effects } = promoteWithRecovery(store, 9)
    affected.length = 0

    await expect(promote()).resolves.toStrictEqual(expected)
    expect(affected).toStrictEqual([])
    expect(effects.stopCourseWork).not.toHaveBeenCalled()
    expect(rows.get('profile')).toStrictEqual(raw)
  },
)

test('does not recover or stamp a lower generation absent from the published history', async () => {
  const { store } = controlledStore()
  const rows = store.table('store_state')
  const prior = { ...stamp, data: { ...stamp.data, generation: 91 } }
  await rows.put('profile', prior)
  const put = vi.spyOn(rows, 'put')
  const recover = vi.fn(ready)

  const result = await initializeStoreState(rows, stamp.data, false, 92, {
    signal: active(),
    recover,
  })

  expect(result).toStrictEqual({ kind: 'unreadable' })
  expect(recover).not.toHaveBeenCalled()
  expect(put).not.toHaveBeenCalled()
  expect(rows.get('profile')).toStrictEqual(prior)
})

test('does not report the higher generation confirmed without a native stamp acknowledgement', async () => {
  const { store, intercept } = controlledStore()
  await seedPriorDecision(store, false)
  const { promote } = promoteWithRecovery(store, 9)
  intercept.after = (change) => {
    if (change.table === 'store_state') throw unknownAcknowledgement()
  }

  await expect(promote()).rejects.toMatchObject({ code: 'unknown-state' })
  expect(store.table('store_state').get('profile')).toMatchObject({ data: { generation: 9 } })
  expect(store.table('courses').get(courseId)).toBeUndefined()
})

test.for([
  'ordinary-answer',
  'refusal',
  'legacy',
  'course-replaced',
  'new-row',
  'changed-row',
  'foreign-owner',
  'new-generation',
  'unknown-generation',
] as const)('recovery does not grant effects for %s', async (scenario) => {
  const { store, affected, effects, fileRemoval, open, decide } = await controlledFixture()
  expect(await decide(scenario !== 'refusal')).toMatchObject({
    kind: scenario === 'refusal' ? 'declined' : 'decided',
  })
  const mutations = {
    'ordinary-answer': () => store.table('courses').put(courseId, draft(courseId)),
    refusal: ready,
    legacy: () =>
      store.table('courses').put(courseId, {
        ...draft(courseId),
        data: {
          ...draft(courseId).data,
          state: 'deleting',
          deletion: { confirmedAt: at, sessionIds: [], lastFailure: null },
        },
      }),
    'course-replaced': async () => {
      const courses = store.table('courses')
      const replacement = courses.get(courseId)
      if (
        !replacement ||
        typeof replacement !== 'object' ||
        !('data' in replacement) ||
        !replacement.data ||
        typeof replacement.data !== 'object'
      )
        throw new Error('Missing fixture authority')
      await courses.put(courseId, {
        ...replacement,
        data: { ...replacement.data, title: 'Unapproved title' },
      })
    },
    'new-row': () =>
      store
        .table('conversation_links')
        .put(`${courseId}/YgA`, { ...link, data: { ...link.data, sessionId: 'b' } }),
    'changed-row': () =>
      store
        .table('conversation_links')
        .put(linkKey, { ...link, data: { ...link.data, linkedAt: '2026-01-03T03:04:05.000Z' } }),
    'foreign-owner': () =>
      store.table('conversation_links').put(linkKey, { ...link, owner: otherId }),
    'new-generation': () =>
      store
        .table('store_state')
        .put('profile', { ...stamp, data: { ...stamp.data, generation: 18 } }),
    'unknown-generation': () => store.table('store_state').delete('profile'),
  }
  await mutations[scenario]()
  affected.length = 0
  await open().finish.recover(active())
  expect(effects.stopCourseWork).not.toHaveBeenCalled()
  expect(effects.archiveConversation).not.toHaveBeenCalled()
  expect(fileRemoval).not.toHaveBeenCalled()
  expect(affected).toStrictEqual([])
})

test('a proved damaged decision stays pending when a remaining row changes, without granting cleanup', async () => {
  const { store, effects, fileRemoval, affected, open, decide } = await controlledFixture(true)
  expect(await decide()).toMatchObject({ kind: 'decided' })
  await store.table('conversation_links').put(linkKey, {
    ...link,
    data: { ...link.data, linkedAt: '2026-01-03T03:04:05.000Z' },
  })
  affected.length = 0
  const { repository, finish } = open()
  expect(repository.read(courseId)).toMatchObject({
    kind: 'course-deleting',
    lastFailure: 'scope-unverified',
  })
  expect(repository.readPending(courseId)).toMatchObject({
    basis: 'damaged',
    confirmationId: questionId,
    lastFailure: 'scope-unverified',
  })
  await finish.recover(active())
  expect(effects.stopCourseWork).not.toHaveBeenCalled()
  expect(fileRemoval).not.toHaveBeenCalled()
  expect(affected).toStrictEqual([])
  expect(store.table('confirmations').get(questionId)).toBeDefined()
})

test('damaged authority survives interruptions before its final removal and never revives the course', async () => {
  const { store, affected, intercept, effects, open, decide } = await controlledFixture(true)
  expect(await decide()).toMatchObject({ kind: 'decided' })
  const stopped = new AbortController()
  intercept.after = (change) => {
    if (change.action === 'delete' && change.table === 'courses') stopped.abort()
  }
  await open().finish.recover(stopped.signal)
  const { repository, finish } = open()
  expect(repository.read(courseId)).toMatchObject({ kind: 'course-deleting' })
  expect(store.table('courses').get(courseId)).toBeUndefined()
  expect(store.table('confirmations').get(questionId)).toBeDefined()
  await finish.recover(active())
  expect(repository.read(courseId)).toMatchObject({ kind: 'course-not-found' })
  expect(
    affected.filter(({ action }) => action === 'delete').map(({ table }) => table),
  ).toStrictEqual(['conversation_links', 'course_files', 'courses', 'confirmations'])
  expect(effects.archiveConversation).not.toHaveBeenCalled()
})

test.for([false, true])(
  'unknown row write is not retried until reopening (actually removed: %s)',
  async (applied) => {
    const { store, affected, intercept, effects, open, decide } = await controlledFixture()
    const approval = await acknowledged(decide)
    const failure = (change: Change) => {
      if (change.action === 'delete' && change.table === 'conversation_links')
        throw Object.assign(new Error('Unknown fixture outcome'), { code: 'unknown-state' })
    }
    if (applied) intercept.after = failure
    else intercept.before = failure
    affected.length = 0
    const current = open()
    const handoff = await current.finish.live(approval)
    assert(handoff.kind === 'ready')
    expect(handoff.failedSessions).toStrictEqual([])
    await expect(handoff.cleanup()).resolves.toStrictEqual({
      kind: 'pending',
      lastFailure: 'storage-outcome-unknown',
    })
    expect(current.repository.read(courseId)).toMatchObject({
      kind: 'course-deleting',
      lastFailure: 'storage-outcome-unknown',
    })
    expect(bindCourseDeletionStatus(current.repository).capturePendingIds()).toStrictEqual(
      new Set([courseId]),
    )
    await current.finish.recover(active())
    expect(affected.map(({ table }) => table)).toStrictEqual(
      applied ? ['confirmations', 'conversation_links'] : ['confirmations'],
    )
    expect(store.table('courses').get(courseId)).toBeDefined()
    intercept.after = intercept.before = () => {}
    const reopened = open()
    await reopened.finish.recover(active())
    expect(reopened.repository.read(courseId)).toMatchObject({ kind: 'course-not-found' })
    expect(effects.archiveConversation.mock.calls).toStrictEqual([['a', expect.any(AbortSignal)]])
  },
)

test.for([false, true])(
  'known failure persists in either deciding record (%s damaged)',
  async (damaged) => {
    const { effects, open, decide } = await controlledFixture(damaged)
    expect(await decide()).toMatchObject({ kind: 'decided' })
    effects.clearLastSelectionIf.mockRejectedValueOnce(new Error('Private fixture cause'))
    const current = open()
    await current.finish.recover(active())
    expect([...current.repository.uncertainCourseIds()]).toStrictEqual([])
    const restarted = open()
    expect(restarted.repository.read(courseId)).toMatchObject({
      kind: 'course-deleting',
      lastFailure: 'selection-clear-failed',
    })
    expect(restarted.repository.readPending(courseId)).toMatchObject({
      lastFailure: 'selection-clear-failed',
    })
    await restarted.finish.recover(active())
    expect(restarted.repository.read(courseId)).toMatchObject({ kind: 'course-not-found' })
  },
)

const unknownAcknowledgement = () =>
  Object.assign(new Error('Fixture lost acknowledgement'), { code: 'unknown-state' })

test.for([false, true])(
  'an applied authority delete with lost acknowledgement requires reopen even when the marker is absent (%s damaged)',
  async (damaged) => {
    const { store, effects, intercept, decide, open } = await controlledFixture(damaged)
    expect(await decide()).toMatchObject({ kind: 'decided' })
    const authority: Pick<Change, 'table' | 'key'> = damaged
      ? { table: 'confirmations', key: questionId }
      : { table: 'courses', key: courseId }
    intercept.after = (change) => {
      if (
        change.action === 'delete' &&
        change.table === authority.table &&
        change.key === authority.key
      )
        throw unknownAcknowledgement()
    }
    const { repository, finish } = open()
    await finish.recover(active())
    expect(store.table(authority.table).get(authority.key)).toBeUndefined()
    expect(repository.read(courseId)).toStrictEqual({
      kind: 'storage-unavailable',
      reason: 'read-failed',
    })
    expect(() => repository.readPending(courseId)).toThrow()
    expect(() => bindCourseDeletionStatus(repository).capturePendingIds()).toThrow()
    await finish.recover(active())
    expect(effects.stopCourseWork).toHaveBeenCalledTimes(1)
    const reopened = open().repository
    expect(reopened.read(courseId)).toMatchObject({ kind: 'course-not-found' })
    expect(bindCourseDeletionStatus(reopened).capturePendingIds()).toStrictEqual(new Set())
  },
)

test('a failure diagnostic written without acknowledgement prevents same-open retry', async () => {
  const { intercept, affected, effects, decide, open } = await controlledFixture()
  const approval = await acknowledged(decide)
  effects.clearLastSelectionIf.mockRejectedValueOnce(new Error('Fixture selection failure'))
  intercept.after = (change) => {
    if (change.action === 'put' && change.table === 'courses') throw unknownAcknowledgement()
  }
  const { repository, finish } = open()
  const handoff = await finish.live(approval)
  assert(handoff.kind === 'ready')
  await expect(handoff.cleanup()).resolves.toStrictEqual({
    kind: 'pending',
    lastFailure: 'storage-outcome-unknown',
  })
  expect(repository.read(courseId)).toMatchObject({
    kind: 'course-deleting',
    lastFailure: 'storage-outcome-unknown',
  })
  expect(repository.readPending(courseId)).toMatchObject({ lastFailure: 'storage-outcome-unknown' })
  intercept.after = () => {}
  affected.length = 0
  await finish.recover(active())
  expect(affected).toStrictEqual([])
  const reopened = open()
  expect(reopened.repository.read(courseId)).toMatchObject({
    kind: 'course-deleting',
    lastFailure: 'selection-clear-failed',
  })
  await reopened.finish.recover(active())
  expect(reopened.repository.read(courseId)).toMatchObject({ kind: 'course-not-found' })
})

test('disposal after removing the damaged row but before its authority reports pending', async () => {
  const { queue, intercept, decide, open } = await controlledFixture(true)
  const approval = await acknowledged(decide)
  const { repository, finish } = open()
  const handoff = await finish.live(approval)
  assert(handoff.kind === 'ready')
  intercept.after = (change) => {
    if (change.action === 'delete' && change.table === 'courses') void queue.dispose()
  }
  await expect(handoff.cleanup()).resolves.toStrictEqual({ kind: 'pending', lastFailure: null })
  expect(repository.read(courseId)).toMatchObject({ kind: 'course-deleting' })
})

test('a missing previously proved link is complete for cleanup but no longer eligible for archive', async () => {
  const { store, effects, open, decide } = await controlledFixture()
  const approval = await acknowledged(decide)
  await store.table('conversation_links').delete(linkKey)
  const { finish, repository } = open()
  const handoff = await finish.live(approval)
  assert(handoff.kind === 'ready')
  expect(handoff.failedSessions).toStrictEqual([
    { sessionId: 'a', title: 'Без названия', reason: 'archive-not-attempted' },
  ])
  await expect(handoff.cleanup()).resolves.toStrictEqual({ kind: 'finished' })
  expect(effects.archiveConversation).not.toHaveBeenCalled()
  expect(repository.read(courseId)).toMatchObject({ kind: 'course-not-found' })
})

test('the original acknowledgement returns archive failures before cleanup and never replays', async () => {
  const { effects, open, decide, fileRemoval } = await controlledFixture()
  const decision = await decide()
  if (decision.kind !== 'decided') throw new Error('Expected fixture acknowledgement')
  const { finish } = open()
  effects.archiveConversation.mockRejectedValueOnce(new Error('Lost archive response'))
  const handoff = await finish.live(decision.acknowledgement)
  expect(handoff).toMatchObject({
    kind: 'ready',
    failedSessions: [{ sessionId: 'a', title: 'Без названия', reason: 'archive-outcome-unknown' }],
  })
  expect(fileRemoval).not.toHaveBeenCalled()
  if (handoff.kind !== 'ready') throw new Error('Expected fixture cleanup handoff')
  fileRemoval.mockReturnValueOnce(false)
  await expect(handoff.cleanup()).resolves.toMatchObject({
    kind: 'pending',
    lastFailure: 'scope-unverified',
  })
  await expect(finish.live(decision.acknowledgement)).resolves.toMatchObject({
    kind: 'invalid-acknowledgement',
  })
  expect(effects.archiveConversation).toHaveBeenCalledTimes(1)
  await finish.recover(active())
  expect(effects.archiveConversation).toHaveBeenCalledTimes(1)
})

test('a deferred reply does not remove anything after recovery has retired the authority', async () => {
  const { open, decide, affected, effects } = await controlledFixture()
  const approval = await acknowledged(decide)
  const { finish } = open()
  const handoff = await finish.live(approval)
  assert(handoff.kind === 'ready')
  await finish.recover(active())
  affected.length = 0
  await expect(handoff.cleanup()).resolves.toStrictEqual({ kind: 'not-pending' })
  expect(affected).toStrictEqual([])
  expect(effects.archiveConversation).toHaveBeenCalledTimes(1)
})

test('unsafe new ownership and an ordinary answer without a deciding record grant no effects', async () => {
  const { store, open, effects, decide } = await controlledFixture()
  const approval = await acknowledged(decide)
  const { finish, repository } = open()
  const foreign = { ...file, owner: 'unverified', data: { courseId } }
  await store.table('last_places').put(courseId, foreign)
  await expect(finish.live(approval)).resolves.toMatchObject({
    kind: 'pending',
    lastFailure: 'scope-unverified',
  })
  expect(repository.read(courseId)).toMatchObject({
    kind: 'course-deleting',
    lastFailure: 'scope-unverified',
  })
  await store.table('courses').put(courseId, draft(courseId))
  await finish.recover(active())
  expect(repository.readPending(courseId)).toBeUndefined()
  expect(effects.stopCourseWork).not.toHaveBeenCalled()
})

test('an unreadable authority at admission neither archives nor deletes', async () => {
  const { intercept, open, effects, decide } = await controlledFixture()
  const approval = await acknowledged(decide)
  const { finish, repository } = open()
  intercept.read = (table) => {
    if (table === 'courses') throw new Error('Uncertain fixture read')
  }
  await expect(finish.live(approval)).resolves.toMatchObject({
    kind: 'pending',
    lastFailure: 'scope-unverified',
  })
  expect(effects.archiveConversation).not.toHaveBeenCalled()
  intercept.read = () => {}
  expect(repository.read(courseId)).toMatchObject({ kind: 'course-deleting' })
})

// Failure changes the cleanup recapture, even when the unconfirmed history left no visible row.
test('rechecks the same-opening history ACK before deferred discard cleanup', async () => {
  const { store, affected, intercept, effects, fileRemoval, open, decide } =
    await controlledFixture()
  const approval = await acknowledged(decide)
  const { finish } = open()
  const handoff = await finish.live(approval)
  assert(handoff.kind === 'ready')
  const writer = createRecordWriter(store, createGenerationFence({ kind: 'current' }), () => [])
  effects.stopCourseWork.mockClear()
  intercept.before = ({ table }) => {
    if (table === 'course_changes')
      throw Object.assign(new Error('Lost ACK'), { code: 'unknown-state' })
  }
  const change = directCourseChange({ courseId, sessionId: 'current', createdAt: at }, 1, [
    { field: 'title', value: 'Unconfirmed revise' },
  ])
  await expect(writer.write(change)).rejects.toMatchObject({
    outcome: { kind: 'storage-unavailable', reason: 'read-failed' },
  })
  expect(store.table('course_changes').get(`${courseId}/1`)).toBeUndefined()
  affected.length = 0
  await expect(handoff.cleanup()).resolves.toMatchObject({
    kind: 'pending',
    lastFailure: 'scope-unverified',
  })
  expect(effects.stopCourseWork).not.toHaveBeenCalled()
  expect(fileRemoval).not.toHaveBeenCalled()
  expect(affected).toEqual([])
})

test.for([
  'file-refused',
  'file-still-present',
  'authority-changed',
  'record-rejected',
  'diagnostic-rejected',
] as const)('retains the deciding record and reports a safe reason for %s', async (scenario) => {
  const observed = [{ fileId, name: `${fileId}.blob`, checksum: file.data.checksum }]
  const capture = () => (scenario === 'file-still-present' ? observed : [])
  const { effects, affected, store, intercept, fileRemoval, open, decide } =
    await controlledFixture(false, capture)
  expect(await decide()).toMatchObject({ kind: 'decided' })
  const { finish, repository } = open()
  if (scenario === 'file-refused') fileRemoval.mockReturnValueOnce(false)
  if (scenario === 'authority-changed') {
    effects.clearLastSelectionIf.mockImplementationOnce(() => {
      intercept.read = (table) => {
        if (table === 'courses') throw new Error('Could not reread authority')
      }
      return ready()
    })
  }
  if (scenario === 'record-rejected' || scenario === 'diagnostic-rejected') {
    intercept.before = (change) => {
      if (change.action === 'delete' || scenario === 'diagnostic-rejected')
        throw Object.assign(new Error('File path must not escape'), {
          code: 'ERR_SQLITE_ERROR',
          errcode: 13,
        })
    }
  }
  affected.length = 0
  await finish.recover(active())
  expect(affected.filter(({ action }) => action === 'delete')).toStrictEqual([])
  intercept.read = () => {}
  expect(store.table('courses').get(courseId)).toBeDefined()
  const lastFailure =
    scenario === 'record-rejected' || scenario === 'diagnostic-rejected'
      ? 'record-cleanup-failed'
      : 'scope-unverified'
  expect(repository.read(courseId)).toMatchObject({ kind: 'course-deleting', lastFailure })
  expect(effects.archiveConversation).not.toHaveBeenCalled()
})

test('interrupted row cleanup resumes keys already proved without replaying the archive', async () => {
  const { store, affected, intercept, open, decide } = await controlledFixture()
  expect(await decide()).toMatchObject({ kind: 'decided' })
  const stopped = new AbortController()
  intercept.after = (change) => {
    if (change.action === 'delete' && change.table === 'confirmations') stopped.abort()
  }
  await open().finish.recover(stopped.signal)
  expect(store.table('confirmations').get(questionId)).toBeUndefined()
  expect(store.table('conversation_links').get(linkKey)).toBeDefined()
  expect(store.table('courses').get(courseId)).toBeDefined()
  affected.length = 0
  const reopened = open()
  await reopened.finish.recover(active())
  expect(reopened.repository.read(courseId)).toMatchObject({ kind: 'course-not-found' })
  expect(
    affected.filter(({ action }) => action === 'delete').map(({ table }) => table),
  ).toStrictEqual(['conversation_links', 'course_files', 'courses'])
})

test('a lost generation after removing the unreadable course row cannot retire damaged authority', async () => {
  const { store, intercept, open, decide } = await controlledFixture(true)
  expect(await decide()).toMatchObject({ kind: 'decided' })
  intercept.after = (change) => {
    if (change.action === 'delete' && change.table === 'courses')
      void store.table('store_state').delete('profile')
  }
  await open().finish.recover(active())
  expect(store.table('courses').get(courseId)).toBeUndefined()
  expect(store.table('confirmations').get(questionId)).toBeDefined()
  expect(open().repository.read(courseId)).toMatchObject({ kind: 'content-unavailable' })
})

test('a later independent pending marker cannot inherit the prior in-memory failure reason', async () => {
  const { store, effects, intercept, open, decide } = await controlledFixture()
  expect(await decide()).toMatchObject({ kind: 'decided' })
  effects.clearLastSelectionIf.mockRejectedValueOnce(new Error('Private fixture cause'))
  intercept.before = () => {
    throw new Error('Failure reason only recorded in memory')
  }
  const { finish, repository } = open()
  await finish.recover(active())
  expect(repository.read(courseId)).toMatchObject({
    kind: 'course-deleting',
    lastFailure: 'selection-clear-failed',
  })
  intercept.before = () => {}
  const previous = draft(courseId)
  await store.table('courses').put(courseId, {
    ...previous,
    data: {
      ...previous.data,
      state: 'deleting',
      deletion: { confirmedAt: '2026-01-03T03:04:05.000Z', sessionIds: [], lastFailure: null },
    },
  })
  expect(repository.read(courseId)).toMatchObject({ kind: 'course-deleting', lastFailure: null })
})
