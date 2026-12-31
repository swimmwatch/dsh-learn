import assert from 'node:assert/strict'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Readable } from 'node:stream'
import { ReadableStream } from 'node:stream/web'

import { expect, test, vi } from 'vitest'

import { CourseToolAnswers } from '../../packages/learn/src/host/library/tools/course-tool-answer.ts'
import {
  bindMaterialOperations,
  qdrantVectorStore,
} from '../../packages/learn/src/host/materials/index.ts'
import { acquireMaterialLink } from '../../packages/learn/src/host/materials/service/acquire-material-link.ts'
import type { prepareMaterialGapQuestion } from '../../packages/learn/src/host/materials/tools/material-gap-question.ts'
import * as links from '../../packages/learn/src/host/materials/tools/material-link-transport.ts'
import { createCourseFileRepository } from '../../packages/learn/src/host/reading/index.ts'
import { createGenerationFence } from '../../packages/learn/src/host/storage/generation-fence.ts'
import { captureDirectory } from '../../packages/learn/src/host/storage/owned-directory-chain.ts'
import { createRecordWriter } from '../../packages/learn/src/host/storage/record-writer.ts'
import { stageCourseFile } from '../../packages/learn/src/host/storage/stage-course-file.ts'
import { archive } from '../fixtures/materials/office-archive.ts'
import { courseId } from '../fixtures/storage/course-crash-profile.ts'
import {
  type Agent,
  call,
  mounted,
  type OpenStore,
  rendered,
  valueOf,
} from './fixtures/material-chat.ts'
import type { Context } from './fixtures/native-store.ts'
type Message = Extract<
  Awaited<ReturnType<Agent['session']['readEvents']>>[number],
  { type: 'user/message' }
>
type Questions = NonNullable<
  Parameters<typeof prepareMaterialGapQuestion<Agent>>[0]['userQuestions']
>
const secret = 'Synthetic integral identity not present in the registry or material metadata.'
const addressed = '00000000-0000-4000-8000-000000000001'
const pdfText = 'Owned synthetic PDF explains integration and its slope.'
const SUCCESS = 200
const FORBIDDEN = 403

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
    [
      'unsafe-title.html',
      `<html><head><title>https://private.invalid/reference</title></head><body><main>${`${plain} `.repeat(5)}</main></body></html>`,
      'unsafe-title.html',
      'full',
      [],
    ],
    [
      'chosen-title.html',
      `<html><head><title>Ignored document label</title></head><body><main>${`${plain} `.repeat(5)}</main></body></html>`,
      'Owner-supplied title',
      'full',
      [],
      'Owner-supplied title',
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
    for (const [file, input, title, completeness, reasons, explicitTitle] of sources) {
      using fixture = suppliedFile(ctx, agent, home, Buffer.from(input), file)
      const { location } = fixture
      const add = await call(ctx, agent, 'learn_material_write', {
        kind: 'add',
        courseId,
        source: { kind: 'file', location },
        title: explicitTitle,
        addedBy: 'learner',
        purpose: 'basis',
      })
      expect(add).toMatchObject({
        value: {
          answer: { title, completeness, gaps: reasons.map((reason) => ({ reason })) },
        },
      })
      expect(rendered(add)).not.toContain(input)
      expect(rendered(add)).not.toContain('private.invalid/reference')
    }
    for (const [kind, location, reason] of [
      ['link', 'http://127.0.0.1:0/owned-denied', 'address-not-allowed'],
      ['source-course', 'http://127.0.0.1:0/owned-denied', 'address-not-allowed'],
      ['source-course', 'ftp://private.invalid/owned-denied', 'access-denied'],
    ] as const) {
      const forbidden = await call(ctx, agent, 'learn_material_write', {
        kind: 'add',
        courseId,
        source: { kind, location },
        addedBy: 'agent',
        purpose: 'basis',
      })
      expect(forbidden).toMatchObject({
        isError: true,
        error: { info: { code: 'dsh-learn/material-unavailable' } },
      })
      expect(rendered(forbidden)).toContain(reason)
      expect(rendered(forbidden)).not.toContain(location)
    }
  })
})

const officeNamespace = 'http://schemas.openxmlformats.org'
const officeRelationship = `${officeNamespace}/officeDocument/2006/relationships`
const packageRelationships = (children: string) =>
  `<Relationships xmlns="${officeNamespace}/package/2006/relationships">${children}</Relationships>`

/**
 * @param main The intended root package part.
 * @param format The explicit MIME subtype in the package declaration, independent of HTTP.
 * @param parts The synthetic ready-text parts.
 * @returns Owned package bytes for the checked acquisition boundary.
 */
function ownedOffice(main: string, format: string, parts: Record<string, string>) {
  return archive({
    '[Content_Types].xml': `<Types xmlns="${officeNamespace}/package/2006/content-types"><Override PartName="/${main}" ContentType="application/vnd.openxmlformats-officedocument.${format}.main+xml"/></Types>`,
    '_rels/.rels': packageRelationships(
      `<Relationship Id="main" Type="${officeRelationship}/officeDocument" Target="${main}"/>`,
    ),
    ...parts,
  })
}

// Failure changes the Host's Office dispatch, not the ZIP implementation or HTTP transport.
test('reads extensionless checked Office links without trusting a ZIP name or MIME claim', async ({
  onTestFinished,
}) => {
  const word = ownedOffice('word/document.xml', 'wordprocessingml.document', {
    'word/document.xml': `<w:document xmlns:w="${officeNamespace}/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>Owned Word explanation.</w:t></w:r></w:p></w:body></w:document>`,
  })
  const p = `xmlns:p="${officeNamespace}/presentationml/2006/main"`
  const deck = ownedOffice('ppt/presentation.xml', 'presentationml.presentation', {
    'ppt/presentation.xml': `<p:presentation ${p} xmlns:r="${officeRelationship}"><p:sldIdLst><p:sldId r:id="chapter"/></p:sldIdLst></p:presentation>`,
    'ppt/_rels/presentation.xml.rels': packageRelationships(
      `<Relationship Id="chapter" Type="${officeRelationship}/slide" Target="slides/chapter.xml"/>`,
    ),
    'ppt/slides/chapter.xml': `<p:sld ${p} xmlns:a="${officeNamespace}/drawingml/2006/main"><p:cSld><p:spTree><p:sp><p:txBody><a:p><a:r><a:t>Owned presentation explanation.</a:t></a:r></a:p></p:txBody></p:sp></p:spTree></p:cSld></p:sld>`,
  })
  const unrelated = archive({ 'word/document.xml': 'not an Office document' })
  const address = '192.0.2.10'
  const files = new Map([
    ['/handout', word],
    ['/slides', deck],
    ['/misleading.docx', unrelated],
    ['/truncated', Buffer.from('PK\x03\x04truncated fixture')],
    ['/closed', Buffer.from('<html><head><title>Private fixture title</title></head></html>')],
    ['/binary-video.mp4', Buffer.from('\x00\x00\x00\x18ftypisomOwned video')],
    ['/untyped-isom', Buffer.from('\x00\x00\x00\x18ftypisomOwned media')],
  ])
  const fixture = vi
    .spyOn(links, 'acquireCheckedMaterialLink')
    .mockImplementation((location, signal) =>
      acquireMaterialLink(
        location,
        {
          resolve: () => Promise.reject(new Error('Fixture must not resolve DNS')),
          connect: () =>
            Promise.resolve({
              peerAddress: address,
              close() {},
              read(url) {
                const bytes = files.get(url.pathname)
                assert(bytes)
                return Promise.resolve({
                  status: url.pathname === '/closed' ? FORBIDDEN : SUCCESS,
                  location: undefined,
                  mediaType:
                    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
                  contentEncoding: undefined,
                  body: ReadableStream.from([bytes]),
                })
              },
            }),
        },
        signal,
      ),
    )
  onTestFinished(() => {
    fixture.mockRestore()
  })
  await mounted(async (ctx, agent) => {
    await call(ctx, agent, 'learn_course_read', { view: 'course', courseId })
    for (const [path, completeness, pages, gaps] of [
      ['/handout', 'full', null, []],
      ['/slides', 'full', 1, []],
      ['/misleading.docx', 'none', null, [{ reason: 'format-unsupported' }]],
      ['/truncated', 'none', null, [{ reason: 'format-unsupported' }]],
      [
        '/binary-video.mp4',
        'none',
        null,
        [{ reason: 'speech-not-analysed' }, { reason: 'image-not-analysed' }],
      ],
      ['/untyped-isom', 'none', null, [{ reason: 'format-unsupported' }]],
    ] as const) {
      const location = `https://${address}${path}`
      const added = await call(ctx, agent, 'learn_material_write', {
        kind: 'add',
        courseId,
        source: { kind: 'link', location },
        addedBy: 'agent',
        purpose: 'basis',
      })
      expect(added).toMatchObject({
        isError: false,
        value: {
          answer: { title: 'Ссылка', completeness, gaps, versions: [{ volume: { pages } }] },
        },
      })
      expect(rendered(added)).not.toContain(location)
    }
    const closed = await call(ctx, agent, 'learn_material_write', {
      kind: 'add',
      courseId,
      source: { kind: 'source-course', location: `https://${address}/closed` },
      addedBy: 'agent',
      purpose: 'basis',
    })
    expect(closed).toMatchObject({
      value: {
        answer: {
          kind: 'source-course',
          title: 'Исходный курс',
          completeness: 'none',
          gaps: [
            { reason: 'no-access' },
            { reason: 'no-access' },
            { reason: 'source-checks-missing' },
          ],
          versions: [{ copyState: 'none', volume: null }],
        },
      },
    })
    expect(rendered(closed)).not.toContain('Private fixture title')
  })
})

// Failure changes the composed acquisition and source role, not the native filesystem adapter.
test('adds a scoped source-course file with its two mandatory gaps and no private source facts', async () => {
  await mounted(async (ctx, agent, _sibling, home, store) => {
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
    const id = materialIdFrom(added)
    expect(store.table('materials').get(`${courseId}/${id}`)).toMatchObject({
      data: { kind: 'source-course', sourceLocation: join(home, name) },
    })
  })
})

// Failure changes the composed attachment handoff or the learner role in material publication.
test('preserves the proved learner attachment role without an exact text claim', async () => {
  await mounted(async (ctx, agent, _sibling, home) => {
    await call(ctx, agent, 'learn_course_read', { view: 'course', courseId })
    const body = Buffer.from('Owned attachment bytes establish provenance independently.')
    const ref = {
      attachmentId: 'native-material-fixture' as never,
      name: 'lesson.txt',
      bytes: body.length,
    }
    const event: Message = {
      type: 'user/message',
      surfaceOp: 'append',
      seq: 0 as Message['seq'],
      time: 0,
      data: {
        id: 'human-attachment' as Message['data']['id'],
        role: 'user',
        source: { kind: 'user' },
        content: [{ type: 'file', attachment: ref }],
      },
    }
    vi.spyOn(agent.session, 'readEvents').mockResolvedValue([event])
    const location = join(home, 'attachment-owned-by-chat.bin')
    ctx.provide('workingDirectory', {
      ensure: () => Promise.resolve(home),
      get: () => home,
      host: () => undefined,
    })
    const resolveWorkspace = vi.fn()
    ctx.provide('fs', {
      resolve: resolveWorkspace,
      processPathFromHostPath: (path: string) => path,
    })
    const open = vi.fn(() => ReadableStream.from([body]))
    ctx.provide('attachments', { fileHostPath: () => location, readFileStream: open })
    const added = await call(ctx, agent, 'learn_material_write', {
      kind: 'add',
      courseId,
      source: { kind: 'source-course', location },
      addedBy: 'agent',
      purpose: 'basis',
    })
    expect(added).toMatchObject({
      isError: false,
      value: {
        answer: {
          kind: 'source-course',
          addedBy: 'learner',
          completeness: 'partial',
        },
      },
    })
    expect(open).toHaveBeenCalledExactlyOnceWith(ref, expect.any(AbortSignal))
    expect(resolveWorkspace).not.toHaveBeenCalled()
    expect(rendered(added)).not.toContain(location)
  })
})

// Failure changes native material admission and error projection, not the general registry.
test('refuses a missing write owner, subagent gap choice and caller lost while reading provenance', async () => {
  await mounted(async (ctx, agent, _sibling, _home, store, withdrawOwner) => {
    await call(ctx, agent, 'learn_course_read', { view: 'course', courseId })
    const write = {
      kind: 'add',
      courseId,
      source: { kind: 'chat-text', text: secret },
      addedBy: 'learner',
      purpose: 'basis',
    }
    const missing = await call(ctx, agent, 'learn_material_write', {
      ...write,
      courseId: addressed,
    })
    expect(missing).toMatchObject({
      isError: true,
      error: { info: { code: 'dsh-learn/entity-not-found' } },
    })
    Object.assign(agent.session.header, { origin: 'subagent' })
    const choice = await call(ctx, agent, 'learn_material_decide', {
      kind: 'gaps',
      courseId,
      materialIds: [addressed],
    })
    expect(choice).toMatchObject({
      isError: true,
      error: { info: { code: 'dsh-learn/confirmation-unavailable' } },
    })
    expect(rendered(choice)).toContain('"reason":"subagent"')
    vi.spyOn(agent.session, 'readEvents').mockImplementationOnce(() => {
      withdrawOwner()
      return Promise.resolve([])
    })
    const lost = await call(ctx, agent, 'learn_material_write', write)
    expect(lost).toMatchObject({
      isError: true,
      error: { info: { code: 'dsh-learn/confirmation-unavailable' } },
    })
    expect(rendered(lost)).toContain('"reason":"no-live-agent"')
    expect([...store.table('materials').entries()]).toEqual([])
  })
})

// Failure changes a native material request boundary or its safe field-level error frame.
test('rejects nonowned variants and preserves only safe material validation paths', async () => {
  await mounted(async (ctx, agent) => {
    expect(await call(ctx, agent, 'learn_course_read', { view: 'course', courseId })).toMatchObject(
      { isError: false },
    )
    for (const [name, request, path] of [
      ['learn_material_read', { view: 'replace', courseId }, 'request.view'],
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
 * @param blankPages Number of unread pages appended after the first page.
 * @param withText Whether the first page has a ready text layer.
 * @returns Owned PDF bytes with independent readable and unread places.
 */
function ownedPdf(blankPages: number, withText = true) {
  const page = '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 400 400]'
  const body = `BT /F1 8 Tf 20 100 Td (${pdfText}) Tj ET`
  const pages = Array.from({ length: blankPages }, (_, index) => `${String(index + 6)} 0 R`)
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    `<< /Type /Pages /Kids [3 0 R ${pages.join(' ')}] /Count ${String(blankPages + 1)} >>`,
    withText ? `${page} /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>` : `${page} >>`,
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
test('reads an owned partial PDF, records only the native choice and updates the resumed draft', async () => {
  await mounted(async (ctx, agent, _sibling, home, store) => {
    const readDraft = () => call(ctx, agent, 'learn_course_read', { view: 'course', courseId })
    expect(await readDraft()).toMatchObject({
      isError: false,
      value: {
        answer: { missingForPlan: ['goal', 'explanation-language', 'materials', 'diagnostic'] },
      },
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
      value: {
        answer: { missingForPlan: ['goal', 'explanation-language', 'gap-decision', 'diagnostic'] },
      },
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
    const explicit = (materialVersion: number) => ({
      kind: 'gaps',
      courseId,
      gaps: [{ materialId, materialVersion, resultNumber: 1, gapId: 'gap-1' }],
    })
    expect(await call(ctx, agent, 'learn_material_decide', explicit(2))).toMatchObject({
      isError: true,
      error: { info: { code: 'dsh-learn/invalid-input' } },
    })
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
        if (ask.mock.calls.length === 1)
          return Promise.resolve({
            answers: [{ id: question.id, selected: [], custom: 'Сначала обсудим формулы' }],
          })
        if (ask.mock.calls.length === 2) return Promise.resolve({ answers: [] })
        return Promise.resolve({ answers: [{ id: question.id, selected: [option.label] }] })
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
      value: {
        answer: { missingForPlan: ['goal', 'explanation-language', 'gap-decision', 'diagnostic'] },
      },
    })
    expect(await call(ctx, agent, 'learn_material_decide', decide)).toMatchObject({
      value: {
        answer: { result: 'no-answer', confirmationId: null, approvedParts: [], learnerText: null },
      },
    })
    const applied = await call(ctx, agent, 'learn_material_decide', explicit(1))
    const confirmed = ask.mock.calls[2]?.[0].questions[0]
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
      value: {
        answer: { changeNumber: 0, missingForPlan: ['goal', 'explanation-language', 'diagnostic'] },
      },
    })
    // Lose the exact confirmed result file's placement, not the material or its version row.
    const result = store.table('processing_results').get(`${courseId}/${materialId}/1/1`)
    assert(result && typeof result === 'object' && 'data' in result)
    const { data } = result
    assert(data && typeof data === 'object' && 'contentFileId' in data)
    assert(typeof data.contentFileId === 'string')
    await store.table('course_files').delete(`${courseId}/${data.contentFileId}`)
    const lost = await call(ctx, agent, 'learn_material_read', {
      view: 'text',
      courseId,
      materialId,
      materialVersion: 1,
      offset: 0,
    })
    expect(lost).toMatchObject({
      isError: true,
      error: { info: { code: 'dsh-learn/content-unavailable' } },
    })
    expect(lost).not.toHaveProperty('value')
    expect(rendered(lost)).not.toContain(pdfText)
    expect(rendered(lost)).not.toContain('Calculus notes')
    expect(await call(ctx, agent, 'learn_material_read', { view: 'list', courseId })).toMatchObject(
      {
        error: { info: { code: 'dsh-learn/content-unavailable' } },
      },
    )
  })
})

/**
 * @param store Mounted fixture's native profile store.
 * @param home Profile root for the exact result's file.
 * @param materialId The PDF whose earlier gap was confirmed.
 * @param page The newly readable exact place.
 */
async function saveNewlyReadablePage(
  store: OpenStore,
  home: string,
  materialId: string,
  page: number,
) {
  const directory = captureDirectory(join(home, 'profiles', 'test-profile', 'dsh-learn'))
  const source = {
    fragments: [
      {
        locator: { kind: 'page', label: `Page ${String(page)}`, start: page, end: page },
        fragmentKind: 'verbatim',
        processingKind: null,
        recognised: false,
        checkOriginal: false,
        text: 'Newly readable continuation.',
        imageFileId: null,
        area: null,
      },
    ],
    frames: [],
  }
  const staged = await stageCourseFile(
    directory,
    courseId,
    Readable.from([Buffer.from(JSON.stringify(source))]),
    {
      role: 'material-result',
      audience: 'server',
      fileName: 'result.json',
      mediaType: 'application/json',
    },
  )
  try {
    const writer = createRecordWriter(store, createGenerationFence({ kind: 'current' }), () => [])
    assert(await createCourseFileRepository(directory, writer, 'material').confirm(staged.file))
    const key = `${courseId}/${materialId}/1`
    const results = store.table('processing_results')
    const original = results.get(`${key}/1`)
    assert(original && typeof original === 'object' && 'data' in original)
    assert(original.data && typeof original.data === 'object')
    await results.put(`${key}/2`, {
      v: 1,
      owner: courseId,
      data: {
        ...original.data,
        resultNumber: 2,
        contentFileId: staged.file.fileId,
        gaps: [],
        includedPartCount: 1,
      },
    })
  } finally {
    staged.retire()
  }
}

// Failure changes plan readiness for an exact previously declined wait, not the build authority.
test.for([2, 1])(
  'waits only for newly readable places outside the choice to continue: page %s',
  async (page) => {
    await mounted(async (ctx, agent, _sibling, home, store) => {
      const read = () => call(ctx, agent, 'learn_course_read', { view: 'course', courseId })
      valueOf(await read())
      let materialId: string
      {
        using fixture = suppliedFile(ctx, agent, home, ownedPdf(1))
        materialId = materialIdFrom(
          await call(ctx, agent, 'learn_material_write', {
            kind: 'add',
            courseId,
            source: { kind: 'file', location: fixture.location },
            addedBy: 'learner',
            purpose: 'basis',
          }),
        )
      }
      const ask: Questions['ask'] = ({ questions: [question] }) => {
        assert(question)
        return Promise.resolve({
          answers: [{ id: question.id, selected: ['Продолжить с прочитанным'] }],
        })
      }
      ctx.provide('userQuestions', { ask } satisfies Questions)
      const choice = await call(ctx, agent, 'learn_material_decide', {
        kind: 'gaps',
        courseId,
        materialIds: [materialId],
      })
      expect(valueOf(choice).answer).toMatchObject({ result: 'applied', gapChoice: 'continue' })
      await saveNewlyReadablePage(store, home, materialId, page)
      ctx.provide('workspaceRegistry', { archivedSessionIds: [] })
      ctx.provide('workingDirectory', { get: () => home, host: () => undefined })
      const pin = (id: string, resultNumber: number) => ({
        version: { materialId: id, materialVersion: 1 },
        resultNumber,
        fragmentCount: 1,
      })
      const expected = new Set([pin(materialId, 2)])
      ctx.provide('dshLearnLocalSearchObservation', {
        read({ opening, basis }: { opening: unknown; basis: { sources: object[] } }) {
          expect(new Set(basis.sources)).toEqual(expected)
          return {
            session: agent.session,
            workspace: home,
            opening,
            basis,
            observedAt: performance.now(),
            modelVerified: true,
            storeVerified: true,
          }
        },
      })
      const needs =
        page === 2
          ? ['goal', 'explanation-language', 'diagnostic']
          : ['goal', 'explanation-language', 'knowledge-base', 'diagnostic']
      expect(valueOf(await read()).answer).toMatchObject({ missingForPlan: needs, operations: [] })
      const exclude = async (id: string, excluded: boolean) =>
        valueOf(
          await call(ctx, agent, 'learn_material_write', {
            kind: 'update',
            courseId,
            materialId: id,
            excluded,
          }),
        )
      let independent: string | undefined
      if (page === 2) {
        independent = materialIdFrom(
          await call(ctx, agent, 'learn_material_write', {
            kind: 'add',
            courseId,
            source: { kind: 'chat-text', text: 'Independent saved material.' },
            title: 'Independent',
            addedBy: 'agent',
            purpose: 'basis',
          }),
        )
        const other = pin(independent, 1)
        expected.add(other)
        expect(valueOf(await read()).answer).toMatchObject({
          missingForPlan: ['goal', 'explanation-language', 'knowledge-base', 'diagnostic'],
        })
        await exclude(independent, true)
        expected.delete(other)
      }
      const preview = valueOf(
        await call(ctx, agent, 'learn_preview', { view: 'knowledge-base', courseId }),
      ).answer
      expect(preview).toMatchObject({ failedChecks: [] })
      assert(preview && typeof preview === 'object' && 'previewId' in preview)
      const started = await call(ctx, agent, 'learn_work_start', {
        kind: 'knowledge-base',
        courseId,
        previewId: preview.previewId,
      })
      expect(started).toMatchObject({ isError: false, value: { answer: { result: 'applied' } } })
      expect(valueOf(await read()).answer).toMatchObject({
        missingForPlan: needs,
        operations: [{ state: 'running' }],
      })
      if (independent) {
        await exclude(independent, false)
        // The restored source is not in this running build's frozen portion.
        expect(valueOf(await read()).answer).toMatchObject({
          missingForPlan: needs,
          operations: [{ state: 'running' }],
        })
      }
    })
  },
)

/**
 * @param ctx Mounted tool execution context.
 * @param agent Live course agent who supplied both inputs.
 * @param home Isolated fixture root for the exact authorized bytes.
 * @returns A confirmed video and a linked subtitle under the same course and opening.
 */
async function addOwnedTranscript(ctx: Context, agent: Agent, home: string) {
  const add = async (name: string, input: string, transcriptOf?: string) => {
    using fixture = suppliedFile(ctx, agent, home, Buffer.from(input), name)
    return materialIdFrom(
      await call(ctx, agent, 'learn_material_write', {
        kind: 'add',
        courseId,
        source: { kind: 'file', location: fixture.location },
        addedBy: 'learner',
        purpose: 'basis',
        transcriptOf,
      }),
    )
  }
  const video = await add('fixture.mp4', 'Owned synthetic video placeholder')
  const subtitle = await add(
    'fixture.srt',
    '1\n00:00:01,000 --> 00:00:03,000\nInterrupted fixture caption.\n',
    video,
  )
  return { video, subtitle }
}

// Failure changes same-opening composition of the transcript fence, not transcript recovery itself.
test('fences list, draft, text and waiting gap choice after a partially applied subtitle update', async () => {
  await mounted(async (ctx, agent, _sibling, home, store) => {
    const draft = () => call(ctx, agent, 'learn_course_read', { view: 'course', courseId })
    await draft()
    const { video, subtitle } = await addOwnedTranscript(ctx, agent, home)
    const text = () =>
      call(ctx, agent, 'learn_material_read', {
        view: 'text',
        courseId,
        materialId: video,
        materialVersion: 1,
      })
    expect(await text()).toMatchObject({
      value: { answer: { fragments: [{ resultNumber: 2, text: 'Interrupted fixture caption.' }] } },
    })
    expect(await draft()).toMatchObject({
      value: {
        answer: { missingForPlan: ['goal', 'explanation-language', 'gap-decision', 'diagnostic'] },
      },
    })
    const { cursor } = await openOwnedMaterialCursor(ctx, agent, home)

    const shown = Promise.withResolvers<undefined>()
    const release = Promise.withResolvers<undefined>()
    const ask = vi.fn<Questions['ask']>(async ({ questions: [question] }) => {
      assert(question)
      shown.resolve(undefined)
      await release.promise
      return { answers: [{ id: question.id, selected: ['Продолжить с прочитанным'] }] }
    })
    ctx.provide('userQuestions', { ask } satisfies Questions)
    const decide = () =>
      call(ctx, agent, 'learn_material_decide', { kind: 'gaps', courseId, materialIds: [video] })
    const waiting = decide()
    try {
      await Promise.race([shown.promise, waiting])
      expect(ask).toHaveBeenCalledTimes(1)
      const restore = vi.spyOn(store.table('processing_results'), 'put').mockRejectedValueOnce(
        Object.assign(new Error('Synthetic restoration cannot write'), {
          code: 'ERR_SQLITE_ERROR',
          errcode: 13,
        }),
      )
      try {
        const interrupted = await call(ctx, agent, 'learn_material_write', {
          kind: 'update',
          courseId,
          materialId: subtitle,
          excluded: true,
        })
        expect(interrupted).toMatchObject({
          isError: true,
          error: { info: { code: 'dsh-learn/write-failed' } },
        })
        expect(restore).toHaveBeenCalledTimes(1)
      } finally {
        restore.mockRestore()
      }
    } finally {
      release.resolve(undefined)
      await waiting
    }
    const list = await call(ctx, agent, 'learn_material_read', { view: 'list', courseId })
    const replayed = await call(ctx, agent, 'learn_material_read', { view: 'more', cursor })
    expect(rendered(replayed)).toContain('"reason":"read-failed"')
    expect(rendered(replayed)).not.toContain('blank-or-damaged')
    for (const refused of [list, await waiting, await text(), await decide(), replayed]) {
      expect(refused).toMatchObject({
        isError: true,
        error: { info: { code: 'dsh-learn/storage-unavailable' } },
      })
      expect(refused).not.toHaveProperty('value')
      expect(rendered(refused)).not.toContain('Interrupted fixture caption.')
    }
    expect(await draft()).toMatchObject({
      value: {
        answer: { unreadable: [{ table: 'materials', key: courseId, problem: 'damaged' }] },
      },
    })
    expect(ask).toHaveBeenCalledTimes(1)
    expect([...store.table('gap_decisions').entries()]).toEqual([])
  })
})

/**
 * @param ctx Mounted native tool pipeline.
 * @param agent Live course agent who supplied the fixture.
 * @param home Isolated fixture root for the exact authorized bytes.
 * @param bytes The owned document with enough gap metadata to require continuation.
 * @returns A real guarded cursor for a published answer with indivisible metadata over the cap.
 */
async function openOwnedMaterialCursor(
  ctx: Context,
  agent: Agent,
  home: string,
  bytes = ownedPdf(160),
) {
  using fixture = suppliedFile(ctx, agent, home, bytes)
  const added = await call(ctx, agent, 'learn_material_write', {
    kind: 'add',
    courseId,
    source: { kind: 'file', location: fixture.location },
    addedBy: 'learner',
    purpose: 'basis',
  })
  const materialId = await oversizedMaterialId(ctx, agent, added)
  const first = await call(ctx, agent, 'learn_material_read', {
    view: 'text',
    courseId,
    materialId,
  })
  const value = valueOf(first)
  assert('nextCursor' in value && typeof value.nextCursor === 'string')
  expect(rendered(first)).toContain('learn_material_read:more')
  return { cursor: value.nextCursor, first, materialId }
}

function renderedMaterialFragment(frame: string) {
  expect(frame.length).toBeLessThanOrEqual(40_000)
  const line = frame.split('\n')[2]
  assert(line)
  const piece: unknown = JSON.parse(line)
  assert(piece && typeof piece === 'object' && 'fragment' in piece)
  assert(typeof piece.fragment === 'string')
  return piece.fragment
}

function expectReplayUnavailable(result: Awaited<ReturnType<typeof call>>) {
  expect(result.isError).toBe(true)
  expect(result).toMatchObject({ error: { info: { code: 'dsh-learn/storage-unavailable' } } })
  expect(result).not.toHaveProperty('value')
  const modelText = rendered(result)
  expect(modelText).toContain('"reason":"read-failed"')
  expect(modelText).not.toContain('"fragment"')
  expect(modelText).not.toContain('blank-or-damaged')
}

// Failure changes search framing, not the native PDF reader or the existing text continuation.
test('reports bounded named gaps and exact omissions for a wholly unread PDF', async () => {
  await mounted(async (ctx, agent, _sibling, home) => {
    valueOf(await call(ctx, agent, 'learn_course_read', { view: 'course', courseId }))
    const { materialId } = await openOwnedMaterialCursor(ctx, agent, home, ownedPdf(299, false))
    const search = () =>
      call(ctx, agent, 'learn_material_read', { view: 'search', courseId, query: 'needle' })
    const found = await search()
    const value = valueOf(found)
    const { answer } = value
    expect(value).toMatchObject({
      nextCursor: null,
      answer: {
        searchMode: 'words',
        fragments: [],
        nextOffset: null,
        knowledgeBase: { state: 'none', sources: [] },
      },
    })
    assert(answer && typeof answer === 'object' && 'gaps' in answer && Array.isArray(answer.gaps))
    expect(answer.gaps.length).toBeGreaterThan(0)
    expect(answer.gaps.length).toBeLessThan(300)
    expect(answer.gaps[0]).toMatchObject({
      ref: { materialId, materialVersion: 1, resultNumber: 1, gapId: 'gap-1' },
      locator: { start: 1, end: 1 },
      reason: 'blank-or-damaged',
    })
    const text = rendered(found)
    expect(text.split('\n')[0]).toContain(
      `${String(300 - answer.gaps.length)} gaps and 0 sources omitted`,
    )
    expect(text.split('\n')[0]).toContain('learn_material_read:list and learn_material_read:text')
    expect(text.length).toBeLessThanOrEqual(40_000)

    valueOf(
      await call(ctx, agent, 'learn_material_write', {
        kind: 'add',
        courseId,
        source: { kind: 'chat-text', text: 'needle in a read source' },
        addedBy: 'agent',
        purpose: 'basis',
      }),
    )
    const mixed = await search()
    expect(valueOf(mixed)).toMatchObject({
      nextCursor: null,
      answer: {
        fragments: [{ text: 'needle in a read source' }],
        knowledgeBase: { sources: [{ fragmentCount: 1 }] },
      },
    })
    const mixedAnswer = valueOf(mixed).answer
    assert(
      mixedAnswer &&
        typeof mixedAnswer === 'object' &&
        'gaps' in mixedAnswer &&
        Array.isArray(mixedAnswer.gaps),
    )
    expect(mixedAnswer.gaps[0]).toMatchObject({
      ref: { materialId, materialVersion: 1, resultNumber: 1, gapId: 'gap-1' },
    })
    expect(rendered(mixed).length).toBeLessThanOrEqual(40_000)
  })
})

/**
 * Lose placement and erase the version independently, without changing either result slot.
 * @param store Isolated opening used to stage each controlled authority loss.
 * @param materialId The material already issued a cursor at version 1.
 * @param replay The original admitted chat's native continuation request.
 */
async function expectReplayNeedsOwnedVersion(
  store: OpenStore,
  materialId: string,
  replay: () => ReturnType<typeof call>,
) {
  const materialKey = `${courseId}/${materialId}`
  const materials = store.table('materials')
  const placed = materials.get(materialKey)
  assert(placed !== undefined)
  await materials.delete(materialKey)
  expectReplayUnavailable(await replay())
  await materials.put(materialKey, placed)

  const versionKey = `${materialKey}/1`
  const versions = store.table('material_versions')
  const version = versions.get(versionKey)
  assert(version && typeof version === 'object' && 'data' in version)
  assert(version.data && typeof version.data === 'object')
  await versions.put(versionKey, { ...version, data: { ...version.data, storedState: 'erased' } })
  expectReplayUnavailable(await replay())
  await versions.put(versionKey, version)
}

// Failure changes native cursor routing or reuse of the existing answer owner; no fabricated cursor.
test('replays a real material snapshot only in its originating admitted chat', async () => {
  await mounted(async (ctx, agent, sibling, home, store, withdrawOwner) => {
    expect(await call(ctx, agent, 'learn_course_read', { view: 'course', courseId })).toMatchObject(
      { isError: false },
    )
    expect(
      await call(ctx, sibling, 'learn_course_read', { view: 'course', courseId }),
    ).toMatchObject({ isError: false })
    const { cursor, first, materialId } = await openOwnedMaterialCursor(ctx, agent, home)
    const request = { view: 'more', cursor }
    for (const crossed of [
      await call(ctx, agent, 'learn_course_read', request),
      await call(ctx, sibling, 'learn_material_read', request),
      await call(ctx, agent, 'learn_material_read', { ...request, cursor: 'not-a-cursor' }),
    ]) {
      expect(crossed).toMatchObject({
        isError: true,
        error: { info: { code: 'dsh-learn/entity-not-found' } },
      })
      expect(crossed).not.toHaveProperty('value')
      expect(rendered(crossed)).not.toContain('blank-or-damaged')
    }

    // An intervening acknowledged result must not replace the original snapshot's identity.
    const results = store.table('processing_results')
    const firstKey = `${courseId}/${materialId}/1/1`
    const original = results.get(firstKey)
    assert(original && typeof original === 'object' && 'data' in original)
    assert(original.data && typeof original.data === 'object')
    await results.put(`${courseId}/${materialId}/1/2`, {
      ...original,
      data: { ...original.data, resultNumber: 2 },
    })
    const current = await call(ctx, agent, 'learn_material_read', {
      view: 'text',
      courseId,
      materialId,
    })
    expect(renderedMaterialFragment(rendered(current)).includes('"resultNumber": 2')).toBe(true)
    let remaining: string | null = cursor
    const pieces = [renderedMaterialFragment(rendered(first))]
    for (let count = 0; remaining !== null && count < 8; count++) {
      const released = await call(ctx, agent, 'learn_material_read', {
        view: 'more',
        cursor: remaining,
      })
      expect(released.isError && rendered(released)).toBe(false)
      const value = valueOf(released)
      assert('nextCursor' in value)
      assert(value.nextCursor === null || typeof value.nextCursor === 'string')
      remaining = value.nextCursor
      const frame = rendered(released)
      expect(frame).toContain(
        remaining === null
          ? 'learn_material_read:more done. Next: nothing is required.'
          : 'learn_material_read:more done. Next: read the next part of this snapshot with learn_material_read:more.',
      )
      pieces.push(renderedMaterialFragment(frame))
    }
    expect(remaining).toBeNull()
    const restored: unknown = JSON.parse(pieces.join(''))
    expect(restored).toMatchObject({
      fragments: [{ title: 'fixture.pdf', resultNumber: 1, locator: { start: 1 }, text: pdfText }],
      gaps: Array.from({ length: 160 }, (_, index) => ({
        reason: 'blank-or-damaged',
        locator: { start: index + 2, end: index + 2 },
      })),
      nextOffset: null,
    })

    await expectReplayNeedsOwnedVersion(store, materialId, () =>
      call(ctx, agent, 'learn_material_read', request),
    )

    // A readable newer result cannot stand in for the missing exact slot.
    await results.delete(firstKey)
    expectReplayUnavailable(await call(ctx, agent, 'learn_material_read', request))

    withdrawOwner()
    const denied = await call(ctx, agent, 'learn_material_read', request)
    expect(denied).toMatchObject({
      isError: true,
      error: { info: { code: 'dsh-learn/confirmation-unavailable' } },
    })
    expect(denied).not.toHaveProperty('value')
    expect(rendered(denied)).toContain('"reason":"no-live-agent"')
    expect(rendered(denied)).not.toContain('blank-or-damaged')
  })
})

// Failure changes replay of a published metadata-only result, not how the PDF parser flags a page.
test('replays oversized gaps from a material result with no text fragments', async () => {
  await mounted(async (ctx, agent, _sibling, home) => {
    expect(await call(ctx, agent, 'learn_course_read', { view: 'course', courseId })).toMatchObject(
      { isError: false },
    )
    const { cursor, first } = await openOwnedMaterialCursor(ctx, agent, home, ownedPdf(159, false))
    const last = await call(ctx, agent, 'learn_material_read', { view: 'more', cursor })
    expect(last).toMatchObject({ isError: false, value: { nextCursor: null } })
    const frame = rendered(last)
    expect(frame).toContain(
      'compare materialVersion 1, resultNumber 1; restart at offset 0 if either changed',
    )
    const restored: unknown = JSON.parse(
      renderedMaterialFragment(rendered(first)) + renderedMaterialFragment(frame),
    )
    expect(restored).toMatchObject({
      fragments: [],
      gaps: Array.from({ length: 160 }, (_, index) => ({
        reason: 'blank-or-damaged',
        ref: { materialVersion: 1, resultNumber: 1 },
        locator: { start: index + 1, end: index + 1 },
      })),
      nextOffset: null,
    })
  })
})

// Failure changes the material replay fence, not course deletion or chat lifecycle.
test('refuses material replay after confirmed discard in the same live chat', async () => {
  await mounted(async (ctx, agent, _sibling, home) => {
    expect(await call(ctx, agent, 'learn_course_read', { view: 'course', courseId })).toMatchObject(
      { isError: false },
    )
    const { cursor, materialId } = await openOwnedMaterialCursor(ctx, agent, home)
    const ask = vi.fn<Questions['ask']>(({ agent: questioner, questions: [main] }) => {
      assert(main)
      expect(questioner).toBe(agent)
      expect(main.options).toContainEqual({ label: 'Удалить курс' })
      return Promise.resolve({ answers: [{ id: main.id, selected: ['Удалить курс'] }] })
    })
    ctx.provide('userQuestions', { ask } satisfies Questions)
    expect(await call(ctx, agent, 'learn_discard', { kind: 'course', courseId })).toMatchObject({
      isError: false,
      value: { answer: { result: 'applied', approvedParts: ['main'], failedSessions: [] } },
    })
    expect(ask).toHaveBeenCalledTimes(1)
    expect(await call(ctx, agent, 'learn_course_read', { view: 'list' })).toMatchObject({
      isError: false,
    })
    const fresh = await call(ctx, agent, 'learn_material_read', {
      view: 'text',
      courseId,
      materialId,
    })
    const replay = await call(ctx, agent, 'learn_material_read', { view: 'more', cursor })
    for (const refused of [fresh, replay]) {
      expect(refused.isError).toBe(true)
      expect(refused).toMatchObject({ error: { info: { code: 'dsh-learn/storage-unavailable' } } })
      expect(refused).not.toHaveProperty('value')
      const modelText = rendered(refused)
      expect(modelText).toContain('"reason":"read-failed"')
      expect(modelText).not.toContain('"fragment"')
      expect(modelText).not.toContain('blank-or-damaged')
    }
  })
})

// Failure changes scoped acquisition, not its parser or filesystem driver.
test('denies a forbidden source without reading bytes', async () => {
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
  })
})

// Failure changes the text release boundary, not the snapshot repository or the native abort API.
test.each(['returns oversized text', 'throws on abort'])(
  'does not release or cache cancelled text when the pending read %s',
  async (completion) => {
    await mounted(async (_ctx, agent) => {
      const entered = Promise.withResolvers<AbortSignal>()
      const release = Promise.withResolvers<undefined>()
      const caller = new AbortController()
      const reason = new Error('Synthetic native cancellation')
      const answers = new CourseToolAnswers()
      const overflow = vi.spyOn(answers, 'materialTextOverflow')
      const unused = () => {
        throw new Error('Unexpected non-text operation')
      }
      const material = bindMaterialOperations({
        vectorStore: qdrantVectorStore(),
        lifetime: new AbortController().signal,
        isLive: (current) => current === agent,
        publication: { within: unused },
        update: { within: unused },
        list: unused,
        search: unused,
        build: {
          within: unused,
          title: unused,
          eligible: unused,
          read: unused,
          prepare: unused,
          recordPart: unused,
          recordProgress: unused,
          readUnsettledAnswering: unused,
          recordRetirement: unused,
          hasRetirement: unused,
          decide: unused,
        },
        captureTurn: unused,
        previewHistory: unused,
        execution: {
          admit: unused,
          capture: unused,
          commit: unused,
          readable: unused,
          interruptedStart: unused,
          settleUnwritten: unused,
        },
        localSearchObservation: unused,
        gaps: unused,
        requireTranscriptSettled: unused,
        text: {
          requireReplayAuthority: unused,
          readPlacement: () => ({ kind: 'placed', currentVersion: 1, versions: [1] }),
          /**
           * Hold the repository reply until the test cancels the caller.
           * @param address The selected version to return in the fixture snapshot.
           * @param signal The combined signal held by the repository.
           * @returns A late readable snapshot unless simulating a repository that throws on abort.
           */
          async readSnapshot(address, signal) {
            entered.resolve(signal)
            await release.promise
            if (completion === 'throws on abort') signal.throwIfAborted()
            const { materialId, materialVersion } = address
            return {
              kind: 'readable',
              value: {
                materialId,
                materialVersion,
                resultNumber: 1,
                title: 'Synthetic title',
                fragments: [
                  {
                    locator: { kind: 'page', label: 'Synthetic page', start: 1, end: 1 },
                    fragmentKind: 'verbatim',
                    recognised: false,
                    checkOriginal: false,
                    text: secret.repeat(1_000),
                  },
                ],
                gaps: [],
              },
            }
          },
        },
      })
      type TextCaller = Parameters<typeof material.text>[1]
      const callId = 'synthetic-read' as TextCaller['callId']
      try {
        const pending = material.text(
          { view: 'text', courseId, materialId: addressed },
          {
            agent,
            signal: caller.signal,
            callId,
            rootCallId: callId,
            token: Symbol() as TextCaller['token'],
            parent: undefined,
            toolStep: undefined,
          },
          answers,
        )
        const active = await entered.promise
        caller.abort(reason)
        release.resolve(undefined)
        const outcome = await pending.then(
          () => 'released a frame',
          (error: unknown) => error,
        )
        expect(active.reason).toBe(reason)
        expect({
          outcome: outcome === reason ? 'cancelled' : outcome,
          overflowCalls: overflow.mock.calls.length,
        }).toEqual({ outcome: 'cancelled', overflowCalls: 0 })
      } finally {
        answers.dispose()
      }
    })
  },
)

// Failure changes the mounted text route or its addressed read, not provider selection.
test('reads stored text natively without a provider notice and refuses unrelated addresses', async () => {
  await mounted(async (ctx, agent, _sibling, _home, _store, withdrawOwner) => {
    agent.model.current = () => undefined
    expect(await call(ctx, agent, 'learn_course_read', { view: 'course', courseId })).toMatchObject(
      { isError: false, value: { answer: { chatModelProvider: null } } },
    )
    const added = await call(ctx, agent, 'learn_material_write', {
      kind: 'add',
      courseId,
      source: { kind: 'chat-text', text: secret },
      addedBy: 'agent',
      purpose: 'basis',
      title: 'Private fixture title',
    })
    const materialId = materialIdFrom(added)
    const request = { view: 'text', courseId, materialId }
    const read = await call(ctx, agent, 'learn_material_read', request)
    expect(read).toMatchObject({
      isError: false,
      value: {
        answer: {
          fragments: [
            { version: { materialId, materialVersion: 1 }, resultNumber: 1, text: secret },
          ],
          nextOffset: null,
        },
      },
    })
    expect(rendered(read)).toContain('learn_material_read:text done.')
    expect(rendered(read)).toContain(secret)

    for (const [address, code] of [
      [{ materialId: addressed }, 'dsh-learn/entity-not-found'],
      [{ materialVersion: 2 }, 'dsh-learn/entity-not-found'],
      [{ courseId: addressed }, 'dsh-learn/course-not-found'],
    ] as const) {
      const denied = await call(ctx, agent, 'learn_material_read', { ...request, ...address })
      expect(denied).toMatchObject({
        isError: true,
        error: { info: { code } },
      })
      expect(denied).not.toHaveProperty('value')
      expect(JSON.stringify(denied)).not.toContain(secret)
      expect(JSON.stringify(denied)).not.toContain('Private fixture title')
    }

    withdrawOwner()
    const retired = await call(ctx, agent, 'learn_material_read', request)
    expect(retired).toMatchObject({
      isError: true,
      error: { info: { code: 'dsh-learn/confirmation-unavailable' } },
    })
    expect(retired).not.toHaveProperty('value')
    expect(rendered(retired)).toContain('"reason":"no-live-agent"')
    expect(JSON.stringify(retired)).not.toContain(secret)
  })
})
