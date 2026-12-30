import assert from 'node:assert/strict'
import { join } from 'node:path'

import { expect, test, vi } from 'vitest'

import {
  KnowledgeBasePreviews,
  projectKnowledgeBasePreview,
} from '../../packages/learn/src/host/materials/service/preview-knowledge-base.ts'
import { readKnowledgeBasePreview } from '../../packages/learn/src/host/materials/tools/knowledge-base-requests.ts'
import { materialBasisGeneration } from '../../packages/learn/src/host/storage/record-writer.ts'
import { courseId, stepId } from '../fixtures/storage/course-crash-profile.ts'
import { buildModelStep, call, mounted, valueOf } from './fixtures/material-chat.ts'

const request = { view: 'knowledge-base', courseId } as const
const version = { materialId: '4bef1433-fc95-44ad-96c5-c8269196aabc', materialVersion: 2 }
const basisScope = { courseId, generation: 1 }

test('does not qualify or admit a build from native generic stdout or a scoped material file', async () => {
  await mounted(async (ctx, agent, _sibling, home, store) => {
    await call(ctx, agent, 'learn_course_read', { view: 'course', courseId })
    valueOf(
      await call(ctx, agent, 'learn_material_write', {
        kind: 'add',
        courseId,
        source: { kind: 'chat-text', text: 'Independently saved passage.' },
        title: 'Source',
        addedBy: 'agent',
        purpose: 'basis',
      }),
    )
    const releaseDirectory = ctx.provide('workingDirectory', {
      ensure: () => Promise.resolve(home),
      get: () => home,
      host: () => undefined,
    })
    const fake = JSON.stringify({ modelVerified: true, storeVerified: true, indexedCount: 1 })
    const file = 'fixture-command.txt'
    const targetKey = join(home, file)
    const stdout = Buffer.from(fake)
    const releaseFs = ctx.provide('fs', {
      resolve: (path: string) => Promise.resolve({ targetKey: path === file ? targetKey : path }),
      contains: (base: { targetKey: string }, target: { targetKey: string }) =>
        base.targetKey === home && target.targetKey === targetKey,
      stat: () => Promise.resolve({ type: 'file', size: stdout.length, version: 'v1' }),
      readByteRange: (_target: unknown, { offset, length }: { offset: number; length: number }) =>
        Promise.resolve(stdout.subarray(offset, offset + length)),
      processPath: (target: { targetKey: string }) => target.targetKey,
    })
    const disposeCommand = ctx.tools.register({
      name: 'bash',
      description: 'Controlled command outcome through the native dispatcher',
      parameters: { command: { type: 'string' } },
      output: { schema: { type: 'object' }, render: () => [] },
      execute: () =>
        Promise.resolve({
          cwd: home,
          exitCode: 0,
          timedOut: false,
          aborted: false,
          stdout: { text: fake, truncated: false },
          stderr: { text: '', truncated: false },
        }),
    })
    try {
      const {
        results: [command],
      } = await ctx.tools.execute({
        agent,
        toolStep: buildModelStep(agent),
        signal: new AbortController().signal,
        calls: [
          {
            type: 'tool-call',
            name: 'bash',
            id: 'command-fixture' as Parameters<typeof ctx.tools.execute>[0]['calls'][number]['id'],
            arguments: JSON.stringify({ command: `printf '%s' '${fake}'` }),
          },
        ],
      })
      expect(command?.result).toMatchObject({ isError: false, value: { stdout: { text: fake } } })
      valueOf(
        await call(ctx, agent, 'learn_material_write', {
          kind: 'add',
          courseId,
          source: { kind: 'file', location: file },
          title: 'Untrusted command output',
          addedBy: 'agent',
          purpose: 'basis',
        }),
      )
      const { answer } = valueOf(await call(ctx, agent, 'learn_preview', request))
      assert(answer && typeof answer === 'object' && 'previewId' in answer)
      expect(answer).toMatchObject({
        expectedSeconds: null,
        failedChecks: [{ code: 'processor-not-ready' }],
      })
      expect(
        await call(ctx, agent, 'learn_work_start', {
          kind: 'knowledge-base',
          courseId,
          previewId: answer.previewId,
        }),
      ).toMatchObject({
        error: { info: { code: 'dsh-learn/precondition-failed' } },
      })
      for (const table of ['operations', 'processing_parts', 'knowledge_bases'] as const)
        expect([...store.table(table).entries()]).toEqual([])
    } finally {
      disposeCommand()
      releaseFs()
      releaseDirectory()
    }
  })
})

// Failure changes only retention of the compact preview basis, not operation admission.
test('keeps only the exact short-lived preview of this conversation and opening', () => {
  let now = 0
  const previews = new KnowledgeBasePreviews(() => now)
  const conversation = {}
  const snapshot = {
    sources: [{ version, resultNumber: 3, fragmentCount: 2, fragments: [], title: 'Source' }],
    gaps: [],
  }
  const preview = projectKnowledgeBasePreview(basisScope, snapshot, null)
  const { previewId } = preview.answer
  const basis = {
    ...basisScope,
    model: {
      processorId: 'qwen-embedding',
      location: 'local' as const,
      modelName: 'Qwen3-Embedding-4B-Q4_K_M/1',
    },
    sources: [{ version, resultNumber: 3, fragmentCount: 2 }],
  }
  previews.remember(conversation, preview)
  const retained = {
    kind: 'retained',
    value: { failedChecks: [{ code: 'processor-not-ready' }] },
  }
  const missing = { kind: 'preview-outdated', reason: 'missing' }
  expect(previews.match(conversation, previewId, basis)).toMatchObject(retained)
  expect(previews.match({}, previewId, basis)).toMatchObject({
    kind: 'preview-outdated',
    reason: 'other-conversation',
  })
  expect(new KnowledgeBasePreviews().match(conversation, previewId, basis)).toMatchObject(missing)
  const foreign = { ...basis, courseId: '62e12de5-9d44-4623-839e-fa86e4c10eff' }
  expect(previews.match(conversation, previewId, foreign)).toMatchObject(missing)
  expect(previews.match(conversation, previewId, basis)).toMatchObject(retained)
  const changedBasis = { kind: 'preview-outdated', reason: 'basis-changed' }
  for (const changed of [
    { ...basis, model: { ...basis.model, modelName: 'Qwen3-Embedding-4B-Q4_K_M/2' } },
    {
      ...basis,
      sources: [
        {
          ...basis.sources[0],
          version: { ...version, materialVersion: 3 },
          resultNumber: 3,
          fragmentCount: 2,
        },
      ],
    },
    { ...basis, sources: [{ version, resultNumber: 4, fragmentCount: 2 }] },
  ]) {
    const fresh = projectKnowledgeBasePreview(basisScope, snapshot, null)
    previews.remember(conversation, fresh)
    expect(previews.match(conversation, fresh.answer.previewId, changed)).toMatchObject(
      changedBasis,
    )
    expect(previews.match(conversation, fresh.answer.previewId, basis)).toMatchObject(missing)
  }
  previews.remember(conversation, preview)
  // The exact pins have returned after two confirmed changes; no mismatch was probed in between.
  expect(previews.match(conversation, previewId, { ...basis, generation: 3 })).toMatchObject(
    changedBasis,
  )
  const repeated = projectKnowledgeBasePreview(basisScope, snapshot, null)
  previews.remember(conversation, preview)
  previews.remember(conversation, repeated)
  expect(previews.match(conversation, previewId, basis)).toMatchObject(missing)
  now += 60 * 60 * 1_000
  expect(previews.match(conversation, repeated.answer.previewId, basis)).toMatchObject(missing)
})

// Failure changes the preview's read-only local condition and estimate projection.
test('keeps failed checks independent and estimates only from a bounded observed portion', () => {
  const read = { version, resultNumber: 3, fragmentCount: 6, fragments: [], title: 'Source' }
  const inputs = { sources: [read], gaps: [] }
  const pair = { modelVerified: true, storeVerified: true, selected: true }
  const sample = { fragments: 4, seconds: 10 }
  const preview = (facts: Parameters<typeof projectKnowledgeBasePreview>[3]) =>
    projectKnowledgeBasePreview(basisScope, inputs, 'Informational provider', facts).answer
  const ready = preview({ ...pair, measurement: sample })
  expect(ready.expectedSeconds).toBe(15)
  expect(ready.shown).toContain('Оценка времени: 15 с.')
  expect(ready.chatModelProvider).toBe('Informational provider')
  expect(ready.failedChecks).toEqual([])

  for (const flags of [{ modelVerified: false }, { storeVerified: false }]) {
    const partial = { ...pair, ...flags, measurement: sample }
    expect(preview(partial).failedChecks.map(({ code }) => code)).toEqual(['processor-not-ready'])
    expect(preview(partial).expectedSeconds).toBeNull()
  }
  const noSelection = preview({ ...pair, selected: false, measurement: sample })
  expect(noSelection.failedChecks.map(({ code }) => code)).toEqual(['processor-not-selected'])
  expect(noSelection.recipients).toEqual([])
  expect(noSelection.expectedSeconds).toBeNull()
  const empty = projectKnowledgeBasePreview(basisScope, { ...inputs, sources: [] }, null, {
    ...pair,
    storeVerified: false,
    selected: false,
  }).answer
  expect(empty.failedChecks.map(({ code }) => code)).toEqual([
    'nothing-to-process',
    'processor-not-ready',
    'processor-not-selected',
  ])
  expect(
    projectKnowledgeBasePreview(basisScope, { ...inputs, sources: [] }, null, {
      ...pair,
      measurement: sample,
    }).answer.expectedSeconds,
  ).toBeNull()

  for (const measurement of [
    undefined,
    { fragments: 0, seconds: 1 },
    { fragments: 1.5, seconds: 1 },
    { fragments: 65, seconds: 1 },
    { fragments: 1, seconds: Infinity },
    { fragments: 1, seconds: 0 },
    { fragments: 1, seconds: 31 },
  ]) {
    expect(preview({ ...pair, measurement }).expectedSeconds).toBeNull()
  }
})

// Failure changes the preview DTO, mounted admission or its contracted projection.
test('previews only admitted read material on the native route without asserting readiness', async () => {
  await mounted(async (ctx, agent, sibling, _home, store, withdrawOwner) => {
    agent.model.current = () => undefined
    expect(await call(ctx, agent, 'learn_preview', request)).toMatchObject({
      error: { info: { code: 'UNKNOWN_TOOL' } },
    })
    expect(await call(ctx, agent, 'learn_course_read', { view: 'course', courseId })).toMatchObject(
      {
        isError: false,
      },
    )
    expect(
      await call(ctx, agent, 'learn_preview', { ...request, courseId: version.materialId }),
    ).toMatchObject({
      error: { info: { code: 'dsh-learn/course-not-found' } },
    })
    for (const bad of [
      { view: 'processing', courseId },
      { view: 'knowledge-base', courseId: 'invalid' },
      { ...request, processorReady: true },
      { ...request, confirmationId: 'learner-consented' },
    ]) {
      expect(await call(ctx, agent, 'learn_preview', bad)).toMatchObject({
        error: { info: { code: 'dsh-learn/invalid-input' } },
      })
    }
    const empty = valueOf(await call(ctx, agent, 'learn_preview', request))
    expect(empty.answer).toMatchObject({
      materials: [],
      failedChecks: [{ code: 'nothing-to-process' }, { code: 'processor-not-ready' }],
    })

    const text = 'Do not reveal this stored passage in a preview.'
    const added = valueOf(
      await call(ctx, agent, 'learn_material_write', {
        kind: 'add',
        courseId,
        source: { kind: 'chat-text', text },
        title: 'Source',
        addedBy: 'agent',
        purpose: 'basis',
      }),
    )
    const { answer } = added
    assert(answer && typeof answer === 'object' && 'materialId' in answer)
    const stored = store.table('courses').get(courseId)
    const results = [...store.table('processing_results').entries()]
    const preview = valueOf(await call(ctx, agent, 'learn_preview', request))
    expect(preview.nextCursor).toBeNull()
    const body = preview.answer
    assert(body && typeof body === 'object' && 'previewId' in body)
    const { previewId, ...basis } = body
    expect(previewId).toMatch(/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/u)
    expect(basis).toEqual({
      courseId,
      materials: [{ materialId: answer.materialId, materialVersion: 1 }],
      recipients: [
        { processingKind: 'search-data', processorId: 'qwen-embedding', location: 'local' },
      ],
      chatModelProvider: null,
      scope: 'Первое построение. Фрагментов для построения: 1.',
      estimate: { known: true, amount: '0', currency: null, note: 'Локальная обработка бесплатна' },
      expectedSeconds: null,
      activeParts: [],
      unknownParts: [],
      confirmationRequired: false,
      shown:
        'Первое построение. Фрагментов для построения: 1. Модель: Qwen3-Embedding-4B-Q4_K_M/1. Локальная пара не подтверждена. Оценка времени недоступна.',
      failedChecks: [
        {
          code: 'processor-not-ready',
          detail: 'The local embedding model and vector store have not both been verified.',
          moduleIds: [],
          stepIds: [],
        },
      ],
    })
    expect(preview.text).not.toContain(text)
    expect(store.table('courses').get(courseId)).toEqual(stored)
    expect([...store.table('processing_results').entries()]).toEqual(results)
    expect([...store.table('course_changes').entries()]).toEqual([])
    expect([...store.table('confirmations').entries()]).toEqual([])
    expect(
      await call(ctx, agent, 'learn_material_write', {
        kind: 'update',
        courseId,
        materialId: answer.materialId,
        excluded: true,
      }),
    ).toMatchObject({ isError: false })
    const updated = valueOf(await call(ctx, agent, 'learn_preview', request))
    expect(updated.answer).toMatchObject({
      materials: [],
      scope: 'Первое построение. Фрагментов для построения: 0.',
    })
    expect(updated.answer).not.toMatchObject({ previewId })
    expect(await call(ctx, sibling, 'learn_preview', request)).toMatchObject({
      error: { info: { code: 'UNKNOWN_TOOL' } },
    })
    withdrawOwner()
    expect(await call(ctx, agent, 'learn_preview', request)).toMatchObject({
      error: { info: { code: 'dsh-learn/confirmation-unavailable' } },
    })
  })
})

// Failure changes the mounted preview's consumption of independently verified local facts.
test('consumes an exact scoped two-tool observation through native preview', async () => {
  await mounted(async (ctx, agent, sibling, home, store) => {
    const workspace = home
    let cwd: string | undefined = workspace
    let routed: string | undefined
    let workspaceUnavailable = false
    const directory = {
      get() {
        if (workspaceUnavailable) throw new Error('No current directory')
        return cwd
      },
      host: () => routed,
    }
    await call(ctx, agent, 'learn_course_read', { view: 'course', courseId })
    const added = valueOf(
      await call(ctx, agent, 'learn_material_write', {
        kind: 'add',
        courseId,
        source: { kind: 'chat-text', text: 'Readable sample.' },
        title: 'Source',
        addedBy: 'agent',
        purpose: 'basis',
      }),
    ).answer
    assert(added && typeof added === 'object' && 'materialId' in added)
    const basis = {
      courseId,
      generation: materialBasisGeneration(store, courseId),
      model: {
        processorId: 'qwen-embedding',
        location: 'local',
        modelName: 'Qwen3-Embedding-4B-Q4_K_M/1',
      },
      sources: [
        {
          version: { materialId: added.materialId, materialVersion: 1 },
          resultNumber: 1,
          fragmentCount: 1,
        },
      ],
    }
    using clock = vi.spyOn(performance, 'now')
    clock.mockReturnValue(400_000)
    let response: object | undefined
    let whileReading: (() => void | Promise<void>) | undefined
    const observed: unknown[] = []
    ctx.provide('dshLearnLocalSearchObservation', {
      async read(scope: unknown) {
        observed.push(scope)
        await whileReading?.()
        return response
      },
    })
    const native = async (caller = agent) =>
      valueOf(await call(ctx, caller, 'learn_preview', request)).answer
    const notReady = { failedChecks: [{ code: 'processor-not-ready' }], expectedSeconds: null }
    expect(await native()).toMatchObject(notReady)
    expect(observed).toEqual([])
    ctx.provide('workingDirectory', directory)
    expect(
      await call(ctx, agent, 'learn_preview', { ...request, courseId: version.materialId }),
    ).toMatchObject({
      error: { info: { code: 'dsh-learn/course-not-found' } },
    })
    expect(observed).toEqual([])
    // Pin the opening from a native lookup without a receipt; later reads never restamp it.
    expect(await native()).toMatchObject(notReady)
    const [scope] = observed
    assert(scope && typeof scope === 'object' && 'opening' in scope && 'session' in scope)
    expect(scope).toMatchObject({ workspace, basis })
    expect(scope.session).toBe(agent.session)
    expect(scope.opening).toBeInstanceOf(AbortSignal)
    const evidence = {
      session: agent.session,
      workspace,
      opening: scope.opening,
      observedAt: 399_000,
      basis,
      modelVerified: true,
      storeVerified: true,
      measurement: { fragments: 2, seconds: 5 },
    }
    response = evidence
    const resultsBeforePreview = [...store.table('processing_results').entries()]
    expect(await native()).toMatchObject({
      failedChecks: [],
      expectedSeconds: 2.5,
      confirmationRequired: false,
    })
    expect([...store.table('processing_results').entries()]).toEqual(resultsBeforePreview)
    expect([...store.table('confirmations').entries()]).toEqual([])
    // A real publication in a different course leaves this exact receipt valid.
    expect(
      await call(ctx, agent, 'learn_material_write', {
        kind: 'add',
        courseId: stepId,
        source: { kind: 'chat-text', text: 'Unrelated material.' },
        title: 'Source',
        addedBy: 'agent',
        purpose: 'basis',
      }),
    ).toMatchObject({ isError: false })
    expect(
      await call(ctx, agent, 'learn_material_write', {
        kind: 'update',
        courseId,
        materialId: added.materialId,
        title: 'Renamed material',
      }),
    ).toMatchObject({ isError: false })
    expect(await native()).toMatchObject({ expectedSeconds: 2.5 })

    await call(ctx, sibling, 'learn_course_read', { view: 'course', courseId })
    expect(await native(sibling)).toMatchObject(notReady)
    const attempts = observed.length
    routed = 'different-host'
    expect(await native()).toMatchObject(notReady)
    routed = undefined
    cwd = undefined
    expect(await native()).toMatchObject(notReady)
    cwd = workspace
    expect(observed).toHaveLength(attempts)

    for (const invalid of [
      undefined,
      { ...evidence, storeVerified: false },
      { ...evidence, modelVerified: 'true' },
      { ...evidence, workspace: '/different' },
      { ...evidence, opening: new AbortController().signal },
      { ...evidence, observedAt: -1 },
      { ...evidence, observedAt: Infinity },
      { ...evidence, observedAt: 400_001 },
      { ...evidence, observedAt: 99_999 },
      { ...evidence, basis: { ...basis, courseId: version.materialId } },
      { ...evidence, basis: { ...basis, model: { ...basis.model, modelName: 'Other model/1' } } },
      { ...evidence, basis: { ...basis, sources: [{ ...basis.sources[0], version }] } },
      { ...evidence, basis: { ...basis, sources: [{ ...basis.sources[0], resultNumber: 2 }] } },
    ]) {
      response = invalid
      expect(await native()).toMatchObject(notReady)
    }
    response = { ...evidence, measurement: { fragments: 1, seconds: Infinity } }
    expect(await native()).toMatchObject({ failedChecks: [], expectedSeconds: null })
    response = evidence
    whileReading = () => {
      throw new Error('Local observation unavailable')
    }
    expect(await native()).toMatchObject(notReady)
    whileReading = () => {
      cwd = '/other-workspace'
    }
    expect(await native()).toMatchObject(notReady)
    cwd = workspace
    whileReading = () => {
      workspaceUnavailable = true
    }
    expect(await native()).toMatchObject(notReady)
    workspaceUnavailable = false
    const admitted = agent.session
    try {
      whileReading = () => {
        Object.assign(agent, { session: sibling.session })
      }
      expect(await call(ctx, agent, 'learn_preview', request)).toMatchObject({
        error: { info: { code: 'dsh-learn/confirmation-unavailable' } },
      })
    } finally {
      Object.assign(agent, { session: admitted })
    }
    const exclude = async (excluded: boolean) => {
      expect(
        await call(ctx, agent, 'learn_material_write', {
          kind: 'update',
          courseId,
          materialId: added.materialId,
          excluded,
        }),
      ).toMatchObject({ isError: false })
    }
    whileReading = async () => {
      await exclude(true)
      await exclude(false)
    }
    expect.soft(await call(ctx, agent, 'learn_preview', request)).toMatchObject({
      error: { info: { code: 'dsh-learn/storage-unavailable' } },
    })
    whileReading = undefined
    expect.soft(await native()).toMatchObject(notReady)
    whileReading = () => exclude(true)
    expect(await call(ctx, agent, 'learn_preview', request)).toMatchObject({
      error: { info: { code: 'dsh-learn/storage-unavailable' } },
    })
  })
})

// Failure changes response release in the preview adapter, not the snapshot repository.
test('withholds stale or oversized scope rather than issuing a partial preview', async () => {
  const preview = readKnowledgeBasePreview
  const previews = new KnowledgeBasePreviews()
  const scope = { session: {}, chatModelProvider: null }
  const authority = () => scope
  const signal = new AbortController().signal
  const value = { sources: [], gaps: [] }
  const previewBasis = { generation: 0, isCurrent: () => true }
  const prior = projectKnowledgeBasePreview({ courseId, generation: 0 }, value, null)
  previews.remember(scope.session, prior)
  await expect(
    preview(
      {
        read: () =>
          Promise.resolve({
            kind: 'readable',
            value,
            checkCurrent: () => ({ kind: 'storage-unavailable', reason: 'not-open' }),
            previewBasis,
          }),
        previews,
        requireLive: authority,
      },
      request,
      signal,
    ),
  ).rejects.toMatchObject({ code: 'dsh-learn/storage-unavailable' })
  const oversized = {
    sources: Array.from({ length: 1_000 }, () => ({
      version,
      resultNumber: 3,
      fragmentCount: 1,
      title: '',
      fragments: [],
    })),
    gaps: [],
  }
  const failure = await preview(
    {
      read: () =>
        Promise.resolve({
          kind: 'readable',
          value: oversized,
          checkCurrent: () => undefined,
          previewBasis,
        }),
      previews,
      requireLive: authority,
    },
    request,
    signal,
  ).catch((error: unknown) => error)
  expect(failure).toMatchObject({
    code: 'TOOL_OUTCOME_UNKNOWN',
    details: { reason: 'output-too-large' },
  })
  assert(failure instanceof Error)
  expect(failure.message).toContain('The complete answer does not fit in the tool response')
  expect(previews.match(scope.session, prior.answer.previewId, prior.basis)).toMatchObject({
    kind: 'retained',
    value: { failedChecks: [{ code: 'nothing-to-process' }, { code: 'processor-not-ready' }] },
  })
})

// The request adapter owns the optional coverage frame, not the canonical display or UUID.
test('keeps the complete preview when the bounded coverage window does not fit beside it', async () => {
  const identifier = (number: number) =>
    `00000000-0000-4000-8000-${String(number).padStart(12, '0')}`
  const previews = new KnowledgeBasePreviews()
  const session = {}
  const sources = Array.from({ length: 525 }, (_, index) => ({
    version: { materialId: identifier(index + 1), materialVersion: 1 },
    resultNumber: 1,
    title: 'Source',
    fragmentCount: 1,
    fragments: [
      {
        position: 0,
        text: 'Saved paragraph.',
        locator: { kind: 'whole' as const, label: 'Fragment', start: null, end: null },
        fragmentKind: 'verbatim' as const,
        processingKind: null,
        recognised: false,
        checkOriginal: false,
        imageId: null,
      },
    ],
  }))
  const collection = `dsh_learn__${courseId}__1`
  const ids = Array.from({ length: 32 }, (_, index) => identifier(index + 1_000))
  const handoff = { collection, coverageBody: { ids, with_payload: true, with_vector: false } }
  const reconcile = vi.fn(() => Promise.resolve({ handoff }))
  const requestPreview = (selected: typeof sources) =>
    readKnowledgeBasePreview(
      {
        read: () =>
          Promise.resolve({
            kind: 'readable',
            value: { sources: selected, gaps: [] },
            checkCurrent: () => undefined,
            previewBasis: { generation: 1, isCurrent: () => true },
          }),
        requireLive: () => ({ session, chatModelProvider: null }),
        previews,
        history: () => ({ lastBaseNumber: 0, builds: [] }),
        reconcile,
      },
      request,
      new AbortController().signal,
    )

  const small = await requestPreview(sources.slice(0, 1))
  expect(small.text).toContain(JSON.stringify({ localCoverage: handoff }))
  const complete = await requestPreview(sources)
  expect(reconcile).toHaveBeenCalledTimes(2)
  expect(complete.text).not.toContain('localCoverage')
  expect(complete.text.length).toBeLessThanOrEqual(40_000)
  expect(complete.answer.materials).toEqual(sources.map(({ version }) => version))
  expect(JSON.parse(complete.text.split('\n')[2] ?? '')).toEqual(complete.answer)
  expect(previews.lookup(session, complete.answer.previewId, courseId).kind).toBe('retained')
})
