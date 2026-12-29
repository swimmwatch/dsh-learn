import assert from 'node:assert/strict'
import { mkdtemp, realpath, rm } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

import { expect, test, vi } from 'vitest'

import { apply } from '../../packages/learn/src/host/index.ts'
import type { MaterialOutputEvidence } from '../../packages/learn/src/host/materials/service/authorize-material-output.ts'
import * as continuation from '../../packages/learn/src/host/materials/tools/material-continuation.ts'
import type { prepareMaterialGapQuestion } from '../../packages/learn/src/host/materials/tools/material-gap-question.ts'
import * as recipient from '../../packages/learn/src/host/materials/tools/material-recipient.ts'
import type { StoreReadiness } from '../../packages/learn/src/host/storage/store-readiness.ts'
import { courseId, initializeProfile } from '../fixtures/storage/course-crash-profile.ts'
import { type Context, withNativeStore } from './fixtures/native-store.ts'

type Batch = Parameters<Context['tools']['execute']>[0]
type Agent = NonNullable<Batch['agent']>
type Call = Batch['calls'][number]
type Session = Agent['session']
type Message = Extract<Awaited<ReturnType<Session['readEvents']>>[number], { type: 'user/message' }>
type Questions = NonNullable<
  Parameters<typeof prepareMaterialGapQuestion<Agent>>[0]['userQuestions']
>
type Plugin<T> = { default: new (ctx: Context) => T }
const resolve = createRequire(new URL('../../packages/learn/package.json', import.meta.url)).resolve
const load = async <T>(name: string) => (await import(pathToFileURL(resolve(name)).href)) as T
const secret = 'Synthetic integral identity not present in the registry or material metadata.'
const addressed = '00000000-0000-4000-8000-000000000001'
const pdfText = 'Owned synthetic PDF explains integration and its slope.'

function chat(ctx: Context, id: string) {
  const sessionId = id as Agent['session']['id']
  const selected = { provider: 'fixture-provider-label' } as NonNullable<
    ReturnType<Agent['model']['current']>
  >
  const session: Pick<
    Session,
    'id' | 'header' | 'requestHeader' | 'inheritedEventCount' | 'readEvents'
  > = {
    id: sessionId,
    header: { id: sessionId } as Session['header'],
    requestHeader: () => undefined,
    inheritedEventCount: 0 as Session['inheritedEventCount'],
    readEvents: () => Promise.resolve([]),
  }
  return {
    ctx,
    model: { current: () => selected } as Agent['model'],
    session: session as Session,
  } as Agent
}

async function call(ctx: Context, agent: Agent, name: string, request: object) {
  const {
    results: [first],
  } = await ctx.tools.execute({
    agent,
    calls: [
      { type: 'tool-call', id: name as Call['id'], name, arguments: JSON.stringify({ request }) },
    ],
    signal: new AbortController().signal,
  })
  assert(first)
  return first.result
}

function valueOf(result: Awaited<ReturnType<typeof call>>) {
  assert(!result.isError)
  const { value } = result
  assert(value && typeof value === 'object' && 'answer' in value)
  return value
}

function rendered(result: Awaited<ReturnType<typeof call>>) {
  assert.equal(result.content.length, 1)
  const [block] = result.content
  assert(block?.type === 'text')
  return block.text
}

/** @param run Test body through native tool dispatch and the ordinary mounted Host. */
async function mounted(
  run: (ctx: Context, owner: Agent, sibling: Agent, home: string) => Promise<void>,
) {
  const home = await realpath(await mkdtemp(join(tmpdir(), 'learn-material-chat-')))
  const dir = join(home, 'profiles', 'test-profile')
  try {
    await initializeProfile(home)
    await withNativeStore(join(dir, 'dsh-learn', 'courses.sqlite'), async (_facility, ctx) => {
      const tools = await load<Plugin<Context['tools']>>('@deepseek-ai/dsh-tools')
      const skills = await load<Plugin<Context['skills']>>('@deepseek-ai/dsh-skill')
      const { NativeToolRegistry } = await load<{
        NativeToolRegistry: new () => Parameters<Context['tools']['setRoot']>[0]
      }>('@deepseek-ai/dsh-tools/pipeline')
      const owner = chat(ctx, 'fixture-material-owner')
      const sibling = chat(ctx, 'fixture-material-sibling')
      const agents = [owner, sibling]
      ctx.provide('agents', {
        list: () => agents,
        get: (id: string) => agents.find(({ session }) => session.id === id),
      })
      ctx.provide('profileContext', { home, name: 'test-profile', dir })
      ctx.provide('sessionQuery', {
        listSessions: () =>
          Promise.resolve(agents.map(({ session }) => ({ header: session.header }))),
      })
      ctx.provide('systemPrompt', {
        tools: () => () => undefined,
        getSectionOrder: () => 0,
        section: () => () => undefined,
      })
      const infrastructure = ctx.plugin(async (scope) => {
        await scope.plugin(tools.default)
        await scope.plugin(skills.default)
      })
      await infrastructure
      ctx.tools.setRoot(new NativeToolRegistry())
      const mount = ctx.plugin({ apply })
      try {
        await mount
        const readiness = ctx.get('dshLearnStoreReadiness') as StoreReadiness
        expect(await readiness.wait()).toBe('ready')
        await run(ctx, owner, sibling, home)
      } finally {
        await mount.dispose()
        await infrastructure.dispose()
      }
    })
  } finally {
    await rm(home, { recursive: true, force: true })
  }
}

// A failure changes registration or composition, not the standalone material service rules.
test('adds and lists safe material metadata only after the native course stage', async () => {
  await mounted(async (ctx, agent, sibling) => {
    const list = { view: 'list', courseId }
    expect(await call(ctx, agent, 'learn_material_read', list)).toMatchObject({
      isError: true,
      error: { info: { code: 'UNKNOWN_TOOL' } },
    })
    expect(await call(ctx, agent, 'learn_course_read', { view: 'course', courseId })).toMatchObject(
      { isError: false },
    )
    const add = await call(ctx, agent, 'learn_material_write', {
      kind: 'add',
      courseId,
      source: { kind: 'chat-text', text: secret },
      purpose: 'fact-check',
      title: 'Synthetic note',
      addedBy: 'learner',
    })
    expect(add).toMatchObject({
      isError: false,
      value: {
        answer: {
          title: 'Synthetic note',
          addedBy: 'agent',
          state: 'recorded',
          completeness: 'full',
        },
      },
    })
    expect(JSON.stringify(add)).not.toContain(secret)
    const page = await call(ctx, agent, 'learn_material_read', list)
    expect(page).toMatchObject({
      isError: false,
      value: {
        answer: {
          total: 1,
          items: [{ title: 'Synthetic note' }],
          knowledgeBase: { state: 'none' },
        },
      },
    })
    expect(JSON.stringify(page)).not.toContain(secret)
    expect(await call(ctx, sibling, 'learn_material_read', list)).toMatchObject({
      isError: true,
      error: { info: { code: 'UNKNOWN_TOOL' } },
    })
  })
})

// Failure changes which ready reader the Host invokes for the admitted format, not a parser rule.
test('dispatches the existing format readers without claiming unread media or damaged packages', async () => {
  const plain = 'Joint measure is defined on a synthetic sample space.'
  const captions = 'Rendered fixture caption.'
  const sources = [
    ['ready.txt', plain, 'ready.txt', 'full', []],
    [
      'page.html',
      `<html><head><title>Joint measure &amp; examples</title></head><body><main>${`${plain} `.repeat(5)}</main></body></html>`,
      'Joint measure & examples',
      'full',
      [],
    ],
    ['notes.srt', `1\n00:00:00,000 --> 00:00:02,000\n${captions}\n`, 'notes.srt', 'full', []],
    ['talk.vtt', `WEBVTT\n\n00:00:00.000 --> 00:00:02.000\n${captions}\n`, 'talk.vtt', 'full', []],
    ['broken.docx', 'Invalid Word package', 'broken.docx', 'none', ['file-damaged']],
    ['broken.pptx', 'Invalid presentation package', 'broken.pptx', 'none', ['file-damaged']],
    ['image.png', 'Image fixture', 'image.png', 'none', ['image-not-analysed']],
    ['voice.wav', 'Audio fixture', 'voice.wav', 'none', ['speech-not-analysed']],
    [
      'screen.mp4',
      'Video fixture',
      'screen.mp4',
      'none',
      ['speech-not-analysed', 'image-not-analysed'],
    ],
    ['unknown.ext', 'Unknown fixture', 'unknown.ext', 'none', ['format-unsupported']],
  ] as const
  await mounted(async (ctx, agent, _sibling, home) => {
    expect(await call(ctx, agent, 'learn_course_read', { view: 'course', courseId })).toMatchObject(
      { isError: false },
    )
    for (const [file, input, title, completeness, reasons] of sources) {
      using fixture = suppliedFile(ctx, agent, home, Buffer.from(input), file)
      const { location } = fixture
      const add = await call(ctx, agent, 'learn_material_write', {
        kind: 'add',
        courseId,
        source: { kind: 'file', location },
        addedBy: 'learner',
        purpose: 'basis',
      })
      expect(add).toMatchObject({
        value: {
          answer: { title, completeness, gaps: reasons.map((reason) => ({ reason })) },
        },
      })
      expect(rendered(add)).not.toContain(input)
    }
    const forbiddenLink = await call(ctx, agent, 'learn_material_write', {
      kind: 'add',
      courseId,
      source: { kind: 'link', location: 'http://127.0.0.1:0/owned-denied' },
      addedBy: 'agent',
      purpose: 'basis',
    })
    expect(forbiddenLink).toMatchObject({
      isError: true,
      error: { info: { code: 'dsh-learn/material-unavailable' } },
    })
    expect(rendered(forbiddenLink)).toContain('address-not-allowed')
  })
})

// Failure changes the composed acquisition and source role, not the native filesystem adapter.
test('adds a scoped source-course file with its two mandatory gaps and no private source facts', async () => {
  await mounted(async (ctx, agent, _sibling, home) => {
    await call(ctx, agent, 'learn_course_read', { view: 'course', courseId })
    const name = 'owned-course-private.txt'
    using fixture = suppliedFile(ctx, agent, home, Buffer.from(secret), name)
    const added = await call(ctx, agent, 'learn_material_write', {
      kind: 'add',
      courseId,
      source: { kind: 'source-course', location: fixture.location },
      title: 'Imported course source',
      addedBy: 'learner',
      purpose: 'basis',
    })
    expect(added).toMatchObject({
      isError: false,
      value: {
        answer: {
          kind: 'source-course',
          title: 'Imported course source',
          addedBy: 'learner',
          completeness: 'partial',
          gaps: [
            {
              reason: 'no-access',
              locator: { label: 'Уроки курса, которые не добавлены отдельно' },
            },
            {
              reason: 'source-checks-missing',
              locator: { label: 'Проверки заданий исходного курса' },
            },
          ],
        },
      },
    })
    for (const privateFact of [home, name, secret])
      expect(JSON.stringify(added)).not.toContain(privateFact)
  })
})

// Failure changes a native material request boundary or its safe field-level error frame.
test('rejects nonowned variants and preserves only safe material validation paths', async () => {
  await mounted(async (ctx, agent) => {
    expect(await call(ctx, agent, 'learn_course_read', { view: 'course', courseId })).toMatchObject(
      { isError: false },
    )
    for (const [name, request, path] of [
      ['learn_material_read', { view: 'search', courseId }, 'request.view'],
      ['learn_material_write', { kind: 'refresh', courseId }, 'request.kind'],
      ['learn_material_write', { kind: 'update', courseId, materialId: addressed }, 'request'],
      [
        'learn_material_decide',
        { kind: 'gaps', courseId, materialIds: [addressed, addressed] },
        'request.materialIds.1',
      ],
    ] as const) {
      const result = await call(ctx, agent, name, request)
      expect(result).toMatchObject({
        isError: true,
        error: { info: { code: 'dsh-learn/invalid-input' } },
      })
      expect(rendered(result)).toContain(`"path":"${path}"`)
    }
    const unknownKey = 'outside-authority-fixture'
    const result = await call(ctx, agent, 'learn_material_write', {
      kind: 'add',
      courseId,
      source: { kind: 'file', [unknownKey]: secret },
      addedBy: 'agent',
      purpose: 'basis',
    })
    expect(result).toMatchObject({
      isError: true,
      error: { info: { code: 'dsh-learn/invalid-input' } },
    })
    expect(rendered(result)).toContain('"path":"request.source.*"')
    expect(rendered(result)).not.toContain(unknownKey)
    expect(rendered(result)).not.toContain(secret)
  })
})

/**
 * @param blankPages Number of unread pages appended to the one readable synthetic page.
 * @returns Owned PDF bytes with independent readable and unread places.
 */
function ownedPdf(blankPages: number) {
  const page = '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 400 400]'
  const body = `BT /F1 8 Tf 20 100 Td (${pdfText}) Tj ET`
  const pages = Array.from({ length: blankPages }, (_, index) => `${String(index + 6)} 0 R`)
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    `<< /Type /Pages /Kids [3 0 R ${pages.join(' ')}] /Count ${String(blankPages + 1)} >>`,
    `${page} /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>`,
    `<< /Length ${String(body.length)} >>\nstream\n${body}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    ...pages.map(() => `${page} >>`),
  ]
  let bytes = '%PDF-1.4\n'
  const offsets = ['0000000000 65535 f \n']
  for (const [index, object] of objects.entries()) {
    offsets.push(`${String(bytes.length).padStart(10, '0')} 00000 n \n`)
    bytes += `${String(index + 1)} 0 obj\n${object}\nendobj\n`
  }
  const start = bytes.length
  bytes += `xref\n0 ${String(offsets.length)}\n${offsets.join('')}trailer\n`
  bytes += `<< /Size ${String(offsets.length)} /Root 1 0 R >>\nstartxref\n${String(start)}\n%%EOF\n`
  return Buffer.from(bytes)
}

/**
 * Supply owned bytes only through the same file adapter and committed message evidence as native calls.
 * @param ctx Composed Host with the native tool pipeline.
 * @param agent The exact Agent whose chat supplied the source location.
 * @param root The isolated fixture home, also its substituted working directory.
 * @param bytes The fixture's synthetic document, never an externally loaded file.
 * @param location Display name of the owned file in the fixture workspace.
 * @returns The exact literal supplied through the learner's own message.
 */
function suppliedFile(
  ctx: Context,
  agent: Agent,
  root: string,
  bytes: Uint8Array,
  location = 'fixture.pdf',
) {
  const message: Message = {
    type: 'user/message',
    surfaceOp: 'append',
    seq: 0 as Message['seq'],
    time: 0,
    data: {
      id: 'human-material-fixture' as Message['data']['id'],
      role: 'user',
      source: { kind: 'user' },
      content: [{ type: 'text', text: location }],
    },
  }
  const events = vi.spyOn(agent.session, 'readEvents').mockResolvedValue([message])
  const disposeDirectory = ctx.provide('workingDirectory', {
    ensure: () => Promise.resolve(root),
    get: () => root,
    host: () => undefined,
  })
  const target = join(root, location)
  const disposeFs = ctx.provide('fs', {
    resolve: (path: string) => Promise.resolve({ targetKey: path === location ? target : path }),
    contains: (base: { targetKey: string }, file: { targetKey: string }) =>
      base.targetKey === root && file.targetKey === target,
    stat: () => Promise.resolve({ type: 'file', size: bytes.length, version: 'fixture-v1' }),
    readByteRange: (_target: unknown, { offset, length }: { offset: number; length: number }) =>
      Promise.resolve(bytes.slice(offset, offset + length)),
    processPath: ({ targetKey }: { targetKey: string }) => targetKey,
  })
  return {
    location,
    [Symbol.dispose]() {
      disposeFs()
      disposeDirectory()
      events.mockRestore()
    },
  }
}

function materialIdFrom(result: Awaited<ReturnType<typeof call>>) {
  const { answer } = valueOf(result)
  assert(answer && typeof answer === 'object' && 'materialId' in answer)
  assert(typeof answer.materialId === 'string')
  return answer.materialId
}

/**
 * Recover metadata only, using the existing ordinary answer path before asking for stored text.
 * @param ctx Composed native tool context.
 * @param agent Owner of the metadata answer.
 * @param first First frame of the acknowledgement.
 * @returns Confirmed material ID reconstructed from ordinary metadata frames.
 */
async function oversizedMaterialId(
  ctx: Context,
  agent: Agent,
  first: Awaited<ReturnType<typeof call>>,
) {
  let page = first
  let metadata = ''
  for (;;) {
    const value = valueOf(page)
    const { answer } = value
    assert(
      answer &&
        typeof answer === 'object' &&
        'fragment' in answer &&
        typeof answer.fragment === 'string',
    )
    metadata += answer.fragment
    const cursor = 'nextCursor' in value ? value.nextCursor : null
    if (cursor === null) break
    page = await call(ctx, agent, 'learn_course_read', { view: 'more', cursor })
  }
  const parsed: unknown = JSON.parse(metadata)
  assert(parsed && typeof parsed === 'object' && 'materialId' in parsed)
  assert(typeof parsed.materialId === 'string')
  return parsed.materialId
}

// Failure changes the prepared reader, matching material snapshot, question or native wire adapter.
test('reads an owned partial PDF, records only the native choice and updates the resumed draft', async ({
  onTestFinished,
}) => {
  const bindRead = recipient.bindMaterialTextRead
  const syntheticLocal = () =>
    ({ recipient: { kind: 'local', label: null }, consent: null }) as const
  // Substitute only the existing trusted evidence port; storage, guard, paging and rendering are real.
  const proof = vi
    .spyOn(recipient, 'bindMaterialTextRead')
    .mockImplementation((ports, _evidence, answers) => bindRead(ports, syntheticLocal, answers))
  onTestFinished(() => {
    proof.mockRestore()
  })
  await mounted(async (ctx, agent, _sibling, home) => {
    const readDraft = () => call(ctx, agent, 'learn_course_read', { view: 'course', courseId })
    expect(await readDraft()).toMatchObject({
      isError: false,
      value: { answer: { missingForPlan: ['goal', 'explanation-language', 'materials'] } },
    })
    using fixture = suppliedFile(ctx, agent, home, ownedPdf(1))
    const { location } = fixture
    const added = await call(ctx, agent, 'learn_material_write', {
      kind: 'add',
      courseId,
      source: { kind: 'file', location },
      addedBy: 'learner',
      purpose: 'basis',
    })
    expect(added).toMatchObject({
      isError: false,
      value: {
        answer: {
          title: 'fixture.pdf',
          addedBy: 'learner',
          state: 'candidate',
          completeness: 'partial',
          versions: [{ volume: { pages: 2 } }],
          gaps: [{ reason: 'blank-or-damaged', locator: { start: 2, end: 2 }, decision: null }],
        },
      },
    })
    expect(rendered(added)).toContain('Таблицы и формулы PDF могли потерять структуру.')
    expect(JSON.stringify(added)).not.toContain(pdfText)
    const materialId = materialIdFrom(added)
    expect(await readDraft()).toMatchObject({
      value: { answer: { missingForPlan: ['goal', 'explanation-language', 'gap-decision'] } },
    })
    const text = await call(ctx, agent, 'learn_material_read', {
      view: 'text',
      courseId,
      materialId,
      limit: 1,
    })
    expect(text).toMatchObject({
      value: {
        answer: {
          fragments: [{ text: pdfText, resultNumber: 1, locator: { start: 1 }, recognised: false }],
          nextOffset: null,
        },
      },
    })
    expect(rendered(text)).toContain(pdfText)
    const decide = { kind: 'gaps', courseId, materialIds: [materialId] }
    expect(await call(ctx, agent, 'learn_material_decide', decide)).toMatchObject({
      isError: true,
      error: { info: { code: 'dsh-learn/confirmation-unavailable' } },
    })
    const ask = vi
      .fn<Questions['ask']>()
      .mockImplementation(({ agent: questioner, questions: [question] }) => {
        assert(question)
        expect(questioner).toBe(agent)
        expect(question.detail).toContain('Страница 2')
        expect(question.detail).not.toContain(pdfText)
        const option = { label: 'Продолжить с прочитанным' }
        expect(question.options).toContainEqual(option)
        return Promise.resolve(
          ask.mock.calls.length === 1
            ? { answers: [{ id: question.id, selected: [], custom: 'Сначала обсудим формулы' }] }
            : { answers: [{ id: question.id, selected: [option.label] }] },
        )
      })
    ctx.provide('userQuestions', { ask } satisfies Questions)
    expect(await call(ctx, agent, 'learn_material_decide', decide)).toMatchObject({
      value: {
        answer: {
          result: 'no-answer',
          confirmationId: null,
          gapChoice: null,
          learnerText: 'Сначала обсудим формулы',
        },
      },
    })
    expect(await readDraft()).toMatchObject({
      value: { answer: { missingForPlan: ['goal', 'explanation-language', 'gap-decision'] } },
    })
    const applied = await call(ctx, agent, 'learn_material_decide', decide)
    const confirmed = ask.mock.calls[1]?.[0].questions[0]
    assert(confirmed)
    expect(valueOf(applied).answer).toEqual({
      result: 'applied',
      confirmationId: confirmed.id,
      changeNumber: null,
      approvedParts: ['main'],
      proposal: null,
      operation: null,
      queue: null,
      practice: null,
      processingEnvironment: null,
      gapChoice: 'continue',
      learnerText: null,
      failedSessions: [],
    })
    const updated = await call(ctx, agent, 'learn_material_write', {
      kind: 'update',
      courseId,
      materialId,
      title: 'Calculus notes',
    })
    expect(updated).toMatchObject({
      value: {
        answer: { title: 'Calculus notes', gapsDecided: true, gaps: [{ decision: 'continue' }] },
      },
    })
    expect(await call(ctx, agent, 'learn_material_read', { view: 'list', courseId })).toMatchObject(
      {
        value: { answer: { items: [{ materialId, title: 'Calculus notes', gapsDecided: true }] } },
      },
    )
    expect(await readDraft()).toMatchObject({
      value: { answer: { changeNumber: 0, missingForPlan: ['goal', 'explanation-language'] } },
    })
  })
})

// Failure changes native cursor routing or reuse of the existing answer owner; no fabricated cursor.
test('keeps lost proof and ordinary more from replaying a real material cursor', async ({
  onTestFinished,
}) => {
  const bindRead = recipient.bindMaterialTextRead
  const bindMore = continuation.bindMaterialContinuation
  let current: MaterialOutputEvidence = { recipient: { kind: 'local', label: null }, consent: null }
  const evidence = () => current
  const read = vi
    .spyOn(recipient, 'bindMaterialTextRead')
    .mockImplementation((ports, _proof, answers) => bindRead(ports, evidence, answers))
  const more = vi
    .spyOn(continuation, 'bindMaterialContinuation')
    .mockImplementation((answers) => bindMore(answers, evidence))
  onTestFinished(() => {
    read.mockRestore()
    more.mockRestore()
  })
  await mounted(async (ctx, agent, sibling, home) => {
    expect(await call(ctx, agent, 'learn_course_read', { view: 'course', courseId })).toMatchObject(
      { isError: false },
    )
    expect(
      await call(ctx, sibling, 'learn_course_read', { view: 'course', courseId }),
    ).toMatchObject({ isError: false })
    using fixture = suppliedFile(ctx, agent, home, ownedPdf(160))
    const { location } = fixture
    const added = await call(ctx, agent, 'learn_material_write', {
      kind: 'add',
      courseId,
      source: { kind: 'file', location },
      addedBy: 'learner',
      purpose: 'basis',
    })
    const materialId = await oversizedMaterialId(ctx, agent, added)
    const first = await call(ctx, agent, 'learn_material_read', {
      view: 'text',
      courseId,
      materialId,
    })
    assert(
      !first.isError &&
        first.value &&
        typeof first.value === 'object' &&
        'nextCursor' in first.value,
    )
    const cursor = first.value.nextCursor
    expect(cursor).toEqual(expect.any(String))
    expect(rendered(first)).toContain('learn_material_read:more')
    const request = { view: 'more', cursor }
    for (const crossed of [
      await call(ctx, agent, 'learn_course_read', request),
      await call(ctx, sibling, 'learn_material_read', request),
    ]) {
      expect(crossed).toMatchObject({
        isError: true,
        error: { info: { code: 'dsh-learn/entity-not-found' } },
      })
      expect(JSON.stringify(crossed)).not.toContain(pdfText)
    }
    const released = await call(ctx, agent, 'learn_material_read', request)
    expect(released).toMatchObject({ isError: false })
    expect(rendered(released)).toContain('learn_material_read:more done.')
    current = { recipient: { kind: 'unknown', label: null }, consent: null }
    const denied = await call(ctx, agent, 'learn_material_read', request)
    expect(denied).toMatchObject({
      isError: true,
      error: { info: { code: 'dsh-learn/consent-required' } },
    })
    expect(denied).not.toHaveProperty('value')
    expect(JSON.stringify(denied)).not.toContain('blank-or-damaged')
    expect(JSON.stringify(denied)).not.toContain('fixture.pdf')
  })
})

// Failure changes the mounted guarded read or scoped acquisition, not its parser/network driver.
test('denies a forbidden source without reading bytes and an unproved recipient without either answer form leaking', async () => {
  await mounted(async (ctx, agent) => {
    expect(await call(ctx, agent, 'learn_course_read', { view: 'course', courseId })).toMatchObject(
      { isError: false },
    )
    const readByteRange = vi.fn(() => Promise.resolve(Buffer.from(secret)))
    const outside = join(tmpdir(), 'outside-owned-workspace.txt')
    ctx.provide('workingDirectory', {
      ensure: () => Promise.resolve(tmpdir()),
      get: () => tmpdir(),
      host: () => undefined,
    })
    ctx.provide('fs', {
      resolve: (path: string) => Promise.resolve({ targetKey: path }),
      contains: () => false,
      readByteRange,
    })
    const denied = await call(ctx, agent, 'learn_material_write', {
      kind: 'add',
      courseId,
      source: { kind: 'file', location: outside },
      addedBy: 'learner',
      purpose: 'basis',
    })
    expect(denied).toMatchObject({
      isError: true,
      error: { info: { code: 'dsh-learn/material-unavailable' } },
    })
    expect(JSON.stringify(denied)).toContain('access-denied')
    expect(JSON.stringify(denied)).not.toContain(outside)
    expect(readByteRange).not.toHaveBeenCalled()

    const added = await call(ctx, agent, 'learn_material_write', {
      kind: 'add',
      courseId,
      source: { kind: 'chat-text', text: secret },
      addedBy: 'agent',
      purpose: 'basis',
      title: 'Private fixture title',
    })
    assert(!added.isError)
    const { value } = added
    assert(value && typeof value === 'object' && 'answer' in value)
    const { answer } = value
    assert(answer && typeof answer === 'object' && 'materialId' in answer)
    const { materialId } = answer
    for (const request of [
      { materialId, offset: 0 },
      { materialId, offset: 1 },
      { materialId: addressed },
    ]) {
      const read = await call(ctx, agent, 'learn_material_read', {
        view: 'text',
        courseId,
        ...request,
      })
      expect(read).toMatchObject({
        isError: true,
        error: { info: { code: 'dsh-learn/consent-required' } },
      })
      expect(read).not.toHaveProperty('value')
      expect(JSON.stringify(read)).toContain('material-processing')
      expect(JSON.stringify(read)).not.toContain(secret)
      expect(JSON.stringify(read)).not.toContain('Private fixture title')
    }
  })
})
