import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { Readable } from 'node:stream'

import { z } from 'zod'

import { inspectPublicationInventory } from '../../../packages/learn/src/host/authoring/storage/publication-inventory.ts'
import { createCourseFileRepository } from '../../../packages/learn/src/host/reading/index.ts'
import { createGenerationFence } from '../../../packages/learn/src/host/storage/generation-fence.ts'
import { captureDirectory } from '../../../packages/learn/src/host/storage/owned-directory-chain.ts'
import { createRecordWriter } from '../../../packages/learn/src/host/storage/record-writer.ts'
import { stageCourseFile } from '../../../packages/learn/src/host/storage/stage-course-file.ts'
import { readStoreGeneration } from '../../../packages/learn/src/host/storage/store-state.ts'
import type { OpenStore } from '../../integration/fixtures/material-chat.ts'
import { sha256 } from './native.ts'

const pins = {
  'inputs.tsv': '9a67fbfef885a79f9aab9f2461881f44d145708a8c2e3c1316e00f01e7e76ea1',
  'corpus.sha256': 'c0200d11487af083b686ee40f162ae7fee5def6962a33b71e2733c714169d6b1',
  'ru-queries.jsonl': '40d9ee24ceda0486fe4effd58467a3a83568c600ba16cecce912656707aaacc9',
  'ru-gold.jsonl': 'a0a29832665eed293e1cce920fa0dfc74ce2f546bd8f1161639b298c1afaee95',
  'ru-passages.jsonl': '74531bd6d11818787f4a2c56abd3c8a5c10114fc79d51b565e76d8fb37e70849',
  'en-queries.jsonl': '043e67863be03d3dd9f4bff6c3cc060139903e72f4d5fd19b7f244242d8a7612',
  'en-gold.jsonl': 'addab6d6933526f401fa3226336a9a963112bb25396d6ea6e606a43ba082d0e4',
  'en-passages.jsonl': '013d79cd020880e1084085a3afe853860f11062511caf920c5cf3722bdc5e9e3',
}
const shared = {
  corpus: '02efc851ce83b9fd208730ce3c3e8660a6574b9ca1d6009a981d04687498f252',
  probes: '334e5e546119f3559956c335dfde5e52c0fcdd97375fd559c69448eaf5a8ab59',
}
export const languages = ['ru', 'en'] as const
type Lang = (typeof languages)[number]
const querySchema = z.object({ id: z.string(), query: z.string().min(1) })
const goldSchema = z.object({
  id: z.string(),
  source_passage: z.string(),
  spans: z.array(z.unknown()),
})
const passageSchema = z.object({ source_passage: z.string(), text: z.string().min(1) })
const distractorSchema = z.object({
  id: z.number(),
  lang: z.enum(languages),
  text: z.string().min(1),
})
const probeSchema = z.object({ kind: z.string(), q: z.string().min(1), gold: z.array(z.number()) })
const record = z.object({
  v: z.literal(1),
  owner: z.string(),
  data: z.record(z.string(), z.unknown()),
})

async function frozen(path: string, digest: string) {
  const bytes = await readFile(path)
  assert.equal(sha256(bytes), digest, `Frozen input changed: ${path}`)
  return bytes.toString('utf8')
}

const lines = <T>(text: string, row: z.ZodType<T>) =>
  text
    .trimEnd()
    .split('\n')
    .map((line) => row.parse(JSON.parse(line) as unknown))

/**
 * @param root The checked-out source containing the fixed shared experimental data.
 * @param input Extracted sealed first-run XQuAD inputs; this code does not download them.
 * @returns Fixed language data, distractors, independent probe gold, and exact file digests.
 */
export async function loadCorpus(root: string, input: string) {
  const files = new Map(
    await Promise.all(
      Object.entries(pins).map(
        async ([name, digest]) => [name, await frozen(join(input, name), digest)] as const,
      ),
    ),
  )
  const folder = join(root, '.scratch', 'experiments', 'vectors', 'data')
  const distractors = lines(
    await frozen(join(folder, 'corpus-2k.jsonl'), shared.corpus),
    distractorSchema,
  )
  assert.equal(distractors.length, 2000)
  assert(distractors.every(({ id }, index) => id === index))
  const probes = z
    .array(probeSchema)
    .parse(JSON.parse(await frozen(join(folder, 'questions.json'), shared.probes)) as unknown)
  const forLanguage = (lang: Lang) => {
    const queries = lines(files.get(`${lang}-queries.jsonl`) ?? '', querySchema)
    const gold = lines(files.get(`${lang}-gold.jsonl`) ?? '', goldSchema)
    const passages = lines(files.get(`${lang}-passages.jsonl`) ?? '', passageSchema)
    assert.equal(queries.length, 1190)
    assert.equal(gold.length, 1190)
    assert.equal(passages.length, 240)
    assert.equal(new Set(queries.map(({ id }) => id)).size, 1190)
    return {
      queries,
      gold,
      passages,
      probes: probes.filter(({ kind }) => kind === `${lang}-${lang}`).slice(0, 2),
      scheduleProbes: probes.filter(({ kind }) => kind === `${lang}-${lang}`).slice(0, 8),
    }
  }
  return {
    ru: forLanguage('ru'),
    en: forLanguage('en'),
    distractors,
    digests: { sealedFiles: pins, ...shared },
  }
}

/**
 * @param corpus Both independently loaded sealed languages and shared distractors.
 * @returns One fixed balanced block; the runner explicitly repeats this block once per level.
 */
export function fixedScheduleBlock(corpus: Awaited<ReturnType<typeof loadCorpus>>) {
  const scored = new Set(
    languages.flatMap((lang) => corpus[lang].queries.map(({ query }) => query.trim())),
  )
  const source = (lang: Lang) => {
    const { scheduleProbes, passages } = corpus[lang]
    assert.equal(scheduleProbes.length, 8)
    assert.equal(new Set(scheduleProbes.map(({ q }) => q.trim())).size, 8)
    return scheduleProbes.map(({ q: query, gold }, ordinal) => {
      assert(!scored.has(query.trim()), 'A schedule probe overlaps a scored question')
      assert(gold.length > 0)
      const expected = gold.map((id) => {
        const row = corpus.distractors[id]
        assert(row && row.id === id && row.lang === lang)
        return { position: passages.length + id, sourceTextSha256: sha256(row.text) }
      })
      return { query, ordinal, expected, querySha256: sha256(query) }
    })
  }
  return { ru: source('ru'), en: source('en') }
}

/**
 * @param store Private fixture store.
 * @param sourceCourse Seeded synthetic course.
 * @param courseId New independent course isolation address.
 */
export async function cloneCourse(store: OpenStore, sourceCourse: string, courseId: string) {
  const courses = store.table('courses')
  const source = record.parse(courses.get(sourceCourse))
  await courses.put(courseId, { ...source, owner: courseId, data: { ...source.data, courseId } })
}

/**
 * Seed only the saved material result through the existing checked file writer; not derived points.
 * @param store Private fixture store.
 * @param home Fresh fixture home.
 * @param courseId Course owning the saved result.
 * @param materialId The exact native material identity.
 * @param texts The frozen whole fragments in their original order.
 */
export async function seedReadResult(
  store: OpenStore,
  home: string,
  courseId: string,
  materialId: string,
  texts: string[],
) {
  const results = store.table('processing_results')
  const key = `${courseId}/${materialId}/1`
  const prior = record.parse(results.get(`${key}/1`))
  const directory = captureDirectory(join(home, 'profiles', 'test-profile', 'dsh-learn'))
  const data = Buffer.from(JSON.stringify(frozenResult(texts)))
  const staged = await stageCourseFile(directory, courseId, Readable.from([data]), {
    role: 'material-result',
    audience: 'server',
    fileName: 'result.json',
    mediaType: 'application/json',
  })
  try {
    const fence = createGenerationFence(
      readStoreGeneration(store.table('store_state').get('profile')),
    )
    const inventory = inspectPublicationInventory(store)
    const writer = createRecordWriter(store, fence, (owner) => inventory.course(owner).scope)
    assert(await createCourseFileRepository(directory, writer, 'material').confirm(staged.file))
    await results.put(`${key}/2`, {
      ...prior,
      data: {
        ...prior.data,
        resultNumber: 2,
        contentFileId: staged.file.fileId,
        includedPartCount: texts.length,
      },
    })
  } finally {
    staged.retire()
  }
}

/**
 * @param texts Whole frozen fragments in fixture order.
 * @returns The native saved result contents.
 */
export function frozenResult(texts: readonly string[]) {
  return {
    fragments: texts.map(
      (text, position) =>
        ({
          locator: {
            kind: 'unknown',
            label: `T4 passage ${String(position)}`,
            start: null,
            end: null,
          },
          fragmentKind: 'verbatim',
          processingKind: null,
          recognised: false,
          checkOriginal: false,
          text,
          imageFileId: null,
          area: null,
        }) as const,
    ),
    frames: [],
  }
}

type Language = Awaited<ReturnType<typeof loadCorpus>>[Lang]

/**
 * @param corpus One frozen language.
 * @param place Exact native material/course source identity.
 * @param place.courseId The disposable independent corpus course.
 * @param place.materialId Its one native saved source identity.
 * @param destination Exclusive evidence file committed before scoring.
 * @returns Query-to-place gold and the exact mapping digest.
 */
export async function freezeMapping(
  corpus: Language,
  place: { courseId: string; materialId: string },
  destination: string,
) {
  const source = new Map(
    corpus.passages.map((passage, position) => [
      passage.source_passage,
      { text: passage.text, position },
    ]),
  )
  const byId = new Map(corpus.gold.map((gold) => [gold.id, gold]))
  assert.equal(source.size, 240)
  assert.equal(byId.size, 1190)
  const mapped = corpus.queries.map(({ id, query }) => {
    const gold = byId.get(id)
    assert(gold)
    const original = source.get(gold.source_passage)
    assert(original)
    return {
      query,
      text: original.text,
      mapping: {
        id,
        querySha256: sha256(query),
        sourcePassage: gold.source_passage,
        expected: { ...place, materialVersion: 1, resultNumber: 2, position: original.position },
        sourceTextSha256: sha256(original.text),
        spans: gold.spans,
      },
    }
  })
  const data = mapped.map(({ mapping }) => JSON.stringify(mapping)).join('\n') + '\n'
  await writeFile(destination, data, { mode: 0o400, flag: 'wx' })
  return { mapped, mappingSha256: sha256(data) }
}

type Mapped = Awaited<ReturnType<typeof freezeMapping>>['mapped']

/**
 * @param corpora Both own-language gold mappings, frozen before the paired or scored queries.
 * @returns The two fixed cross-language requests with independent gold from the destination corpus.
 */
export function crossLanguageSamples(corpora: Record<Lang, Mapped>) {
  const qid = '56beb4343aeaaa14008c925b'
  return languages.map((source) => {
    const target: Lang = source === 'ru' ? 'en' : 'ru'
    const query = corpora[source].find(({ mapping }) => mapping.id === qid)
    const gold = corpora[target].find(({ mapping }) => mapping.id === qid)
    assert(query && gold, 'The predeclared bilingual XQuAD ID is not in both frozen mappings')
    return {
      source,
      target,
      qid,
      query: query.query,
      querySha256: query.mapping.querySha256,
      expected: gold.mapping.expected,
      sourcePassage: gold.mapping.sourcePassage,
      sourceTextSha256: gold.mapping.sourceTextSha256,
    }
  })
}
