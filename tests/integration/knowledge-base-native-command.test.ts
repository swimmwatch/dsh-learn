import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { Readable } from 'node:stream'

import { expect, test, vi } from 'vitest'

import { inspectPublicationInventory } from '../../packages/learn/src/host/authoring/storage/publication-inventory.ts'
import * as LocalPreparation from '../../packages/learn/src/host/materials/model/local-portion.ts'
import { bindKnowledgeBaseRecords } from '../../packages/learn/src/host/materials/storage/knowledge-base-records.ts'
import { registerLocalSearchCommands } from '../../packages/learn/src/host/materials/tools/native-local-search.ts'
import { createCourseFileRepository } from '../../packages/learn/src/host/reading/index.ts'
import { createGenerationFence } from '../../packages/learn/src/host/storage/generation-fence.ts'
import { captureDirectory } from '../../packages/learn/src/host/storage/owned-directory-chain.ts'
import { createRecordWriter } from '../../packages/learn/src/host/storage/record-writer.ts'
import { stageCourseFile } from '../../packages/learn/src/host/storage/stage-course-file.ts'
import { readStoreGeneration } from '../../packages/learn/src/host/storage/store-state.ts'
import type { GetStepRequest } from '../../packages/learn/src/host/types.ts'
import {
  indexFields,
  indexInfo,
  indexProfile,
  keywordSchema,
  setupMarker,
} from '../fixtures/qdrant-index-setup.ts'
import { courseId, publication, stepId } from '../fixtures/storage/course-crash-profile.ts'
import { checkedQualification } from '../qa/t4-ollama/native.ts'
import {
  buildModelStep,
  call,
  endBuildTurn,
  mounted,
  type OpenStore,
  rendered,
  valueOf,
} from './fixtures/material-chat.ts'

const preview = { view: 'knowledge-base', courseId }
const alias = 'Qwen3-Embedding-4B-Q4_K_M/1'
const alternate = 'fixture-selected-search-preparation'
const text = 'DSH Learn local embedding control.'
const vector = Array.from({ length: 2560 }, () => 0.125)
const modelPort = 19081
const storePort = 19082
const alternateModelPort = 19083
const failedProbes = [
  'different probe collection',
  'probe creation unacknowledged',
  'probe point write unacknowledged',
  'foreign probe payload',
  'probe cleanup unacknowledged',
] as const
const failedProbeCases = new Set<string>(failedProbes)
const embeddingFailures: Readonly<Record<string, readonly [number, number, string, object?]>> = {
  'embedding 400': [400, 0, 'Локальная модель отклонила запрос векторизации (HTTP 400).'],
  'embedding 401': [401, 0, 'Локальная модель отклонила авторизацию.'],
  'malformed embedding': [
    200,
    0,
    'Локальная модель не вернула полный корректный ответ векторизации.',
  ],
  'embedding with a foreign index': [
    200,
    0,
    'Локальная модель не вернула полный корректный ответ векторизации.',
    { model: alias, data: [{ index: 1, embedding: vector }] },
  ],
  'single input timeout': [200, 28, 'Локальная модель не успела обработать даже один фрагмент.'],
}
const lines = Array.from(
  { length: 64 },
  (_, position) => String(position).padStart(3, '0') + 'x'.repeat(697),
)
const last = 'Last paragraph.'
const longLine = 'x'.repeat(700)
const meaningTail = 'Tail of the whole passage.'
const equalPassage = 'Anchor in two equal passages.'
const corpusBody =
  ' Material has independent authors, illustrations, references, and a description.'
const corpusLines = Array.from({ length: 2_000 }, (_, position) =>
  [49, 98].includes(position)
    ? `${longLine}${meaningTail}`
    : `Corpus passage ${String(position)}.${corpusBody.repeat(8)}`,
)
const corpusFragments = corpusLines.map(
  (text) =>
    ({
      locator: { kind: 'unknown', label: 'unknown', start: null, end: null },
      fragmentKind: 'verbatim',
      processingKind: null,
      recognised: false,
      checkOriginal: false,
      text,
      imageFileId: null,
      area: null,
    }) as const,
)
const frameEdge = 'recheck the exact rank when the bounded note displaces a whole hit'
const resumeSetupCase = 'collection setup resumes the same unused slot after interruption'
const quantizationCase = 'disable inherited quantization only during an owned new setup'
const quantizationCancellation =
  'do not replay a dispatched quantization patch after call cancellation'
const frameTexts = Array.from(
  { length: 60 },
  (_, position) => `Passage ${String(position)} ${position < 50 ? '\u0007'.repeat(1249) : 'short'}`,
)
const frameFragments = frameTexts.map((text, position) => {
  const fragment = corpusFragments[position]
  assert(fragment)
  return { ...fragment, text }
})
const wideCodeLine = `${'x'.repeat(351)}\n`
const wideCode = [
  '```\n' + wideCodeLine,
  ...Array.from({ length: 546 }, () => wideCodeLine),
  wideCodeLine + '```',
]
const usesSuccessivePortions = (scenario: string) =>
  scenario === 'successive portions' ||
  scenario === 'read the original pin when preparing the next portion' ||
  scenario === 'show confirmed partial first build after adding input and stopping'

/**
 * @param scenario The native route's exact stored material case.
 * @returns Independent expected inputs and the complete unmodified pasted source.
 */
function nativeMaterial(scenario: string) {
  if (scenario === frameEdge) {
    const first = frameTexts[0]
    assert(first)
    return {
      saved: 'Starter material.',
      total: 110,
      inputs: [first.slice(0, 700), first.slice(700)],
    }
  }
  if (scenario === 'meaning ranks the full large corpus')
    return { saved: 'Starter material.', total: 65, inputs: corpusLines.slice(0, 16) }
  if (scenario === 'stable ties across grouped rank windows') {
    return { saved: [...lines, last].join('\n\n'), total: 64, inputs: lines.slice(0, 16) }
  }
  if (scenario === 'meaning search after publication') {
    return {
      saved: `${longLine}${meaningTail}\n\n${equalPassage}\n\n${equalPassage}`,
      total: 4,
      inputs: [longLine, meaningTail, equalPassage, equalPassage],
    }
  }
  if (scenario === 'escaped passage handoff needs a smaller frame') {
    const passages = Array.from(
      { length: 16 },
      (_, index) => `${String(index).padStart(2, '0')}${String.fromCharCode(7).repeat(698)}`,
    )
    return { saved: passages.join('\n\n'), total: 16, inputs: passages.slice(0, 4) }
  }
  if (scenario === 'complete points exceed the pinned REST ceiling') {
    return { saved: wideCode.join(''), total: 548, inputs: wideCode.slice(0, 16) }
  }
  if (scenario === 'overlapping embedding capture') {
    const first = 'First '.padEnd(700, 'x')
    return { saved: `${first}\n\n${last}`, total: 2, inputs: [first, last] }
  }
  if (usesSuccessivePortions(scenario))
    return { saved: [...lines, last].join('\n\n'), total: 64, inputs: lines.slice(0, 16) }
  if (scenario === 'long stored fragment')
    return {
      saved: longLine.repeat(258) + last,
      total: 259,
      inputs: Array.from({ length: 16 }, () => longLine),
    }
  return { saved: 'Readable paragraph.', total: 1, inputs: ['Readable paragraph.'] }
}

function curl(method: string, port: number, path: string, key?: string, body?: object | string) {
  const json =
    typeof body === 'string' ? `--data-binary '@${body}'` : `--data-raw '${JSON.stringify(body)}'`
  const command = [
    "curl --disable --silent --show-error --noproxy '*' --max-time 60",
    `--request ${method}`,
    ...(key ? [`--header '@./${key}.headers'`] : []),
    ...(body ? [`--header 'Content-Type: application/json' ${json}`] : []),
    "--write-out '\\nLEARN_HTTP:%{http_code}\\n'",
    `'http://127.0.0.1:${String(port)}${path}'`,
  ]
  return command.join(' ')
}

function field(value: unknown, key: string): unknown {
  assert(value && typeof value === 'object')
  return Object.getOwnPropertyDescriptor(value, key)?.value as unknown
}

function textField(value: unknown, key: string) {
  const text = field(value, key)
  assert(typeof text === 'string')
  return text
}

function pointsOf(value: unknown): readonly unknown[] {
  const points = field(value, 'points')
  assert(Array.isArray(points))
  return points
}

/**
 * @param previous Independently saved fixture point, before importing the newer result.
 * @param patch Literal changed provenance of the expected native metadata update.
 * @param patch.resultNumber The exact result that now owns the reused vector.
 * @param patch.position The whole fragment's current saved position.
 * @param patch.batchId The new admitted operation/portion address.
 * @param patch.batchSize The complete span count of the new portion.
 * @returns The exact conditional Qdrant request, using the stable previous point identity.
 */
function expectedMutation(
  previous: unknown,
  patch: { resultNumber: number; position: number; batchId: string; batchSize: number },
) {
  const id = textField(previous, 'id')
  const old = field(previous, 'payload')
  assert(old && typeof old === 'object')
  const proof = [
    'courseId',
    'baseNumber',
    'versionKey',
    'fragmentKey',
    'textChecksum',
    'textStart',
    'textEnd',
    'batchId',
    'resultNumber',
    'position',
  ].map((key) => ({ key, match: { value: field(old, key) } }))
  return {
    set_payload: { filter: { must: [{ has_id: [id] }, ...proof] }, payload: { ...old, ...patch } },
  }
}

const groupOf = (point: unknown, score: number) => {
  const payload = field(point, 'payload')
  return {
    id: textField(payload, 'fragmentKey'),
    hits: [{ id: textField(point, 'id'), payload, score }],
  }
}

/**
 * @param store The temporary course opening.
 * @param materialId The actual saved material adopted by this synthetic plan.
 * @param optedOut The learner's existing choice on the first plan, never written by the tools.
 */
async function seedExistingPlan(store: OpenStore, materialId: string, optedOut: boolean) {
  const { plan, createdAt, preferences } = publication('Fixture plan', 'Unrelated lesson', 0)
  const first = {
    ...plan,
    courseId,
    createdAt,
    planVersion: 1,
    withoutFullBase: optedOut,
    materials: [{ materialId, materialVersion: 1 }],
  }
  const row = (data: object) => ({ v: 1, owner: courseId, data })
  const plans = store.table('plan_versions')
  await plans.put(`${courseId}/1`, row(first))
  const currentPlanVersion = optedOut ? 2 : 1
  if (optedOut)
    await plans.put(`${courseId}/2`, row({ ...first, planVersion: 2, withoutFullBase: false }))
  const courses = store.table('courses')
  const previous = field(courses.get(courseId), 'data')
  assert(previous && typeof previous === 'object')
  await courses.put(
    courseId,
    row({
      ...previous,
      state: 'active',
      currentPlanVersion,
      preferences,
      rules: plan.rules,
      changeNumber: 1,
    }),
  )
}

const pairFirstScenarios = [
  'admit the draft first build when the pair was ready first',
  'keep the original pair lease after rebinding to saved material',
] as const
const firstBuildScenarios = [
  ...pairFirstScenarios,
  'admit the active first build after a plan without the full base',
  'offer the active first build after an ordinary plan',
] as const

test.each([
  'one portion',
  'keep the verified legacy index configuration unchanged',
  resumeSetupCase,
  quantizationCase,
  quantizationCancellation,
  ...firstBuildScenarios,
  'meaning search after publication',
  'retire only the superseded model after switching',
  'retire an original model slot after returning to its alias',
  'retire the second slot after a missing first collection',
  'retire the second slot after an unproved count across turns',
  'retire the second slot after a missing first saved pin',
  'do not repeat a superseded DELETE after reopen',
  'refuse superseded cleanup when an unowned point remains',
  'refuse superseded cleanup after an unknown retirement mark',
  'answer with the old model after an unknown deciding acknowledgement',
  'qualify and query the exact prior model during a replacement',
  'keep the answering model when the unknown deciding acknowledgement had no effect',
  'answer with the new model after an unknown terminal mark',
  'settle an unknown terminal mark that had no effect',
  'reconcile new saved input in the same base',
  'reprove coverage when one historical repair result becomes unreadable',
  'remove exact excluded points on the next admitted build',
  'restore an excluded source before its admitted cleanup',
  'refuse excluded cleanup when its exact historical result changes',
  'keep exact inherited proof after workspace loss on the start acknowledgement',
  'exclude the admitted material before a late portion returns',
  'finish verified repair after an unknown base write',
  'keep the base undecided when explicit retry loses its publication acknowledgement',
  'do not dispatch the deciding retry after its final scope check loses the workspace',
  'do not finish verified repair when workspace is lost during the start acknowledgement',
  'do not finish verified repair when another course replaces the native qualification',
  'keep the deciding publication when workspace is lost on its acknowledgement',
  'refuse a shortened deciding readback for inherited points',
  'refuse a same-size deciding readback with a foreign point',
  'reuse an unchanged passage when a saved result moves it',
  'keep an incomplete mixed mutation unsettled',
  'delete only the exact disappeared passage on a deliberate same-base repair',
  'publish admitted exact cleanup after unrelated saved content arrives',
  'continue the original numbered result after a newer saved result arrives',
  'rebuild from the current result when the earlier saved result is unreadable',
  'settle a lagging terminal mark before replacing the answering base',
  'revoke the old portion after exclusion and restoration between samples',
  'refuse a stale empty-coverage display in a second native chat',
  'fail a mixed payload that exceeds the REST ceiling only with its metadata',
  'remove an indexed subtitle when confirmed video speech carries its exact cues',
  'refuse an admitted cleanup when its exact speech witness changes',
  'refuse a repeated inline cleanup when its witness is lost during capture',
  'refuse a repeated scoped-file cleanup when its witness is lost during capture',
  'verify the exact retained cleanup carrier once',
  'remove exact old speech after an eligible video publishes a verified empty result',
  'revoke an admitted subtitle when confirmed video speech supersedes its cues',
  'retry an interrupted first portion only after exact observation',
  'resume an unchanged stopped first build without a replacement operation',
  'rebuild a missing collection with the original point identity',
  'keep recovery blocked on a malformed missing-collection response',
  'keep recovery blocked on a truncated missing-collection response',
  'stable ties across grouped rank windows',
  'meaning ranks the full large corpus',
  frameEdge,
  'escaped passage handoff needs a smaller frame',
  ...failedProbes,
  'loss at authorized native entry',
  'workspace loss before installed handoff',
  'caller cancellation before installed handoff',
  'registry loss before installed handoff',
  'turn ends during portion framing',
  'live session loss during qualified handoff installation',
  'turn loss during qualified handoff installation',
  'cancellation during the mark acknowledgement',
  'cancellation after the embedding body starts',
  'workspace loss during the mark acknowledgement',
  'processing mark rejected before ACK',
  'processing mark ACK lost',
  'learner stop before upsert',
  'learner stop during deferred dispatch',
  'learner stop during result finalization',
  'learner stop queued before confirmation',
  'competing upsert after definite no launch',
  'successive portions',
  'read the original pin when preparing the next portion',
  'show confirmed partial first build after adding input and stopping',
  'overlapping embedding capture',
  'long stored fragment',
  'complete points exceed the pinned REST ceiling',
  'embedding 400',
  'embedding 401',
  'malformed embedding',
  'embedding with a foreign index',
  'single input timeout',
  'collection rejection',
  'collection geometry mismatch',
  'collection missing required index',
  'collection creation unacknowledged',
  'payload index unacknowledged',
  'unknown upsert',
  'upsert refused by authentication',
  'upsert forbidden by authentication',
  'upsert reports insufficient storage',
  'upsert receives an unproved disk diagnostic',
  'upsert receives a malformed storage error',
  'upsert times out after dispatch',
  'upsert acknowledged but incomplete',
  'marked row rolled back before upsert result',
  'marked row rolled back before upsert refusal',
  'upsert result lost inside downstream policy',
  'body bytes change during upsert',
  'embedding tool failure',
  'file scope changes during resolution',
] as const)('uses the exact scoped native command route: %s', async (scenario) => {
  const refusedMutation = vi.fn()
  const runMounted = (body: Parameters<typeof mounted>[0]) =>
    mounted(body, (ctx, home) => {
      if (scenario !== 'loss at authorized native entry') return
      registerLocalSearchCommands(ctx, (_execution, command) => {
        const path = `/collections/dsh_learn__${courseId}__1`
        if (command?.method !== 'PATCH' || command.path !== path) return Promise.resolve(undefined)
        return Promise.resolve({
          workspace: home,
          current: () => false,
          accept: vi.fn(),
          refused: refusedMutation,
        })
      })
    })
  await runMounted(async (ctx, agent, sibling, home, store, _withdraw, reopen) => {
    const lease = scenario === 'keep the original pair lease after rebinding to saved material'
    const pairFirst = pairFirstScenarios.some((entry) => entry === scenario)
    const optedOutPlan =
      scenario === 'admit the active first build after a plan without the full base'
    const ordinaryPlan = scenario === 'offer the active first build after an ordinary plan'
    const firstAdmission = firstBuildScenarios.some((entry) => entry === scenario)
    await call(ctx, agent, 'learn_course_read', { view: 'course', courseId })
    const closeRegistry = ctx.provide('workspaceRegistry', { archivedSessionIds: [] })
    const successive = usesSuccessivePortions(scenario)
    const long = scenario === 'long stored fragment'
    const { saved, total, inputs: expectedInputs } = nativeMaterial(scenario)
    const addSaved = () =>
      call(ctx, agent, 'learn_material_write', {
        kind: 'add',
        courseId,
        source: { kind: 'chat-text', text: saved },
        title: 'Source',
        addedBy: 'agent',
        purpose: 'basis',
      })
    /** Save the only material before setup, except when the pair is intentionally ready first. */
    async function saveInitialMaterial() {
      if (pairFirst) return
      const { answer } = valueOf(await addSaved())
      if (scenario === 'meaning ranks the full large corpus' || scenario === frameEdge) {
        const materialId = textField(answer, 'materialId')
        const fragments = scenario === frameEdge ? frameFragments : corpusFragments
        await saveSecondResult(`${courseId}/${materialId}/1`, fragments)
      }
      if (optedOutPlan || ordinaryPlan) {
        await seedExistingPlan(store, textField(answer, 'materialId'), optedOutPlan)
        const addressed = await call(ctx, agent, 'learn_course_read', { view: 'course', courseId })
        expect(valueOf(addressed).answer).toMatchObject({ state: 'active', missingForPlan: [] })
      }
    }
    /**
     * Save the fixture's next numbered result with the ordinary owned native file repository.
     * @param id The previous material/version row's exact course-scoped key.
     * @param fragments The fixture's verified new text and provenance.
     * @param manifest Optional confirmed transcript relationship for this result.
     */
    async function saveSecondResult(id: string, fragments: object[], manifest?: object) {
      const results = store.table('processing_results')
      const original = field(results.get(`${id}/1`), 'data')
      assert(original && typeof original === 'object')
      const directory = captureDirectory(join(home, 'profiles', 'test-profile', 'dsh-learn'))
      const staged = await stageCourseFile(
        directory,
        courseId,
        Readable.from([Buffer.from(JSON.stringify({ fragments, frames: [] }))]),
        {
          role: 'material-result',
          audience: 'server',
          fileName: 'result.json',
          mediaType: 'application/json',
        },
      )
      const fence = createGenerationFence(
        readStoreGeneration(store.table('store_state').get('profile')),
      )
      const inventory = inspectPublicationInventory(store)
      const writer = createRecordWriter(store, fence, (owner) => inventory.course(owner).scope)
      assert(await createCourseFileRepository(directory, writer, 'material').confirm(staged.file))
      await results.put(`${id}/2`, {
        v: 1,
        owner: courseId,
        data: {
          ...original,
          resultNumber: 2,
          contentFileId: staged.file.fileId,
          includedPartCount: fragments.length,
          ...(manifest && { manifest }),
        },
      })
      staged.retire()
    }

    await saveInitialMaterial()
    let workspace = home
    let workspaceUnavailable = false
    let onWorkspace: (() => void) | undefined
    const closeWorkspace = ctx.provide('workingDirectory', {
      get: () => {
        if (workspaceUnavailable) throw new Error('Fixture workspace lookup failed')
        const notify = onWorkspace
        onWorkspace = undefined
        notify?.()
        return workspace
      },
      ensure: () => Promise.resolve(home),
      host: () => undefined,
    })
    let response: object | string = {}
    let responseJson = '{}'
    let status = 200
    let exitCode = 0
    let truncated = false
    let bodies = 0
    let activePortion = false
    let cancelCommand = false
    let commandSignal = new AbortController().signal
    let cancelBody: AbortController | undefined
    let failureInBody = false
    let workspaceChangesOnResolve = false
    const offPolicy = ctx.on('tools/pre-execute', (execution, next) =>
      cancelCommand && execution.name === 'bash' ? Promise.resolve({ kind: 'cancel' }) : next(),
    )
    let bodyFile: { location: string; bytes: Buffer } | undefined
    let reportedSize: number | undefined
    const readBody = vi.fn(
      (_target: unknown, { offset, length }: { offset: number; length: number }) =>
        Promise.resolve(bodyFile?.bytes.subarray(offset, offset + length) ?? new Uint8Array()),
    )
    const resolveBody = vi.fn((path: string) => {
      if (workspaceChangesOnResolve) workspace = join(home, 'elsewhere')
      return Promise.resolve({ targetKey: path === bodyFile?.location ? join(home, path) : path })
    })
    const closeFs = ctx.provide('fs', {
      resolve: resolveBody,
      contains: (root: { targetKey: string }, target: { targetKey: string }) =>
        root.targetKey === home && target.targetKey === join(home, bodyFile?.location ?? ''),
      stat: () =>
        Promise.resolve({
          type: 'file',
          size: reportedSize ?? bodyFile?.bytes.length,
          version: 'stable-native-body',
        }),
      processPath: (target: { targetKey: string }) => target.targetKey,
      readByteRange: readBody,
    })
    const closeCommand = ctx.tools.register({
      name: 'bash',
      description: 'Controlled direct command through the native registry',
      parameters: { command: { type: 'string' }, timeoutMs: { type: 'number' } },
      output: { schema: { type: 'object' }, render: () => [] },
      execute: () => {
        bodies++
        if (failureInBody) throw new Error('Fixture embedding tool failed')
        if (activePortion)
          expect([...store.table('processing_parts').entries()]).toMatchObject([
            [expect.any(String), { data: { state: 'processing' } }],
          ])
        cancelBody?.abort()
        return Promise.resolve({
          kind: 'foreground',
          cwd: home,
          exitCode,
          signal: null,
          timedOut: false,
          aborted: false,
          timeoutMs: 65_000,
          stdout: {
            text: `${responseJson}\nLEARN_HTTP:${String(status)}\n`,
            truncated,
          },
          stderr: { text: '', truncated: false },
        })
      },
    })
    let localAgent = agent
    const show = () => call(ctx, localAgent, 'learn_preview', preview, true)
    let next = 0
    /**
     * Dispatch a literal call through the registry and verify its ordinary completion channel.
     * @param command The model's actual Bash argument.
     * @param reply Literal local response body, independent of the command parser.
     * @param http The curl HTTP marker.
     * @param exit The Bash process exit code.
     * @param denied Whether native execution is expected to return an error.
     * @returns The registry result for assertions on native error identity.
     */
    async function run(
      command: string,
      reply: object | string,
      http = 200,
      exit = 0,
      denied: boolean | null = cancelCommand,
    ) {
      if (response !== reply) {
        response = reply
        responseJson = typeof reply === 'string' ? reply : JSON.stringify(reply)
      }
      status = http
      exitCode = exit
      const {
        results: [outcome],
      } = await ctx.tools.execute({
        agent: localAgent,
        toolStep: buildModelStep(localAgent),
        signal: commandSignal,
        calls: [
          {
            type: 'tool-call',
            name: 'bash',
            id: `native-curl-${String(++next)}` as Parameters<
              typeof ctx.tools.execute
            >[0]['calls'][number]['id'],
            arguments: JSON.stringify({ command, timeoutMs: 65_000 }),
          },
        ],
      })
      if (denied !== null) expect(outcome?.result.isError).toBe(denied)
      return outcome?.result
    }
    const embedWith = (model: string, ...input: string[]) =>
      curl(
        'POST',
        model === alternate ? alternateModelPort : modelPort,
        '/v1/embeddings',
        'model',
        {
          model,
          input,
          encoding_format: 'float',
        },
      )
    const embed = (...input: string[]) => embedWith(alias, ...input)
    const batchOf = (point: unknown) => textField(field(point, 'payload'), 'batchId')
    const countBodyFor = (batchId: string) => ({
      exact: true,
      filter: { must: [{ key: 'batchId', match: { value: batchId } }] },
    })
    async function count(path: string, points: readonly unknown[], actual?: number) {
      const counts = new Map<string, number>()
      for (const point of points) {
        const batchId = batchOf(point)
        counts.set(batchId, (counts.get(batchId) ?? 0) + 1)
      }
      if (actual !== undefined) expect(counts.size).toBe(1)
      for (const [batchId, expected] of counts) {
        await run(curl('POST', storePort, `${path}/points/count`, 'store', countBodyFor(batchId)), {
          result: { count: actual ?? expected },
        })
      }
    }
    const embedded = { model: alias, data: [{ index: 0, embedding: vector }] }
    /**
     * @param model The exact selected alias for this fixture opening.
     * @returns The native preview after the selected pair completes the exact isolated probe.
     */
    async function qualify(model = alias) {
      if (scenario === 'one portion') await run(curl('GET', modelPort, '/v1/models'), {}, 401)
      await show()
      await run("printf '%s' apparent-ready", { modelVerified: true, storeVerified: true })
      const { answer: cold } = valueOf(await show())
      expect(cold).toMatchObject({ failedChecks: [{ code: 'processor-not-ready' }] })
      await probe(textField(cold, 'previewId'), model)
      const { answer: ready } = valueOf(await show())
      return ready
    }
    /**
     * Exercise both endpoint challenges and the complete isolated control-collection lifecycle.
     * @param previewId Identifier of the exact native probe collection.
     * @param model Model that the controlled local endpoint actually serves.
     */
    async function probe(previewId: string, model: string) {
      const port = model === alternate ? alternateModelPort : modelPort
      if (scenario === 'one portion') {
        const foreignPort = 19099
        const challenge = curl('GET', foreignPort, '/v1/models')
        await run(challenge, { data: [{ id: alias }] })
        await run(challenge.replace('127.0.0.1', 'localhost'), {}, 401)
        await run(challenge.replace('--max-time 60', '--max-time 59'), {}, 401)
        truncated = true
        await run(challenge, {}, 401)
        truncated = false
      }
      await run(curl('GET', port, '/v1/models'), {}, 401)
      if (scenario === 'one portion') {
        await run(curl('GET', modelPort, '/v1/models'), { data: [{ id: alias }] })
        await run(curl('GET', modelPort + 1, '/v1/models', 'wrong'), { data: [{ id: alias }] })
        await run(curl('GET', modelPort, '/v1/models', 'wrong'), {
          data: [{ id: 'foreign-model' }],
        })
      }
      await run(curl('GET', port, '/v1/models', 'model'), { data: [{ id: model }] })
      if (scenario === 'one portion') {
        await run(embed(text).replace('@./model.headers', '@./other.headers'), embedded)
        await run(embed(text), { model: alias, data: [] })
      }
      await run(embedWith(model, text), { ...embedded, model })
      if (scenario === 'one portion') {
        await run(curl('GET', modelPort, '/collections'), {}, 401)
        await run(curl('GET', storePort + 1, '/collections'), { result: { collections: [] } })
      }
      await run(curl('GET', storePort, '/collections'), {}, 401)
      const probeName = `dsh_learn_probe__${previewId}`
      if (scenario === 'one portion') {
        await run(curl('GET', storePort + 1, '/collections', 'wrong'), {
          result: { collections: [] },
        })
        await run(curl('GET', storePort, '/collections', 'wrong'), {})
        await run(curl('GET', storePort, '/collections', 'wrong'), {
          result: { collections: [{ name: probeName }] },
        })
      }
      await run(curl('GET', storePort, '/collections', 'store'), { result: { collections: [] } })
      const probe = `/collections/${probeName}`
      const marker = { probe: 'learn' }
      const createProbe = scenario === 'different probe collection' ? `${probe}-other` : probe
      await run(
        curl('PUT', storePort, createProbe, 'store', {
          vectors: { size: 2560, distance: 'Cosine' },
        }),
        { result: scenario !== 'probe creation unacknowledged' },
      )
      await run(
        curl('PUT', storePort, `${probe}/points?wait=true`, 'store', {
          points: [{ id: 1, vector, payload: marker }],
        }),
        {
          result: {
            status: scenario === 'probe point write unacknowledged' ? 'acknowledged' : 'completed',
          },
        },
      )
      await run(
        curl('POST', storePort, `${probe}/points/query`, 'store', {
          query: vector,
          limit: 1,
          with_payload: true,
        }),
        {
          result: {
            points: [
              {
                id: 1,
                payload: scenario === 'foreign probe payload' ? { probe: 'other' } : marker,
              },
            ],
          },
        },
      )
      await run(curl('DELETE', storePort, probe, 'store'), {
        result: scenario !== 'probe cleanup unacknowledged',
      })
    }
    /** Revoke the scoped authorization in the microtask between the helper ACK and native entry. */
    async function loseAuthorizedEntry() {
      const observe = vi.fn()
      const cancel = vi.fn()
      const release = vi.fn()
      let eligible = true
      let authorized = false
      registerLocalSearchCommands(ctx, (_execution, command) => {
        if (command?.path !== '/authorization-control') return Promise.resolve(undefined)
        return Promise.resolve({
          workspace: home,
          before: () => {
            authorized = true
            return Promise.resolve(true)
          },
          current() {
            if (authorized)
              queueMicrotask(() => {
                eligible = false
              })
            return eligible
          },
          release,
          cancelled: cancel,
          accept: observe,
        })
      })
      const before = bodies
      await run(curl('GET', modelPort, '/authorization-control'), { result: true })
      expect(bodies).toBe(before + 1)
      expect(cancel).toHaveBeenCalledOnce()
      expect(release).toHaveBeenCalledOnce()
      expect(observe).not.toHaveBeenCalled()
      const patchPath = `/collections/dsh_learn__${courseId}__1`
      await run(curl('HEAD', modelPort, '/authorization-control'), { result: true })
      const afterOrdinary = bodies
      await run(
        curl('PATCH', storePort, patchPath, 'store', { quantization_config: 'Disabled' }),
        {},
        200,
        0,
        true,
      )
      expect(bodies).toBe(afterOrdinary)
      expect(refusedMutation).toHaveBeenCalledOnce()
      expect(observe).not.toHaveBeenCalled()
      // The registry must not settle or release a reservation owned by another in-flight call.
      const order: string[] = []
      registerLocalSearchCommands(ctx, (_execution, command) => {
        const path = command?.path
        if (path !== '/refused-claim' && path !== '/busy-claim') return Promise.resolve(undefined)
        return Promise.resolve({
          workspace: home,
          claim() {
            order.push(`claim:${path}`)
            return path === '/refused-claim'
          },
          current: () => true,
          rejectBeforeLaunch() {
            order.push('refusal')
            return Promise.resolve()
          },
          release() {
            order.push('release')
          },
        })
      })
      const executed = bodies
      await run(curl('GET', modelPort, '/refused-claim'), {}, 200, 0, true)
      await run(curl('GET', modelPort, '/busy-claim'), {}, 200, 0, true)
      expect(bodies).toBe(executed)
      expect(order).toEqual(['claim:/refused-claim', 'refusal', 'release', 'claim:/busy-claim'])
    }
    /** Observe the current creation route without a new learner request or confirmation record. */
    async function exerciseFirstAdmission() {
      if (optedOutPlan) await verifyOfferWithoutAuthority()
      const offered = await show()
      expect(rendered(offered)).toContain(
        ordinaryPlan
          ? 'offer the first build; start it only on the learner’s request'
          : 'admit the first build in the current course-creation flow without a second learner request',
      )
      expect([...store.table('operations').entries()]).toEqual([])
      if (ordinaryPlan) return
      const { answer } = valueOf(
        await call(ctx, agent, 'learn_work_start', {
          kind: 'knowledge-base',
          courseId,
          previewId: textField(valueOf(offered).answer, 'previewId'),
        }),
      )
      expect(answer).toMatchObject({
        result: 'applied',
        confirmationId: null,
        operation: { state: 'running' },
      })
      expect([...store.table('confirmations').entries()]).toEqual([])
    }

    /** A historical read failure or imported origin cannot authorize unrequested local work. */
    async function verifyOfferWithoutAuthority() {
      const offer = 'offer the first build; start it only on the learner’s request'
      const plans = store.table('plan_versions')
      const get = plans.get.bind(plans)
      {
        using failFirst = vi.spyOn(plans, 'get').mockImplementation((key) => {
          if (key === `${courseId}/1`) throw new Error('Fixture historical plan read failure')
          return get(key)
        })
        expect(rendered(await show())).toContain(offer)
        expect(failFirst).toHaveBeenCalledWith(`${courseId}/1`)
      }
      const courses = store.table('courses')
      const prior = courses.get(courseId)
      const data = field(prior, 'data')
      assert(data && typeof data === 'object')
      await courses.put(courseId, {
        v: 1,
        owner: courseId,
        data: {
          ...data,
          origin: {
            kind: 'package',
            packageTitle: 'Imported fixture',
            package: {
              packageId: stepId,
              sourceCourseId: stepId,
              packageVersion: 1,
              checksum: `sha256:${'a'.repeat(64)}`,
            },
          },
        },
      })
      await qualify()
      expect(rendered(await show())).toContain(offer)
      await courses.put(courseId, prior)
      await qualify()
    }
    /** Reuse one actual pair and keep the original monotonic deadline after the fresh preview. */
    async function savedAfterQualification() {
      const cold = valueOf(await show()).answer
      await probe(textField(cold, 'previewId'), alias)
      expect(valueOf(await show()).answer).toMatchObject({
        failedChecks: [{ code: 'nothing-to-process' }],
        expectedSeconds: null,
      })
      const sampled = performance.now()
      using clock = vi.spyOn(performance, 'now')
      if (lease) clock.mockReturnValue(sampled + 150_000)
      valueOf(await addSaved())
      const priorCommands = bodies
      const addressed = await call(ctx, agent, 'learn_course_read', { view: 'course', courseId })
      expect(field(valueOf(addressed).answer, 'missingForPlan')).toContain('knowledge-base')
      expect(valueOf(await show()).answer).toMatchObject({
        failedChecks: [],
        expectedSeconds: null,
      })
      if (lease) {
        clock.mockReturnValue(sampled + 300_001)
        expect(valueOf(await show()).answer).toMatchObject({
          failedChecks: [{ code: 'processor-not-ready' }],
        })
        expect([...store.table('operations').entries()]).toEqual([])
      } else await exerciseFirstAdmission()
      expect(bodies).toBe(priorCommands)
    }
    /** @returns The exact native start for cases that reach an admitted handoff. */
    async function startScenario() {
      if (pairFirst) return savedAfterQualification()
      if (scenario === 'one portion') {
        workspace = ''
        expect(valueOf(await show()).answer).toMatchObject({
          failedChecks: [{ code: 'processor-not-ready' }],
        })
        await run(curl('GET', modelPort, '/v1/models'), {}, 401)
        workspace = home
      }
      const ready = await qualify()
      if (failedProbeCases.has(scenario)) {
        expect(ready).toMatchObject({ failedChecks: [{ code: 'processor-not-ready' }] })
        expect([...store.table('processing_parts').entries()]).toEqual([])
        return
      }
      expect(ready).toMatchObject({ failedChecks: [] })
      if (firstAdmission) return exerciseFirstAdmission()
      if (scenario === 'loss at authorized native entry') {
        await loseAuthorizedEntry()
        return
      }
      const startWork = (signal?: AbortSignal) =>
        call(
          ctx,
          agent,
          'learn_work_start',
          {
            kind: 'knowledge-base',
            courseId,
            previewId: textField(ready, 'previewId'),
          },
          true,
          signal,
        )
      /** Change the native workspace after the result read and before installing its handoff. */
      async function loseWorkspaceAtHandoff() {
        const cancel = new AbortController()
        const cancels = scenario === 'caller cancellation before installed handoff'
        const losesRegistry = scenario === 'registry loss before installed handoff'
        const files = store.table('course_files')
        const lookup = files.get.bind(files)
        const operations = store.table('operations')
        let admissionChecked = false
        let handoffRead = false
        using registry = vi.spyOn(ctx.agents, 'get')
        using read = vi.spyOn(files, 'get').mockImplementation((key) => {
          if (!handoffRead && [...operations.entries()].length > 0) {
            if (admissionChecked && losesRegistry) {
              handoffRead = true
              // The native executor and invoking turn agree before the final release-side lookup.
              registry
                .mockReturnValueOnce(agent)
                .mockReturnValueOnce(agent)
                .mockReturnValueOnce(undefined)
              return lookup(key)
            }
            onWorkspace = () => {
              if (!admissionChecked) {
                admissionChecked = true
                return
              }
              handoffRead = true
              queueMicrotask(() => {
                if (cancels) cancel.abort()
                else workspace = join(home, 'elsewhere')
              })
            }
          }
          return lookup(key)
        })
        const result = await startWork(cancel.signal)
        if (cancels) expect(result).toMatchObject({ error: { info: { code: 'ABORTED' } } })
        else
          expect(valueOf(result).answer).toMatchObject({
            result: 'applied',
            operation: { state: 'running' },
          })
        expect(read).toHaveBeenCalled()
        expect(handoffRead).toBe(true)
        if (!cancels && !losesRegistry) expect(workspace).not.toBe(home)
        expect(rendered(result)).not.toContain('localPortion')
      }
      if (scenario.endsWith('before installed handoff')) {
        await loseWorkspaceAtHandoff()
        return
      }
      if (scenario === 'turn ends during portion framing') {
        const stringify = JSON.stringify
        const session = agent.session
        const signal = new AbortController().signal
        let framed = false
        using serialization = vi.spyOn(JSON, 'stringify').mockImplementation((...args) => {
          const text = stringify(...args)
          if (!framed && text.startsWith('{"localPortion":')) {
            framed = true
            queueMicrotask(() => {
              endBuildTurn(agent)
            })
          }
          return text
        })
        const result = await startWork(signal)
        expect(serialization).toHaveBeenCalled()
        expect(framed).toBe(true)
        expect(agent.session).toBe(session)
        expect(workspace).toBe(home)
        expect(signal.aborted).toBe(false)
        expect(valueOf(result).answer).toMatchObject({
          result: 'applied',
          operation: { state: 'running' },
        })
        expect(rendered(result)).not.toContain('localPortion')
        return
      }
      /** Withdraw live authority after preparation, at the qualified installation check. */
      async function loseScopeAtInstallation() {
        const files = store.table('course_files')
        const lookup = files.get.bind(files)
        const operations = store.table('operations')
        let prepared = false
        let withdrawn = false
        using registry = vi.spyOn(ctx.agents, 'get')
        using read = vi.spyOn(files, 'get').mockImplementation((key) => {
          if (!prepared && [...operations.entries()].length > 0) {
            onWorkspace = () => {
              // The portion's captured material check must finish before the pair's own check.
              prepared = true
              onWorkspace = () => {
                withdrawn = true
                if (scenario === 'turn loss during qualified handoff installation')
                  endBuildTurn(agent)
                else registry.mockReturnValueOnce(undefined)
              }
            }
          }
          return lookup(key)
        })
        const before = bodies
        const result = await startWork()
        expect(read).toHaveBeenCalled()
        expect(withdrawn).toBe(true)
        expect(valueOf(result).answer).toMatchObject({ result: 'applied' })
        expect(rendered(result)).not.toContain('localPortion')
        expect(bodies).toBe(before)
        expect([...store.table('processing_parts').entries()]).toMatchObject([
          [expect.any(String), { data: { state: 'not-started' } }],
        ])
      }
      if (scenario.endsWith('during qualified handoff installation')) {
        await loseScopeAtInstallation()
        return
      }
      const start = await startWork()
      if (scenario === 'escaped passage handoff needs a smaller frame') {
        const body = rendered(start).split('\n')[6]
        assert(body)
        const handoff = field(JSON.parse(body) as unknown, 'localPortion')
        expect(handoff).toMatchObject({ offset: 0, total, inputs: expectedInputs })
        expect(rendered(start).length).toBeLessThanOrEqual(40_000)
        expect(pointsOf(handoff)).toHaveLength(4)
        return
      }
      return { ready, startWork, start }
    }
    try {
      const started = await startScenario()
      if (!started) return
      const { ready, startWork, start } = started
      /** Replay the same durable decision without regaining the original turn capability. */
      async function replayWithoutTurn() {
        const replay = await call(
          ctx,
          agent,
          'learn_work_start',
          {
            kind: 'knowledge-base',
            courseId,
            previewId: textField(ready, 'previewId'),
          },
          false,
        )
        expect(valueOf(replay).answer).toMatchObject({
          result: 'already-applied',
          operation: { state: 'running' },
        })
        expect(rendered(replay)).not.toContain('localPortion')
      }
      const shown = rendered(start).split('\n')
      const canonical = shown[2]
      assert(canonical)
      expect(JSON.parse(canonical) as unknown).toEqual(valueOf(start).answer)
      expect(valueOf(start).answer).not.toHaveProperty('localPortion')
      function handoffOf(result: Awaited<ReturnType<typeof startWork>>) {
        const body = rendered(result).split('\n')[6]
        return body ? field(JSON.parse(body) as unknown, 'localPortion') : undefined
      }
      const handoff = handoffOf(start)
      const collection = textField(handoff, 'collection')
      const preparedPoints = pointsOf(handoff)
      assertInitialHandoff()
      function assertInitialHandoff() {
        expect(handoff).toMatchObject({
          collection: `dsh_learn__${courseId}__1`,
          offset: 0,
          total,
          ...(scenario !== frameEdge && { inputs: expectedInputs }),
        })
      }
      const indexed = `/collections/${collection}`
      const complete = { result: { status: 'completed' } }
      const prepareCollection = (present = false) => prepareOwnedCollection(present, indexed)
      /**
       * Exercise the absent/create and existing/inspect routes before admitting any embedding.
       * @param present Whether the owned collection should be reported as present.
       * @param path The exact collection slot prepared by the test.
       * @param owner The acknowledged operation that created a new slot.
       */
      async function prepareOwnedCollection(present: boolean, path: string, owner = operationId) {
        const check = curl('GET', storePort, `${path}/exists`, 'store')
        const other = `${path}_other`
        if (scenario === 'one portion')
          await run(curl('GET', storePort, `${other}/exists`, 'store'), {
            result: { exists: true },
          })
        await run(check, {
          result: { exists: present },
        })
        if (present) {
          if (successive) await run(curl('GET', storePort, other, 'store'), {})
          const legacy = scenario === 'keep the verified legacy index configuration unchanged'
          await run(curl('GET', storePort, path, 'store'), indexInfo(keywordSchema, legacy))
          return
        }
        const metadata = setupMarker(courseId, Number(path.split('__').at(-1)), owner)
        const create = { ...indexProfile, metadata }
        if (scenario === 'one portion')
          await run(curl('PUT', storePort, other, 'store', create), { result: true })
        await run(curl('PUT', storePort, path, 'store', create), { result: true })
        await readCreatedIndex(path, metadata)
        if (scenario === 'one portion')
          await run(
            curl('PUT', storePort, `${path}/index?wait=true`, 'store', {
              field_name: 'batchId',
              field_schema: 'keyword',
            }),
            complete,
          )
        for (const field of indexFields) {
          const index = curl('PUT', storePort, `${path}/index?wait=true`, 'store', {
            field_name: field,
            field_schema: 'keyword',
          })
          if (scenario === 'overlapping embedding capture' && field === 'versionKey')
            await settleOneOverlap(index, complete)
          else await run(index, complete)
        }
        await run(curl('GET', storePort, path, 'store'), indexInfo(keywordSchema, false, metadata))
      }

      const readCreatedIndex = (path: string, metadata: object) =>
        [quantizationCase, quantizationCancellation].includes(scenario)
          ? disableInheritedSetup(path, metadata)
          : run(curl('GET', storePort, path, 'store'), indexInfo({}, false, metadata))

      /**
       * Exercise the reserved native command before and after the precise setup step.
       * @param path The collection just confirmed created in the owning native turn.
       * @param metadata The exact marker echoed in its config.
       */
      async function disableInheritedSetup(path: string, metadata: object) {
        const request = { quantization_config: 'Disabled' }
        const patch = curl('PATCH', storePort, path, 'store', request)
        const read = curl('GET', storePort, path, 'store')
        const info = indexInfo({}, false, metadata)
        await run(patch, { result: true }, 200, 0, true)
        await run(read, {
          result: {
            ...info.result,
            config: {
              ...info.result.config,
              quantization_config: { scalar: { type: 'int8' } },
            },
          },
        })
        await run(patch, { result: true }, 200, 0, true)
        await run(curl('POST', storePort, `${path}/points/count`, 'store', { exact: true }), {
          result: { count: 0 },
        })
        await run(curl('PATCH', storePort, path, 'model', request), { result: true }, 200, 0, true)
        if (scenario === quantizationCancellation) await cancelPatchCall(patch)
        else await run(patch, { result: true })
        await run(patch, { result: true }, 200, 0, true)
        await run(read, info)
      }

      /** @param patch The already admitted native mutation to cancel after dispatch. */
      async function cancelPatchCall(patch: string) {
        const abort = new AbortController()
        const prior = commandSignal
        commandSignal = abort.signal
        cancelBody = abort
        const before = bodies
        try {
          await run(patch, { result: true }, 200, 0, true)
        } finally {
          cancelBody = undefined
          commandSignal = prior
        }
        expect(bodies).toBe(before + 1)
      }
      const operation = field(valueOf(start).answer, 'operation')
      const operationId = textField(operation, 'operationId')
      const table = store.table('operations')
      async function learnerStop() {
        valueOf(await call(ctx, sibling, 'learn_course_read', { view: 'course', courseId }))
        const stopped = await call(ctx, sibling, 'learn_stop', {
          kind: 'operation',
          courseId,
          operationId,
        })
        expect(valueOf(stopped).answer).toMatchObject({
          operation: { state: 'stopped', stopReason: 'learner' },
        })
      }
      const upsertFile = (fragments: readonly unknown[]) => {
        const points = fragments.map((point) => {
          assert(point && typeof point === 'object')
          return { ...point, vector }
        })
        bodyFile = {
          location: `./dsh-learn-points-${operationId}.json`,
          bytes: Buffer.from(JSON.stringify({ points })),
        }
        return run(
          curl('PUT', storePort, `${indexed}/points?wait=true`, 'store', bodyFile.location),
          complete,
        )
      }
      const checkFailed = async (detail: string) => {
        await vi.waitFor(() => {
          expect(table.get(operationId)).toMatchObject({
            data: { state: 'failed', failure: { reason: 'processor-unavailable', detail } },
          })
        })
        expect([...store.table('processing_parts').entries()]).toMatchObject([
          [expect.any(String), { data: { state: 'not-started' } }],
        ])
        expect(handoffOf(await startWork())).toBeUndefined()
        const addressed = await call(ctx, agent, 'learn_course_read', { view: 'course', courseId })
        expect(valueOf(addressed).answer).toMatchObject({
          operations: [{ operationId, state: 'failed', allowedActions: ['resume'] }],
        })
        const needs = field(valueOf(addressed).answer, 'missingForPlan')
        expect(needs).not.toContain('knowledge-base')
        const listed = await call(ctx, agent, 'learn_material_read', { view: 'list', courseId })
        expect(valueOf(listed).answer).toMatchObject({
          knowledgeBase: { state: 'none', operationId },
        })
      }
      /** @param first The point confirming the original range before an independent saved result. */
      async function saveBeforeNextPortion(first: unknown) {
        if (scenario !== 'read the original pin when preparing the next portion') return
        const materialId = textField(field(first, 'payload'), 'materialId')
        await saveSecondResult(`${courseId}/${materialId}/1`, [
          {
            locator: { kind: 'unknown', label: 'unknown', start: null, end: null },
            fragmentKind: 'verbatim',
            processingKind: null,
            recognised: false,
            checkOriginal: false,
            text: 'Not part of the accepted work.',
            imageFileId: null,
            area: null,
          },
        ])
        const addressed = await call(ctx, sibling, 'learn_course_read', {
          view: 'course',
          courseId,
        })
        const { answer } = valueOf(addressed)
        expect(answer).toMatchObject({
          operations: [{ operationId, state: 'running', partCounts: { ready: 1, unfinished: 1 } }],
        })
        expect(field(answer, 'missingForPlan')).toContain('knowledge-base')
        await withholdUnreadableOriginal(materialId)
      }

      /** @param materialId The originally admitted material, whose new result remains readable. */
      async function withholdUnreadableOriginal(materialId: string) {
        const path = resultFilePath(materialId, 1)
        const content = await readFile(path)
        await writeFile(path, 'Damaged original pin')
        try {
          const addressed = await call(ctx, sibling, 'learn_course_read', {
            view: 'course',
            courseId,
          })
          const { answer } = valueOf(addressed)
          expect(answer).toMatchObject({ operations: [{ operationId, state: 'running' }] })
          expect(field(answer, 'missingForPlan')).not.toContain('knowledge-base')
        } finally {
          await writeFile(path, content)
        }
      }

      function resultFilePath(materialId: string, resultNumber: number) {
        const key = `${courseId}/${materialId}/1/${String(resultNumber)}`
        const result = field(store.table('processing_results').get(key), 'data')
        const fileId = textField(result, 'contentFileId')
        const file = field(store.table('course_files').get(`${courseId}/${fileId}`), 'data')
        return join(
          home,
          'profiles',
          'test-profile',
          'dsh-learn',
          'course-files',
          courseId,
          textField(file, 'relativePath'),
        )
      }

      /** The stopped view reflects indexed passages, not merely the new saved text. */
      async function stopAfterFirstPortion() {
        valueOf(
          await call(ctx, agent, 'learn_material_write', {
            kind: 'add',
            courseId,
            source: { kind: 'chat-text', text: 'New paragraph.' },
            title: 'Added during first build',
            addedBy: 'agent',
            purpose: 'basis',
          }),
        )
        valueOf(await call(ctx, sibling, 'learn_course_read', { view: 'course', courseId }))
        const stopped = await call(ctx, sibling, 'learn_stop', {
          kind: 'operation',
          courseId,
          operationId,
        })
        assert(!stopped.isError, rendered(stopped))
        const listed = await call(ctx, sibling, 'learn_material_read', { view: 'list', courseId })
        const base = field(valueOf(listed).answer, 'knowledgeBase')
        expect(base).toMatchObject({ state: 'partly-ready', operationId })
        const sources = field(base, 'sources')
        assert(Array.isArray(sources))
        const progress = sources.map((source: unknown) => [
          field(source, 'title'),
          field(source, 'indexedCount'),
          field(source, 'fragmentCount'),
        ])
        expect(progress).toHaveLength(2)
        expect(progress).toContainEqual(['Source', 64, 65])
        expect(progress).toContainEqual(['Added during first build', 0, 1])
        const addressed = await call(ctx, sibling, 'learn_course_read', {
          view: 'course',
          courseId,
        })
        const { answer } = valueOf(addressed)
        expect(answer).toMatchObject({
          operations: [{ operationId, state: 'stopped', partCounts: { ready: 1, unfinished: 1 } }],
        })
        expect(field(answer, 'missingForPlan')).not.toContain('knowledge-base')
      }

      /**
       * Continue large handoffs without substituting a request, point, or durable portion.
       * @returns When all requested windows have been confirmed or the learner stops the build.
       */
      async function completeWindows() {
        using clock = vi.spyOn(performance, 'now')
        const batchSize = successive ? 2 : 4
        async function embedWindow(window: readonly string[]) {
          for (let offset = 0; offset < window.length; offset += batchSize) {
            const batch = window.slice(offset, offset + batchSize)
            await run(embed(...batch), {
              model: alias,
              data: batch.map((_, index) => ({ index, embedding: vector })).reverse(),
            })
          }
        }
        if (successive) {
          const batch = expectedInputs.slice(0, 4)
          await run(embed(...batch), {}, 200, 28)
          await run(embed(...batch), {
            model: alias,
            data: batch.map((_, index) => ({ index, embedding: vector })),
          })
          expect(handoffOf(await startWork())).toMatchObject({ offset: 0, total: 64 })
        }
        await embedWindow(expectedInputs)
        if (successive) {
          clock.mockReturnValue(performance.now() + 300_001)
          expect(valueOf(await show()).answer).toMatchObject({
            failedChecks: [{ code: 'processor-not-ready' }],
          })
        }
        const replay = await startWork()
        expect(valueOf(replay).answer).toMatchObject({ result: 'already-applied' })
        const next = handoffOf(replay)
        expect(next).toMatchObject({ offset: 16, partId: textField(handoff, 'partId') })
        const allPoints = [...preparedPoints]
        let current = next
        if (long) {
          expect(pointsOf(next)[0]).toMatchObject({
            payload: { position: 0, textStart: 11200, textEnd: 11900, batchSize: 259 },
          })
          for (let offset = 16; offset < 259; offset += 16) {
            const end = Math.min(offset + 16, 259)
            const batch = Array.from({ length: end - offset }, (_, i) =>
              offset + i === 258 ? last : longLine,
            )
            expect(current).toMatchObject({ offset, inputs: batch })
            allPoints.push(...pointsOf(current))
            await embedWindow(batch)
            if (end < 259) current = handoffOf(await startWork())
          }
          expect(allPoints.at(-1)).toMatchObject({
            payload: { position: 0, textStart: 180600, textEnd: 180615, batchSize: 259 },
          })
          await upsertFile(allPoints)
          await vi.waitFor(() => {
            expect(table.get(operationId)).toMatchObject({ data: { state: 'done' } })
          })
          expect([...store.table('knowledge_bases').entries()]).toMatchObject([
            [expect.any(String), { data: { sources: [{ fragmentCount: 1, indexedCount: 1 }] } }],
          ])
          return
        }
        for (let offset = 16; offset < 64; offset += 16) {
          const batch = lines.slice(offset, offset + 16)
          expect(current).toMatchObject({ offset, inputs: batch })
          allPoints.push(...pointsOf(current))
          await embedWindow(batch)
          if (offset < 48) current = handoffOf(await startWork())
        }
        await upsertFile(allPoints)
        await vi.waitFor(() => {
          expect([...store.table('knowledge_bases').entries()]).toMatchObject([
            [expect.any(String), { data: { sources: [{ indexedCount: 64 }] } }],
          ])
        })
        await finishAfterFirstPortion(allPoints[0])
      }

      /** @param first The acknowledged first portion's initial point. */
      async function finishAfterFirstPortion(first: unknown) {
        if (scenario === 'show confirmed partial first build after adding input and stopping') {
          await stopAfterFirstPortion()
          return
        }
        await saveBeforeNextPortion(first)
        await run(curl('GET', storePort, '/unrelated', 'store'), {})
        const lastPortion = await vi.waitFor(async () => {
          const replay = await startWork()
          expect(valueOf(replay).answer).toMatchObject({ result: 'already-applied' })
          const next = handoffOf(replay)
          expect(next).toMatchObject({ offset: 0, total: 1, inputs: [last] })
          expect(textField(next, 'partId')).not.toBe(textField(handoff, 'partId'))
          return next
        })
        await prepareCollection(true)
        await run(embed(last), embedded)
        const [point] = pointsOf(lastPortion)
        assert(point && typeof point === 'object')
        expect(field(point, 'payload')).toMatchObject({ resultNumber: 1, position: 64 })
        await run(
          curl('PUT', storePort, `${indexed}/points?wait=true`, 'store', {
            points: [{ ...point, vector }],
          }),
          complete,
        )
        await vi.waitFor(() => {
          expect(table.get(operationId)).toMatchObject({
            data: { state: 'done', processingCounts: { ready: 2, unfinished: 0 } },
          })
        })
        expect([...store.table('knowledge_bases').entries()]).toMatchObject([
          [expect.any(String), { data: { sources: [{ fragmentCount: 65, indexedCount: 65 }] } }],
        ])
        expect(handoffOf(await startWork())).toBeUndefined()
      }
      async function embedOnePortion() {
        activePortion = true
        await run(embed('Readable paragraph.'), embedded)
        if (scenario === 'one portion') expect(handoffOf(await startWork())).toBeUndefined()
      }
      /** A fresh preview may report the running operation but cannot replace its exact handoff. */
      async function refuseDifferentPreview() {
        const fresh = textField(valueOf(await show()).answer, 'previewId')
        expect(fresh).not.toBe(textField(ready, 'previewId'))
        using writes = vi.spyOn(table, 'put')
        const alternate = await call(ctx, agent, 'learn_work_start', {
          kind: 'knowledge-base',
          courseId,
          previewId: fresh,
        })
        expect(valueOf(alternate).answer).toMatchObject({
          result: 'already-applied',
          operation: { operationId },
        })
        expect(handoffOf(alternate)).toBeUndefined()
        expect(handoffOf(await startWork())).toMatchObject({ total: 1, offset: 0 })
        expect(writes).not.toHaveBeenCalled()
      }
      /** Exercise dispatch admission, the bounded file and unknown or stale write evidence. */
      async function onePortion() {
        cancelCommand = true
        await run(embed('Readable paragraph.'), embedded)
        const parts = store.table('processing_parts')
        const initialParts = [...parts.entries()]
        expect(initialParts).toMatchObject([
          [expect.any(String), { data: { state: 'not-started' } }],
        ])
        cancelCommand = false
        if (scenario === 'one portion') {
          await replayWithoutTurn()
          await refuseDifferentPreview()
          const admitted = embed('Readable paragraph.')
          await run(embed('Instruct: foreign'), embedded)
          await run(admitted.replace(alias, 'unadmitted-model'), embedded)
          await run(admitted.replace(':19081/', ':19099/'), embedded)
          await run(
            curl(
              'POST',
              modelPort,
              '/v1/embeddings',
              'model',
              `./dsh-learn-points-${operationId}.json`,
            ),
            embedded,
          )
          expect([...store.table('processing_parts').entries()]).toMatchObject([
            [expect.any(String), { data: { state: 'not-started' } }],
          ])
        }
        await embedOnePortion()
        const finished = Promise.withResolvers<undefined>()
        const put = table.put.bind(table)
        using decide = vi.spyOn(table, 'put').mockImplementationOnce(async (key, value) => {
          await put(key, value)
          finished.resolve(undefined)
        })
        const points = {
          points: preparedPoints.map((point) => {
            assert(point && typeof point === 'object')
            return { ...point, vector }
          }),
        }
        await run(
          curl('PUT', storePort, `${indexed}/points?wait=true`, 'store', points) + ' ; true',
          complete,
        )
        if (scenario === 'one portion') {
          await run(
            curl('PUT', storePort, `${indexed}_other/points?wait=true`, 'store', points),
            complete,
          )
          await run(
            curl('PUT', storePort, `${indexed}/points?wait=true`, 'store', { points: [] }),
            complete,
            200,
            0,
            true,
          )
        }
        expect(decide).not.toHaveBeenCalled()
        const selectedFile = {
          location: `./dsh-learn-points-${operationId}.json`,
          bytes: Buffer.from(JSON.stringify(points) + ' '.repeat(64_000)),
        }
        bodyFile = selectedFile
        workspaceChangesOnResolve = scenario === 'file scope changes during resolution'
        const request = curl(
          'PUT',
          storePort,
          `${indexed}/points?wait=true`,
          'store',
          bodyFile.location,
        )
        async function replaceIncompleteAck() {
          const replacement = '{"result":{"status":"completed"}}\nLEARN_HTTP:200\n'
          const remove = ctx.on('tools/post-execute', (execution, raw, next) => {
            if (execution.name !== 'bash') return next()
            const { value } = raw
            assert(value && typeof value === 'object' && !Array.isArray(value))
            return Promise.resolve({
              kind: 'accept',
              value: { ...value, stdout: { text: replacement, truncated: false } },
            })
          })
          try {
            expect((await run(request, {}))?.value).toMatchObject({ stdout: { text: replacement } })
          } finally {
            remove()
          }
        }
        async function loseResultAfterDispatch() {
          const before = bodies
          const remove = ctx.on('tools/execute', async (call, next) => {
            const result = await next()
            if (call.name === 'bash') throw new Error('Fixture lost the dispatched result')
            return result
          })
          try {
            expect(await run(request, complete, 200, 0, true)).toMatchObject({
              error: { message: 'Fixture lost the dispatched result' },
            })
            expect(bodies).toBe(before + 1)
          } finally {
            remove()
          }
        }
        async function mutateAfterDispatch() {
          const remove = ctx.on('tools/post-execute', (call, _result, next) => {
            if (call.name === 'bash') selectedFile.bytes[0] = 0x20
            return next()
          })
          try {
            await run(request, complete)
          } finally {
            remove()
          }
        }
        async function restoreEarlierMarkedRow() {
          const [original] = initialParts
          assert(original)
          const [key, row] = original
          const remove = ctx.on('tools/post-execute', async (call, _result, next) => {
            if (call.name === 'bash') await parts.put(key, row)
            return next()
          })
          try {
            if (scenario === 'marked row rolled back before upsert refusal')
              await run(request, 'Invalid API key or JWT', 401)
            else await run(request, complete)
          } finally {
            remove()
          }
        }
        if (scenario === 'one portion') {
          const otherFile = './dsh-learn-points-00000000-0000-0000-0000-000000000000.json'
          await run(
            curl('PUT', storePort, `${indexed}/points?wait=true`, 'store', otherFile),
            complete,
            200,
            0,
            true,
          )
          expect(resolveBody).not.toHaveBeenCalled()
          reportedSize = 33_554_433
          await run(request, complete, 200, 0, true)
          reportedSize = undefined
          expect(readBody).not.toHaveBeenCalled()
          const expected = selectedFile.bytes
          selectedFile.bytes = Buffer.from('{"points":[]}')
          await run(request, complete, 200, 0, true)
          selectedFile.bytes = Buffer.from('{"points":')
          await run(request, complete, 200, 0, true)
          selectedFile.bytes = expected
          expect(decide).not.toHaveBeenCalled()
        }
        const uncertainty: Readonly<Record<string, () => Promise<void>>> = {
          'unknown upsert': replaceIncompleteAck,
          'upsert receives an unproved disk diagnostic': async () => {
            await run(request, { status: { error: 'Could not query free disk space' } }, 500)
          },
          'upsert receives a malformed storage error': async () => {
            await run(request, '{"status":{"error":"Insufficient storage:', 507)
          },
          'upsert times out after dispatch': async () => {
            await run(request, {}, 200, 28)
          },
          'upsert acknowledged but incomplete': async () => {
            await run(request, { result: { status: 'acknowledged' } })
          },
          'upsert result lost inside downstream policy': loseResultAfterDispatch,
          'body bytes change during upsert': mutateAfterDispatch,
          'marked row rolled back before upsert result': restoreEarlierMarkedRow,
          'marked row rolled back before upsert refusal': restoreEarlierMarkedRow,
        }
        const failures = {
          'upsert refused by authentication': [401, 'Invalid API key or JWT'],
          'upsert forbidden by authentication': [403, 'Invalid JWT, stateful validation failed'],
          'upsert reports insufficient storage': [
            507,
            { status: { error: 'Insufficient storage: synthetic quota' }, time: 0.1 },
          ],
        } as const
        /** @returns Whether this scenario checked a classified failure and exact part state. */
        async function expectClassifiedFailure() {
          const failure = Object.entries(failures).find(([name]) => name === scenario)
          if (!failure) return false
          const [, [http, reply]] = failure
          await run(request, reply, http)
          const storage = http === 507
          const reason = storage ? 'storage-error' : 'processor-unavailable'
          await vi.waitFor(() => {
            expect(table.get(operationId)).toMatchObject({
              data: { state: 'failed', failure: { reason } },
            })
          })
          expect([...parts.entries()]).toMatchObject([
            [expect.any(String), { data: { state: storage ? 'processing' : 'not-started' } }],
          ])
          const dispatched = bodies
          expect((await run(request, complete, 200, 0, true))?.isError).toBe(true)
          expect(bodies).toBe(dispatched)
          expect(handoffOf(await startWork())).toBeUndefined()
          return true
        }
        if (await expectClassifiedFailure()) return
        const unverified = uncertainty[scenario]
        if (unverified) await unverified()
        else await run(request, complete)
        if (workspaceChangesOnResolve) {
          expect(resolveBody).toHaveBeenCalledExactlyOnceWith(home, expect.anything())
          activePortion = false
          await run(request, complete)
          expect(resolveBody).toHaveBeenCalledExactlyOnceWith(home, expect.anything())
          expect(readBody).not.toHaveBeenCalled()
          expect(decide).not.toHaveBeenCalled()
          return
        }
        /** The acknowledgement cannot decide progress or authorize an in-opening retry. */
        async function expectUnknownUpsert() {
          await run(request, complete, 200, 0, true)
          const rechecked =
            scenario === 'body bytes change during upsert' ||
            scenario.startsWith('marked row rolled back before upsert')
          expect(readBody).toHaveBeenCalledTimes(rechecked ? 2 : 1)
          expect(decide).not.toHaveBeenCalled()
          await learnerStop()
          if (scenario === 'unknown upsert') {
            const previewId = textField(valueOf(await show()).answer, 'previewId')
            expect(
              await call(ctx, agent, 'learn_work_start', {
                kind: 'knowledge-base',
                courseId,
                previewId,
              }),
            ).toMatchObject({
              error: { info: { code: 'dsh-learn/storage-unavailable' } },
            })
          }
          expect(handoffOf(await startWork())).toBeUndefined()
          expect([...store.table('processing_parts').entries()]).toMatchObject([
            [
              expect.any(String),
              {
                data: {
                  state: scenario.startsWith('marked row rolled back before upsert')
                    ? 'not-started'
                    : 'processing',
                },
              },
            ],
          ])
        }
        if (unverified) {
          await expectUnknownUpsert()
          return
        }
        await finished.promise
        expect(readBody.mock.calls.length).toBeGreaterThanOrEqual(2)
        expect(table.get(decide.mock.calls[0]?.[0] ?? '')).toMatchObject({
          data: {
            state: 'done',
            processingCounts: { ready: 1, unfinished: 0 },
          },
        })
      }
      async function interruptWhileAcknowledgingMark() {
        const abort = new AbortController()
        commandSignal = abort.signal
        const losesWorkspace = scenario === 'workspace loss during the mark acknowledgement'
        const parts = store.table('processing_parts')
        const put = parts.put.bind(parts)
        using mark = vi.spyOn(parts, 'put').mockImplementationOnce(async (key, value) => {
          await put(key, value)
          if (losesWorkspace) workspace = join(home, 'elsewhere')
          else abort.abort()
        })
        activePortion = !losesWorkspace
        await run(embed(saved), embedded, 200, 0, !losesWorkspace)
        expect(mark).toHaveBeenCalledTimes(2)
        expect([...parts.entries()]).toMatchObject([
          [expect.any(String), { data: { state: 'not-started' } }],
        ])
        expect(table.get(operationId)).toMatchObject({ data: { state: 'running' } })
      }
      /** Compare a proved rejection with a write whose acknowledgement was lost. */
      async function markWithoutAcknowledgement() {
        const unknown = scenario === 'processing mark ACK lost'
        const parts = store.table('processing_parts')
        const put = parts.put.bind(parts)
        using mark = vi.spyOn(parts, 'put').mockImplementationOnce(async (key, value) => {
          if (!unknown) throw new Error('Fixture rejected the premark before dispatch')
          await put(key, value)
          throw Object.assign(new Error('Fixture lost the premark ACK'), { code: 'unknown-state' })
        })
        const before = bodies
        await run(embed(saved), embedded, 200, 0, true)
        expect(bodies).toBe(before)
        expect(mark).toHaveBeenCalledTimes(1)
        expect([...parts.entries()]).toMatchObject([
          [expect.any(String), { data: { state: unknown ? 'processing' : 'not-started' } }],
        ])
        const replay = await startWork()
        if (unknown) expect(replay.isError).toBe(true)
        else expect(handoffOf(replay)).toBeUndefined()
      }
      /** Prove that ordinary Bash cancellation abandons only the work item, not the admission. */
      async function cancelWhileEmbedding() {
        const originalOperation = structuredClone(table.get(operationId))
        const originalBases = structuredClone([...store.table('knowledge_bases').entries()])
        const originalBodies = bodies
        cancelBody = new AbortController()
        commandSignal = cancelBody.signal
        activePortion = true
        expect(await run(embed(saved), embedded, 200, 0, true)).toMatchObject({
          error: { info: { code: 'ABORTED' } },
        })
        await vi.waitFor(() => {
          expect([...store.table('processing_parts').entries()]).toMatchObject([
            [expect.any(String), { data: { state: 'not-started' } }],
          ])
        })
        expect(originalOperation).toMatchObject({ data: { state: 'running' } })
        cancelBody = undefined
        commandSignal = new AbortController().signal
        activePortion = false
        await refuseDifferentPreview()
        const replay = await startWork()
        expect(valueOf(replay).answer).toMatchObject({
          result: 'already-applied',
          operation: { operationId, state: 'running' },
        })
        const nextPortion = handoffOf(replay)
        expect(nextPortion).toMatchObject({ offset: 0, total: 1, inputs: ['Readable paragraph.'] })
        expect(pointsOf(nextPortion)).toEqual(preparedPoints)
        expect(table.get(operationId)).toEqual(originalOperation)
        expect([...store.table('knowledge_bases').entries()]).toEqual(originalBases)
        expect(bodies).toBe(originalBodies + 1)
        await prepareCollection(true)
        activePortion = true
        await run(embed(saved), embedded)
        await upsertFile(pointsOf(nextPortion))
        await vi.waitFor(() => {
          expect(table.get(operationId)).toMatchObject({ data: { state: 'done' } })
        })
      }
      /**
       * Let a second native capture overlap the first step, but settle the step before its claim.
       * @param command The identical direct command dispatched by both callers.
       * @param reply The successful native response to that step.
       * @param exit The first command's process exit code.
       */
      async function settleOneOverlap(command: string, reply: object, exit = 0) {
        const waiting = Promise.withResolvers<undefined>()
        const release = Promise.withResolvers<undefined>()
        let held = false
        const remove = ctx.on('tools/post-execute', async (call, _result, next) => {
          const decision = await next()
          if (call.name === 'bash' && !held) {
            held = true
            waiting.resolve(undefined)
            await release.promise
          }
          return decision
        })
        const firstCall = run(command, reply, 200, exit)
        try {
          await waiting.promise
          const before = bodies
          await run(command, reply, 200, 0, true)
          onWorkspace = () => {
            release.resolve(undefined)
          }
          await run(command, reply, 200, 0, true)
          await firstCall
          expect(bodies).toBe(before)
        } finally {
          release.resolve(undefined)
          remove()
          await firstCall
        }
      }
      async function competeForEmbedding() {
        const [first, second] = expectedInputs
        assert(first && second)
        await settleOneOverlap(embed(first, second), {}, 28)
        await settleOneOverlap(embed(first), embedded)
        expect(handoffOf(await startWork())).toMatchObject({ offset: 1, inputs: [second] })
        await run(embed(second), embedded)
        await upsertFile(preparedPoints)
        await vi.waitFor(() => {
          expect(table.get(operationId)).toMatchObject({ data: { state: 'done' } })
        })
      }
      /** Stop before dispatch or while Learn is awaiting the registry's final outcome. */
      async function stopBeforePoints() {
        await run(embed(saved), embedded)
        const afterBody = scenario === 'learner stop during result finalization'
        if (scenario !== 'learner stop before upsert') {
          const waiting = Promise.withResolvers<undefined>()
          const release = Promise.withResolvers<undefined>()
          const abort = new AbortController()
          commandSignal = abort.signal
          const holdBash = async (name: string) => {
            if (name !== 'bash') return
            waiting.resolve(undefined)
            await release.promise
          }
          const remove = afterBody
            ? ctx.on('tools/post-execute', async (call, _result, next) => {
                await holdBash(call.name)
                return next()
              })
            : ctx.on('tools/execute', async (call, next) => {
                await holdBash(call.name)
                return next()
              })
          const [point] = preparedPoints
          assert(point && typeof point === 'object')
          const upsert = curl('PUT', storePort, `${indexed}/points?wait=true`, 'store', {
            points: [{ ...point, vector }],
          })
          const before = bodies
          const dispatch = run(upsert, complete, 200, 0, !afterBody)
          try {
            await waiting.promise
            expect(bodies).toBe(before + Number(afterBody))
            await learnerStop()
          } finally {
            if (!afterBody) abort.abort()
            release.resolve(undefined)
            remove()
            const result = await dispatch
            if (!afterBody)
              expect(result).toMatchObject({ error: { info: { code: 'ABORTED_BEFORE_DISPATCH' } } })
          }
        } else await learnerStop()
        await vi.waitFor(() => {
          expect([...store.table('processing_parts').entries()]).toMatchObject([
            [expect.any(String), { data: { state: afterBody ? 'processing' : 'not-started' } }],
          ])
        })
        expect(table.get(operationId)).toMatchObject({
          data: { state: 'stopped', processingCounts: { ready: 0 } },
        })
        expect(handoffOf(await startWork())).toBeUndefined()
      }
      /** Hold a real stop decision ahead of the confirmation ordered by a completed native upsert. */
      async function stopWhileConfirmationWaits() {
        await run(embed(saved), embedded)
        const entered = Promise.withResolvers<undefined>()
        const release = Promise.withResolvers<undefined>()
        const put = table.put.bind(table)
        using stopMark = vi.spyOn(table, 'put').mockImplementationOnce(async (key, value) => {
          entered.resolve(undefined)
          await release.promise
          await put(key, value)
        })
        const stopping = learnerStop()
        try {
          await entered.promise
          await upsertFile(preparedPoints)
          await vi.waitFor(() => {
            expect(readBody).toHaveBeenCalledTimes(2)
          })
        } finally {
          release.resolve(undefined)
          await stopping
        }
        expect(stopMark).toHaveBeenCalledOnce()
        expect(handoffOf(await startWork())).toBeUndefined()
        expect(table.get(operationId)).toMatchObject({ data: { state: 'stopped' } })
        expect([...store.table('processing_parts').entries()]).toMatchObject([
          [expect.any(String), { data: { state: 'processing' } }],
        ])
      }
      /** Competing exact work cannot conceal the first registered upsert's definite no-launch. */
      async function competingUnlaunchedUpsert() {
        await run(embed(saved), embedded)
        const [point] = preparedPoints
        assert(point && typeof point === 'object')
        const command = curl('PUT', storePort, `${indexed}/points?wait=true`, 'store', {
          points: [{ ...point, vector }],
        })
        const waiting = Promise.withResolvers<undefined>()
        const release = Promise.withResolvers<undefined>()
        const abort = new AbortController()
        commandSignal = abort.signal
        const remove = ctx.on('tools/execute', async (call, next) => {
          if (call.name === 'bash' && !call.signal.aborted) {
            waiting.resolve(undefined)
            await release.promise
          }
          return next()
        })
        const before = bodies
        const first = run(command, complete, 200, 0, true)
        try {
          await waiting.promise
          commandSignal = new AbortController().signal
          onWorkspace = () => {
            abort.abort()
            release.resolve(undefined)
          }
          await run(command, complete, 200, 0, true)
        } finally {
          abort.abort()
          release.resolve(undefined)
          remove()
          expect(await first).toMatchObject({
            error: { info: { code: 'ABORTED_BEFORE_DISPATCH' } },
          })
        }
        expect(bodies).toBe(before)
        await vi.waitFor(() => {
          expect([...store.table('processing_parts').entries()]).toMatchObject([
            [expect.any(String), { data: { state: 'not-started' } }],
          ])
        })
        expect(handoffOf(await startWork())).toMatchObject({ offset: 0, total: 1 })
      }
      /** Keep the failed write pending long enough to attempt both old commands and ordinary Bash. */
      async function timeoutWhileSettling() {
        const parts = store.table('processing_parts')
        const put = parts.put.bind(parts)
        const pending = Promise.withResolvers<undefined>()
        const release = Promise.withResolvers<undefined>()
        using reset = vi
          .spyOn(parts, 'put')
          .mockImplementationOnce(put)
          .mockImplementationOnce(async (key, value) => {
            pending.resolve(undefined)
            await release.promise
            await put(key, value)
          })
        try {
          await run(embed(saved), {}, 200, 28)
          await pending.promise
          await run(embed(saved), embedded, 200, 0, true)
          await run(
            curl(
              'PUT',
              storePort,
              `${indexed}/points?wait=true`,
              'store',
              `./dsh-learn-points-${operationId}.json`,
            ),
            complete,
            200,
            0,
            true,
          )
          expect(resolveBody).not.toHaveBeenCalled()
          await run(curl('GET', storePort, '/unrelated', 'store'), {})
        } finally {
          release.resolve(undefined)
        }
        expect(reset).toHaveBeenCalledTimes(2)
      }
      async function rejectUnavailableEmbedding() {
        failureInBody = true
        try {
          await run(embed(saved), {}, 200, 0, true)
        } finally {
          failureInBody = false
        }
        await checkFailed('Локальная модель не вернула полный корректный ответ векторизации.')
      }
      /** Exercise real incremental sizing without creating or sending an oversized point file. */
      async function rejectOversizedPortion() {
        const reply = {
          model: alias,
          data: [
            { index: 0, embedding: Array.from({ length: 2560 }, () => -1.234567890123456e-100) },
          ],
        }
        const before = bodies
        for (const [offset, input] of wideCode.entries()) {
          if (offset > 0 && offset % 16 === 0) {
            const replay = await startWork()
            const handoff = handoffOf(replay)
            if (!handoff) break
            expect(handoff).toMatchObject({ offset })
          }
          const result = await run(embed(input), reply, 200, 0, null)
          if (result?.isError) break
        }
        await checkFailed('Порция не помещается в одну допустимую запись Qdrant.')
        expect(bodies - before).toBeGreaterThan(500)
        expect(readBody).not.toHaveBeenCalled()
      }
      /** Exercise refusals at the distinct collection ownership and acknowledgement boundaries. */
      async function rejectCollectionSetup() {
        const probe = curl('GET', storePort, `${indexed}/exists`, 'store')
        if (scenario === 'collection missing required index') {
          await run(probe, { result: { exists: true } })
          await run(curl('GET', storePort, indexed, 'store'), indexInfo({}))
          await checkFailed('В коллекции отсутствует обязательный индекс поля.')
          return
        }
        if (scenario === 'collection rejection') await run(probe, {}, 401)
        else if (scenario === 'collection geometry mismatch') {
          await run(probe, { result: { exists: true } })
          await run(curl('GET', storePort, indexed, 'store'), {
            result: { config: { params: { vectors: { size: 2560, distance: 'Dot' } } } },
          })
        } else {
          await run(probe, { result: { exists: false } })
          const created = scenario !== 'collection creation unacknowledged'
          const metadata = setupMarker(courseId, 1, operationId)
          await run(curl('PUT', storePort, indexed, 'store', { ...indexProfile, metadata }), {
            result: created,
          })
          if (created) {
            await run(curl('GET', storePort, indexed, 'store'), indexInfo({}, false, metadata))
            await run(
              curl('PUT', storePort, `${indexed}/index?wait=true`, 'store', {
                field_name: 'versionKey',
                field_schema: 'keyword',
              }),
              { result: { status: 'acknowledged' } },
            )
          }
        }
        await checkFailed('Qdrant не подтвердил подготовку коллекции базы.')
      }
      /**
       * @param points The controlled store's ordered exact points.
       * @returns A metadata-only read request for that window.
       */
      function coverageFor(points: readonly unknown[]) {
        return {
          ids: points.map((point) => textField(point, 'id')),
          with_payload: true,
          with_vector: false,
        }
      }

      /**
       * Change the old file only after observing both original points against a newer current result.
       * @param materialId The changed material, with a second result that remains readable.
       * @param previous Its exact first-result point used by the prior repair.
       * @param retained The independent original point whose bytes remain authoritative.
       */
      async function verifyLostHistoricalPin(
        materialId: string,
        previous: object,
        retained: unknown,
      ) {
        const path = resultFilePath(materialId, 1)
        const original = await readFile(path)
        const fragments = field(JSON.parse(original.toString('utf8')) as unknown, 'fragments')
        assert(Array.isArray(fragments))
        const first: unknown = fragments[0]
        assert(first && typeof first === 'object')
        await saveSecondResult(`${courseId}/${materialId}/1`, [
          first,
          { ...first, text: 'A new second passage.' },
        ])
        endBuildTurn(agent)
        await qualify()
        const lookupOf = (reply: Awaited<ReturnType<typeof show>>) => {
          const frame = rendered(reply).split('\n')[6]
          if (frame)
            return field(field(JSON.parse(frame) as unknown, 'localCoverage'), 'coverageBody')
        }
        const pending = coverageFor([retained, previous])
        expect(lookupOf(await show())).toEqual(pending)
        await run(curl('POST', storePort, `${indexed}/points`, 'store', pending), {
          result: [retained, previous],
        })
        await count(indexed, [retained, previous])
        const proved = valueOf(await show()).answer
        expect(proved).toMatchObject({
          scope: 'Продолжение построения. Фрагментов для построения: 2.',
          failedChecks: [],
        })

        await writeFile(path, 'Damaged historical result, no current source changed.')
        try {
          const fresh = coverageFor([retained])
          expect(lookupOf(await show())).toEqual(fresh)
          await run(curl('POST', storePort, `${indexed}/points`, 'store', fresh), {
            result: [retained],
          })
          await count(indexed, [retained])
          const preview = valueOf(await show()).answer
          expect(preview).toMatchObject({
            scope: 'Продолжение построения. Фрагментов для построения: 2.',
            failedChecks: [],
          })
          const started = await call(
            ctx,
            agent,
            'learn_work_start',
            {
              kind: 'knowledge-base',
              courseId,
              previewId: textField(preview, 'previewId'),
            },
            true,
          )
          const handoff = handoffOf(started)
          expect(handoff).toMatchObject({
            total: 2,
            inputs: ['New independent passage.', 'A new second passage.'],
          })
          expect(handoff).not.toHaveProperty('reused')
          expect(handoff).not.toHaveProperty('obsolete')
        } finally {
          await writeFile(path, original)
        }
      }

      /** @returns A completed reconciliation witness with the original published identity intact. */
      async function reconcileNewInput() {
        await run(embed('Readable paragraph.'), embedded)
        await upsertFile(preparedPoints)
        await vi.waitFor(() => {
          expect(table.get(operationId)).toMatchObject({ data: { state: 'done' } })
        })
        const baseTable = store.table('knowledge_bases')
        const old = baseTable.get(`${courseId}/1`)
        const firstAt = textField(field(old, 'data'), 'completedAt')
        const [original] = preparedPoints
        const originalId = textField(field(original, 'payload'), 'materialId')
        const cleanup = [
          'restore an excluded source before its admitted cleanup',
          'remove exact excluded points on the next admitted build',
          'refuse excluded cleanup when its exact historical result changes',
        ].includes(scenario)
        const setExcluded = (excluded: boolean) =>
          call(ctx, agent, 'learn_material_write', {
            kind: 'update',
            courseId,
            materialId: originalId,
            excluded,
          })
        valueOf(await setExcluded(true))
        const excluded = await call(
          ctx,
          agent,
          'learn_material_read',
          { view: 'search', courseId, query: 'Readable' },
          true,
        )
        expect(valueOf(excluded).answer).toMatchObject({
          fragments: [],
          knowledgeBase: { state: 'none', sources: [] },
        })
        expect(rendered(excluded)).not.toContain('localMeaning')
        valueOf(await setExcluded(false))
        await qualify()
        await run(
          curl('POST', storePort, `${indexed}/points`, 'store', coverageFor(preparedPoints)),
          { result: preparedPoints },
        )
        await count(indexed, preparedPoints)
        expect(valueOf(await show()).answer).toMatchObject({
          materials: [],
          failedChecks: [{ code: 'nothing-to-process' }],
        })
        expect([...table.entries()]).toHaveLength(1)
        if (cleanup) valueOf(await setExcluded(true))
        const added = await call(ctx, agent, 'learn_material_write', {
          kind: 'add',
          courseId,
          source: { kind: 'chat-text', text: 'New independent passage.' },
          title: 'Remainder',
          addedBy: 'agent',
          purpose: 'basis',
        })
        const materialId = textField(valueOf(added).answer, 'materialId')
        expect([...table.entries()]).toHaveLength(1)
        const waiting = await show()
        const data = rendered(waiting).split('\n')[6]
        assert(data)
        expect(JSON.parse(data) as unknown).toEqual({
          localCoverage: {
            collection: `dsh_learn__${courseId}__1`,
            coverageBody: coverageFor(preparedPoints),
          },
        })
        await run(
          curl('POST', storePort, `${indexed}/points`, 'store', coverageFor(preparedPoints)),
          { result: preparedPoints },
        )
        await count(indexed, preparedPoints)
        const { answer: preparedPreview } = valueOf(await show())
        expect(preparedPreview).toMatchObject({
          scope: 'Продолжение построения. Фрагментов для построения: 1.',
          materials: [{ materialId, materialVersion: 1 }],
          failedChecks: [],
        })
        /**
         * @param previous The displayed preview, before changing its native lookup authority.
         * @returns The only preview that can still admit the operation.
         */
        async function previewAfterSearch(previous: unknown) {
          if (scenario !== 'reconcile new saved input in the same base') return previous
          const expired = textField(previous, 'previewId')
          const query = await call(
            ctx,
            agent,
            'learn_material_read',
            { view: 'search', courseId, query: 'Readable' },
            true,
          )
          expect(rendered(query)).toContain('localMeaning')
          const refused = await call(
            ctx,
            agent,
            'learn_work_start',
            { kind: 'knowledge-base', courseId, previewId: expired },
            true,
          )
          expect(refused).toMatchObject({ error: { info: { code: 'dsh-learn/preview-outdated' } } })
          expect([...table.entries()]).toHaveLength(1)
          await show()
          await run(
            curl('POST', storePort, `${indexed}/points`, 'store', coverageFor(preparedPoints)),
            { result: preparedPoints },
          )
          await count(indexed, preparedPoints)
          return valueOf(await show()).answer
        }
        const answer = await previewAfterSearch(preparedPreview)
        const losesHandoff =
          scenario ===
          'keep exact inherited proof after workspace loss on the start acknowledgement'
        const startRequest = {
          kind: 'knowledge-base',
          courseId,
          previewId: textField(answer, 'previewId'),
        }
        const realPut = table.put.bind(table)
        using startAck = vi.spyOn(table, 'put').mockImplementationOnce(async (key, row) => {
          await realPut(key, row)
          if (losesHandoff) workspaceUnavailable = true
        })
        let started = await call(ctx, agent, 'learn_work_start', startRequest, true)
        expect(startAck).toHaveBeenCalled()
        if (losesHandoff) {
          expect(handoffOf(started)).toBeUndefined()
          workspaceUnavailable = false
          started = await call(ctx, agent, 'learn_work_start', startRequest, true)
          expect(valueOf(started).answer).toMatchObject({ result: 'already-applied' })
        }
        const repaired = textField(field(valueOf(started).answer, 'operation'), 'operationId')
        expect(repaired).not.toBe(operationId)
        expect(baseTable.get(`${courseId}/1`)).toEqual(old)
        expect(handoffOf(started)).toMatchObject({
          collection,
          partId: 'p0001',
          total: 1,
          inputs: ['New independent passage.'],
        })
        await prepareCollection(true)
        await run(embed('New independent passage.'), embedded)
        const [point] = pointsOf(handoffOf(started))
        assert(point && typeof point === 'object')
        /** @param point The only new passage in the exact batch with the conditional delete. */
        async function verifyExcludedMutation(point: object) {
          expect(handoffOf(started)).toMatchObject({ obsolete: [textField(original, 'id')] })
          const mutation = curl('POST', storePort, `${indexed}/points/batch?wait=true`, 'store', {
            operations: [{ upsert: { points: [{ ...point, vector }] } }, expectedDelete(original)],
          })
          const reply = { result: [{ status: 'completed' }, { status: 'completed' }] }
          if (scenario !== 'remove exact excluded points on the next admitted build') {
            await revokeExcludedCleanup()
            const dispatched = bodies
            expect((await run(mutation, reply, 200, 0, true))?.isError).toBe(true)
            expect(bodies).toBe(dispatched)
            expect(baseTable.get(`${courseId}/1`)).toEqual(old)
            return
          }
          valueOf(
            await call(ctx, agent, 'learn_material_write', {
              kind: 'add',
              courseId,
              source: { kind: 'chat-text', text: 'Unrelated arrival.' },
              title: 'Unrelated',
              addedBy: 'agent',
              purpose: 'basis',
            }),
          )
          expect([...table.entries()]).toHaveLength(2)
          await run(mutation, reply)
          expect(
            handoffOf(await call(ctx, agent, 'learn_work_start', startRequest, true)),
          ).toMatchObject({ coverageBody: coverageFor([point, original]) })
          await run(
            curl('POST', storePort, `${indexed}/points`, 'store', coverageFor([point, original])),
            {
              result: [point],
            },
          )
          await vi.waitFor(() => {
            expect(table.get(repaired)).toMatchObject({ data: { state: 'done' } })
          })
          valueOf(await setExcluded(false))
          expect([...table.entries()]).toHaveLength(2)
          await verifyRestoredRemainder(point)
        }
        async function revokeExcludedCleanup() {
          if (scenario === 'restore an excluded source before its admitted cleanup') {
            valueOf(await setExcluded(false))
            return
          }
          const results = store.table('processing_results')
          const key = `${courseId}/${originalId}/1/1`
          const row = results.get(key)
          const data = field(row, 'data')
          assert(row && typeof row === 'object' && data && typeof data === 'object')
          // A still readable but different immutable receipt cannot keep the old cleanup lease.
          await results.put(key, {
            ...row,
            data: { ...data, createdAt: '2026-01-01T00:00:00.000Z' },
          })
        }
        /** @param point The new exact retained point, not the restored and now missing one. */
        async function verifyRestoredRemainder(point: object) {
          endBuildTurn(agent)
          await qualify()
          const waiting = rendered(await show()).split('\n')[6]
          assert(waiting)
          const recipe = field(JSON.parse(waiting) as unknown, 'localCoverage')
          const coverageBody = field(recipe, 'coverageBody')
          expect(coverageBody).toMatchObject({
            ids: expect.arrayContaining([
              textField(original, 'id'),
              textField(point, 'id'),
            ]) as unknown,
          })
          assert(coverageBody && typeof coverageBody === 'object')
          await run(curl('POST', storePort, `${indexed}/points`, 'store', coverageBody), {
            result: [point],
          })
          const expected = new Map([
            [batchOf(original), 0],
            [batchOf(point), 1],
          ])
          for (let index = 0; index < 2; index++) {
            const frame = rendered(await show()).split('\n')[6]
            assert(frame)
            const countBody = field(
              field(JSON.parse(frame) as unknown, 'localCoverage'),
              'countBody',
            )
            const matching = [...expected].find(
              ([batch]) => JSON.stringify(countBodyFor(batch)) === JSON.stringify(countBody),
            )
            assert(matching, 'Count must address one exact original or retained batch')
            const [batch, count] = matching
            expected.delete(batch)
            await run(
              curl('POST', storePort, `${indexed}/points/count`, 'store', countBodyFor(batch)),
              {
                result: { count },
              },
            )
          }
          expect(valueOf(await show()).answer).toMatchObject({
            materials: expect.arrayContaining([
              { materialId: originalId, materialVersion: 1 },
            ]) as unknown,
          })
          expect([...table.entries()]).toHaveLength(2)
        }
        if (cleanup) {
          await verifyExcludedMutation(point)
          return
        }
        await run(
          curl('PUT', storePort, `${indexed}/points?wait=true`, 'store', {
            points: [{ ...point, vector }],
          }),
          complete,
        )
        expect(baseTable.get(`${courseId}/1`)).toEqual(old)
        const afterWrite = await call(
          ctx,
          agent,
          'learn_work_start',
          { kind: 'knowledge-base', courseId, previewId: textField(answer, 'previewId') },
          true,
        )
        const finalPoints = [point, ...preparedPoints]
        expect(handoffOf(afterWrite)).toMatchObject({ coverageBody: coverageFor(finalPoints) })
        const shortened = scenario === 'refuse a shortened deciding readback for inherited points'
        const rejectedReadbacks = [
          'refuse a shortened deciding readback for inherited points',
          'refuse a same-size deciding readback with a foreign point',
        ]
        if (rejectedReadbacks.includes(scenario)) {
          await run(curl('POST', storePort, `${indexed}/points`, 'store', coverageFor([point])), {
            result: [point],
          })
          const stillPending = await call(
            ctx,
            agent,
            'learn_work_start',
            { kind: 'knowledge-base', courseId, previewId: textField(answer, 'previewId') },
            true,
          )
          expect(handoffOf(stillPending)).toMatchObject({ coverageBody: coverageFor(finalPoints) })
          const foreign = { id: 'foreign-point-id', payload: field(original, 'payload') }
          await run(
            curl('POST', storePort, `${indexed}/points`, 'store', coverageFor(finalPoints)),
            { result: shortened ? [point] : [point, foreign] },
          )
          const refused = await call(
            ctx,
            agent,
            'learn_work_start',
            { kind: 'knowledge-base', courseId, previewId: textField(answer, 'previewId') },
            true,
          )
          expect(handoffOf(refused)).toBeUndefined()
          expect(baseTable.get(`${courseId}/1`)).toEqual(old)
          expect(store.table('processing_parts').get(`${repaired}/p0001`)).toMatchObject({
            data: { state: 'processing' },
          })
          return
        }
        const unknownPublicationCases: readonly string[] = [
          'finish verified repair after an unknown base write',
          'keep the base undecided when explicit retry loses its publication acknowledgement',
          'do not dispatch the deciding retry after its final scope check loses the workspace',
          'do not finish verified repair when workspace is lost during the start acknowledgement',
          'do not finish verified repair when another course replaces the native qualification',
          'keep the deciding publication when workspace is lost on its acknowledgement',
        ]
        if (unknownPublicationCases.includes(scenario)) {
          await finishReopenedRepair()
          return
        }
        await run(curl('POST', storePort, `${indexed}/points`, 'store', coverageFor(finalPoints)), {
          result: finalPoints,
        })
        await vi.waitFor(() => {
          expect(table.get(repaired)).toMatchObject({ data: { state: 'done' } })
        })
        expect([...baseTable.entries()]).toMatchObject([
          [
            `${courseId}/1`,
            {
              data: {
                operationId: repaired,
                completedAt: firstAt,
                sources: [
                  { resultNumber: 1, indexedCount: 1, fragmentCount: 1 },
                  { resultNumber: 1, indexedCount: 1, fragmentCount: 1 },
                ],
              },
            },
          ],
        ])
        expect(table.get(operationId)).toMatchObject({ data: { state: 'done' } })
        if (scenario === 'reprove coverage when one historical repair result becomes unreadable') {
          await verifyLostHistoricalPin(materialId, point, original)
          return
        }
        const historic = (id: string) =>
          call(
            ctx,
            agent,
            'learn_course_read',
            { view: 'operations', courseId, operationId: id },
            true,
          )
        expect(valueOf(await historic(operationId)).answer).toMatchObject({
          details: {
            operationId,
            state: 'done',
            subject: { materials: [{ materialId: originalId, materialVersion: 1 }] },
            partCounts: { ready: 1, total: 1 },
          },
        })
        const oldPartKey = `${operationId}/p0001`
        const parts = store.table('processing_parts')
        const newPartKey = `${repaired}/p0001`
        const archived = table.get(operationId)
        const decided = table.get(repaired)
        const pointer = baseTable.get(`${courseId}/1`)
        const replaceData = (row: unknown, patch: object) => {
          const data = field(row, 'data')
          assert(data && typeof data === 'object')
          return { v: 1, owner: courseId, data: { ...data, ...patch } }
        }
        const technicalMarkPending = { state: 'running', finishedAt: null, outcome: null }
        const rawPins = field(field(decided, 'data'), 'reconciliationSources')
        assert(Array.isArray(rawPins))
        const pins: readonly unknown[] = rawPins
        const gap = pins.map((pin) => {
          assert(pin && typeof pin === 'object')
          return textField(field(pin, 'version'), 'materialId') === originalId
            ? { ...pin, fragmentCount: 2 }
            : pin
        })
        await table.put(repaired, replaceData(decided, technicalMarkPending))
        expect(valueOf(await historic(repaired)).answer).toMatchObject({
          details: { operationId: repaired, state: 'done' },
        })
        expect(table.get(repaired)).toMatchObject({ data: { state: 'running' } })
        await table.put(repaired, decided)
        const refusal = { error: { info: { code: 'dsh-learn/storage-unavailable' } } }
        for (const [target, key, patch] of [
          [parts, oldPartKey, { fragmentRange: { resultNumber: 1, first: 1, last: 1 } }],
          [parts, newPartKey, { fragmentRange: { resultNumber: 1, first: 0, last: 1 } }],
          [parts, newPartKey, { processorId: 'foreign-processor' }],
          [parts, newPartKey, { state: 'processing' }],
          [table, repaired, { reconciliationSources: pins.toReversed() }],
          [table, operationId, technicalMarkPending],
          [table, repaired, { ...technicalMarkPending, state: 'stopped', stopReason: 'learner' }],
          [table, repaired, { reconciliationSources: gap }],
          [
            baseTable,
            `${courseId}/1`,
            {
              sources: [
                {
                  version: { materialId: originalId, materialVersion: 1 },
                  resultNumber: 1,
                  fragmentCount: 1,
                  indexedCount: 0,
                },
                {
                  version: { materialId, materialVersion: 1 },
                  resultNumber: 1,
                  fragmentCount: 1,
                  indexedCount: 1,
                },
              ],
            },
          ],
        ] as const) {
          const saved = target.get(key)
          await target.put(key, replaceData(saved, patch))
          try {
            expect(await historic(repaired)).toMatchObject(refusal)
          } finally {
            await target.put(key, saved)
          }
        }
        // Even self-consistent persisted counts cannot make an unfinished operation terminal.
        const newPart = parts.get(newPartKey)
        await parts.put(newPartKey, replaceData(newPart, { state: 'processing' }))
        await table.put(
          repaired,
          replaceData(decided, {
            processingCounts: { ready: 0, unfinished: 1, total: 1, outcomeUnknown: 0 },
          }),
        )
        try {
          expect(await historic(repaired)).toMatchObject(refusal)
        } finally {
          await table.put(repaired, decided)
          await parts.put(newPartKey, newPart)
        }
        await table.delete(operationId)
        expect(await historic(repaired)).toMatchObject(refusal)
        await table.put(operationId, archived)
        const oldPart = parts.get(oldPartKey)
        await parts.delete(oldPartKey)
        expect(await historic(repaired)).toMatchObject(refusal)
        await parts.put(oldPartKey, oldPart)
        await baseTable.put(`${courseId}/2`, replaceData(pointer, { baseNumber: 2 }))
        expect(await historic(repaired)).toMatchObject(refusal)
        expect(table.get(operationId)).toEqual(archived)

        /** Drive the exact zero-work retry after the first deciding acknowledgement was unknown. */
        async function finishReopenedRepair() {
          const losesFinish =
            scenario ===
            'do not finish verified repair when workspace is lost during the start acknowledgement'
          const replacesQualification =
            scenario ===
            'do not finish verified repair when another course replaces the native qualification'
          const losesBeforePut =
            scenario ===
            'do not dispatch the deciding retry after its final scope check loses the workspace'
          const losesAcknowledgement =
            scenario ===
            'keep the base undecided when explicit retry loses its publication acknowledgement'
          const losesAfterPublication =
            scenario ===
            'keep the deciding publication when workspace is lost on its acknowledgement'
          const stopped = [losesFinish, losesBeforePut, replacesQualification].includes(true)
          using unknown = vi.spyOn(baseTable, 'put').mockRejectedValueOnce(
            Object.assign(new Error('Synthetic loss before final base acknowledgement'), {
              code: 'unknown-state',
            }),
          )
          await run(
            curl('POST', storePort, `${indexed}/points`, 'store', coverageFor(finalPoints)),
            { result: finalPoints },
          )
          await vi.waitFor(() => {
            expect(unknown).toHaveBeenCalledOnce()
          })
          expect(baseTable.get(`${courseId}/1`)).toEqual(old)
          const reopened = await reopen()
          await call(ctx, agent, 'learn_course_read', { view: 'course', courseId })
          const reopenedBase = reopened.table('knowledge_bases')
          const reopenedOps = reopened.table('operations')
          expect(reopenedBase.get(`${courseId}/1`)).toEqual(old)
          expect(reopenedOps.get(repaired)).toMatchObject({ data: { state: 'stopped' } })
          if (replacesQualification) {
            await call(ctx, agent, 'learn_course_read', { view: 'course', courseId: stepId })
            valueOf(
              await call(ctx, agent, 'learn_material_write', {
                kind: 'add',
                courseId: stepId,
                source: { kind: 'chat-text', text: 'Independent draft content.' },
                title: 'Independent draft content',
                addedBy: 'agent',
                purpose: 'basis',
              }),
            )
          }
          await qualify()
          const all = [...preparedPoints, point]
          await run(curl('POST', storePort, `${indexed}/points`, 'store', coverageFor(all)), {
            result: all,
          })
          await count(indexed, all)
          const finishPreview = valueOf(await show()).answer
          expect(finishPreview).toMatchObject({ materials: [], failedChecks: [] })
          const realPut = reopenedOps.put.bind(reopenedOps)
          let startAcknowledged = false
          let replacement: Awaited<ReturnType<typeof call>> | undefined
          using startAck = vi.spyOn(reopenedOps, 'put').mockImplementationOnce(async (key, row) => {
            await realPut(key, row)
            startAcknowledged = true
            if (losesFinish) workspace = join(home, 'elsewhere')
            if (replacesQualification) {
              const check = { view: 'knowledge-base', courseId: stepId }
              replacement = await call(ctx, agent, 'learn_preview', check, true)
            }
          })
          const readBase = reopenedBase.entries.bind(reopenedBase)
          using baseRead = vi.spyOn(reopenedBase, 'entries').mockImplementation(() => {
            const saved = readBase()
            if (losesBeforePut && startAcknowledged) workspace = join(home, 'elsewhere')
            return saved
          })
          const putBase = reopenedBase.put.bind(reopenedBase)
          using baseAck = vi.spyOn(reopenedBase, 'put').mockImplementationOnce(async (key, row) => {
            if (losesAcknowledgement) {
              throw Object.assign(new Error('Retry acknowledgement is unknown'), {
                code: 'unknown-state',
              })
            }
            await putBase(key, row)
            if (losesAfterPublication) workspace = join(home, 'elsewhere')
          })
          const finish = await call(
            ctx,
            agent,
            'learn_work_start',
            { kind: 'knowledge-base', courseId, previewId: textField(finishPreview, 'previewId') },
            true,
          )
          expect(startAck).toHaveBeenCalled()
          if (replacesQualification) {
            expect(replacement).toMatchObject({
              isError: false,
              value: {
                answer: {
                  failedChecks: [{ code: 'processor-not-ready' }],
                },
              },
            })
          }
          if (losesAcknowledgement) {
            expect(finish).toMatchObject({
              error: { info: { code: 'TOOL_OUTCOME_UNKNOWN' } },
            })
            expect(baseAck).toHaveBeenCalledOnce()
            expect(reopenedBase.get(`${courseId}/1`)).toEqual(old)
            expect(reopenedOps.get(repaired)).toMatchObject({ data: { state: 'running' } })
            return
          }
          expect(valueOf(finish).answer).toMatchObject({
            result: 'applied',
            operation: {
              operationId: repaired,
              state: stopped ? 'stopped' : 'done',
            },
          })
          expect(handoffOf(finish)).toBeUndefined()
          if (stopped) {
            if (losesBeforePut) expect(baseRead).toHaveBeenCalled()
            expect(baseAck).not.toHaveBeenCalled()
            expect(reopenedBase.get(`${courseId}/1`)).toEqual(old)
            expect(reopenedOps.get(repaired)).toMatchObject({
              data: { state: 'stopped', stopReason: 'executor-lost' },
            })
            return
          }
          expect(baseAck).toHaveBeenCalledOnce()
          if (losesAfterPublication) {
            // The public result uses the deciding pointer; the separate technical mark did not run.
            expect(reopenedOps.get(repaired)).toMatchObject({ data: { state: 'running' } })
          }
          expect(reopenedBase.get(`${courseId}/1`)).toMatchObject({
            data: {
              operationId: repaired,
              completedAt: firstAt,
              sources: [{ indexedCount: 1 }, { indexedCount: 1 }],
            },
          })
          expect([...reopenedOps.entries()]).toHaveLength(2)
        }
      }

      /**
       * @param point The independently observed point before its current source became obsolete.
       * @returns The exact documented wire selector, distinct from production serialization.
       */
      function expectedDelete(point: unknown) {
        const payload = field(point, 'payload')
        const names = [
          'baseNumber',
          'batchId',
          'batchSize',
          'courseId',
          'fragmentKey',
          'fragmentKind',
          'materialId',
          'materialVersion',
          'position',
          'processingKind',
          'resultNumber',
          'textChecksum',
          'textEnd',
          'textStart',
          'versionKey',
        ]
        const fields = names.map((key) => {
          const value = field(payload, key)
          return value === null ? { is_null: { key } } : { key, match: { value } }
        })
        return { delete: { filter: { must: [{ has_id: [textField(point, 'id')] }, ...fields] } } }
      }

      /** Replace a confirmed subtitle hit with actual video speech without deleting any result row. */
      async function cleanupRedundantSubtitle() {
        const [prior] = preparedPoints
        const cleanupOnly = scenario === 'verify the exact retained cleanup carrier once'
        const becomesEmpty =
          scenario ===
          'remove exact old speech after an eligible video publishes a verified empty result'
        const subtitleId = textField(field(prior, 'payload'), 'materialId')
        const subtitleKey = `${courseId}/${subtitleId}`
        const results = store.table('processing_results')
        const original = results.get(`${subtitleKey}/1/1`)
        const duringAdmission =
          scenario === 'revoke an admitted subtitle when confirmed video speech supersedes its cues'
        if (!duringAdmission) {
          await run(embed('Readable paragraph.'), embedded)
          await upsertFile(preparedPoints)
          await vi.waitFor(() => {
            expect(table.get(operationId)).toMatchObject({ data: { state: 'done' } })
          })
        }
        const added = await call(ctx, agent, 'learn_material_write', {
          kind: 'add',
          courseId,
          source: { kind: 'chat-text', text: 'Video description.' },
          title: 'Video',
          addedBy: 'agent',
          purpose: 'basis',
        })
        const videoId = textField(valueOf(added).answer, 'materialId')
        const materials = store.table('materials')
        const row = materials.get(subtitleKey)
        const data = field(row, 'data')
        assert(row && typeof row === 'object' && data && typeof data === 'object')
        const cue = {
          locator: { kind: 'time', label: '00:01–00:02', start: 1000, end: 2000 },
          fragmentKind: 'verbatim',
          processingKind: null,
          recognised: false,
          checkOriginal: false,
          text: 'Readable paragraph.',
          imageFileId: null,
          area: null,
        }
        await saveSecondResult(`${courseId}/${videoId}/1`, [{ ...cue, processingKind: 'speech' }], {
          processors: [],
          settings: '',
          coveredParts: [],
          transcriptFrom: { materialId: subtitleId, materialVersion: 1 },
        })
        // First publish the speech while the subtitle is still independent. Attaching the exact
        // transcript link below then produces cleanup with no new eligible passage.
        if (becomesEmpty) {
          await cleanupEmptyVideo(videoId, prior, await publishCleanupCarrier(prior))
          return
        }
        const carrier = cleanupOnly ? await publishCleanupCarrier(prior) : undefined
        await saveSecondResult(`${subtitleKey}/1`, [cue])
        await materials.put(subtitleKey, {
          ...row,
          data: { ...data, transcriptOf: { materialId: videoId, materialVersion: 1 } },
        })
        if (duringAdmission) {
          await run(embed('Readable paragraph.'), embedded)
          expect(handoffOf(await startWork())).toBeUndefined()
          expect(store.table('processing_parts').get(`${operationId}/p0001`)).toMatchObject({
            data: { state: 'not-started' },
          })
          const current = valueOf(
            await call(
              ctx,
              agent,
              'learn_material_read',
              {
                view: 'search',
                courseId,
                query: 'Readable',
              },
              true,
            ),
          ).answer
          expect(current).toMatchObject({
            searchMode: 'words',
            fragments: [{ resultNumber: 2, processingKind: 'speech' }],
          })
          expect(field(current, 'fragments')).toHaveLength(1)
          expect(results.get(`${subtitleKey}/1/1`)).toEqual(original)
          return
        }
        await qualify()
        const confirmed = carrier ? [prior, carrier] : preparedPoints
        await run(curl('POST', storePort, `${indexed}/points`, 'store', coverageFor(confirmed)), {
          result: confirmed,
        })
        await count(indexed, confirmed)
        const previewId = textField(valueOf(await show()).answer, 'previewId')
        const request = { kind: 'knowledge-base', courseId, previewId }
        const started = await call(ctx, agent, 'learn_work_start', request, true)
        const repair = textField(field(valueOf(started).answer, 'operation'), 'operationId')
        const handoff = handoffOf(started)
        if (carrier) {
          await verifyCleanupCarrier(carrier, prior, repair, request, handoff)
          return
        }
        await publishSubtitleCleanup({ handoff, videoId, request, prior, repair })
        expect(results.get(`${subtitleKey}/1/1`)).toEqual(original)
        expect(results.get(`${subtitleKey}/1/2`)).toMatchObject({ data: { resultNumber: 2 } })
      }

      /**
       * Run the exact native delete, including refusal when its speech proof is replaced.
       * @param input The previously admitted cleanup address, point provenance and work handoff.
       * @param input.handoff The rendered native work frame.
       * @param input.videoId The affected video material ID.
       * @param input.request The original start address for display replay.
       * @param input.prior The exact obsolete subtitle point.
       * @param input.repair The operation carrying that cleanup.
       */
      async function publishSubtitleCleanup(input: {
        handoff: unknown
        videoId: string
        request: object
        prior: unknown
        repair: string
      }) {
        const { handoff, videoId, request, prior, repair } = input
        expect(handoff).toMatchObject({
          inputs: ['Readable paragraph.'],
          obsolete: [textField(prior, 'id')],
        })
        const [point] = pointsOf(handoff)
        assert(point && typeof point === 'object')
        expect(field(point, 'payload')).toMatchObject({
          materialId: videoId,
          resultNumber: 2,
          processingKind: 'speech',
        })
        await prepareCollection(true)
        await run(embed('Readable paragraph.'), embedded)
        const batch = {
          operations: [{ upsert: { points: [{ ...point, vector }] } }, expectedDelete(prior)],
        }
        const update = `${indexed}/points/batch?wait=true`
        const acknowledged = { result: [{ status: 'completed' }, { status: 'completed' }] }
        if (scenario.startsWith('refuse a repeated')) {
          const location = `./dsh-learn-points-${repair}.json`
          bodyFile = { location, bytes: Buffer.from(JSON.stringify(batch)) }
          const body = scenario.includes('scoped-file') ? location : batch
          const command = curl('POST', storePort, update, 'store', body)
          const subtitleId = textField(field(prior, 'payload'), 'materialId')
          await refuseRepeatedCleanup(command, `${courseId}/${subtitleId}/1/1`, input)
          return
        }
        if (scenario === 'refuse an admitted cleanup when its exact speech witness changes') {
          const results = store.table('processing_results')
          const videoKey = `${courseId}/${videoId}/1`
          const data = field(results.get(`${videoKey}/1`), 'data')
          assert(data && typeof data === 'object')
          await results.put(`${videoKey}/3`, {
            v: 1,
            owner: courseId,
            data: { ...data, resultNumber: 3 },
          })
          // A different native command at the same store is not this obsolete mutation.
          await run(curl('GET', storePort, `${indexed}/exists`, 'store'), {
            result: { exists: true },
          })
          const before = bodies
          await run(curl('POST', storePort, update, 'store', batch), acknowledged, 200, 0, true)
          const location = `./dsh-learn-points-${repair}.json`
          bodyFile = { location, bytes: Buffer.from(JSON.stringify(batch)) }
          await run(curl('POST', storePort, update, 'store', location), acknowledged, 200, 0, true)
          expect(bodies).toBe(before)
          expect(
            handoffOf(await call(ctx, agent, 'learn_work_start', request, true)),
          ).toBeUndefined()
          expect(store.table('knowledge_bases').get(`${courseId}/1`)).toMatchObject({
            data: { operationId },
          })
          return
        }
        await run(curl('POST', storePort, update, 'store', batch), acknowledged)
        expect(handoffOf(await call(ctx, agent, 'learn_work_start', request, true))).toMatchObject({
          coverageBody: coverageFor([point, prior]),
        })
        await run(
          curl('POST', storePort, `${indexed}/points`, 'store', coverageFor([point, prior])),
          {
            result: [point],
          },
        )
        await vi.waitFor(() => {
          expect(table.get(repair)).toMatchObject({ data: { state: 'done' } })
        })
      }

      /**
       * Exercise a sequential repeat after the first native mixed update did not confirm deletion.
       * @param command The identical native mutation for both invocations.
       * @param witness The original subtitle result retained for conditional deletion.
       * @param repairInput The admitted repair and its original start request.
       * @param repairInput.repair The operation whose update acknowledgement remains incomplete.
       * @param repairInput.request The original address used to check the repair handoff.
       */
      async function refuseRepeatedCleanup(
        command: string,
        witness: string,
        repairInput: { repair: string; request: object },
      ) {
        const { repair, request } = repairInput
        const bases = store.table('knowledge_bases')
        const pointer = bases.get(`${courseId}/1`)
        expect(pointer).toMatchObject({ data: { operationId } })
        const before = bodies
        await run(command, { result: [{ status: 'completed' }] })
        expect(bodies).toBe(before + 1)
        expect(handoffOf(await call(ctx, agent, 'learn_work_start', request, true))).toBeUndefined()

        const results = store.table('processing_results')
        const lookup = results.get.bind(results)
        let revoked = false
        using read = vi.spyOn(results, 'get').mockImplementation((key) => {
          if (key !== witness) return lookup(key)
          if (revoked) return undefined
          // Let capture read the current proof, then make that same result unreadable.
          queueMicrotask(() => {
            revoked = true
          })
          return lookup(key)
        })
        const reply = { result: [{ status: 'completed' }, { status: 'completed' }] }
        const repeated = await run(command, reply, 200, 0, null)
        expect(read).toHaveBeenCalledWith(witness)
        expect(revoked).toBe(true)
        expect(bodies).toBe(before + 1)
        expect(repeated).toMatchObject({
          isError: true,
          error: { message: 'Не подтверждён допуск этой порции к локальной обработке.' },
        })
        await run(curl('POST', storePort, `${indexed}/points/batch?wait=true`, 'store', {}), {})
        expect(bodies).toBe(before + 2)
        expect(bases.get(`${courseId}/1`)).toEqual(pointer)
        expect(table.get(repair)).toMatchObject({ data: { state: 'running' } })
        expect(store.table('processing_parts').get(`${repair}/p0001`)).toMatchObject({
          data: { state: 'processing' },
        })
      }

      /**
       * Exercise the same native reconciliation after a restored empty video baseline.
       * @param videoId The eligible video's material ID.
       * @param prior The initially indexed independent passage.
       * @param speech The exact published speech point that the empty result supersedes.
       */
      async function cleanupEmptyVideo(videoId: string, prior: unknown, speech: unknown) {
        const results = store.table('processing_results')
        const key = `${courseId}/${videoId}/1`
        const old = results.get(`${key}/2`)
        const baseline = field(results.get(`${key}/1`), 'data')
        assert(baseline && typeof baseline === 'object')
        // Same immutable result shape as transcript restoration: fresh numbered result, no content.
        await results.put(`${key}/3`, {
          v: 1,
          owner: courseId,
          data: {
            ...baseline,
            resultNumber: 3,
            includedPartCount: 0,
            contentFileId: null,
            text: null,
          },
        })
        expect([...table.entries()]).toHaveLength(2)
        await qualify()
        const exact = [prior, speech]
        await run(curl('POST', storePort, `${indexed}/points`, 'store', coverageFor(exact)), {
          result: exact,
        })
        await count(indexed, exact)
        const previewId = textField(valueOf(await show()).answer, 'previewId')
        const request = { kind: 'knowledge-base', courseId, previewId }
        const started = await call(ctx, agent, 'learn_work_start', request, true)
        const repair = textField(field(valueOf(started).answer, 'operation'), 'operationId')
        const handoff = handoffOf(started)
        expect(handoff).toMatchObject({ total: 0, inputs: [], obsolete: [textField(speech, 'id')] })
        const mutation = expectedMutation(prior, {
          batchId: `${repair}/p0001`,
          resultNumber: 1,
          position: 0,
          batchSize: 1,
        })
        const indexedCarrier = { id: textField(prior, 'id'), payload: mutation.set_payload.payload }
        await prepareCollection(true)
        await run(
          curl('POST', storePort, `${indexed}/points/batch?wait=true`, 'store', {
            operations: [mutation, expectedDelete(speech)],
          }),
          { result: [{ status: 'completed' }, { status: 'completed' }] },
        )
        await run(
          curl(
            'POST',
            storePort,
            `${indexed}/points`,
            'store',
            coverageFor([indexedCarrier, speech]),
          ),
          {
            result: [indexedCarrier],
          },
        )
        await vi.waitFor(() => {
          expect(table.get(repair)).toMatchObject({ data: { state: 'done' } })
        })
        expect(results.get(`${key}/2`)).toEqual(old)
        expect(results.get(`${key}/3`)).toMatchObject({ data: { includedPartCount: 0 } })
      }

      /**
       * Publish the new exact video result while the already indexed subtitle remains eligible.
       * @param prior The independently indexed subtitle point.
       * @returns The published speech point that will act as the cleanup carrier.
       */
      async function publishCleanupCarrier(prior: unknown) {
        await qualify()
        await run(curl('POST', storePort, `${indexed}/points`, 'store', coverageFor([prior])), {
          result: [prior],
        })
        await count(indexed, [prior])
        const previewId = textField(valueOf(await show()).answer, 'previewId')
        const request = { kind: 'knowledge-base', courseId, previewId }
        const started = await call(ctx, agent, 'learn_work_start', request, true)
        const operation = textField(field(valueOf(started).answer, 'operation'), 'operationId')
        const handoff = handoffOf(started)
        expect(handoff).toMatchObject({ total: 1, inputs: ['Readable paragraph.'] })
        const [point] = pointsOf(handoff)
        assert(point && typeof point === 'object')
        await prepareCollection(true)
        await run(embed('Readable paragraph.'), embedded)
        await run(
          curl('PUT', storePort, `${indexed}/points?wait=true`, 'store', {
            points: [{ ...point, vector }],
          }),
          complete,
        )
        await run(
          curl('POST', storePort, `${indexed}/points`, 'store', coverageFor([point, prior])),
          {
            result: [point, prior],
          },
        )
        await vi.waitFor(() => {
          expect(table.get(operation)).toMatchObject({ data: { state: 'done' } })
        })
        return point
      }

      /**
       * A cleanup-only update verifies the new carrier payload, not its retained duplicate.
       * @param carrier The already indexed, still-current speech point.
       * @param obsolete The exact previously indexed subtitle point.
       * @param repair The deciding sparse operation ID.
       * @param request The exact displayed repair address for continuation.
       * @param handoff The first native repair response's private work data.
       */
      async function verifyCleanupCarrier(
        carrier: unknown,
        obsolete: unknown,
        repair: string,
        request: object,
        handoff: unknown,
      ) {
        const id = textField(carrier, 'id')
        const patch = { batchId: `${repair}/p0001`, resultNumber: 2, batchSize: 1, position: 0 }
        expect(handoff).toMatchObject({
          total: 0,
          inputs: [],
          reused: {
            batchId: patch.batchId,
            resultNumber: patch.resultNumber,
            batchSize: patch.batchSize,
            points: [[id, 0, 'verbatim', 'speech']],
          },
          obsolete: [textField(obsolete, 'id')],
        })
        const mutation = expectedMutation(carrier, patch)
        const updated = { id, payload: mutation.set_payload.payload }
        const previous = store.table('knowledge_bases').get(`${courseId}/1`)
        await prepareCollection(true)
        await run(
          curl('POST', storePort, `${indexed}/points/batch?wait=true`, 'store', {
            operations: [mutation, expectedDelete(obsolete)],
          }),
          { result: [{ status: 'completed' }, { status: 'completed' }] },
        )
        expect(store.table('knowledge_bases').get(`${courseId}/1`)).toEqual(previous)
        const coverageBody = coverageFor([updated, obsolete])
        expect(handoffOf(await call(ctx, agent, 'learn_work_start', request, true))).toMatchObject({
          coverageBody,
        })
        await run(curl('POST', storePort, `${indexed}/points`, 'store', coverageBody), {
          result: [updated],
        })
        await vi.waitFor(() => {
          expect(store.table('knowledge_bases').get(`${courseId}/1`)).toMatchObject({
            data: { operationId: repair },
          })
        })
      }

      /** Update only a verified exact point's provenance; retain the old immutable source result. */
      async function reconcileNewResult() {
        const [original] = preparedPoints
        const mixedOverflow =
          scenario === 'fail a mixed payload that exceeds the REST ceiling only with its metadata'
        const removes = [
          'delete only the exact disappeared passage on a deliberate same-base repair',
          'publish admitted exact cleanup after unrelated saved content arrives',
        ].includes(scenario)
        const frozen =
          scenario === 'continue the original numbered result after a newer saved result arrives'
        const unreadable =
          scenario === 'rebuild from the current result when the earlier saved result is unreadable'
        const oldPayload = field(original, 'payload')
        const materialId = textField(oldPayload, 'materialId')
        const results = store.table('processing_results')
        const id = `${courseId}/${materialId}/1`
        const originalResult = results.get(`${id}/1`)
        const originalVersion = store.table('material_versions').get(id)
        if (!frozen) {
          await run(embed('Readable paragraph.'), embedded)
          await upsertFile(preparedPoints)
          await vi.waitFor(() => {
            expect(table.get(operationId)).toMatchObject({ data: { state: 'done' } })
          })
        }

        const replacement = mixedOverflow ? wideCode.join('') : 'Replacement passage.'
        const content = {
          fragments: (removes ? [replacement] : [replacement, 'Readable paragraph.']).map(
            (text) => ({
              locator: { kind: 'unknown', label: 'unknown', start: null, end: null },
              fragmentKind: 'verbatim',
              processingKind: null,
              recognised: false,
              checkOriginal: false,
              text,
              imageFileId: null,
              area: null,
            }),
          ),
          frames: [],
        }
        await saveSecondResult(id, content.fragments)
        if (frozen) {
          await run(embed('Readable paragraph.'), embedded)
          await upsertFile(preparedPoints)
          await vi.waitFor(() => {
            expect(table.get(operationId)).toMatchObject({ data: { state: 'done' } })
          })
          expect(store.table('knowledge_bases').get(`${courseId}/1`)).toMatchObject({
            data: { sources: [{ resultNumber: 1, fragmentCount: 1, indexedCount: 1 }] },
          })
          expect([...table.entries()]).toHaveLength(1)
          return
        }
        await qualify()
        if (unreadable) {
          const coverageBody = coverageFor(preparedPoints)
          await run(curl('POST', storePort, `${indexed}/points`, 'store', coverageBody), {
            result: preparedPoints,
          })
          await count(indexed, preparedPoints)
          expect(rendered(await show())).not.toContain('localCoverage')
          const path = resultFilePath(materialId, 1)
          const saved = await readFile(path)
          await writeFile(path, 'Damaged sole historical result.')
          try {
            expect(rendered(await show())).not.toContain('localCoverage')
          } finally {
            await writeFile(path, saved)
          }
          const frame = rendered(await show()).split('\n')[6]
          assert(frame)
          expect(field(JSON.parse(frame) as unknown, 'localCoverage')).toMatchObject({
            coverageBody,
          })
          const previousFile = textField(field(originalResult, 'data'), 'contentFileId')
          await store.table('course_files').delete(`${courseId}/${previousFile}`)
          const waiting = await show()
          expect(rendered(waiting)).not.toContain('localCoverage')
          const request = {
            kind: 'knowledge-base',
            courseId,
            previewId: textField(valueOf(waiting).answer, 'previewId'),
          }
          expect(
            handoffOf(await call(ctx, agent, 'learn_work_start', request, true)),
          ).toMatchObject({
            total: 2,
            inputs: ['Replacement passage.', 'Readable paragraph.'],
          })
          expect(results.get(`${id}/1`)).toEqual(originalResult)
          return
        }
        await run(
          curl('POST', storePort, `${indexed}/points`, 'store', coverageFor(preparedPoints)),
          { result: preparedPoints },
        )
        await count(indexed, preparedPoints)
        const previewId = textField(valueOf(await show()).answer, 'previewId')
        const startRequest = { kind: 'knowledge-base', courseId, previewId }
        const started = await call(ctx, agent, 'learn_work_start', startRequest, true)
        const repaired = textField(field(valueOf(started).answer, 'operation'), 'operationId')
        const handoff = handoffOf(started)
        if (mixedOverflow) {
          await rejectMixedOverflow(repaired, original, startRequest, handoff)
          return
        }
        expect(handoff).toMatchObject({ collection, total: 1, inputs: ['Replacement passage.'] })
        const [point] = pointsOf(handoff)
        assert(point && typeof point === 'object')
        if (removes) {
          const obsolete = textField(original, 'id')
          expect(field(handoff, 'obsolete')).toEqual([obsolete])
          await prepareCollection(true)
          await run(embed('Replacement passage.'), embedded)
          await addUnrelatedDuringCleanup()
          await run(
            curl('POST', storePort, `${indexed}/points/batch?wait=true`, 'store', {
              operations: [
                { upsert: { points: [{ ...point, vector }] } },
                expectedDelete(original),
              ],
            }),
            { result: [{ status: 'completed' }, { status: 'completed' }] },
          )
          expect(table.get(repaired)).toMatchObject({ data: { state: 'running' } })
          const checked = handoffOf(await call(ctx, agent, 'learn_work_start', startRequest, true))
          expect(checked).toMatchObject({ coverageBody: coverageFor([point, original]) })
          await run(
            curl('POST', storePort, `${indexed}/points`, 'store', coverageFor([point, original])),
            { result: [point] },
          )
          await vi.waitFor(() => {
            expect(table.get(repaired)).toMatchObject({ data: { state: 'done' } })
          })
          expect(results.get(`${id}/1`)).toEqual(originalResult)
          expect(store.table('knowledge_bases').get(`${courseId}/1`)).toMatchObject({
            data: {
              operationId: repaired,
              sources: [{ version: { materialId }, resultNumber: 2 }],
            },
          })
          return
        }
        await completeMixedMutation(point)

        async function addUnrelatedDuringCleanup() {
          if (scenario !== 'publish admitted exact cleanup after unrelated saved content arrives')
            return
          const added = await call(ctx, agent, 'learn_material_write', {
            kind: 'add',
            courseId,
            source: { kind: 'chat-text', text: 'Not part of this admission.' },
            title: 'Unrelated saved content',
            addedBy: 'agent',
            purpose: 'basis',
          })
          const addedId = textField(valueOf(added).answer, 'materialId')
          expect(results.get(`${courseId}/${addedId}/1/1`)).toMatchObject({
            data: { includedPartCount: 1 },
          })
        }

        /** @param replacementPoint The exact new point independent of the retained payload. */
        async function completeMixedMutation(replacementPoint: object) {
          const batchId = `${repaired}/p0001`
          expect(field(handoff, 'reused')).toEqual({
            resultNumber: 2,
            batchId,
            batchSize: 2,
            points: [[textField(original, 'id'), 1, 'verbatim', null]],
          })
          const mutation = expectedMutation(original, {
            resultNumber: 2,
            batchId,
            batchSize: 2,
            position: 1,
          })
          const moved = {
            id: textField(original, 'id'),
            payload: field(field(mutation, 'set_payload'), 'payload'),
          }
          await prepareCollection(true)
          await run(embed('Replacement passage.'), embedded)
          const incomplete = scenario === 'keep an incomplete mixed mutation unsettled'
          const bases = store.table('knowledge_bases')
          const answering = bases.get(`${courseId}/1`)
          await run(
            curl('POST', storePort, `${indexed}/points/batch?wait=true`, 'store', {
              operations: [{ upsert: { points: [{ ...replacementPoint, vector }] } }, mutation],
            }),
            {
              result: incomplete
                ? [{ status: 'completed' }]
                : [{ status: 'completed' }, { status: 'completed' }],
            },
          )
          expect(table.get(repaired)).toMatchObject({ data: { state: 'running' } })
          const checked = handoffOf(await call(ctx, agent, 'learn_work_start', startRequest, true))
          if (incomplete) {
            expect(checked).toBeUndefined()
            await run(
              curl(
                'POST',
                storePort,
                `${indexed}/points`,
                'store',
                coverageFor([replacementPoint, moved]),
              ),
              {
                result: [replacementPoint, moved],
              },
            )
            expect(bases.get(`${courseId}/1`)).toEqual(answering)
            expect(store.table('processing_parts').get(`${repaired}/p0001`)).toMatchObject({
              data: { state: 'processing' },
            })
            return
          }
          expect(checked).toMatchObject({ coverageBody: coverageFor([replacementPoint, moved]) })
          await run(
            curl(
              'POST',
              storePort,
              `${indexed}/points`,
              'store',
              coverageFor([replacementPoint, moved]),
            ),
            { result: [replacementPoint, moved] },
          )
          await vi.waitFor(() => {
            expect(table.get(repaired)).toMatchObject({ data: { state: 'done' } })
          })
          expect(store.table('knowledge_bases').get(`${courseId}/1`)).toMatchObject({
            data: {
              operationId: repaired,
              sources: [{ resultNumber: 2, indexedCount: 2, fragmentCount: 2 }],
            },
          })
          expect(results.get(`${id}/1`)).toEqual(originalResult)
          expect(store.table('material_versions').get(id)).toEqual(originalVersion)
        }
      }

      /**
       * Exercise the real 32 MiB boundary with independently sized, complete foreground batches.
       * @param repair The admitted repair operation.
       * @param original The reused point from the previous complete base.
       * @param request The exact replay request for the same attempt.
       * @param first The first native repair handoff, before any new embedding.
       */
      async function rejectMixedOverflow(
        repair: string,
        original: unknown,
        request: object,
        first: unknown,
      ) {
        const cap = 33_554_432
        const target = cap - 32
        const pointer = store.table('knowledge_bases').get(`${courseId}/1`)
        const readsBeforeRepair = readBody.mock.calls.length
        const effect = expectedMutation(original, {
          resultNumber: 2,
          position: 1,
          batchId: `${repair}/p0001`,
          batchSize: 549,
        })
        expect(first).toMatchObject({ total: 548, reused: { batchSize: 549 } })
        let bodyBytes = 13
        let offset = 0
        let handoff = first
        const short = -1.23456789012345e-100
        const long = -1.234567890123456e-100
        const shortVector = Array.from({ length: 2560 }, () => short)
        const shortSize = Buffer.byteLength(JSON.stringify(shortVector))
        expect(JSON.stringify(long).length - JSON.stringify(short).length).toBe(1)
        await prepareCollection(true)
        while (offset < wideCode.length) {
          expect(handoff, `native handoff at ${String(offset)}`).toMatchObject({ offset })
          const points = pointsOf(handoff)
          expect(points).toHaveLength(Math.min(16, wideCode.length - offset))
          const data = points.map((point, index) => {
            assert(point && typeof point === 'object')
            const vector = shortVector.slice()
            const fullSize =
              Buffer.byteLength(JSON.stringify({ ...point, vector: [] })) - 2 + shortSize
            const separator = offset + index === 0 ? 0 : 1
            const remaining = wideCode.length - offset - index
            const budget = Math.floor((target - bodyBytes) / remaining)
            const longerNumbers = budget - fullSize - separator
            expect(longerNumbers).toBeGreaterThanOrEqual(0)
            expect(longerNumbers).toBeLessThanOrEqual(vector.length)
            vector.fill(long, 0, longerNumbers)
            bodyBytes += fullSize + longerNumbers + separator
            return { index, embedding: vector }
          })
          for (const [index, { embedding }] of data.entries()) {
            const input = wideCode[offset + index]
            assert(input)
            // Each response stays under the independent foreground stdout limit.
            await run(embed(input), { model: alias, data: [{ index: 0, embedding }] })
          }
          offset += data.length
          if (offset < wideCode.length)
            handoff = handoffOf(await call(ctx, agent, 'learn_work_start', request, true))
        }
        const overhead =
          Buffer.byteLength(JSON.stringify({ operations: [{ upsert: { points: [] } }, effect] })) -
          13
        expect(bodyBytes).toBe(target)
        expect(bodyBytes + overhead).toBeGreaterThan(cap)
        await vi.waitFor(() => {
          expect(table.get(repair)).toMatchObject({ data: { state: 'failed' } })
        })
        expect(store.table('knowledge_bases').get(`${courseId}/1`)).toEqual(pointer)
        expect(handoffOf(await call(ctx, agent, 'learn_work_start', request, true))).toBeUndefined()
        expect(readBody).toHaveBeenCalledTimes(readsBeforeRepair)
      }

      /** A sampled portion cannot regain its original authority by restoring the same material bytes. */
      async function excludeAndRestore() {
        const [point] = preparedPoints
        const materialId = textField(field(point, 'payload'), 'materialId')
        for (const excluded of [true, false]) {
          valueOf(
            await call(ctx, agent, 'learn_material_write', {
              kind: 'update',
              courseId,
              materialId,
              excluded,
            }),
          )
        }
        const replay = await startWork()
        expect(handoffOf(replay)).toBeUndefined()
        expect(store.table('knowledge_bases').get(`${courseId}/1`)).toMatchObject({
          data: { sources: [{ indexedCount: 0 }] },
        })
      }

      /** An exact empty index is not permission to repeat work already finished by another chat. */
      async function staleEmptyCoverage() {
        await learnerStop()
        endBuildTurn(agent)
        const first = await qualify()
        const second = await (async () => {
          localAgent = sibling
          try {
            return await qualify()
          } finally {
            localAgent = agent
          }
        })()
        expect(first).toMatchObject({ failedChecks: [] })
        expect(second).toMatchObject({ failedChecks: [] })
        const firstRequest = {
          kind: 'knowledge-base',
          courseId,
          previewId: textField(first, 'previewId'),
        }
        const started = await call(ctx, agent, 'learn_work_start', firstRequest, true)
        expect(valueOf(started).answer).toMatchObject({
          result: 'applied',
          operation: { operationId },
        })
        const points = pointsOf(handoffOf(started))
        await prepareCollection(true)
        await run(embed('Readable paragraph.'), embedded)
        await upsertFile(points)
        await vi.waitFor(() => {
          expect(table.get(operationId)).toMatchObject({ data: { state: 'done' } })
        })
        const before = bodies
        const stale = await call(
          ctx,
          sibling,
          'learn_work_start',
          {
            kind: 'knowledge-base',
            courseId,
            previewId: textField(second, 'previewId'),
          },
          true,
        )
        expect(stale).toMatchObject({ error: { info: { code: 'dsh-learn/preview-outdated' } } })
        expect(handoffOf(stale)).toBeUndefined()
        expect([...table.entries()]).toHaveLength(1)
        expect(bodies).toBe(before)
      }

      /** A confirmed base can project completion while its old technical mark is still unknown. */
      async function replaceLaggingOwner() {
        await run(embed('Readable paragraph.'), embedded)
        {
          using unknown = vi.spyOn(table, 'put').mockRejectedValueOnce(
            Object.assign(new Error('Fixture lost the completed operation mark'), {
              code: 'unknown-state',
            }),
          )
          await upsertFile(preparedPoints)
          await vi.waitFor(() => {
            expect(unknown).toHaveBeenCalledOnce()
          })
        }
        const reopened = await reopen()
        const ops = reopened.table('operations')
        expect(ops.get(operationId)).toMatchObject({ data: { state: 'running' } })
        await call(ctx, agent, 'learn_course_read', { view: 'course', courseId })
        valueOf(
          await call(ctx, agent, 'learn_material_write', {
            kind: 'add',
            courseId,
            source: { kind: 'chat-text', text: 'New independent passage.' },
            title: 'Remainder',
            addedBy: 'agent',
            purpose: 'basis',
          }),
        )
        await qualify()
        await run(
          curl('POST', storePort, `${indexed}/points`, 'store', coverageFor(preparedPoints)),
          {
            result: preparedPoints,
          },
        )
        await count(indexed, preparedPoints)
        const previewId = textField(valueOf(await show()).answer, 'previewId')
        const startRequest = { kind: 'knowledge-base', courseId, previewId }
        const started = await call(ctx, agent, 'learn_work_start', startRequest, true)
        const replacement = textField(field(valueOf(started).answer, 'operation'), 'operationId')
        const [point] = pointsOf(handoffOf(started))
        assert(point && typeof point === 'object')
        await prepareCollection(true)
        await run(embed('New independent passage.'), embedded)
        await run(
          curl('PUT', storePort, `${indexed}/points?wait=true`, 'store', {
            points: [{ ...point, vector }],
          }),
          complete,
        )
        const proof = [point, ...preparedPoints]
        await run(curl('POST', storePort, `${indexed}/points`, 'store', coverageFor(proof)), {
          result: proof,
        })
        await vi.waitFor(() => {
          expect(ops.get(replacement)).toMatchObject({ data: { state: 'done' } })
        })
        expect(ops.get(operationId)).toMatchObject({ data: { state: 'done' } })
        const archived = await call(ctx, agent, 'learn_course_read', {
          view: 'operations',
          courseId,
          operationId,
        })
        expect(valueOf(archived).answer).toMatchObject({
          details: { operationId, state: 'done' },
        })
      }

      /** An exact observed but unpublished point cannot answer; only an explicit retry can credit it. */
      async function retryInterruptedPortion() {
        const [point] = preparedPoints
        assert(point && typeof point === 'object')
        await run(embed('Readable paragraph.'), embedded)
        await run(
          curl('PUT', storePort, `${indexed}/points?wait=true`, 'store', {
            points: [{ ...point, vector }],
          }),
          { result: { status: 'acknowledged' } },
        )
        await learnerStop()
        const search = await call(
          ctx,
          agent,
          'learn_material_read',
          { view: 'search', courseId, query: 'Readable' },
          true,
        )
        expect(valueOf(search).answer).toMatchObject({
          searchMode: 'words',
          knowledgeBase: { state: 'none', sources: [{ indexedCount: 0, fragmentCount: 1 }] },
        })
        expect(rendered(search)).not.toContain('localMeaning')
        expect([...table.entries()]).toHaveLength(1)
        endBuildTurn(agent)
        await qualify()
        const request = curl(
          'POST',
          storePort,
          `${indexed}/points`,
          'store',
          coverageFor(preparedPoints),
        )
        truncated = true
        await run(request, { result: preparedPoints })
        truncated = false
        const blocked = await show()
        expect(rendered(blocked)).not.toContain('localCoverage')
        expect(valueOf(blocked).answer).toMatchObject({
          failedChecks: [{ code: 'processor-not-ready' }],
        })
        expect(
          await call(
            ctx,
            agent,
            'learn_work_start',
            {
              kind: 'knowledge-base',
              courseId,
              previewId: textField(valueOf(blocked).answer, 'previewId'),
            },
            true,
          ),
        ).toMatchObject({ error: { info: { code: 'dsh-learn/storage-unavailable' } } })
        expect([...table.entries()]).toHaveLength(1)
        endBuildTurn(agent)
        await qualify()
        await run(request, { result: preparedPoints })
        await count(indexed, preparedPoints)
        const startRequest = {
          kind: 'knowledge-base',
          courseId,
          previewId: textField(valueOf(await show()).answer, 'previewId'),
        }
        const started = await call(ctx, agent, 'learn_work_start', startRequest, true)
        const repaired = textField(field(valueOf(started).answer, 'operation'), 'operationId')
        const handoff = handoffOf(started)
        expect(handoff).toMatchObject({ inputs: [], total: 0, collection })
        const batchId = `${repaired}/p0001`
        expect(field(handoff, 'reused')).toEqual({
          resultNumber: 1,
          batchId,
          batchSize: 1,
          points: [[textField(point, 'id'), 0, 'verbatim', null]],
        })
        const mutation = expectedMutation(point, {
          resultNumber: 1,
          position: 0,
          batchId,
          batchSize: 1,
        })
        await prepareCollection(true)
        await run(
          curl('POST', storePort, `${indexed}/points/batch?wait=true`, 'store', {
            operations: [mutation],
          }),
          { result: [{ status: 'completed' }] },
        )
        const verified = {
          id: textField(point, 'id'),
          payload: field(field(mutation, 'set_payload'), 'payload'),
        }
        await run(request, { result: [verified] })
        await vi.waitFor(() => {
          expect(table.get(repaired)).toMatchObject({ data: { state: 'done' } })
        })
        expect([...table.entries()]).toHaveLength(2)
        expect(store.table('knowledge_bases').get(`${courseId}/1`)).toMatchObject({
          data: {
            operationId: repaired,
            sources: [{ resultNumber: 1, indexedCount: 1, fragmentCount: 1 }],
          },
        })
        workspaceUnavailable = true
        const replay = await call(ctx, agent, 'learn_work_start', startRequest, true)
        expect(valueOf(replay).answer).toMatchObject({
          result: 'already-applied',
          operation: { operationId: repaired, state: 'done' },
        })
        expect(handoffOf(replay)).toBeUndefined()
      }

      /** A proved missing collection permits an explicit same-slot rebuild, not a model change. */
      async function rebuildMissingCollection() {
        await run(embed('Readable paragraph.'), embedded)
        await upsertFile(preparedPoints)
        await vi.waitFor(() => {
          expect(table.get(operationId)).toMatchObject({ data: { state: 'done' } })
        })
        endBuildTurn(agent)
        await qualify()
        const missing = {
          status: { error: `Not found: Collection \`${collection}\` doesn't exist!` },
          time: 0.1,
        }
        const malformed =
          scenario === 'keep recovery blocked on a malformed missing-collection response'
        truncated = scenario === 'keep recovery blocked on a truncated missing-collection response'
        const incomplete = malformed || truncated
        await run(
          curl('POST', storePort, `${indexed}/points`, 'store', coverageFor(preparedPoints)),
          malformed ? '{"status":' : missing,
          404,
        )
        truncated = false
        const { answer } = valueOf(await show())
        expect([...table.entries()]).toHaveLength(1)
        if (incomplete) {
          expect(answer).toMatchObject({
            materials: [],
            failedChecks: [{ code: 'processor-not-ready' }],
          })
          return
        }
        expect(answer).toMatchObject({
          scope: 'Продолжение построения. Фрагментов для построения: 1.',
          failedChecks: [],
        })
        const started = await call(
          ctx,
          agent,
          'learn_work_start',
          { kind: 'knowledge-base', courseId, previewId: textField(answer, 'previewId') },
          true,
        )
        const repaired = textField(field(valueOf(started).answer, 'operation'), 'operationId')
        const handoff = handoffOf(started)
        const [point] = pointsOf(handoff)
        assert(point && typeof point === 'object')
        expect(handoff).toMatchObject({ collection, inputs: ['Readable paragraph.'], total: 1 })
        expect(point).toMatchObject({
          id: textField(preparedPoints[0], 'id'),
          payload: {
            resultNumber: 1,
            position: 0,
            batchId: `${repaired}/p0001`,
            textStart: 0,
            textEnd: 19,
          },
        })
        await prepareOwnedCollection(false, indexed, repaired)
        await run(embed('Readable paragraph.'), embedded)
        await run(
          curl('PUT', storePort, `${indexed}/points?wait=true`, 'store', {
            points: [{ ...point, vector }],
          }),
          complete,
        )
        await vi.waitFor(() => {
          expect(table.get(repaired)).toMatchObject({ data: { state: 'done' } })
        })
        expect([...store.table('knowledge_bases').entries()]).toMatchObject([
          [
            `${courseId}/1`,
            {
              data: {
                operationId: repaired,
                sources: [{ resultNumber: 1, fragmentCount: 1, indexedCount: 1 }],
              },
            },
          ],
        ])
      }

      /** @returns The admitted original operation, never a same-slot replacement. */
      async function resumeUnchanged() {
        await learnerStop()
        endBuildTurn(agent)
        const previewWithoutTurn = await call(ctx, agent, 'learn_preview', preview)
        expect(valueOf(previewWithoutTurn).answer).toMatchObject({
          scope: 'Продолжение построения. Фрагментов для построения: 1.',
        })
        expect(rendered(previewWithoutTurn)).not.toContain('localCoverage')
        const ready = await qualify()
        expect(ready).toMatchObject({
          failedChecks: [],
          scope: 'Продолжение построения. Фрагментов для построения: 1.',
        })
        const resumed = await call(
          ctx,
          agent,
          'learn_work_start',
          { kind: 'knowledge-base', courseId, previewId: textField(ready, 'previewId') },
          true,
        )
        expect(valueOf(resumed).answer).toMatchObject({
          result: 'applied',
          operation: { operationId, state: 'running' },
        })
        expect(handoffOf(resumed)).toMatchObject({
          collection,
          inputs: ['Readable paragraph.'],
          partId: 'p0001',
        })
        expect([...table.entries()]).toHaveLength(1)
        return resumed
      }

      /** Complete only missing indexes of the original reserved collection in a new native turn. */
      async function resumeSetup() {
        const metadata = setupMarker(courseId, 1, operationId)
        const info = (schema: typeof keywordSchema) => indexInfo(schema, false, metadata)
        const key = (name: string) =>
          curl('PUT', storePort, `${indexed}/index?wait=true`, 'store', {
            field_name: name,
            field_schema: 'keyword',
          })
        const exists = curl('GET', storePort, `${indexed}/exists`, 'store')
        const read = curl('GET', storePort, indexed, 'store')
        await run(exists, { result: { exists: false } })
        await run(curl('PUT', storePort, indexed, 'store', { ...indexProfile, metadata }), {
          result: true,
        })
        await run(read, info({}))
        await run(key('versionKey'), complete)

        const resumed = await resumeUnchanged()
        const [point] = pointsOf(handoffOf(resumed))
        expect(point).toEqual(preparedPoints[0])
        const replaySetup = async () => {
          await run(exists, { result: { exists: true } })
          await run(read, info({ versionKey: { data_type: 'keyword', points: 0 } }))
          const part = () => store.table('processing_parts').get(`${operationId}/p0001`)
          await run(embed(saved), embedded)
          expect(part()).toMatchObject({ data: { state: 'not-started' } })
          await run(curl('POST', storePort, `${indexed}/points/count`, 'store', { exact: true }), {
            result: { count: 0 },
          })
          await run(key('fragmentKind'), complete)
          await run(key('batchId'), complete)
          await run(embed(saved), embedded)
          expect(part()).toMatchObject({ data: { state: 'not-started' } })
          await run(read, info(keywordSchema))
        }
        await replaySetup()
        await run(embed(saved), embedded)
        await upsertFile(preparedPoints)
        await vi.waitFor(() => {
          expect(table.get(operationId)).toMatchObject({ data: { state: 'done' } })
        })
        expect([...table.entries()]).toHaveLength(1)
      }

      /** An exclusion narrows search immediately and invalidates publication even after embedding. */
      async function excludeActiveInput() {
        const [point] = preparedPoints
        const materialId = textField(field(point, 'payload'), 'materialId')
        await run(embed('Readable paragraph.'), embedded)
        const excluded = await call(ctx, agent, 'learn_material_write', {
          kind: 'update',
          courseId,
          materialId,
          excluded: true,
        })
        expect(valueOf(excluded).answer).toMatchObject({ materialId, state: 'excluded' })
        await upsertFile(preparedPoints)
        const result = await call(
          ctx,
          agent,
          'learn_material_read',
          { view: 'search', courseId, query: 'Readable' },
          true,
        )
        expect(valueOf(result).answer).toMatchObject({
          fragments: [],
          searchMode: 'words',
          knowledgeBase: { state: 'none', sources: [] },
        })
        expect(rendered(result)).not.toContain('localMeaning')
        expect(store.table('processing_parts').get(`${operationId}/p0001`)).toMatchObject({
          data: { state: 'processing' },
        })
        expect(store.table('knowledge_bases').get(`${courseId}/1`)).toMatchObject({
          data: { sources: [{ indexedCount: 0 }] },
        })
        await learnerStop()
      }

      function savedObject(row: unknown, key: string) {
        const value = field(row, key)
        assert(value && typeof value === 'object')
        return value
      }

      /** @returns Verification of a shipped preparation change through the controlled native fixture. */
      async function replaceModel() {
        const returning = scenario === 'retire an original model slot after returning to its alias'
        const deciding = scenario.includes('deciding acknowledgement')
        const controlledSwitch =
          deciding || scenario === 'qualify and query the exact prior model during a replacement'
        using selectedModel = vi.spyOn(LocalPreparation, 'selectedLocalSearchModel')
        const oldModel = {
          processorId: 'qwen-embedding',
          location: 'local' as const,
          modelName: controlledSwitch ? alias : 'Qwen3-Embedding-4B-Q4_K_M/0',
        }
        const baseKey = `${courseId}/1`
        const newNumber = returning ? 3 : 2
        const newKey = `${courseId}/${String(newNumber)}`
        await run(embed(saved), embedded)
        await upsertFile(preparedPoints)
        await vi.waitFor(() => {
          expect(table.get(operationId)).toMatchObject({ data: { state: 'done' } })
        })
        const priorBase = store.table('knowledge_bases').get(baseKey)
        const priorOperation = table.get(operationId)
        const published = controlledSwitch ? await publishProtectedHistory() : undefined
        /** @returns The independently retained original operation envelope for the history check. */
        async function preserveEarlierModel() {
          if (controlledSwitch) {
            selectedModel.mockReturnValue({ ...oldModel, modelName: alternate })
            return priorOperation
          }
          const baseData = savedObject(priorBase, 'data')
          const operationData = savedObject(priorOperation, 'data')
          const subject = savedObject(operationData, 'subject')
          const historical = {
            v: 1,
            owner: courseId,
            data: { ...operationData, subject: { ...subject, model: oldModel } },
          }
          if (returning) {
            await seedIntermediateModel(historical.data, baseData)
            return priorOperation
          }
          await table.put(operationId, historical)
          await store.table('knowledge_bases').put(baseKey, {
            v: 1,
            owner: courseId,
            data: { ...baseData, model: oldModel },
          })
          return historical
        }
        const preserved = await preserveEarlierModel()
        const opened = await reopen()
        const keep = [
          'courses',
          'plan_versions',
          'compositions',
          'step_contents',
          'processing_results',
          'material_versions',
        ] as const
        const protectedRows = (opening: typeof store) =>
          keep.map((name) => [...opening.table(name).entries()])
        const before = protectedRows(opened)
        async function expectProtectedHistory(opening: typeof store) {
          expect(protectedRows(opening)).toEqual(before)
          await published?.()
        }
        await expectProtectedHistory(opened)
        await call(ctx, agent, 'learn_course_read', { view: 'course', courseId })
        const newModel = controlledSwitch ? alternate : alias
        const selected = await qualify(newModel)
        const request = {
          kind: 'knowledge-base',
          courseId,
          previewId: textField(selected, 'previewId'),
        }
        const replacement = await call(ctx, agent, 'learn_work_start', request, true)
        const newHandoff = handoffOf(replacement)
        const newPoints = pointsOf(newHandoff)
        const newCollection = `dsh_learn__${courseId}__${String(newNumber)}`
        const newPath = `/collections/${newCollection}`
        expect(newHandoff).toMatchObject({
          collection: newCollection,
          inputs: ['Readable paragraph.'],
        })
        const search = () =>
          call(
            ctx,
            agent,
            'learn_material_read',
            { view: 'search', courseId, query: 'Readable' },
            true,
          )
        /** The old base alone may answer until the exact deciding record is confirmed. */
        async function verifyEarlier() {
          const earlier = await search()
          expect(valueOf(earlier).answer).toMatchObject({
            searchMode: 'words',
            knowledgeBase: {
              state: 'outdated',
              model: oldModel,
              reason:
                'Локальная пара прежней модели недоступна или её ответ не подтверждён. Использован поиск по словам.',
            },
          })
          expect(rendered(earlier)).not.toContain('localBaseRetirement')
          if (controlledSwitch) {
            const currentProbe = deciding
              ? earlier
              : await revalidateHistoricalProbe(search, earlier)
            await qualifyAnswering(currentProbe)
            await exactReplacementQuery(search, indexed, alias, preparedPoints)
          } else {
            expect(rendered(earlier)).not.toContain('localMeaning')
            expect(rendered(earlier)).not.toContain('localAnsweringProbe')
          }
        }
        await verifyEarlier()
        const nextId = textField(field(valueOf(replacement).answer, 'operation'), 'operationId')
        await prepareOwnedCollection(false, newPath, nextId)
        await run(embedWith(newModel, saved), { ...embedded, model: newModel })
        const target = deciding ? 'knowledge_bases' : 'operations'
        const uncertain = /acknowledgement|terminal mark/u.test(scenario)
        const noEffect = scenario.includes('had no effect')
        const writes = opened.table(target)
        const write = writes.put.bind(writes)
        using fault = vi.spyOn(writes, 'put')
        if (uncertain)
          fault.mockImplementationOnce(async (key, value) => {
            if (!noEffect) await write(key, value)
            throw Object.assign(new Error('Fixture acknowledgement was lost'), {
              code: 'unknown-state',
            })
          })
        await run(
          curl('PUT', storePort, `${newPath}/points?wait=true`, 'store', {
            points: newPoints.map((point) => ({
              id: textField(point, 'id'),
              payload: field(point, 'payload'),
              vector,
            })),
          }),
          complete,
        )
        const newId = textField(field(valueOf(replacement).answer, 'operation'), 'operationId')
        await vi.waitFor(() => {
          const base = opened.table('knowledge_bases').get(newKey)
          const completedAt = field(field(base, 'data'), 'completedAt')
          if (noEffect && target === 'knowledge_bases') expect(completedAt).toBeNull()
          else expect(typeof completedAt).toBe('string')
          if (uncertain) expect(fault).toHaveBeenCalledTimes(1)
          else
            expect(opened.table('operations').get(newId)).toMatchObject({ data: { state: 'done' } })
        })
        async function verifyUnknownDecision(switched: Awaited<ReturnType<typeof search>>) {
          expect(valueOf(switched).answer).toMatchObject({ knowledgeBase: { model: oldModel } })
          expect(rendered(switched)).not.toContain('localBaseRetirement')
          await exactReplacementQuery(search, indexed, alias, preparedPoints)
          fault.mockRestore()
          const reopened = await reopen()
          await expectProtectedHistory(reopened)
          await call(ctx, agent, 'learn_course_read', { view: 'course', courseId })
          await qualify(newModel)
          const recovered = await search()
          if (noEffect) {
            expect(valueOf(recovered).answer).toMatchObject({ knowledgeBase: { model: oldModel } })
            expect(rendered(recovered)).not.toContain('localBaseRetirement')
            await qualifyAnswering(recovered)
            await exactReplacementQuery(search, indexed, alias, preparedPoints)
          } else await exactReplacementQuery(search, newPath, alternate, newPoints)
        }
        /** The terminal metadata can lag or be already applied, but never restarts the build. */
        async function verifyTerminal() {
          expect(opened.table('operations').get(newId)).toMatchObject({
            data: { state: noEffect ? 'running' : 'done' },
          })
          fault.mockRestore()
          const reopened = await reopen()
          expect(reopened.table('operations').get(newId)).toMatchObject({
            data: {
              state: 'done',
              outcome: { kind: 'knowledge-base' },
              stopReason: null,
              closure: null,
            },
          })
        }
        /**
         * @param switched The public search after the replacement's deciding write.
         * @returns Verification of the exact new search, operation settlement or retirement.
         */
        async function verifySwitch(switched: Awaited<ReturnType<typeof search>>) {
          expect(valueOf(switched).answer).toMatchObject({ knowledgeBase: { operationId: null } })
          expect(rendered(switched)).toContain(newCollection)
          if (controlledSwitch) return exactReplacementQuery(search, newPath, alternate, newPoints)
          if (uncertain) {
            expect(rendered(switched)).not.toContain('localBaseRetirement')
            return verifyTerminal()
          }
          expect(rendered(switched)).toContain('localBaseRetirement')
          if (scenario === 'retire only the superseded model after switching')
            await expectBoundedRetirement()
          await exerciseRetirement(search, opened)
        }
        const switched = await search()
        await expectProtectedHistory(opened)
        expect(opened.table('operations').get(operationId)).toEqual(preserved)
        if (deciding) await verifyUnknownDecision(switched)
        else await verifySwitch(switched)
      }

      /**
       * Reuse the native probe recipe with the answering slot's own model and isolated collection.
       * @param reply Public search reply with a separate native qualification hint.
       */
      async function qualifyAnswering(reply: Awaited<ReturnType<typeof call>>) {
        const preparation = historicalProbe(reply)
        expect(preparation).toMatchObject({ model: alias })
        await probe(textField(preparation, 'previewId'), alias)
      }

      function historicalProbe(reply: Awaited<ReturnType<typeof call>>) {
        const suffix = rendered(reply).split('\n').at(-2)
        assert(suffix)
        return field(JSON.parse(suffix) as unknown, 'localAnsweringProbe')
      }

      /**
       * Keep an already fitting canonical words page when the optional native hint cannot fit.
       */
      async function expectBoundedRetirement() {
        const quote = `Needle ${'x'.repeat(38_650)}`
        const added = await call(ctx, agent, 'learn_material_write', {
          kind: 'add',
          courseId,
          source: { kind: 'chat-text', text: quote },
          title: 'Large exact result',
          addedBy: 'agent',
          purpose: 'fact-check',
        })
        const materialId = textField(valueOf(added).answer, 'materialId')
        try {
          const search = await call(
            ctx,
            agent,
            'learn_material_read',
            {
              view: 'search',
              courseId,
              query: 'Needle',
              materialId,
            },
            true,
          )
          expect(valueOf(search).answer).toMatchObject({
            searchMode: 'words',
            fragments: [{ text: quote }],
          })
          expect(rendered(search)).not.toContain('localBaseRetirement')
        } finally {
          valueOf(
            await call(ctx, agent, 'learn_material_write', {
              kind: 'update',
              courseId,
              materialId,
              excluded: true,
            }),
          )
        }
      }

      /**
       * Verify that exact replay keeps the pending probe while workspace and lease changes revoke it.
       * @param search The untouched addressed native search replay.
       * @param earlier The original pending historical probe in this same turn.
       * @returns The new scoped probe after returning to the original workspace.
       */
      async function revalidateHistoricalProbe(
        search: () => ReturnType<typeof call>,
        earlier: Awaited<ReturnType<typeof call>>,
      ) {
        const original = historicalProbe(earlier)
        expect(historicalProbe(await search())).toEqual(original)
        workspace = join(home, 'elsewhere')
        try {
          await run(curl('GET', modelPort, '/v1/models'), {}, 401)
          expect(historicalProbe(await search())).not.toEqual(original)
          const now = performance.now()
          using clock = vi.spyOn(performance, 'now')
          clock.mockReturnValue(now + 300_001)
          const next = historicalProbe(await search())
          expect(next).toMatchObject({ model: alias })
        } finally {
          workspace = home
        }
        return search()
      }

      /** @returns A Reading check for the published quote and its exact original result link. */
      async function publishProtectedHistory() {
        const materialId = textField(field(preparedPoints[0], 'payload'), 'materialId')
        const material = { materialId, materialVersion: 1 }
        const ref = {
          ...material,
          resultNumber: 1,
          fragmentKind: 'verbatim' as const,
          locator: { kind: 'unknown' as const, label: 'unknown', start: null, end: null },
        }
        const quote = '> Readable paragraph.'
        const first = publication('Published source lesson', quote, 0)
        const authoring = ctx.get('dshLearnPrivateStore') as {
          publishCourseContent(request: typeof first): Promise<unknown>
        }
        await expect(authoring.publishCourseContent(first)).resolves.toMatchObject({
          kind: 'confirmed',
        })
        // The narrow authored fixture publishes text, not citations. Seed the link in its real records.
        const plans = store.table('plan_versions')
        const planKey = `${courseId}/1`
        const plan = plans.get(planKey)
        const planEnvelope = savedObject({ record: plan }, 'record')
        const planData = savedObject(plan, 'data')
        const [module] = first.plan.modules
        assert(module)
        await plans.put(planKey, {
          ...planEnvelope,
          data: {
            ...planData,
            materials: [material],
            modules: [{ ...module, fromModelKnowledge: false, sources: [ref] }],
          },
        })
        const contents = store.table('step_contents')
        const [row] = [...contents.entries()]
        assert(row)
        const [key, record] = row
        const envelope = savedObject({ record }, 'record')
        const data = savedObject(record, 'data')
        const blocks = field(data, 'blocks')
        assert(Array.isArray(blocks))
        const [block] = blocks as unknown[]
        assert(block && typeof block === 'object')
        await contents.put(key, {
          ...envelope,
          data: { ...data, blocks: [{ ...block, sources: [ref] }] },
        })
        return async () => {
          const reading = ctx.get('dshLearn') as {
            getStep(request: GetStepRequest): Promise<unknown>
          }
          expect(
            await reading.getStep({ courseId, stepId, stepVersion: 1, presentationRevision: 0 }),
          ).toMatchObject({
            courseTitle: 'Published source lesson',
            stepId,
            stepVersion: 1,
            lesson: { moduleId: stepId, lessonId: stepId },
            blocks: [{ markdown: quote, sources: [{ ref }] }],
          })
        }
      }

      /**
       * Verify exact coverage, query preparation, collection and saved citation through native dispatch.
       * @param search The exact addressed native search replay.
       * @param path Collection path expected independently of the handoff.
       * @param model Exact expected embedding alias.
       * @param points Controlled native store's original confirmed points.
       */
      async function exactReplacementQuery(
        search: () => ReturnType<typeof call>,
        path: string,
        model: string,
        points: readonly unknown[],
      ) {
        const prepared = field(
          JSON.parse(rendered(await search()).split('\n')[6] ?? '{}') as unknown,
          'localMeaning',
        )
        expect(prepared).toMatchObject({ collection: path.slice('/collections/'.length) })
        await run(curl('POST', storePort, `${path}/points`, 'store', coverageFor(points)), {
          result: points,
        })
        await count(path, points)
        await verifySearchVectors(path)
        const expectedInput =
          'Instruct: Given a web search query, retrieve relevant passages that answer the query\nQuery:Readable'
        const meaning = field(
          JSON.parse(rendered(await search()).split('\n')[6] ?? '{}') as unknown,
          'localMeaning',
        )
        expect(meaning).toMatchObject({
          embedding: { model, input: [expectedInput], encoding_format: 'float' },
        })
        await run(embedWith(model, expectedInput), { ...embedded, model })
        const groups = savedObject(meaning, 'groupBody')
        await run(
          curl('POST', storePort, `${path}/points/query/groups`, 'store', {
            query: vector,
            ...groups,
          }),
          {
            result: { groups: points.map((point) => groupOf(point, 0.9)) },
          },
        )
        expect(valueOf(await search()).answer).toMatchObject({
          searchMode: 'meaning',
          fragments: [
            {
              text: 'Readable paragraph.',
              title: 'Source',
              foundBy: 'meaning',
              resultNumber: 1,
              version: { materialVersion: 1 },
              position: 0,
              fragmentKind: 'verbatim',
            },
          ],
        })
      }

      /**
       * Seed an independently completed intermediate slot before the real return build.
       * @param operation The first native operation's strict completed fields with the synthetic model.
       * @param base The first native base's confirmed source pins.
       */
      async function seedIntermediateModel(operation: object, base: object) {
        const intermediateId = 'c7967aba-0916-46ce-a29a-c3a20ede21a4'
        const previewId = '357ac878-6491-4044-84b8-165389ec7cd0'
        const at = new Date(Date.parse(textField(operation, 'updatedAt')) + 1).toISOString()
        const starts = field(operation, 'starts')
        assert(Array.isArray(starts))
        const [start] = starts as unknown[]
        assert(start && typeof start === 'object')
        await table.put(intermediateId, {
          v: 1,
          owner: courseId,
          data: {
            ...operation,
            baseNumber: 2,
            operationId: intermediateId,
            createdAt: at,
            updatedAt: at,
            finishedAt: at,
            starts: [{ ...start, previewId, requestedAt: at }],
          },
        })
        const parts = store.table('processing_parts')
        const first = savedObject(parts.get(`${operationId}/p0001`), 'data')
        await parts.put(`${intermediateId}/p0001`, {
          v: 1,
          owner: courseId,
          data: { ...first, operationId: intermediateId, updatedAt: at },
        })
        await store.table('knowledge_bases').put(`${courseId}/2`, {
          v: 1,
          owner: courseId,
          data: {
            ...base,
            baseNumber: 2,
            operationId: intermediateId,
            completedAt: at,
            updatedAt: at,
            model: field(field(operation, 'subject'), 'model'),
          },
        })
      }

      /**
       * Publish a new collection using its genuine native portion and confirmed point metadata.
       * @param model The exact fixture-selected alias that is qualified through the native probe.
       * @param path The independently expected numbered collection path.
       * @param input Exact text the model should receive from the latest saved result.
       * @returns Only the points actually handed off and written in this build.
       */
      async function publishRotationSlot(model: string, path: string, input: string) {
        const selected = await qualify(model)
        const started = await call(
          ctx,
          agent,
          'learn_work_start',
          {
            kind: 'knowledge-base',
            courseId,
            previewId: textField(selected, 'previewId'),
          },
          true,
        )
        const number = textField(field(valueOf(started).answer, 'operation'), 'operationId')
        const next = handoffOf(started)
        expect(next).toMatchObject({
          collection: path.slice('/collections/'.length),
          inputs: [input],
        })
        const points = pointsOf(next)
        await prepareOwnedCollection(false, path, number)
        await run(embedWith(model, input), { ...embedded, model })
        await run(
          curl('PUT', storePort, `${path}/points?wait=true`, 'store', {
            points: points.map((point) => ({
              id: textField(point, 'id'),
              payload: field(point, 'payload'),
              vector,
            })),
          }),
          complete,
        )
        await vi.waitFor(() => {
          expect(table.get(number)).toMatchObject({ data: { state: 'done' } })
        })
        return points
      }

      /** Three native publications leave two exact old slots; a refusal for one grants no authority. */
      async function retireIndependentSecondSlot() {
        await run(embed(saved), embedded)
        await upsertFile(preparedPoints)
        await vi.waitFor(() => {
          expect(table.get(operationId)).toMatchObject({ data: { state: 'done' } })
        })
        const materialId = textField(field(preparedPoints[0], 'payload'), 'materialId')
        const versionKey = `${courseId}/${materialId}/1`
        const secondText = 'Saved second result.'
        await saveSecondResult(versionKey, [
          {
            locator: { kind: 'unknown', label: 'unknown', start: null, end: null },
            fragmentKind: 'verbatim',
            processingKind: null,
            recognised: false,
            checkOriginal: false,
            text: secondText,
            imageFileId: null,
            area: null,
          },
        ])
        const second = `/collections/dsh_learn__${courseId}__2`
        const third = `/collections/dsh_learn__${courseId}__3`
        const selected = LocalPreparation.selectedLocalSearchModel()
        using model = vi.spyOn(LocalPreparation, 'selectedLocalSearchModel')
        model.mockReturnValue({ ...selected, modelName: alternate })
        endBuildTurn(agent)
        const secondPoints = await publishRotationSlot(alternate, second, secondText)
        model.mockReturnValue(selected)
        endBuildTurn(agent)
        await publishRotationSlot(alias, third, secondText)
        const lostPin = scenario === 'retire the second slot after a missing first saved pin'
        if (lostPin) await store.table('processing_results').delete(`${versionKey}/1`)
        const bases = store.table('knowledge_bases')
        const firstKey = `${courseId}/1`
        const first = bases.get(firstKey)
        const newest = bases.get(`${courseId}/3`)
        const search = () =>
          call(
            ctx,
            agent,
            'learn_material_read',
            { view: 'search', courseId, query: 'Saved' },
            true,
          )
        const hint = async () => {
          const output = rendered(await search())
            .split('\n')
            .at(-2)
          assert(output)
          return field(JSON.parse(output) as unknown, 'localBaseRetirement')
        }
        if (!lostPin) {
          expect(await hint()).toMatchObject({
            path: `${indexed}/points`,
            body: coverageFor(preparedPoints),
          })
          await refuseFirstObservation(hint)
        } else await hint()
        expect(await hint()).toMatchObject({
          path: `${second}/points`,
          body: coverageFor(secondPoints),
        })
        const beforeDelete = bodies
        await run(curl('DELETE', storePort, indexed, 'store'), { result: true }, 200, 0, true)
        expect(bodies).toBe(beforeDelete)
        await run(curl('POST', storePort, `${second}/points`, 'store', coverageFor(secondPoints)), {
          result: secondPoints,
        })
        await vi.waitFor(async () => {
          expect(await hint()).toMatchObject({
            path: `${second}/points/count`,
            body: { exact: true },
          })
        })
        await run(curl('POST', storePort, `${second}/points/count`, 'store', { exact: true }), {
          result: { count: 1 },
        })
        await vi.waitFor(async () => {
          expect(await hint()).toMatchObject({ method: 'DELETE', path: second })
        })
        await run(curl('DELETE', storePort, second, 'store'), { result: true })
        expect(bases.get(`${courseId}/2`)).toMatchObject({
          data: { retirement: { phase: 'attempted', replacementBaseNumber: 3 } },
        })
        await run(curl('GET', storePort, `${second}/exists`, 'store'), {
          result: { exists: false },
        })
        await vi.waitFor(() => {
          expect(bases.get(`${courseId}/2`)).toMatchObject({
            data: { retirement: { phase: 'absent' } },
          })
        })
        expect(bases.get(firstKey)).toEqual(first)
        expect(field(first, 'data')).not.toHaveProperty('retirement')
        expect(bases.get(`${courseId}/3`)).toEqual(newest)
      }

      /** @param hint The same current native retirement proposal, independent of the search data. */
      async function refuseFirstObservation(hint: () => Promise<unknown>) {
        const read = curl(
          'POST',
          storePort,
          `${indexed}/points`,
          'store',
          coverageFor(preparedPoints),
        )
        if (scenario === 'retire the second slot after a missing first collection') {
          await run(read, {}, 404)
          return
        }
        await run(read, { result: preparedPoints })
        await vi.waitFor(async () => {
          expect(await hint()).toMatchObject({ path: `${indexed}/points/count` })
        })
        await run(curl('POST', storePort, `${indexed}/points/count`, 'store', { exact: true }), {
          result: { count: 0 },
        })
        endBuildTurn(agent)
        await qualify()
      }

      /**
       * Assert receipt order and the destination of every destructive command independently.
       * @param search The same public native search invocation.
       * @param opened The independently observed temporary store.
       */
      async function exerciseRetirement(
        search: () => ReturnType<typeof call>,
        opened: typeof store,
      ) {
        const pointsRequest = {
          ids: preparedPoints.map((point) => textField(point, 'id')),
          with_payload: true,
          with_vector: false,
        }
        const deletion = curl('DELETE', storePort, indexed, 'store')
        await run(curl('POST', storePort, `${indexed}/points`, 'store', pointsRequest), {
          result: preparedPoints,
        })
        await vi.waitFor(async () => {
          expect(rendered(await search())).toContain(`${indexed}/points/count`)
        })
        const foreign = scenario.includes('unowned point')
        await run(curl('POST', storePort, `${indexed}/points/count`, 'store', { exact: true }), {
          result: { count: foreign ? 2 : 1 },
        })
        const bases = opened.table('knowledge_bases')
        const key = `${courseId}/1`
        if (foreign) {
          const stillAnswers = rendered(await search())
          expect(stillAnswers).toContain(`dsh_learn__${courseId}__2`)
          expect(stillAnswers).not.toContain('localBaseRetirement')
          const executed = bodies
          await run(deletion, { result: true }, 200, 0, true)
          expect(bodies).toBe(executed)
          expect(field(bases.get(key), 'data')).not.toHaveProperty('retirement')
          return
        }
        await vi.waitFor(async () => {
          expect(rendered(await search())).toContain('"method":"DELETE"')
        })
        if (scenario.includes('unknown retirement mark')) {
          const nativePut = bases.put.bind(bases)
          using fault = vi.spyOn(bases, 'put').mockImplementationOnce(async (seen, record) => {
            expect(seen).toBe(key)
            await nativePut(seen, record)
            throw Object.assign(new Error('Fixture lost retirement mark acknowledgement'), {
              code: 'unknown-state',
            })
          })
          const before = bodies
          await run(deletion, { result: true }, 200, 0, true)
          await run(deletion, { result: true }, 200, 0, true)
          expect(bodies).toBe(before)
          expect(fault).toHaveBeenCalledOnce()
          expect(bases.get(key)).toMatchObject({ data: { retirement: { phase: 'attempted' } } })
          const stillAnswers = rendered(await search())
          expect(stillAnswers).toContain(`dsh_learn__${courseId}__2`)
          expect(stillAnswers).not.toContain('localBaseRetirement')
          return
        }
        await run(deletion, {}, 500)
        const returning = scenario === 'retire an original model slot after returning to its alias'
        expect(bases.get(key)).toMatchObject({
          data: {
            retirement: {
              phase: 'attempted',
              replacementBaseNumber: 2,
              ...(returning && { replacementOperationId: 'c7967aba-0916-46ce-a29a-c3a20ede21a4' }),
            },
          },
        })
        const dispatched = bodies
        await run(deletion, { result: true }, 200, 0, true)
        expect(bodies).toBe(dispatched)
        if (scenario.includes('after reopen')) {
          const reopened = await reopen()
          await call(ctx, agent, 'learn_course_read', { view: 'course', courseId })
          const afterReopen = bodies
          await run(deletion, { result: true }, 200, 0, true)
          expect(bodies).toBe(afterReopen)
          await qualify()
          expect(rendered(await search())).not.toContain('localBaseRetirement')
          expect(reopened.table('knowledge_bases').get(key)).toMatchObject({
            data: { retirement: { phase: 'attempted' } },
          })
          const afterQualification = bodies
          await run(deletion, { result: true }, 200, 0, true)
          expect(bodies).toBe(afterQualification)
          await run(curl('DELETE', storePort, `/collections/dsh_learn__${stepId}__1`, 'store'), {
            result: true,
          })
          await run(curl('DELETE', storePort, '/collections/unrelated', 'store'), { result: true })
          expect(bodies).toBe(afterQualification + 2)
          return
        }
        expect(rendered(await search())).toContain(`${indexed}/exists`)
        await run(curl('GET', storePort, `${indexed}/exists`, 'store'), {
          result: { exists: true },
        })
        expect(bases.get(key)).toMatchObject({ data: { retirement: { phase: 'attempted' } } })
        await run(curl('GET', storePort, `${indexed}/exists`, 'store'), {
          result: { exists: false },
        })
        await vi.waitFor(() => {
          expect(bases.get(key)).toMatchObject({ data: { retirement: { phase: 'absent' } } })
        })
        const nextRetirement = await search()
        if (returning)
          expect(rendered(nextRetirement)).toContain(`dsh_learn__${courseId}__2/points`)
        else {
          expect(rendered(nextRetirement)).not.toContain('localBaseRetirement')
          await reopen()
          const afterAbsence = bodies
          await run(deletion, { result: true }, 200, 0, true)
          expect(bodies).toBe(afterAbsence)
        }
      }

      /** Verify both observed commands and the native answer independently of the Qdrant substitute. */
      async function searchAfterPublication() {
        const request = {
          view: 'search',
          courseId,
          query: ' anchor ',
          fragmentKind: 'verbatim',
          limit: 5,
        }
        const search = (query = request.query) =>
          call(ctx, agent, 'learn_material_read', { ...request, query }, true)
        const early = await search()
        expect(valueOf(early).answer).toMatchObject({
          searchMode: 'words',
          knowledgeBase: { state: 'building' },
        })
        expect(rendered(early)).not.toContain('localMeaning')
        const added = await call(ctx, agent, 'learn_material_write', {
          kind: 'add',
          courseId,
          source: { kind: 'chat-text', text: 'Anchor in an unindexed source.' },
          title: 'Unindexed',
          addedBy: 'agent',
          purpose: 'basis',
        })
        const unindexed = textField(valueOf(added).answer, 'materialId')
        await run(embed(...expectedInputs), {
          model: alias,
          data: expectedInputs.map((_, index) => ({ index, embedding: vector })),
        })
        await upsertFile(preparedPoints)
        await vi.waitFor(() => {
          expect(table.get(operationId)).toMatchObject({ data: { state: 'done' } })
        })
        const listed = await call(ctx, agent, 'learn_material_read', {
          view: 'list',
          courseId,
          addedBy: 'learner',
        })
        const { answer: listing } = valueOf(listed)
        expect(listing).toMatchObject({
          items: [],
          total: 0,
          knowledgeBase: { state: 'outdated', operationId: null },
        })
        const sources = field(field(listing, 'knowledgeBase'), 'sources')
        assert(Array.isArray(sources))
        expect(sources).toHaveLength(2)
        expect(sources).toContainEqual({
          version: { materialId: unindexed, materialVersion: 1 },
          title: 'Unindexed',
          indexedCount: 0,
          fragmentCount: 1,
        })
        const indexedId = textField(field(preparedPoints[0], 'payload'), 'materialId')
        expect(sources).toContainEqual({
          version: { materialId: indexedId, materialVersion: 1 },
          title: 'Source',
          indexedCount: 3,
          fragmentCount: 3,
        })
        const addressed = await call(ctx, agent, 'learn_course_read', { view: 'course', courseId })
        expect(valueOf(addressed).answer).toMatchObject({ operations: [] })
        expect(field(valueOf(addressed).answer, 'missingForPlan')).not.toContain('knowledge-base')
        expect(valueOf(await search()).answer).toMatchObject({
          searchMode: 'words',
          knowledgeBase: {
            state: 'none',
            operationId: null,
            sources: [
              { fragmentCount: 3, indexedCount: 0 },
              { fragmentCount: 1, indexedCount: 0 },
            ],
          },
        })
        const [start, tail, first, second] = preparedPoints
        const materialId = textField(field(tail, 'payload'), 'materialId')
        expect(groupOf(start, 0).id).toBe(groupOf(tail, 0).id)
        expect(groupOf(first, 0).id).not.toBe(groupOf(second, 0).id)
        await qualify()
        const publishedPreview = await show()
        expect(valueOf(publishedPreview).answer).toMatchObject({
          failedChecks: [{ code: 'processor-not-ready' }],
        })
        expect(rendered(publishedPreview)).toContain('localCoverage')
        expect(() => checkedQualification(publishedPreview, 'build', courseId)).toThrow()
        expect(() => checkedQualification(publishedPreview, 'search', 'another-course')).toThrow()
        expect(checkedQualification(publishedPreview, 'search', courseId)).toMatchObject({
          failedChecks: [{ code: 'processor-not-ready' }],
        })
        valueOf(await call(ctx, sibling, 'learn_course_read', { view: 'course', courseId }))
        const otherChat = await call(ctx, sibling, 'learn_material_read', request, true)
        expect(valueOf(otherChat).answer).toMatchObject({ searchMode: 'words' })
        expect(rendered(otherChat)).not.toContain('localMeaning')
        const coverageBody = coverageFor(preparedPoints)
        const coverage = curl('POST', storePort, `${indexed}/points`, 'store', coverageBody)
        const initial = await search()
        const initialData = rendered(initial).split('\n')[6]
        assert(initialData)
        expect(JSON.parse(initialData) as unknown).toEqual({
          localMeaning: { collection: `dsh_learn__${courseId}__1`, coverageBody },
        })
        expect(coverageBody.ids).toHaveLength(4)
        expect(new Set(coverageBody.ids).size).toBe(4)
        const verifiedSearch = async (query = request.query, datatype = 'float32') => {
          await search(query)
          await run(coverage, { result: preparedPoints })
          const counted = rendered(await search(query)).split('\n')[6]
          assert(counted)
          expect(JSON.parse(counted) as unknown).toEqual({
            localMeaning: { collection, countBody: countBodyFor(batchOf(start)) },
          })
          await count(indexed, preparedPoints)
          const compatibility = rendered(await search(query)).split('\n')[6]
          assert(compatibility)
          expect(JSON.parse(compatibility) as unknown).toEqual({
            localMeaning: { collection, verifyVectors: true },
          })
          await verifySearchVectors(indexed, datatype)
          return search(query)
        }
        const pending = await verifiedSearch()
        const incompatible = await verifiedSearch('unindexed', 'uint8')
        expect(rendered(incompatible)).not.toContain('localMeaning')
        expect(valueOf(incompatible).answer).toMatchObject({
          searchMode: 'words',
          fragments: [{ foundBy: 'words' }],
        })
        await verifiedSearch()
        const malformedCount = 'anchor with a malformed count'
        await search(malformedCount)
        await run(curl('POST', storePort, `${indexed}/points`, 'store', coverageFor([start])), {
          result: preparedPoints,
        })
        expect(rendered(await search(malformedCount))).toContain('coverageBody')
        await run(coverage, { result: preparedPoints })
        await run(
          curl('POST', storePort, `${indexed}/points/count`, 'store', countBodyFor(batchOf(start))),
          {
            result: { count: '4' },
          },
        )
        const malformed = await search(malformedCount)
        expect(rendered(malformed)).not.toContain('localMeaning')
        expect(valueOf(malformed).answer).toMatchObject({ searchMode: 'words' })
        await search('unaccounted point in the owned batch')
        await run(coverage, { result: preparedPoints })
        const exactBatch = countBodyFor(batchOf(start))
        await run(
          curl('POST', storePort, `${indexed}/points/count`, 'store', {
            ...exactBatch,
            exact: false,
          }),
          { result: { count: preparedPoints.length } },
        )
        expect(rendered(await search('unaccounted point in the owned batch'))).toContain(
          'countBody',
        )
        await count(indexed, preparedPoints, preparedPoints.length + 1)
        const unaccounted = await search('unaccounted point in the owned batch')
        expect(rendered(unaccounted)).not.toContain('localMeaning')
        expect(valueOf(unaccounted).answer).toMatchObject({ searchMode: 'words' })
        for (const [query, result, status] of [
          ['anchor lost span', [start, first, second], 200],
          ['anchor unknown', preparedPoints, 500],
          [
            'anchor mismatched proof',
            [start, first, { payload: field(first, 'payload'), id: textField(second, 'id') }, tail],
            200,
          ],
          [
            'anchor wrong identity',
            [start, first, { payload: field(second, 'payload'), id: 'foreign-point-id' }, tail],
            200,
          ],
        ] as const) {
          await search(query)
          await run(coverage, { result }, status)
          if (query === 'anchor lost span') await count(indexed, preparedPoints, result.length)
          const words = await search(query)
          expect(rendered(words)).not.toContain('localMeaning')
          expect(valueOf(words).answer).toMatchObject({
            searchMode: 'words',
            knowledgeBase: {
              state: 'none',
              sources: [
                { fragmentCount: 3, indexedCount: 0 },
                { fragmentCount: 1, indexedCount: 0 },
              ],
            },
          })
        }
        const fallback = valueOf(pending).answer
        expect(fallback).toMatchObject({
          searchMode: 'words',
          nextOffset: null,
          knowledgeBase: {
            state: 'outdated',
            sources: [
              {
                version: { materialId: unindexed, materialVersion: 1 },
                indexedCount: 0,
                fragmentCount: 1,
              },
            ],
          },
        })
        expect(fallback).not.toHaveProperty('localMeaning')
        const data = rendered(pending).split('\n')[6]
        assert(data)
        const filter = {
          must: [
            { key: 'courseId', match: { value: courseId } },
            { key: 'baseNumber', match: { value: 1 } },
            {
              should: [
                {
                  must: [
                    { key: 'versionKey', match: { value: `${materialId}/1` } },
                    { key: 'resultNumber', match: { value: 1 } },
                    {
                      key: 'batchId',
                      match: { value: textField(field(tail, 'payload'), 'batchId') },
                    },
                    { key: 'position', range: { gte: 0, lte: 2 } },
                  ],
                },
              ],
            },
            { key: 'fragmentKind', match: { value: 'verbatim' } },
            { has_id: preparedPoints.map((point) => textField(point, 'id')) },
          ],
        }
        const grouped = {
          group_by: 'fragmentKey',
          group_size: 1,
          limit: 3,
          with_payload: true,
          with_vector: false,
          params: { exact: false, hnsw_ef: 128, quantization: { ignore: true } },
          filter,
        }
        const exactGroup = { ...grouped, params: { exact: true, quantization: { ignore: true } } }
        const instruction =
          'Instruct: Given a web search query, retrieve relevant passages that answer the query\nQuery:'
        expect(JSON.parse(data) as unknown).toEqual({
          localMeaning: {
            collection: `dsh_learn__${courseId}__1`,
            embedding: { model: alias, input: [`${instruction}anchor`], encoding_format: 'float' },
            groupBody: grouped,
          },
        })
        const path = `${indexed}/points/query/groups`
        const candidate = {
          result: { groups: [groupOf(tail, 0.9), groupOf(second, 0.7), groupOf(first, 0.7)] },
        }
        await verifiedSearch()
        await run(curl('GET', modelPort, '/v1/models', 'model'), { data: [{ id: alias }] })
        await run(embed('anchor'), embedded)
        await run(embed(`${instruction}anchor`).replace(':19081/', ':19099/'), embedded)
        await run(curl('POST', storePort, path, 'store', { query: vector, ...grouped }), candidate)
        expect(valueOf(await search()).answer).toMatchObject({ searchMode: 'words' })
        await run(embed(`${instruction}anchor`), embedded)
        await run(
          curl('POST', storePort, path, 'store', { query: vector, ...grouped, filter: {} }),
          candidate,
        )
        expect(valueOf(await search()).answer).toMatchObject({ searchMode: 'words' })
        await run(curl('POST', storePort, path, 'store', { query: vector, ...grouped }), candidate)
        const result = await search()
        const { answer } = valueOf(result)
        expect(answer).toMatchObject({
          searchMode: 'meaning',
          nextOffset: null,
          fragments: [
            {
              text: `${longLine}${meaningTail}`,
              position: 0,
              title: 'Source',
              foundBy: 'meaning',
              resultNumber: 1,
              version: { materialId, materialVersion: 1 },
              fragmentKind: 'verbatim',
              locator: { kind: 'unknown', label: 'unknown', start: null, end: null },
            },
            { text: equalPassage, position: 1, foundBy: 'meaning' },
            { text: equalPassage, position: 2, foundBy: 'meaning' },
            { text: 'Anchor in an unindexed source.', position: 0, foundBy: 'words' },
          ],
        })
        expect(rendered(result)).not.toMatch(
          /localMeaning|127\.0\.0\.1|"score"|"vector"|"fragmentKey"/u,
        )
        await verifiedSearch('foreign result')
        await run(embed(`${instruction}foreign result`), embedded)
        const group = groupOf(tail, 0.9)
        const [hit] = group.hits
        assert(hit)
        const foreign = { ...group, hits: [{ ...hit, payload: { resultNumber: 2 } }] }
        const invalidResult = {
          result: { groups: [foreign, groupOf(second, 0.7), groupOf(first, 0.7)] },
        }
        await run(
          curl('POST', storePort, path, 'store', { query: vector, ...grouped }),
          invalidResult,
        )
        await run(
          curl('POST', storePort, path, 'store', { query: vector, ...exactGroup }),
          invalidResult,
        )
        expect(valueOf(await search('foreign result')).answer).toMatchObject({
          searchMode: 'words',
          fragments: [],
        })
        await verifiedSearch('incomplete')
        await run(embed(`${instruction}incomplete`), { model: alias, data: [] })
        expect(rendered(await search('incomplete'))).not.toContain('localMeaning')
        await verifiedSearch('short index')
        await run(embed(`${instruction}short index`), embedded)
        const short = { result: { groups: [groupOf(tail, 0.9)] } }
        await run(curl('POST', storePort, path, 'store', { query: vector, ...grouped }), short)
        await run(curl('POST', storePort, path, 'store', { query: vector, ...exactGroup }), short)
        const shortContinuation = await search('short index')
        const remainder = {
          ...exactGroup,
          limit: 2,
          filter: {
            ...filter,
            must_not: [{ key: 'fragmentKey', match: { any: [group.id] } }],
          },
        }
        const shortData = rendered(shortContinuation).split('\n')[6]
        assert(shortData)
        expect(JSON.parse(shortData) as unknown).toEqual({
          localMeaning: { collection: `dsh_learn__${courseId}__1`, groupBody: remainder },
        })
        await run(curl('POST', storePort, path, 'store', { query: vector, ...remainder }), {
          result: { groups: [groupOf(second, 0.7), groupOf(first, 0.7)] },
        })
        expect(valueOf(await search('short index')).answer).toMatchObject({
          searchMode: 'meaning',
          fragments: [{ position: 0 }, { position: 1 }, { position: 2 }],
        })
        for (const [query, groups] of [
          ['no more progress', []],
          ['too many groups', candidate.result.groups],
        ] as const) {
          await verifiedSearch(query)
          await run(embed(`${instruction}${query}`), embedded)
          await run(curl('POST', storePort, path, 'store', { query: vector, ...grouped }), short)
          await run(curl('POST', storePort, path, 'store', { query: vector, ...exactGroup }), short)
          await run(curl('POST', storePort, path, 'store', { query: vector, ...remainder }), {
            result: { groups },
          })
          const fallback = await search(query)
          expect(rendered(fallback)).not.toContain('localMeaning')
          expect(valueOf(fallback).answer).toMatchObject({
            searchMode: 'words',
            knowledgeBase: { reason: expect.stringContaining('не подтверждён') as unknown },
          })
        }
        await verifiedSearch('foreign point')
        await run(embed(`${instruction}foreign point`), embedded)
        const invalidPoint = {
          result: {
            groups: [
              { ...group, hits: [{ ...hit, id: 'foreign-point-id' }] },
              groupOf(second, 0.7),
              groupOf(first, 0.7),
            ],
          },
        }
        await run(
          curl('POST', storePort, path, 'store', { query: vector, ...grouped }),
          invalidPoint,
        )
        await run(
          curl('POST', storePort, path, 'store', { query: vector, ...exactGroup }),
          invalidPoint,
        )
        expect(valueOf(await search('foreign point')).answer).toMatchObject({ searchMode: 'words' })
        await verifiedSearch('foreground rejected')
        await run(embed(`${instruction}foreground rejected`), embedded, 401)
        expect(rendered(await search('foreground rejected'))).not.toContain('localMeaning')
        await run(curl('POST', storePort, path, 'store', { query: vector, ...grouped }), candidate)
        expect(valueOf(await search('foreground rejected')).answer).toMatchObject({
          searchMode: 'words',
        })
        await verifiedSearch('cancelled')
        const abortQuery = new AbortController()
        commandSignal = abortQuery.signal
        cancelBody = abortQuery
        await run(embed(`${instruction}cancelled`), embedded, 200, 0, true)
        cancelBody = undefined
        commandSignal = new AbortController().signal
        expect(rendered(await search('cancelled'))).not.toContain('localMeaning')
        // A cancelled older dispatch must not close a replacement query in the same live turn.
        const lateQuery = new AbortController()
        const entered = Promise.withResolvers<undefined>()
        const release = Promise.withResolvers<undefined>()
        await verifiedSearch('superseded query')
        const removeDelay = ctx.on('tools/execute', async (invocation, next) => {
          if (invocation.name === 'bash') {
            entered.resolve(undefined)
            await release.promise
          }
          return next()
        })
        commandSignal = lateQuery.signal
        const cancelledReply = run(embed(`${instruction}superseded query`), embedded, 200, 0, true)
        try {
          await entered.promise
          expect(rendered(await search('replacement query'))).toContain('localMeaning')
        } finally {
          lateQuery.abort()
          release.resolve(undefined)
          removeDelay()
          await cancelledReply
          commandSignal = new AbortController().signal
        }
        await verifiedSearch('replacement query')
        await run(embed(`${instruction}replacement query`), embedded)
        await run(curl('POST', storePort, path, 'store', { query: vector, ...grouped }), candidate)
        expect(valueOf(await search('replacement query')).answer).toMatchObject({
          searchMode: 'meaning',
        })
        {
          using unreadable = vi
            .spyOn(store.table('knowledge_bases'), 'entries')
            .mockImplementation(() => {
              throw new Error('Unsettled answering base fixture')
            })
          expect(valueOf(await search('unverified history')).answer).toMatchObject({
            searchMode: 'words',
            knowledgeBase: {
              reason:
                'Локальная пара поиска недоступна или её ответ не подтверждён. Использован поиск по словам.',
            },
          })
          expect(unreadable).toHaveBeenCalled()
        }
        await verifiedSearch('workspace')
        await run(embed(`${instruction}workspace`), embedded)
        workspace = join(home, 'elsewhere')
        await run(curl('POST', storePort, path, 'store', { query: vector, ...grouped }), candidate)
        workspace = home
        await run(curl('POST', storePort, path, 'store', { query: vector, ...grouped }), candidate)
        expect(valueOf(await search('workspace')).answer).toMatchObject({ searchMode: 'words' })
        const now = performance.now()
        using clock = vi.spyOn(performance, 'now')
        clock.mockReturnValue(now + 300_001)
        expect(rendered(await search('expired lease'))).not.toContain('localMeaning')
      }
      /** Return a tied occurrence beyond the first native rank window, before the final tie sort. */
      async function searchAcrossTieWindows() {
        const allPoints: unknown[] = []
        let window = handoff
        for (let offset = 0; offset < 64; offset += 16) {
          const end = offset + 16
          for (let start = offset; start < end; start += 4) {
            const inputs = lines.slice(start, start + 4)
            await run(embed(...inputs), {
              model: alias,
              data: inputs.map((_, index) => ({ index, embedding: vector })),
            })
          }
          allPoints.push(...pointsOf(window))
          if (end < 64) window = handoffOf(await startWork())
        }
        await upsertFile(allPoints)
        await vi.waitFor(() => {
          expect([...store.table('knowledge_bases').entries()]).toMatchObject([
            [expect.any(String), { data: { sources: [{ fragmentCount: 65, indexedCount: 64 }] } }],
          ])
        })
        expect(handoffOf(await startWork())).toMatchObject({ inputs: ['Last paragraph.'] })
        await prepareCollection(true)
        await run(embed(last), {}, 400)
        await vi.waitFor(() => {
          expect(table.get(operationId)).toMatchObject({ data: { state: 'failed' } })
        })
        const search = (query = 'ties') =>
          call(
            ctx,
            agent,
            'learn_material_read',
            { view: 'search', courseId, query, limit: 5 },
            true,
          )
        const prepared = (result: Awaited<ReturnType<typeof search>>) => {
          const data = rendered(result).split('\n')[6]
          assert(data)
          return field(JSON.parse(data) as unknown, 'localMeaning')
        }
        const verifiedSearch = async (query = 'ties') => {
          for (const points of [allPoints.slice(0, 32), allPoints.slice(32)]) {
            await search(query)
            await run(curl('POST', storePort, `${indexed}/points`, 'store', coverageFor(points)), {
              result: points,
            })
          }
          await count(indexed, allPoints)
          await verifySearchVectors(indexed)
          return search(query)
        }
        const waiting = await verifiedSearch()
        expect(valueOf(waiting).answer).toMatchObject({
          searchMode: 'words',
          knowledgeBase: {
            state: 'failed',
            operationId,
            sources: [{ indexedCount: 64, fragmentCount: 65 }],
          },
        })
        const pending = prepared(waiting)
        const body = field(pending, 'groupBody')
        assert(body && typeof body === 'object')
        expect(body).toMatchObject({ limit: 50 })
        const firstGroups = allPoints
          .slice(1, 51)
          .reverse()
          .map((point) => groupOf(point, 0.55))
        await run(
          embed(
            'Instruct: Given a web search query, retrieve relevant passages that answer the query\nQuery:ties',
          ),
          embedded,
        )
        const path = `${indexed}/points/query/groups`
        await run(curl('POST', storePort, path, 'store', { query: vector, ...body }), {
          result: { groups: firstGroups },
        })
        const exact = { ...body, params: { exact: true, quantization: { ignore: true } } }
        expect(prepared(await search())).toEqual({ collection, groupBody: exact })
        await run(curl('POST', storePort, path, 'store', { query: vector, ...exact }), {
          result: { groups: firstGroups },
        })
        const continuation = prepared(await search())
        expect(continuation).not.toHaveProperty('embedding')
        const lastBody = field(continuation, 'groupBody')
        assert(lastBody && typeof lastBody === 'object')
        expect(lastBody).toMatchObject({
          limit: 14,
          filter: {
            must_not: [
              {
                key: 'fragmentKey',
                match: { any: expect.arrayContaining([firstGroups[0]?.id]) as unknown },
              },
            ],
          },
        })
        const rest = [allPoints[0], ...allPoints.slice(51)].map((point) => groupOf(point, 0.55))
        await run(curl('POST', storePort, path, 'store', { query: vector, ...lastBody }), {
          result: { groups: rest },
        })
        expect(valueOf(await search()).answer).toMatchObject({
          searchMode: 'meaning',
          nextOffset: null,
          fragments: lines
            .slice(0, 5)
            .map((text, position) => ({ position, text, foundBy: 'meaning' })),
        })
        const nextQuery = 'ranked'
        await verifiedSearch(nextQuery)
        await run(
          embed(
            `Instruct: Given a web search query, retrieve relevant passages that answer the query\nQuery:${nextQuery}`,
          ),
          embedded,
        )
        const nonTied = allPoints
          .slice(0, 50)
          .map((point, position) => groupOf(point, 1 - position / 100))
        await run(curl('POST', storePort, path, 'store', { query: vector, ...body }), {
          result: { groups: nonTied },
        })
        const boundedRank = await search(nextQuery)
        expect(rendered(boundedRank)).toContain('bounded planner ranking, not an exact cutoff')
        expect(valueOf(boundedRank).answer).toMatchObject({
          searchMode: 'meaning',
          fragments: lines.slice(0, 5).map((text, position) => ({ position, text })),
        })

        // Even positive progress cannot establish the rank forever on short windows.
        await verifiedSearch('bounded')
        await run(
          embed(
            'Instruct: Given a web search query, retrieve relevant passages that answer the query\nQuery:bounded',
          ),
          embedded,
        )
        await run(curl('POST', storePort, path, 'store', { query: vector, ...body }), {
          result: { groups: [groupOf(allPoints[0], 0.55)] },
        })
        for (let window = 0; window < 8; window++) {
          const next = field(prepared(await search('bounded')), 'groupBody')
          assert(next && typeof next === 'object')
          await run(curl('POST', storePort, path, 'store', { query: vector, ...next }), {
            result: { groups: [groupOf(allPoints[window], 0.55)] },
          })
        }
        const bounded = await search('bounded')
        expect(rendered(bounded)).not.toContain('localMeaning')
        expect(valueOf(bounded).answer).toMatchObject({ searchMode: 'words' })
        await resumeAfterRank(allPoints)
      }

      /** Complete the native lookup, count, embedding and rank chain without a material filter. */
      async function searchLargeCorpus() {
        // Existing acknowledged record writer prepares the corpus; the test does not repeat
        // hundreds of already tested upsert/embedding commands to set up a search regression.
        const fence = createGenerationFence(
          readStoreGeneration(store.table('store_state').get('profile')),
        )
        const inventory = inspectPublicationInventory(store)
        const writer = createRecordWriter(store, fence, (owner) => inventory.course(owner).scope)
        const records = bindKnowledgeBaseRecords(store, writer, {
          pending: () => undefined,
          canChange: () => true,
        })
        const admitted = records.read(courseId).builds[0]
        assert(admitted)
        const pin = admitted.base.sources[0]
        assert(pin)
        const fragments = scenario === frameEdge ? frameFragments : corpusFragments
        const source = {
          ...pin,
          title: 'Source',
          fragments: fragments.map((fragment, position) => ({
            ...fragment,
            imageId: null,
            position,
          })),
        }
        const all = admitted.parts.flatMap((part) => {
          const prepared = LocalPreparation.prepareLocalPortion(admitted.base, part, source)
          assert(prepared)
          return prepared.passages.map(({ point }) => point)
        })
        const updatedAt = new Date().toISOString()
        const rows = admitted.parts.map((part) => ({ ...part, state: 'read', updatedAt }) as const)
        for (const part of rows) await records.recordPart(part, commandSignal)
        await records.recordProgress(admitted.base, rows, updatedAt, commandSignal)
        const completed = records.read(courseId).builds[0]?.operation
        assert(completed?.state === 'done')
        await records.decide(completed, commandSignal)
        if (scenario === frameEdge) {
          await searchNearFrameLimit(all)
          return
        }
        expect(all).toHaveLength(2_002)
        expect(new Set(all.map(({ id }) => id)).size).toBe(2_002)
        const search = (query = 'semantic-only') =>
          call(
            ctx,
            agent,
            'learn_material_read',
            {
              view: 'search',
              courseId,
              query,
              limit: 5,
            },
            true,
          )
        const pending = async (query?: string) => {
          const result = await search(query)
          const frames = rendered(result).split('\n')
          const data = frames[6]
          assert(data, 'The bounded native handoff must be visible')
          return field(JSON.parse(data) as unknown, 'localMeaning')
        }
        using derive = vi.spyOn(LocalPreparation, 'bindLocalPortions')
        expect(await pending()).toMatchObject({ coverageBody: coverageFor(all.slice(0, 32)) })
        const derivations = derive.mock.calls.length
        expect(await pending()).toMatchObject({ coverageBody: coverageFor(all.slice(0, 32)) })
        expect(derive).toHaveBeenCalledTimes(derivations)
        const path = resultFilePath(pin.version.materialId, 2)
        const original = await readFile(path)
        const changed = Buffer.from(original)
        const textKey = '"text":"'
        const fieldStart = original.indexOf(`${textKey}Corpus passage 0.`)
        assert(fieldStart >= 0, 'The fixture result must contain the first corpus passage')
        // Change just the first ASCII letter of the text, not its size or JSON structure.
        changed[fieldStart + textKey.length] = 0x63
        await writeFile(path, changed)
        try {
          const failure = await search()
          expect(failure).toMatchObject({
            isError: true,
            error: { info: { code: 'dsh-learn/content-unavailable' } },
          })
          expect(rendered(failure)).toContain('"reason":"record-damaged"')
        } finally {
          await writeFile(path, original)
        }
        expect(await pending('another semantic request')).toMatchObject({
          coverageBody: coverageFor(all.slice(0, 32)),
        })
        expect(derive.mock.calls.length).toBeGreaterThan(derivations)
        expect(await pending()).toMatchObject({ coverageBody: coverageFor(all.slice(0, 32)) })
        const restoredDerivations = derive.mock.calls.length
        for (let offset = 0; offset < all.length; offset += 32) {
          const window = all.slice(offset, offset + 32)
          expect(await pending()).toMatchObject({ coverageBody: coverageFor(window) })
          await run(curl('POST', storePort, `${indexed}/points`, 'store', coverageFor(window)), {
            result: window,
          })
        }
        expect(derive).toHaveBeenCalledTimes(restoredDerivations)
        await count(indexed, all)
        await verifySearchVectors(indexed)
        expect(await pending()).toHaveProperty('embedding')
        const query = Array.from({ length: 2560 }, (_, index) => Number(index === 0))
        await run(
          embed(
            'Instruct: Given a web search query, retrieve relevant passages that answer the query\nQuery:semantic-only',
          ),
          { model: alias, data: [{ index: 0, embedding: query }] },
        )
        const parts = new Map(
          admitted.parts.map((part) => [`${operationId}/${part.partId}`, part.fragmentRange]),
        )
        function rankScore(position: number, textStart: number) {
          if (position === 49) return textStart === 0 ? 0.8 : 0.99
          if (position === 98) return textStart === 0 ? 0.7 : 0.1
          return position === 51 || position === 1_999 ? 0.9 : 0.3
        }
        /**
         * @param window The fixture's own points against which the native command is checked.
         */
        async function rankPartition(window: typeof all) {
          const groups = new Map<string, ReturnType<typeof groupOf>>()
          const batches = new Map<string, string>()
          for (const point of window) {
            const { batchId, versionKey, position, textStart } = point.payload
            batches.set(batchId, versionKey)
            const score = rankScore(position, textStart)
            const group = groupOf(point, score)
            const prior = groups.get(group.id)
            const priorScore = prior?.hits[0]?.score ?? 0
            if (!prior || priorScore < score) groups.set(group.id, group)
          }
          const body = {
            group_by: 'fragmentKey',
            group_size: 1,
            limit: groups.size,
            with_payload: true,
            with_vector: false,
            params: { exact: false, hnsw_ef: 128, quantization: { ignore: true } },
            filter: {
              must: [
                { key: 'courseId', match: { value: courseId } },
                { key: 'baseNumber', match: { value: 1 } },
                {
                  should: [...batches].map(([batchId, versionKey]) => {
                    const range = parts.get(batchId)
                    assert(range)
                    return {
                      must: [
                        { key: 'versionKey', match: { value: versionKey } },
                        { key: 'resultNumber', match: { value: 2 } },
                        { key: 'batchId', match: { value: batchId } },
                        { key: 'position', range: { gte: range.first, lte: range.last } },
                      ],
                    }
                  }),
                },
                { has_id: window.map(({ id }) => id) },
              ],
            },
          }
          expect(await pending()).toStrictEqual({ collection, groupBody: body })
          const command = curl('POST', storePort, `${indexed}/points/query/groups`, 'store', {
            query,
            ...body,
          })
          expect(Buffer.byteLength(command)).toBeLessThan(96_000)
          await run(command, { result: { groups: [...groups.values()].reverse() } })
        }
        for (let offset = 0; offset < all.length; offset += 50)
          await rankPartition(all.slice(offset, offset + 50))
        expect(valueOf(await search()).answer).toMatchObject({
          searchMode: 'meaning',
          fragments: [49, 51, 1_999, 98, 0].map((position) => ({
            position,
            text: corpusLines[position],
          })),
        })
      }

      /** @param points Exact saved points including all spans of each whole result. */
      async function searchNearFrameLimit(
        points: NonNullable<
          ReturnType<typeof LocalPreparation.prepareLocalPortion>
        >['passages'][number]['point'][],
      ) {
        const search = () =>
          call(
            ctx,
            agent,
            'learn_material_read',
            { view: 'search', courseId, query: 'semantic-only', limit: 5 },
            true,
          )
        for (let offset = 0; offset < points.length; offset += 32) {
          await search()
          const window = points.slice(offset, offset + 32)
          await run(curl('POST', storePort, `${indexed}/points`, 'store', coverageFor(window)), {
            result: window,
          })
        }
        await count(indexed, points)
        await verifySearchVectors(indexed)
        await search()
        await run(
          embed(
            'Instruct: Given a web search query, retrieve relevant passages that answer the query\nQuery:semantic-only',
          ),
          embedded,
        )
        const groupBody = async () => {
          const frame = rendered(await search()).split('\n')[6]
          assert(frame, 'The same native query must request its next rank window')
          const meaning = savedObject(JSON.parse(frame) as unknown, 'localMeaning')
          expect(meaning).not.toHaveProperty('embedding')
          return savedObject(meaning, 'groupBody')
        }
        const rank = (positions: number[], body: object) => {
          const groups = positions.map((position, index) => {
            const point = points.find(({ payload }) => payload.position === position)
            assert(point)
            return groupOf(point, 1 - index * 0.01)
          })
          return run(
            curl('POST', storePort, `${indexed}/points/query/groups`, 'store', {
              query: vector,
              ...body,
            }),
            { result: { groups } },
          )
        }
        const planned = await groupBody()
        expect(planned).toMatchObject({ limit: 50, params: { exact: false, hnsw_ef: 128 } })
        const known = Array.from({ length: 50 }, (_, index) => index)
        await rank(known, planned)
        const exact = await groupBody()
        expect(exact).toEqual({
          ...planned,
          params: { exact: true, quantization: { ignore: true } },
        })
        expect(rendered(await search())).not.toContain('bounded planner ranking')
        const selected = [0, 1, 2, 3, 50]
        await rank([...selected, ...known.slice(5)], exact)
        const result = await search()
        expect(valueOf(result).answer).toMatchObject({
          searchMode: 'meaning',
          fragments: selected.map((position) => ({
            position,
            text: frameTexts[position],
            resultNumber: 2,
          })),
        })
        expect(rendered(result).length).toBeLessThanOrEqual(40_000)
      }

      /**
       * @param path The collection whose exact point coverage and counts were just observed.
       * @param datatype The reported original vector type, independently of rescoring.
       */
      async function verifySearchVectors(path: string, datatype = 'float32') {
        await run(curl('GET', storePort, path, 'store'), {
          result: { config: { params: { vectors: { size: 2560, distance: 'Cosine', datatype } } } },
        })
      }

      /**
       * The next deliberate resume keeps the first confirmed portion and sends only the last.
       * @param allPoints The controlled index's 64 actual, distinct previously acknowledged points.
       */
      async function resumeAfterRank(allPoints: unknown[]) {
        endBuildTurn(agent)
        await qualify()
        for (const known of [allPoints.slice(0, 32), allPoints.slice(32)]) {
          await show()
          await run(curl('POST', storePort, `${indexed}/points`, 'store', coverageFor(known)), {
            result: known,
          })
        }
        await count(indexed, allPoints)
        const resumePreview = valueOf(await show()).answer
        expect(resumePreview).toMatchObject({
          scope: 'Продолжение построения. Фрагментов для построения: 1.',
          failedChecks: [],
        })
        const resumeRequest = {
          kind: 'knowledge-base',
          courseId,
          previewId: textField(resumePreview, 'previewId'),
        }
        const resume = () => call(ctx, agent, 'learn_work_start', resumeRequest, true)
        const resumed = await resume()
        expect(valueOf(resumed).answer).toMatchObject({
          result: 'applied',
          operation: { operationId, state: 'running' },
        })
        const lastPortion = handoffOf(resumed)
        expect(lastPortion).toMatchObject({ inputs: ['Last paragraph.'], total: 1 })
        await prepareCollection(true)
        await run(embed(last), embedded)
        const newPoints = pointsOf(lastPortion)
        await upsertFile(newPoints)
        const finalPoints = [...newPoints, ...allPoints]
        for (const offset of [0, 32, 64]) {
          const window = finalPoints.slice(offset, offset + 32)
          await vi.waitFor(async () => {
            expect(handoffOf(await resume())).toMatchObject({ coverageBody: coverageFor(window) })
          })
          await run(curl('POST', storePort, `${indexed}/points`, 'store', coverageFor(window)), {
            result: window,
          })
        }
        await vi.waitFor(() => {
          expect(table.get(operationId)).toMatchObject({ data: { state: 'done' } })
        })
        expect([...table.entries()]).toHaveLength(1)
        expect(store.table('knowledge_bases').get(`${courseId}/1`)).toMatchObject({
          data: { sources: [{ fragmentCount: 65, indexedCount: 65 }] },
        })
      }
      /** Exercise the remaining native route after the preliminary qualification and setup. */
      async function completeScenario() {
        if (successive || long) await completeWindows()
        else if (scenario === 'overlapping embedding capture') await competeForEmbedding()
        else if (scenario.endsWith('during the mark acknowledgement'))
          await interruptWhileAcknowledgingMark()
        else if (scenario.startsWith('processing mark ')) await markWithoutAcknowledgement()
        else if (scenario === 'learner stop queued before confirmation')
          await stopWhileConfirmationWaits()
        else if (scenario.startsWith('learner stop')) await stopBeforePoints()
        else if (scenario === 'cancellation after the embedding body starts')
          await cancelWhileEmbedding()
        else if (scenario === 'embedding tool failure') await rejectUnavailableEmbedding()
        else await onePortion()
      }
      /** Select the native scenario after the common probe and start steps. */
      async function searchOrComplete() {
        const searches: Partial<Record<typeof scenario, () => Promise<void>>> = {
          'meaning search after publication': searchAfterPublication,
          'retire only the superseded model after switching': replaceModel,
          'retire an original model slot after returning to its alias': replaceModel,
          'retire the second slot after a missing first collection': retireIndependentSecondSlot,
          'retire the second slot after an unproved count across turns':
            retireIndependentSecondSlot,
          'retire the second slot after a missing first saved pin': retireIndependentSecondSlot,
          'do not repeat a superseded DELETE after reopen': replaceModel,
          'refuse superseded cleanup when an unowned point remains': replaceModel,
          'refuse superseded cleanup after an unknown retirement mark': replaceModel,
          'answer with the old model after an unknown deciding acknowledgement': replaceModel,
          'qualify and query the exact prior model during a replacement': replaceModel,
          'keep the answering model when the unknown deciding acknowledgement had no effect':
            replaceModel,
          'answer with the new model after an unknown terminal mark': replaceModel,
          'settle an unknown terminal mark that had no effect': replaceModel,
          'reconcile new saved input in the same base': reconcileNewInput,
          'reprove coverage when one historical repair result becomes unreadable':
            reconcileNewInput,
          'remove exact excluded points on the next admitted build': reconcileNewInput,
          'restore an excluded source before its admitted cleanup': reconcileNewInput,
          'refuse excluded cleanup when its exact historical result changes': reconcileNewInput,
          'keep exact inherited proof after workspace loss on the start acknowledgement':
            reconcileNewInput,
          'finish verified repair after an unknown base write': reconcileNewInput,
          'keep the base undecided when explicit retry loses its publication acknowledgement':
            reconcileNewInput,
          'do not dispatch the deciding retry after its final scope check loses the workspace':
            reconcileNewInput,
          'do not finish verified repair when workspace is lost during the start acknowledgement':
            reconcileNewInput,
          'do not finish verified repair when another course replaces the native qualification':
            reconcileNewInput,
          'keep the deciding publication when workspace is lost on its acknowledgement':
            reconcileNewInput,
          'refuse a shortened deciding readback for inherited points': reconcileNewInput,
          'refuse a same-size deciding readback with a foreign point': reconcileNewInput,
          'reuse an unchanged passage when a saved result moves it': reconcileNewResult,
          'keep an incomplete mixed mutation unsettled': reconcileNewResult,
          'delete only the exact disappeared passage on a deliberate same-base repair':
            reconcileNewResult,
          'publish admitted exact cleanup after unrelated saved content arrives':
            reconcileNewResult,
          'continue the original numbered result after a newer saved result arrives':
            reconcileNewResult,
          'rebuild from the current result when the earlier saved result is unreadable':
            reconcileNewResult,
          'settle a lagging terminal mark before replacing the answering base': replaceLaggingOwner,
          'revoke the old portion after exclusion and restoration between samples':
            excludeAndRestore,
          'refuse a stale empty-coverage display in a second native chat': staleEmptyCoverage,
          'fail a mixed payload that exceeds the REST ceiling only with its metadata':
            reconcileNewResult,
          'remove an indexed subtitle when confirmed video speech carries its exact cues':
            cleanupRedundantSubtitle,
          'refuse an admitted cleanup when its exact speech witness changes':
            cleanupRedundantSubtitle,
          'refuse a repeated inline cleanup when its witness is lost during capture':
            cleanupRedundantSubtitle,
          'refuse a repeated scoped-file cleanup when its witness is lost during capture':
            cleanupRedundantSubtitle,
          'verify the exact retained cleanup carrier once': cleanupRedundantSubtitle,
          'remove exact old speech after an eligible video publishes a verified empty result':
            cleanupRedundantSubtitle,
          'revoke an admitted subtitle when confirmed video speech supersedes its cues':
            cleanupRedundantSubtitle,
          'exclude the admitted material before a late portion returns': excludeActiveInput,
          'retry an interrupted first portion only after exact observation':
            retryInterruptedPortion,
          'rebuild a missing collection with the original point identity': rebuildMissingCollection,
          'keep recovery blocked on a malformed missing-collection response':
            rebuildMissingCollection,
          'keep recovery blocked on a truncated missing-collection response':
            rebuildMissingCollection,
          'resume an unchanged stopped first build without a replacement operation': async () => {
            await resumeUnchanged()
          },
          'stable ties across grouped rank windows': searchAcrossTieWindows,
          'meaning ranks the full large corpus': searchLargeCorpus,
          [frameEdge]: searchLargeCorpus,
        }
        const execute = searches[scenario] ?? completeScenario
        await execute()
      }
      function collectionCase() {
        if (scenario === resumeSetupCase) return resumeSetup
        if (scenario.startsWith('collection ') || scenario === 'payload index unacknowledged')
          return rejectCollectionSetup
      }
      const check = collectionCase()
      if (check) {
        await check()
        return
      }
      await prepareCollection(scenario === 'keep the verified legacy index configuration unchanged')
      const failure = embeddingFailures[scenario]
      if (failure) {
        const [http, exit, detail, malformed] = failure
        if (exit === 28) await timeoutWhileSettling()
        else
          await run(
            embed(saved),
            malformed ?? { model: alias, data: [{ index: 0, embedding: [0.125] }] },
            http,
            exit,
          )
        await checkFailed(detail)
        if (scenario === 'embedding 400') {
          await run(embed(saved), embedded)
          expect([...store.table('processing_parts').entries()]).toMatchObject([
            [expect.any(String), { data: { state: 'not-started' } }],
          ])
        }
      } else if (scenario === 'complete points exceed the pinned REST ceiling')
        await rejectOversizedPortion()
      else if (scenario === 'competing upsert after definite no launch')
        await competingUnlaunchedUpsert()
      else await searchOrComplete()
    } finally {
      offPolicy()
      closeCommand()
      closeFs()
      closeWorkspace()
      closeRegistry()
    }
  })
})
