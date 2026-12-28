import assert from 'node:assert/strict'
import { join } from 'node:path'
import { Readable } from 'node:stream'

import { parseCourseChangeRecord } from '../../../packages/learn/src/host/authoring/storage/course-change-record.ts'
import { parsePlanVersionRecord } from '../../../packages/learn/src/host/authoring/storage/plan-version-record.ts'
import { parseCourseRecord } from '../../../packages/learn/src/host/library/storage/course-record.ts'
import {
  parseMaterialRecord,
  parseMaterialVersionRecord,
  parseProcessingResultRecord,
  processedContent,
} from '../../../packages/learn/src/host/materials/storage/source-records.ts'
import { authoredTextChecksum } from '../../../packages/learn/src/host/reading/storage/authored-step-record.ts'
import { parseModuleCompositionRecord } from '../../../packages/learn/src/host/reading/storage/composition-record.ts'
import { parseCourseFileRecord } from '../../../packages/learn/src/host/reading/storage/course-file-record.ts'
import { parseStepContentRecord } from '../../../packages/learn/src/host/reading/storage/step-content-record.ts'
import { measureStoredText } from '../../../packages/learn/src/host/reading/storage/stored-text-schema.ts'
import { bindCourseFilePlacement } from '../../../packages/learn/src/host/storage/course-file-placement.ts'
import { nativeDomain } from '../../../packages/learn/src/host/storage/native-domain.ts'
import type { OwnedDirectory } from '../../../packages/learn/src/host/storage/owned-directory-chain.ts'
import {
  PROFILE_GATE,
  STORE_OPEN,
} from '../../../packages/learn/src/host/storage/profile-store-lock.ts'
import { readCourseFile } from '../../../packages/learn/src/host/storage/read-course-file.ts'
import { envelopeSchema } from '../../../packages/learn/src/host/storage/record-envelope.ts'
import { profileKey } from '../../../packages/learn/src/host/storage/record-formats.ts'
import { stageCourseFile } from '../../../packages/learn/src/host/storage/stage-course-file.ts'
import {
  STORE_READINESS,
  type StoreReadiness,
} from '../../../packages/learn/src/host/storage/store-readiness.ts'
import { readStoreGeneration } from '../../../packages/learn/src/host/storage/store-state.ts'
import type { SourceRef } from '../../../packages/learn/src/host/types.ts'
import type { Context as NativeContext } from '../../integration/fixtures/native-store.ts'
import { longText, plannedModule, sampleCourse } from './sample.ts'

const id = (suffix: string) => `f5b0d12e-bc67-4a81-b800-0000000001${suffix}`
const courseId = id('00')
const belongsToFixture = (id: string) => id === courseId || id.startsWith(`${courseId}/`)
const createdAt = '2026-01-03T00:00:00.000Z'
const title = 'Маршрут по кварталу'
const created = { courseId, createdAt }
const modules = [
  plannedModule(id('01'), 'Направление и расстояние', 30),
  plannedModule(id('02'), 'Условные обозначения', 30),
  plannedModule(id('03'), 'Контроль маршрута', 40),
]
const first = id('07')
const extended = id('08')
const exercise = id('09')
const final = id('10')
const excerpt = 'Start at the library and face north before taking the first turn.'
const page = { kind: 'page', label: 'Страница 1', start: 1, end: 1 } as const
const whole = { kind: 'whole', label: 'Весь источник', start: null, end: null } as const
const copy = {
  materialId: id('11'),
  materialVersion: 1,
  resultNumber: 1,
  locator: page,
  fragmentKind: 'verbatim',
} satisfies SourceRef
const original = {
  materialId: id('12'),
  materialVersion: 1,
  resultNumber: null,
  locator: whole,
  fragmentKind: 'verbatim',
} satisfies SourceRef
const erased = { ...original, materialId: id('13') }
const refs = [copy, original, erased]

const introduction = `## Start here: Север и масштаб

Найдите стрелку севера. Compare one street on the map with the street in front of you.

\`\`\`js
const scale = 100
const distance = 3 * scale
\`\`\`

\`\`\`
Library → bridge → park
\`\`\``
const fullMarkdown = `## Проверьте путь

${longText}

**Финиш проверки:** назовите один ориентир после последнего поворота.`
const illustration =
  '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="80" viewBox="0 0 120 80"><rect width="120" height="80" fill="#edf5ed"/><path d="M10 60H55V20h50" fill="none" stroke="#1c614a" stroke-width="5"/></svg>'

function authoredPdf() {
  const text = `BT /F1 14 Tf 50 150 Td (${excerpt}) Tj ET\n`
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 540 240] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    `<< /Length ${String(text.length)} >>\nstream\n${text}endstream`,
  ]
  let body = '%PDF-1.4\n'
  const offsets = objects.map((object, index) => {
    const offset = body.length
    body += `${String(index + 1)} 0 obj\n${object}\nendobj\n`
    return `${String(offset).padStart(10, '0')} 00000 n \n`
  })
  const count = String(objects.length + 1)
  return `${body}xref\n0 ${count}\n0000000000 65535 f \n${offsets.join('')}trailer\n<< /Size ${count} /Root 1 0 R >>\nstartxref\n${String(body.length)}\n%%EOF\n`
}

type Table = keyof typeof nativeDomain.tables
type Facility = Pick<NativeContext['storageDomain'], 'get'>
type Store = NonNullable<ReturnType<Facility['get']>>
type Parser<T> = (key: string, value: unknown) => T | undefined
type FileRecord = NonNullable<ReturnType<typeof parseCourseFileRecord>>
type Display = Pick<FileRecord, 'role' | 'audience' | 'fileName' | 'mediaType'>
type Step = NonNullable<ReturnType<typeof parseStepContentRecord>>
type Block = Step['blocks'][number]

const inline = (text: string) => ({ kind: 'inline', text }) as const
const textBlock = (blockId: string, text: string, sources: SourceRef[] = []): Block => ({
  blockId,
  kind: 'text',
  text: inline(text),
  sources,
  modelSupplement: false,
})
const stepSlot = (stepId: string) => ({
  stepId,
  stepVersion: 1,
  presentationRevision: 0,
  checkVersion: null,
  learnerActions: [],
})

const pointers = [id('01'), id('03')].map((moduleId) => ({ moduleId, compositionNumber: 1 }))
const { rules } = sampleCourse.plan
const authority = {
  ...created,
  title,
  shortDescription: null,
  description: null,
  iconFileId: null,
  origin: { kind: 'created' },
  state: 'active',
  preferences: sampleCourse.preferences,
  rules,
  currentPlanVersion: 1,
  currentCompositions: pointers,
  mainSessionId: null,
  lastPackageVersion: 0,
  changeNumber: 1,
  creationKey: 'disposable-rich-reading-sample',
  deletion: null,
} satisfies NonNullable<ReturnType<typeof parseCourseRecord>>

function fixtureEnvelope<T>(table: Table, key: string, data: T) {
  const owner = key.split('/', table === 'step_contents' ? 2 : 1).join('/')
  return { v: nativeDomain.tables[table].recordVersion, owner, data }
}

/**
 * Require one fixture-owned slot for the display name before opening its bytes; another row
 * with that name must fail rather than let iteration order pick which placement to verify.
 * @param store - Store containing the fixture candidate rows.
 * @param directory - Owned placement root rechecked after the asynchronous read.
 * @param display - Expected display metadata for the exact artifact.
 * @param bytes - Independent expected content for the selected file.
 * @returns The verified file record for the fixture's references.
 */
async function verifyFile(
  store: Store,
  directory: OwnedDirectory,
  display: Display,
  bytes: Buffer,
) {
  const matching = []
  for (const [key, raw] of store.table('course_files').entries()) {
    if (!belongsToFixture(key)) continue
    const envelope = envelopeSchema.safeParse(raw).data
    const file = parseCourseFileRecord(key, envelope?.data)
    if (file?.fileName === display.fileName) matching.push(file)
  }
  const [file] = matching
  assert(
    file && matching.length === 1,
    `Missing or ambiguous reading fixture file: ${display.fileName}`,
  )
  const expected = { ...file, ...display, byteSize: bytes.byteLength }
  assert.deepEqual(file, expected, `Reading fixture file metadata differs: ${display.fileName}`)
  const placement = bindCourseFilePlacement(directory, file)
  const actual = await readCourseFile(directory, courseId, placement)
  directory.verify()
  assert.deepEqual(actual, bytes, `Reading fixture file bytes differ: ${display.fileName}`)
  return file
}

/**
 * Repeated seeding proves the existing sample without rewriting it or adopting unexpected rows.
 * @param store - Current-generation native store admitted for this fixture.
 * @param directory - Verified file placement for the fixture's staged or existing bytes.
 * @param repeat - Remaining occupied slots to prove, or absent for first seeding.
 * @returns Row and file operations using the same mode for every fixture dependency.
 */
function seedRows(store: Store, directory: OwnedDirectory, repeat: Set<string> | undefined) {
  async function put<T>(table: Table, key: string, parse: Parser<T>, data: NoInfer<T>) {
    directory.verify()
    assert(belongsToFixture(key), 'Not a reading fixture key')
    assert(parse(key, data), `Invalid reading fixture ${table} row`)
    const rows = store.table(table)
    const envelope = fixtureEnvelope(table, key, data)
    if (repeat) {
      assert.deepEqual(rows.get(key), envelope, `Reading fixture ${table} differs`)
      repeat.delete(`${table}/${key}`)
      return
    }
    assert.equal(rows.get(key), undefined, `Reading fixture will not replace a ${table} row`)
    await rows.put(key, envelope)
    directory.verify()
  }
  async function file(
    role: 'record-text' | 'step-media' | 'material-result' | 'material-original',
    audience: 'browser' | 'server',
    fileName: string,
    mediaType: string,
    body: string,
  ) {
    directory.verify()
    const bytes = Buffer.from(body)
    const display = { role, audience, fileName, mediaType }
    if (repeat) {
      const data = await verifyFile(store, directory, display, bytes)
      await put('course_files', `${courseId}/${data.fileId}`, parseCourseFileRecord, data)
      return data
    }
    const staged = await stageCourseFile(directory, courseId, Readable.from([bytes]), display)
    const data = { ...staged.file }
    await put('course_files', `${courseId}/${data.fileId}`, parseCourseFileRecord, data)
    directory.verify()
    staged.retire()
    return data
  }
  return { put, file }
}

/**
 * Pin the saved excerpt to version 1 even though the course plan names a newer original.
 * @param rows - Seeding or verification operations for this opening.
 * @param rows.put - Reserve or prove material, version and result rows under fixture-owned keys.
 * @param rows.file - Stage or verify the saved PDF and processed fragment bytes first.
 */
async function seedSources({ put, file }: ReturnType<typeof seedRows>) {
  const pdf = await file(
    'material-original',
    'browser',
    'field-notes.pdf',
    'application/pdf',
    authoredPdf(),
  )
  const fragments = processedContent.parse({
    fragments: [
      {
        locator: page,
        fragmentKind: 'verbatim',
        processingKind: 'documents',
        recognised: false,
        checkOriginal: false,
        text: excerpt,
        imageFileId: null,
        area: null,
      },
    ],
    frames: [],
  })
  const result = await file(
    'material-result',
    'server',
    'fragments.json',
    'application/json',
    JSON.stringify(fragments),
  )
  for (const [ref, sourceTitle, address] of [
    [copy, 'Полевые заметки: первая редакция', 'fixture:field-notes'],
    [original, 'Каталог ориентиров', 'https://course-fixture.invalid/landmarks'],
    [erased, 'Удалённая памятка', 'fixture:erased'],
  ] as const) {
    const { materialId } = ref
    const key = `${courseId}/${materialId}`
    await put('materials', key, parseMaterialRecord, {
      courseId,
      materialId,
      title: sourceTitle,
      kind: ref === original ? 'link' : 'file',
      addedBy: 'package-author',
      purpose: 'basis',
      storedState: 'recorded',
      packageTransfer: 'allowed',
      packagedState: ref === copy ? 'included' : 'external',
      firstReadVersion: 1,
      acceptedVersions: [],
      sourceLocation: null,
      transcriptOf: null,
      addedAt: createdAt,
    })
    const version = {
      ...created,
      materialId,
      materialVersion: 1,
      origin: { address, readAt: createdAt },
      volume: null,
      erasedResultNumber: null,
    }
    await put('material_versions', `${key}/1`, parseMaterialVersionRecord, {
      ...version,
      storedState: ref === erased ? 'erased' : 'closed',
      checksum: ref === copy ? pdf.checksum : null,
      copyState: ref === copy ? 'full' : 'none',
      copyFileIds: ref === copy ? [pdf.fileId] : [],
      noCopyReason: ref === copy ? null : 'Копия не включена.',
    })
    if (ref === copy)
      await put('material_versions', `${key}/2`, parseMaterialVersionRecord, {
        ...version,
        materialVersion: 2,
        storedState: 'closed',
        checksum: null,
        copyState: 'none',
        copyFileIds: [],
        noCopyReason: 'Копия новой редакции не включена.',
      })
  }
  await put(
    'processing_results',
    `${courseId}/${copy.materialId}/1/1`,
    parseProcessingResultRecord,
    {
      ...created,
      materialId: copy.materialId,
      materialVersion: 1,
      resultNumber: 1,
      operationId: null,
      contentFileId: result.fileId,
      text: null,
      imageFileIds: [],
      gaps: [],
      includedPartCount: 1,
      manifest: {
        processors: [],
        settings: 'Project-authored fragment',
        coveredParts: [page],
        transcriptFrom: null,
      },
    },
  )
}

/**
 * Keep the extended step file-backed so the reading checks exercise complete file delivery.
 * @param rows - Seeding or verification operations for this opening.
 * @param rows.put - Commit or verify content rows after file metadata is available.
 * @param rows.file - Stage or verify the referenced diagram and complete Markdown.
 */
async function seedContent({ put, file }: ReturnType<typeof seedRows>) {
  const image = await file('step-media', 'browser', 'route.svg', 'image/svg+xml', illustration)
  const full = await file('record-text', 'server', 'route.md', 'text/markdown', fullMarkdown)
  const picture = {
    blockId: 'diagram',
    kind: 'image',
    fileId: image.fileId,
    altText: 'Схема пути с двумя поворотами',
    caption: 'От библиотеки к парку',
    modelSupplement: false,
    sources: [],
  } as const
  const content = [
    [
      first,
      introduction,
      [
        textBlock('intro', introduction, refs),
        { ...picture, sources: [copy] },
        {
          ...picture,
          blockId: 'omitted',
          fileId: null,
          altText: 'Недоступная схема квартала',
          caption: 'Эта схема не включена.',
          sources: [original],
        },
        {
          ...textBlock('example', 'Дополнение модели: проверьте обходной путь.'),
          modelSupplement: true,
        },
      ],
    ],
    [
      extended,
      fullMarkdown,
      [
        {
          ...textBlock('markdown', ''),
          kind: 'text',
          text: {
            kind: 'file',
            fileId: full.fileId,
            checksum: full.checksum,
            ...measureStoredText(fullMarkdown),
          },
        },
      ],
    ],
    [
      exercise,
      'Назовите ориентир перед поворотом.',
      [textBlock('body', 'Назовите ориентир перед поворотом.')],
    ],
    [
      final,
      'Конец маршрута. Вернитесь к программе.',
      [textBlock('body', 'Конец маршрута. Вернитесь к программе.')],
    ],
  ] satisfies [string, string, Block[]][]
  for (const [stepId, semanticText, blocks] of content) {
    await put('step_contents', `${courseId}/${stepId}/1/0`, parseStepContentRecord, {
      ...created,
      stepId,
      kind: 'text',
      stepVersion: 1,
      presentationRevision: 0,
      blocks,
      video: null,
      exercise: null,
      checksum: authoredTextChecksum(semanticText),
      origin: { origin: 'created', source: null, changes: null, checkIsOwn: true, licence: null },
    })
  }
}

/**
 * Put the authority last so ordinary reads cannot see a partially seeded course. With existing
 * authority, verify the fixture inventory rather than repairing a partial or competing installation.
 * @param store - Store that must have the current generation before fixture work starts.
 * @param directory - Verified private directory for fixture material.
 */
async function seed(store: Store, directory: OwnedDirectory) {
  directory.verify()
  assert.equal(readStoreGeneration(store.table('store_state').get(profileKey)).kind, 'current')
  const stored = store.table('courses').get(courseId)
  const occupied = occupiedSlots(store)
  const repeat = stored === undefined ? undefined : occupied
  if (repeat) assert.deepEqual(stored, fixtureEnvelope('courses', courseId, authority))
  else assert.equal(occupied.size, 0, 'Disposable reading fixture already has unconfirmed records')
  const rows = seedRows(store, directory, repeat)
  const { put } = rows
  await seedSources(rows)
  await seedContent(rows)
  const lesson = (lessonId: string, title: string, steps: string[]) => ({
    lessonId,
    title,
    steps: steps.map(stepSlot),
  })
  for (const [moduleId, lessons] of [
    [
      id('01'),
      [
        lesson(id('04'), 'Чтение схемы', [first, extended]),
        lesson(id('05'), 'Ориентиры', [exercise]),
      ],
    ],
    [id('03'), [lesson(id('06'), 'Финиш', [final])]],
  ] as const) {
    await put('compositions', `${courseId}/${moduleId}/1`, parseModuleCompositionRecord, {
      ...created,
      moduleId,
      compositionNumber: 1,
      planVersion: 1,
      reason: 'package',
      operationId: null,
      lessons: [...lessons],
    })
  }
  await put('plan_versions', `${courseId}/1`, parsePlanVersionRecord, {
    ...sampleCourse.plan,
    ...created,
    planVersion: 1,
    modules,
    courseTexts: { title, shortDescription: null, description: null },
    materials: refs.map((ref) => ({
      materialId: ref.materialId,
      materialVersion: ref === copy ? 2 : 1,
    })),
  })
  await put('course_changes', `${courseId}/1`, parseCourseChangeRecord, {
    ...created,
    changeNumber: 1,
    planVersion: 1,
    compositions: pointers,
    removedModuleIds: [],
    rulesBefore: null,
    rulesAfter: rules,
    regradedSubmissionIds: [],
    acceptedMaterials: [],
    infoChanges: [],
    basis: { kind: 'package-install', operationId: id('14') },
  })
  await put('courses', courseId, parseCourseRecord, authority)
  directory.verify()
  if (repeat) assert.equal(repeat.size, 0, 'Disposable reading fixture has unexpected records')
}

function occupiedSlots(store: Store) {
  const slots = new Set<string>()
  for (const table of Object.keys(nativeDomain.tables)) {
    for (const [key, raw] of store.table(table).entries()) {
      if (belongsToFixture(key)) slots.add(`${table}/${key}`)
      else if (table === 'set_aside_records') {
        const envelope = envelopeSchema.safeParse(raw).data
        if (envelope && belongsToFixture(envelope.owner)) slots.add(`${table}/${key}`)
      }
    }
  }
  return slots
}

/**
 * @param get The service lookup inside Learn's private group.
 * @param profile The already verified disposable profile directory.
 * @param signal The lifetime of this fixture activation.
 */
export async function initializeReadingFixture(
  get: (key: string) => unknown,
  profile: string,
  signal: AbortSignal,
) {
  signal.throwIfAborted()
  const gate = get(PROFILE_GATE) as { directory: OwnedDirectory } | undefined
  const readiness = get(STORE_READINESS) as Pick<StoreReadiness, 'useReady'> | undefined
  const facility = get('storageDomain') as Facility | undefined
  const path = join(profile, 'dsh-learn')
  if (gate?.directory.path !== path || !readiness || !facility)
    throw new Error('Disposable sample does not own the native profile opening')
  const { directory } = gate
  const ready = await readiness.useReady(
    () => get(STORE_OPEN),
    async (binding) => {
      // Borrow the owner’s ready handle; never open, register, or close a domain here.
      const store = facility.get(nativeDomain.name)
      assert(store, 'Disposable sample native domain is not open')
      const verify = () => {
        signal.throwIfAborted()
        const sameBindings = get(PROFILE_GATE) === gate && get(STORE_OPEN) === binding
        if (!sameBindings || facility.get(nativeDomain.name) !== store)
          throw new Error('Disposable sample lost the native profile opening')
        directory.verify()
      }
      await seed(store, { path, verify })
      return verify
    },
  )
  if (ready.kind !== 'ready') throw new Error('Disposable sample native profile is not ready')
  ready.value()
}
