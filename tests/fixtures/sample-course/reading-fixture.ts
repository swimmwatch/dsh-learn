import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { mkdirSync, realpathSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { Readable } from 'node:stream'
import { isDeepStrictEqual } from 'node:util'

import { parseConversationLinkRecord } from '../../../packages/learn/src/host/authoring/storage/course-agent-records.ts'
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
import {
  exerciseCheckKey,
  parseExerciseCheckRecord,
} from '../../../packages/learn/src/host/reading/storage/fixture-exercise-records.ts'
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
import {
  conversationLinkKey,
  profileKey,
} from '../../../packages/learn/src/host/storage/record-formats.ts'
import { stageCourseFile } from '../../../packages/learn/src/host/storage/stage-course-file.ts'
import {
  STORE_READINESS,
  type StoreReadiness,
} from '../../../packages/learn/src/host/storage/store-readiness.ts'
import { readStoreGeneration } from '../../../packages/learn/src/host/storage/store-state.ts'
import { writeConfirmed } from '../../../packages/learn/src/host/storage/store-write-errors.ts'
import type { SourceRef } from '../../../packages/learn/src/host/types.ts'
import { RUSSIAN_READING_SAMPLE, standLayout } from '../../../scripts/stand/layout.ts'
import type { Context as NativeContext } from '../../integration/fixtures/native-store.ts'
import { initializeSample, type Learn } from './publication.ts'
import {
  REREAD_COURSE_ID,
  REREAD_INITIAL_TEXT,
  REREAD_STEP_ID,
  rereadAuthority,
  rereadComposition,
  rereadIdentity,
  rereadInitialChange,
  rereadMaterial,
  rereadMaterialVersion,
  rereadPlan,
  rereadPublication,
  rereadReadback,
  rereadSource,
} from './reread-data.ts'
import {
  type AsyncChoiceExercise,
  asyncLesson,
  asyncTextExercise,
  companionCourses,
  nativeReadingChats,
  pythonDescription,
  pythonModules,
  pythonShortDescription,
  pythonTitle,
  readingCourseKeys,
  readingCourseSlot,
  readingLessonSlot,
  readingModuleSlot,
  readingRecordId,
  waitingDiagram,
} from './russian-reading-data.ts'
import { longText, plannedModule, sampleCourse } from './sample.ts'

const id = (suffix: string) => `f5b0d12e-bc67-4a81-b800-0000000001${suffix}`
const courseId = id('00')
const belongsToCourse = (courseId: string, key: string) =>
  key === courseId || key.startsWith(`${courseId}/`)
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
type Authority = Extract<NonNullable<ReturnType<typeof parseCourseRecord>>, { state: 'active' }>
type FixtureIdentity = Pick<Authority, 'courseId' | 'createdAt'>

const inline = (text: string) => ({ kind: 'inline', text }) as const
const textBlock = (
  blockId: string,
  text: string,
  sources: SourceRef[] = [],
): Extract<Block, { kind: 'text' }> => ({
  blockId,
  kind: 'text',
  text: inline(text),
  sources,
  modelSupplement: false,
})
const stepSlot = (stepId: string, checkVersion: number | null = null) => ({
  stepId,
  stepVersion: 1,
  presentationRevision: 0,
  checkVersion,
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
  const owner = key
    .split('/', table === 'step_contents' || table === 'exercise_checks' ? 2 : 1)
    .join('/')
  return { v: nativeDomain.tables[table].recordVersion, owner, data }
}

/**
 * Require one fixture-owned slot for the display name before opening its bytes; another row
 * with that name must fail rather than let iteration order pick which placement to verify.
 * @param store - Store containing the fixture candidate rows.
 * @param courseId - Exact course whose files can be verified.
 * @param directory - Owned placement root rechecked after the asynchronous read.
 * @param display - Expected display metadata for the exact artifact.
 * @param bytes - Independent expected content for the selected file.
 * @returns The verified file record for the fixture's references.
 */
async function verifyFile(
  store: Store,
  courseId: string,
  directory: OwnedDirectory,
  display: Display,
  bytes: Buffer,
) {
  const matching = []
  for (const [key, raw] of store.table('course_files').entries()) {
    if (!belongsToCourse(courseId, key)) continue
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
 * @param courseId - Exact course permitted to write its fixture rows.
 * @param directory - Verified file placement for the fixture's staged or existing bytes.
 * @param repeat - Remaining occupied slots to prove, or absent for first seeding.
 * @returns Row and file operations using the same mode for every fixture dependency.
 */
function seedRows(
  store: Store,
  courseId: string,
  directory: OwnedDirectory,
  repeat: Set<string> | undefined,
) {
  async function put<T>(table: Table, key: string, parse: Parser<T>, data: NoInfer<T>) {
    directory.verify()
    assert(belongsToCourse(courseId, key), 'Not a reading fixture key')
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
      const data = await verifyFile(store, courseId, directory, display, bytes)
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
  for (const [stepId, semanticText, blocks] of content)
    await putTextStep(put, created, stepId, semanticText, blocks)
}

function textStep(
  created: FixtureIdentity,
  stepId: string,
  markdown: string,
  blocks: Block[] = [textBlock('body', markdown)],
): Extract<Step, { kind: 'text' }> {
  return {
    ...created,
    stepId,
    kind: 'text',
    stepVersion: 1,
    presentationRevision: 0,
    blocks,
    video: null,
    exercise: null,
    checksum: authoredTextChecksum(markdown),
    origin: { origin: 'created', source: null, changes: null, checkIsOwn: true, licence: null },
  }
}

function putTextStep(
  put: ReturnType<typeof seedRows>['put'],
  created: FixtureIdentity,
  stepId: string,
  markdown: string,
  blocks?: Block[],
) {
  const content = textStep(created, stepId, markdown, blocks)
  return put('step_contents', `${created.courseId}/${stepId}/1/0`, parseStepContentRecord, content)
}

/**
 * Stage the fixture's private check metadata and condition before publishing their composition.
 * @param put The existing authority-last fixture writer (also verifies the exact repeat).
 * @param created The fixture course and publication time.
 * @param stepId The reserved exercise marker of the async lesson.
 * @param markdown Displayed condition of that same fixture edition.
 * @param choice Authored choice inputs, absent for the retained DSL-12 text exercise.
 * @returns Pointer to the staged content and check.
 */
async function putFixtureExercise(
  put: ReturnType<typeof seedRows>['put'],
  created: FixtureIdentity,
  stepId: string,
  markdown: string,
  choice?: AsyncChoiceExercise,
) {
  const base = textStep(created, stepId, markdown)
  const exercise = { ...(choice?.spec ?? asyncTextExercise.spec), origin: base.origin }
  const step = stepSlot(stepId, 1)
  const { check: fixtureCheck } = asyncTextExercise
  type CheckContent = NonNullable<ReturnType<typeof parseExerciseCheckRecord>>['content']
  const record = <Content extends CheckContent>(content: Content) => ({
    ...created,
    stepId,
    stepVersion: 1,
    checkVersion: 1,
    content,
    checksum: authoredTextChecksum(JSON.stringify(content)),
  })
  const check = choice
    ? record({
        key: { kind: choice.spec.form.kind, correctIds: choice.correctIds },
        mistakeNotes: choice.mistakeNotes,
        correctComment: choice.correctComment,
        incorrectComment: choice.incorrectComment,
        variantRule: null,
        solution: { kind: 'inline', text: choice.solution },
        samples: [],
      } satisfies CheckContent)
    : record({
        ...fixtureCheck,
        key: { ...fixtureCheck.key, accepted: [...fixtureCheck.key.accepted] },
        mistakeNotes: [],
        samples: [],
      } satisfies CheckContent)
  await put(
    'exercise_checks',
    exerciseCheckKey(created.courseId, stepId, 1, 1),
    parseExerciseCheckRecord,
    check,
  )
  await put('step_contents', `${created.courseId}/${stepId}/1/0`, parseStepContentRecord, {
    ...base,
    kind: 'exercise',
    exercise,
  })
  return step
}

/**
 * Put the authority last so ordinary reads cannot see a partially seeded course. With existing
 * authority, verify the fixture inventory rather than repairing a partial or competing installation.
 * @param store - Store that must have the current generation before fixture work starts.
 * @param directory - Verified private directory for fixture material.
 * @param authority - Exact new or repeat course authority.
 * @param dependents - Write or verify content before exposing it through the authority.
 */
async function seed(
  store: Store,
  directory: OwnedDirectory,
  authority: Authority,
  dependents: (rows: ReturnType<typeof seedRows>) => Promise<void>,
) {
  directory.verify()
  assert.equal(readStoreGeneration(store.table('store_state').get(profileKey)).kind, 'current')
  const { courseId } = authority
  const stored = store.table('courses').get(courseId)
  const occupied = occupiedSlots(store, courseId)
  const repeat = stored === undefined ? undefined : occupied
  if (repeat) assert.deepEqual(stored, fixtureEnvelope('courses', courseId, authority))
  else assert.equal(occupied.size, 0, 'Disposable reading fixture already has unconfirmed records')
  const rows = seedRows(store, courseId, directory, repeat)
  await dependents(rows)
  await rows.put('courses', courseId, parseCourseRecord, authority)
  directory.verify()
  if (repeat) assert.equal(repeat.size, 0, 'Disposable reading fixture has unexpected records')
}

/**
 * Retain the legacy source-proof example, independent of the Russian reading selection.
 * @param rows The exact legacy course's seeding or repeat verification operations.
 */
async function seedLegacy(rows: ReturnType<typeof seedRows>) {
  const { put } = rows
  await seedSources(rows)
  await seedContent(rows)
  const lesson = (lessonId: string, title: string, steps: string[]) => ({
    lessonId,
    title,
    steps: steps.map((stepId) => stepSlot(stepId)),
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
}

type FixtureModule = {
  title: string
  weight: number
  maxPoints: number
  lessons: readonly { title: string; steps: readonly (string | AsyncChoiceExercise)[] }[]
}
type FixtureCourse = {
  key: number
  title: string
  shortDescription: string | null
  description: Authority['description']
  passThreshold: number
  modules: readonly FixtureModule[]
}

const studyPrompts = [
  'Сформулируйте ключевую идею темы своими словами.',
  'Приведите короткий пример и объясните ожидаемый результат.',
  'Отделите вычисление от ожидания ввода-вывода там, где они встречаются.',
  'Предложите изменение примера и предскажите результат до запуска.',
  'Назовите одно ограничение подхода и способ его учесть.',
  'Подведите итог: что вы проверили и когда примените этот приём?',
]

/**
 * Stage both artifacts before publishing the intro's pointers; the long Markdown has no inline fallback.
 * @param rows The exact course's file and record operations.
 * @param created The owning course identity and publication time.
 * @param stepId The exact first marker of the asynchronous lesson.
 * @param markdown The full board text, including both code examples.
 */
async function seedAsyncIntro(
  rows: ReturnType<typeof seedRows>,
  created: FixtureIdentity,
  stepId: string,
  markdown: string,
) {
  const { put, file } = rows
  const full = await file(
    'record-text',
    'server',
    'async-introduction.md',
    'text/markdown',
    markdown,
  )
  const image = await file('step-media', 'browser', 'waiting.svg', 'image/svg+xml', waitingDiagram)
  await putTextStep(put, created, stepId, markdown, [
    {
      ...textBlock('intro', ''),
      text: {
        kind: 'file',
        fileId: full.fileId,
        checksum: full.checksum,
        ...measureStoredText(markdown),
      },
    },
    {
      blockId: 'diagram',
      kind: 'image',
      fileId: image.fileId,
      altText: 'Три ожидания последовательно и одновременно',
      caption: 'Сверху — по очереди, снизу — с перекрытием.',
      modelSupplement: false,
      sources: [],
    },
  ])
}

/**
 * Distinct lesson and step slots preserve canonical Next order without relying on titles as keys.
 * Only the board's long introduction needs file-backed text and structured media.
 * @param rows The exact course's fixture write/verification operations.
 * @param created The owning course identity and publication time.
 * @param moduleSlot The stable identity range allocated to the module within the course.
 * @param module Lessons of the prepared module.
 */
async function seedDesignModule(
  rows: ReturnType<typeof seedRows>,
  created: FixtureIdentity,
  moduleSlot: number,
  module: FixtureModule,
) {
  const lessons = []
  for (const [lessonIndex, { title, steps }] of module.lessons.entries()) {
    const lessonSlot = readingLessonSlot(moduleSlot, lessonIndex + 1)
    const markers = []
    for (const [position, material] of steps.entries()) {
      const stepId = readingRecordId(lessonSlot + position + 1)
      if (typeof material !== 'string') {
        markers.push(
          await putFixtureExercise(rows.put, created, stepId, material.markdown, material),
        )
        continue
      }
      if (steps === asyncLesson && position === asyncTextExercise.index) {
        markers.push(await putFixtureExercise(rows.put, created, stepId, material))
        continue
      }
      markers.push(stepSlot(stepId))
      if (steps === asyncLesson && position === 0)
        await seedAsyncIntro(rows, created, stepId, material)
      else await putTextStep(rows.put, created, stepId, material)
    }
    lessons.push({ title, lessonId: readingRecordId(lessonSlot), steps: markers })
  }
  const moduleId = readingRecordId(moduleSlot)
  await rows.put(
    'compositions',
    `${created.courseId}/${moduleId}/1`,
    parseModuleCompositionRecord,
    {
      ...created,
      moduleId,
      compositionNumber: 1,
      planVersion: 1,
      reason: 'package',
      operationId: null,
      lessons,
    },
  )
}

/**
 * Publish the board's titles on the ordinary plan/composition path. Fixed creation times reproduce
 * the sample order without fabricating any activity or bypassing the list's own sorting.
 * @param store The admitted native fixture store.
 * @param directory The private placement root, re-verified during writes.
 * @param course Board-derived course and module facts.
 * @param index The position in the library order, independent of record identity.
 * @param mainSessionId Native initial link only for the opted-in Python course.
 */
async function seedDesignCourse(
  store: Store,
  directory: OwnedDirectory,
  course: FixtureCourse,
  index: number,
  mainSessionId: string | null = null,
) {
  const { key, title, shortDescription, description } = course
  const slot = readingCourseSlot(key)
  const courseId = readingRecordId(slot)
  const createdAt = `2026-02-${String(20 - index).padStart(2, '0')}T00:00:00.000Z`
  const created = { courseId, createdAt }
  const courseTexts = { title, shortDescription, description }
  const entries = course.modules.map((module, i) => ({
    module,
    moduleSlot: readingModuleSlot(slot, i + 1),
  }))
  const prepared = entries.filter(({ module }) => module.lessons.length > 0)
  const currentCompositions = prepared.map(({ moduleSlot }) => ({
    moduleId: readingRecordId(moduleSlot),
    compositionNumber: 1,
  }))
  const rules = { ...sampleCourse.plan.rules, passThreshold: course.passThreshold }
  const active = {
    ...authority,
    mainSessionId,
    ...created,
    ...courseTexts,
    currentCompositions,
    rules,
    creationKey: `disposable-russian-reading-${String(key)}`,
  }
  await seed(store, directory, active, async (rows) => {
    if (mainSessionId !== null) {
      const key = conversationLinkKey(courseId, mainSessionId)
      const link = { courseId, sessionId: mainSessionId, linkedAt: createdAt }
      await rows.put('conversation_links', key, parseConversationLinkRecord, link)
      const stored: unknown = store.table('conversation_links').get(key)
      assert(
        isDeepStrictEqual(stored, fixtureEnvelope('conversation_links', key, link)),
        'The exact synthetic course chat link was not confirmed',
      )
    }
    for (const { module, moduleSlot } of prepared)
      await seedDesignModule(rows, created, moduleSlot, module)
    await rows.put('plan_versions', `${courseId}/1`, parsePlanVersionRecord, {
      ...sampleCourse.plan,
      ...created,
      planVersion: 1,
      rules,
      courseTexts,
      modules: entries.map(({ module, moduleSlot }) => ({
        ...plannedModule(readingRecordId(moduleSlot), module.title, module.weight),
        maxPoints: module.maxPoints,
      })),
    })
    await rows.put('course_changes', `${courseId}/1`, parseCourseChangeRecord, {
      ...created,
      changeNumber: 1,
      planVersion: 1,
      compositions: currentCompositions,
      removedModuleIds: [],
      rulesBefore: null,
      rulesAfter: rules,
      regradedSubmissionIds: [],
      acceptedMaterials: [],
      infoChanges: [],
      basis: { kind: 'package-install', operationId: readingRecordId(slot + 1) },
    })
  })
}

/**
 * Add the board data without replacing the existing map, source or Python fixtures. Unstarted
 * modules are only in the plan: no composition or preparation record claims that work has begun.
 * @param store The admitted native fixture store.
 * @param directory The fixture's re-verified native placement root.
 * @param mainSessionId The exact native synthetic course chat, if selected by scenario 10.
 */
async function seedRussianCourses(store: Store, directory: OwnedDirectory, mainSessionId?: string) {
  const python: FixtureCourse = {
    key: readingCourseKeys.python,
    title: pythonTitle,
    shortDescription: pythonShortDescription,
    description: pythonDescription,
    passThreshold: 60,
    modules: pythonModules.map(({ title, weight, maxPoints, lessons }, moduleIndex) => ({
      title,
      weight,
      maxPoints,
      lessons: lessons.map((title, lessonIndex) => ({
        title,
        steps:
          moduleIndex === 1 && lessonIndex === 0
            ? asyncLesson
            : studyPrompts.map((prompt) => `# ${title}\n\n${prompt}`),
      })),
    })),
  }
  await seedDesignCourse(store, directory, python, 0, mainSessionId)
  for (const [
    index,
    [key, title, maxPoints, passThreshold, topic, text],
  ] of companionCourses.entries()) {
    await seedDesignCourse(
      store,
      directory,
      {
        key,
        title,
        shortDescription: null,
        description: null,
        passThreshold,
        modules: [
          { title: topic, weight: 100, maxPoints, lessons: [{ title: topic, steps: [text] }] },
        ],
      },
      index + 1,
    )
  }
}

function occupiedSlots(store: Store, courseId: string) {
  const slots = new Set<string>()
  for (const table of Object.keys(nativeDomain.tables)) {
    for (const [key, raw] of store.table(table).entries()) {
      if (belongsToCourse(courseId, key)) slots.add(`${table}/${key}`)
      else if (table === 'set_aside_records') {
        const envelope = envelopeSchema.safeParse(raw).data
        if (envelope && belongsToCourse(courseId, envelope.owner)) slots.add(`${table}/${key}`)
      }
    }
  }
  return slots
}

// Borrow the same public Host services as the pinned DSH chat importer. A renamed
// blank Session is not an ordinary sidebar row and has no Archive action.
type FixtureWorkspace = {
  id: string
  path: string
  title: string
  sessionIds: readonly string[]
  attachSession(id: string): Promise<void>
}
type FixtureWorkspaces = {
  create(path: string, title: string): Promise<FixtureWorkspace>
}
type FixtureSessionData = { readonly header: { readonly id: string } }
type FixtureSessionServices = {
  data: {
    create(
      header: { version: 4; id: string; createdAt: number; cwd: string; isSeeded: false },
      options: { seed: ReturnType<typeof syntheticHistory>; signal: AbortSignal },
    ): Promise<FixtureSessionData>
  }
  agents: {
    createFromData(
      data: FixtureSessionData,
      options: { mode: 'create'; signal: AbortSignal },
    ): Promise<{ dispose(): Promise<void> }>
  }
}

/**
 * One already closed synthetic transcript using the native import seed contract; it never runs a turn.
 * @param title - Public fixture label of this synthetic conversation.
 * @param time - Milliseconds shared by the ordered, contiguous imported events.
 * @returns A minimal closed history before any native Session admission.
 */
function syntheticHistory(title: string, time: number) {
  const turn = 1
  const step = 1
  return [
    { type: 'turn/start', data: { turn } },
    { type: 'step/start', data: { turn, step } },
    {
      type: 'system/message',
      surfaceOp: 'append',
      data: {
        turn,
        step,
        message: {
          id: randomUUID(),
          role: 'system',
          content: [],
          source: { kind: 'system-prompt' },
        },
      },
    },
    {
      type: 'user/message',
      surfaceOp: 'append',
      data: {
        id: randomUUID(),
        role: 'user',
        content: [{ type: 'text', text: 'Synthetic fixture history.' }],
        source: { kind: 'user' },
      },
    },
    { type: 'step/end', data: { turn, step } },
    { type: 'turn/end', data: { turn, reason: { kind: 'aborted', reason: { kind: 'legacy' } } } },
    { type: 'session/title', data: { title, messageSeqs: [], source: { kind: 'user' } } },
  ].map((event, seq) => ({ ...event, seq, time }))
}

/**
 * Provision only the first scenario-10 activation, through the same native owners as the UI.
 * @param get - Plugin service lookup on the verified profile.
 * @param store - Current-generation Learn fixture opening.
 * @param directory - Verified fixture directory and cancellation/ownership fence.
 * @param signal - This disposable activation only.
 * @returns The exact initial course conversation to publish with the fixture authority.
 */
async function seedNativeReadingChats(
  get: (name: string) => unknown,
  store: Store,
  directory: OwnedDirectory,
  signal: AbortSignal,
) {
  const courseId = readingRecordId(readingCourseSlot(readingCourseKeys.python))
  assert(occupiedSlots(store, courseId).size === 0, 'Scenario 10 requires a fresh sample course')
  const workspaces = get('workspaceRegistry') as FixtureWorkspaces | undefined
  const data = get('sessionData') as FixtureSessionServices['data'] | undefined
  const agents = get('agents') as FixtureSessionServices['agents'] | undefined
  assert(workspaces && data && agents, 'Native fixture chat services are unavailable')
  const { workspace } = standLayout(resolve(directory.path, '../../../..'))
  const second = join(workspace, nativeReadingChats.retained.workspace)
  try {
    directory.verify()
    assert(realpathSync(workspace) === workspace)
    mkdirSync(second, { mode: 0o700 })
    const linked = await workspaces.create(workspace, nativeReadingChats.linked.workspace)
    const retained = await workspaces.create(second, nativeReadingChats.retained.workspace)
    assert(linked.path === workspace && retained.path === second && linked.id !== retained.id)
    const create = async (target: FixtureWorkspace, chat: { title: string; workspace: string }) => {
      directory.verify()
      assert(target.title === chat.workspace && target.sessionIds.length === 0)
      const sessionId = randomUUID()
      const time = Date.now()
      const record = await data.create(
        { version: 4, id: sessionId, createdAt: time, cwd: target.path, isSeeded: false },
        { seed: syntheticHistory(chat.title, time), signal },
      )
      // The public Agent admission owns the imported data and its durable Session announcement.
      const imported = await agents.createFromData(record, { mode: 'create', signal })
      await imported.dispose()
      directory.verify()
      assert(record.header.id === sessionId)
      await target.attachSession(sessionId)
      assert(isDeepStrictEqual(target.sessionIds, [sessionId]))
      return sessionId
    }
    const linkedId = await create(linked, nativeReadingChats.linked)
    const retainedId = await create(retained, nativeReadingChats.retained)
    assert(linkedId !== retainedId)
    return linkedId
  } catch {
    throw new Error('Could not confirm the two exact native synthetic fixture chats')
  }
}

/**
 * @param get The service lookup inside Learn's private group.
 * @param profile The already verified disposable profile directory.
 * @param signal The lifetime of this fixture activation.
 * @param use The fixture scoped to that same native opening.
 * @returns The fixture output, after the opening has been verified again.
 */
async function useReadingOpening<T>(
  get: (key: string) => unknown,
  profile: string,
  signal: AbortSignal,
  use: (store: Store, directory: OwnedDirectory) => Promise<T>,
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
      verify()
      const value = await use(store, { path, verify })
      return { verify, value }
    },
  )
  if (ready.kind !== 'ready') throw new Error('Disposable sample native profile is not ready')
  ready.value.verify()
  return ready.value.value
}

/**
 * @param get The service lookup inside Learn's private group.
 * @param profile The already verified disposable profile directory.
 * @param signal The lifetime of this fixture activation.
 * @param russian Explicit authored-course port for the named Russian reading variant, not the legacy fixture.
 * @param nativeSetup Admitted only by the initial named Russian fixture activation.
 * @returns Map change state for the named variant; the legacy rich sample has no change command.
 */
export function initializeReadingFixture(
  get: (key: string) => unknown,
  profile: string,
  signal: AbortSignal,
  russian?: Learn,
  nativeSetup = false,
) {
  return useReadingOpening(get, profile, signal, async (store, directory) => {
    if (russian === undefined) {
      await seed(store, directory, authority, seedLegacy)
      return 'initial' as const
    }
    const linkedChat = nativeSetup
      ? await seedNativeReadingChats(get, store, directory, signal)
      : undefined
    const state = await initializeSample(russian, signal, RUSSIAN_READING_SAMPLE)
    await seedRussianCourses(store, directory, linkedChat)
    return state
  })
}

function rereadRow<T>(table: Table, key: string, parse: Parser<T>, data: NoInfer<T>) {
  return {
    table,
    key,
    envelope: fixtureEnvelope(table, key, data),
    put: ({ put }: ReturnType<typeof seedRows>) => put(table, key, parse, data),
  }
}

const rereadMaterialKey = `${REREAD_COURSE_ID}/${rereadSource.materialId}`
const rereadSeedRows = [
  rereadRow('materials', rereadMaterialKey, parseMaterialRecord, rereadMaterial),
  rereadRow(
    'material_versions',
    `${rereadMaterialKey}/1`,
    parseMaterialVersionRecord,
    rereadMaterialVersion,
  ),
  rereadRow(
    'step_contents',
    `${REREAD_COURSE_ID}/${REREAD_STEP_ID}/1/0`,
    parseStepContentRecord,
    textStep(rereadIdentity, REREAD_STEP_ID, REREAD_INITIAL_TEXT, [
      textBlock('body', REREAD_INITIAL_TEXT, [rereadSource]),
    ]),
  ),
  rereadRow(
    'compositions',
    `${REREAD_COURSE_ID}/${rereadComposition.moduleId}/1`,
    parseModuleCompositionRecord,
    rereadComposition,
  ),
  rereadRow('plan_versions', `${REREAD_COURSE_ID}/1`, parsePlanVersionRecord, rereadPlan),
  rereadRow(
    'course_changes',
    `${REREAD_COURSE_ID}/1`,
    parseCourseChangeRecord,
    rereadInitialChange,
  ),
]
const rereadSeedAuthority = rereadRow(
  'courses',
  REREAD_COURSE_ID,
  parseCourseRecord,
  rereadAuthority,
)
const rereadInitialRows = [...rereadSeedRows, rereadSeedAuthority]
const rereadSlots = new Set(rereadInitialRows.map(({ table, key }) => `${table}/${key}`))

function matchesRereadSeed(store: Store, retired: boolean) {
  const generation = readStoreGeneration(store.table('store_state').get(profileKey))
  if (generation.kind !== 'current') return false
  for (const { table, key, envelope } of rereadInitialRows) {
    const expected = retired && table === 'materials' ? undefined : envelope
    if (!isDeepStrictEqual(store.table(table).get(key), expected)) return false
  }
  // Ordinary reading may remember the current position; it must not reserve a publication slot.
  const owned = occupiedSlots(store, REREAD_COURSE_ID)
  owned.delete(`last_places/${REREAD_COURSE_ID}`)
  return [...owned].every((slot) => rereadSlots.has(slot))
}

async function withPublicationSignal<T>(
  lifetime: AbortSignal,
  command: AbortSignal,
  publish: (signal: AbortSignal) => Promise<T>,
) {
  const active = new AbortController()
  const cancel = () => {
    active.abort()
  }
  if (lifetime.aborted || command.aborted) cancel()
  lifetime.addEventListener('abort', cancel, { signal: active.signal })
  command.addEventListener('abort', cancel, { signal: active.signal })
  try {
    return await publish(active.signal)
  } finally {
    cancel()
  }
}

/**
 * @param store The originally admitted native opening, not a second connection.
 * @param directory The same opening's lifetime and ownership recheck.
 * @param lifetime The activation lifetime, in addition to the individual command signal.
 * @param learn The existing authored publication and readback port.
 * @returns Two one-shot commands; publication is gated on acknowledged source retirement.
 */
function rereadCommands(
  store: Store,
  directory: OwnedDirectory,
  lifetime: AbortSignal,
  learn: Learn,
) {
  let retireRequested = false
  let retired = false
  let publicationRequested = false
  function canAct(signal: AbortSignal, sourceRetired: boolean) {
    if (lifetime.aborted || signal.aborted) return false
    directory.verify()
    return matchesRereadSeed(store, sourceRetired)
  }
  return {
    async retireSource(command: AbortSignal): Promise<'source-retired' | 'refused'> {
      if (retireRequested) return 'refused'
      retireRequested = true
      if (!canAct(command, false)) return 'refused'
      // Remove only the exact admitted material row. Keep its version, the step and its authority.
      const materials = store.table('materials')
      const deleted = await writeConfirmed(() => materials.delete(rereadMaterialKey))
      retired = deleted && canAct(command, true)
      return retired ? 'source-retired' : 'refused'
    },
    async publishEdition(command: AbortSignal): Promise<'edition-published' | 'refused'> {
      if (!retired || publicationRequested) return 'refused'
      publicationRequested = true
      if (lifetime.aborted || command.aborted) return 'refused'
      const current = await learn.readAuthoredCourse(REREAD_COURSE_ID)
      if (!isDeepStrictEqual(current, rereadReadback(false))) return 'refused'
      if (!canAct(command, true)) return 'refused'
      const request = rereadPublication()
      const result = await withPublicationSignal(lifetime, command, (signal) =>
        learn.publishCourseContent(request, signal),
      )
      if (result.kind !== 'confirmed' || result.changeNumber !== 2) return 'refused'
      const stored = await learn.readAuthoredCourse(REREAD_COURSE_ID)
      directory.verify()
      return isDeepStrictEqual(stored, rereadReadback(true)) ? 'edition-published' : 'refused'
    },
  }
}

/**
 * @param get The service lookup inside Learn's private group.
 * @param profile The already verified disposable profile directory.
 * @param signal The lifetime of this opt-in fixture activation.
 * @param learn The existing Learn authored publication and readback port.
 * @returns The separately scoped source-retirement and edition-publication commands.
 */
export function initializeRereadFixture(
  get: (key: string) => unknown,
  profile: string,
  signal: AbortSignal,
  learn: Learn,
) {
  return useReadingOpening(get, profile, signal, async (store, directory) => {
    await seed(store, directory, rereadAuthority, async (rows) => {
      for (const row of rereadSeedRows) await row.put(rows)
    })
    const current = await learn.readAuthoredCourse(REREAD_COURSE_ID)
    assert.deepEqual(current, rereadReadback(false), 'Unexpected initial reread fixture authority')
    return rereadCommands(store, directory, signal, learn)
  })
}
