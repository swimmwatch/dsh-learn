import { fork } from 'node:child_process'
import { mkdtemp, readdir, readFile, rm, symlink } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { expect, test, vi } from 'vitest'

import { parseCourseRecord } from '../../packages/learn/src/host/library/storage/course-record.ts'
import { parseCourseFileRecord } from '../../packages/learn/src/host/reading/storage/course-file-record.ts'
import { parseStepContentRecord } from '../../packages/learn/src/host/reading/storage/step-content-record.ts'
import { envelopeSchema } from '../../packages/learn/src/host/storage/record-envelope.ts'
import {
  courseId,
  files,
  initializeProfile,
  publication,
  stepId,
  withCrashProfile,
} from '../fixtures/storage/course-crash-profile.ts'

const writer = new URL('../fixtures/storage/course-writer-child.ts', import.meta.url)

async function stopWriter(home: string, stage: string) {
  const child = fork(writer, [home, stage], { execArgv: [] })
  const closed = new Promise((resolve) => {
    child.once('close', (code, signal) => {
      resolve({ code, signal })
    })
  })
  try {
    const reached = vi.waitFor(
      () => expect(readFile(join(home, 'checkpoint'), 'utf8')).resolves.toBe(stage),
      { timeout: 10_000 },
    )
    expect(await Promise.race([reached.then(() => stage), closed])).toBe(stage)
    expect(child.kill('SIGKILL')).toBe(true)
    expect(await closed).toStrictEqual({ code: null, signal: 'SIGKILL' })
  } finally {
    if (child.exitCode === null && child.signalCode === null) child.kill('SIGKILL')
    await closed
  }
}

type Store = Parameters<Parameters<typeof withCrashProfile>[1]>[0]
const stages = [
  'file',
  'course_files',
  'step_contents',
  'plan_versions',
  'compositions',
  'course_changes',
  'deciding',
  'acknowledged',
]
const original = '📚'.repeat(2001)
const replacement = '🔭'.repeat(2001)

function rows(store: Store, number: number) {
  const version = String(number)
  return {
    change: store.table('course_changes').get(`${courseId}/${version}`),
    plan: store.table('plan_versions').get(`${courseId}/${version}`),
    composition: store.table('compositions').get(`${courseId}/${stepId}/${version}`),
    step: store.table('step_contents').get(`${courseId}/${stepId}/${version}/0`),
  }
}

/**
 * Follow the reopened revision through its own pointers to the stored bytes. Matching authority
 * alone would miss a publication that retained the old file or lost its placement.
 * @param home - Fixture home where the reopened metadata addresses managed files.
 * @param store - Native store reopened after the failure or recovery.
 * @param number - Exact revision expected to own the reading view.
 */
async function expectView(home: string, store: Store, number: number) {
  const pointers = [{ moduleId: stepId, compositionNumber: number }]
  const view = rows(store, number)
  expect(view.change).toMatchObject({
    data: { changeNumber: number, planVersion: number, compositions: pointers },
  })
  const title = number === 1 ? 'Original' : 'Replacement'
  expect(view.plan).toMatchObject({ data: { planVersion: number, courseTexts: { title } } })
  const steps = [{ stepId, stepVersion: number, presentationRevision: 0 }]
  expect(view.composition).toMatchObject({
    data: { planVersion: number, lessons: [{ lessonId: stepId, title, steps }] },
  })
  const stepKey = `${courseId}/${stepId}/${String(number)}/0`
  const block = parseStepContentRecord(stepKey, envelopeSchema.parse(view.step).data)?.blocks[0]
  if (block?.kind !== 'text' || block.text.kind !== 'file')
    throw new Error('Expected file-backed lesson')
  const key = `${courseId}/${block.text.fileId}`
  const metadata = store.table('course_files').get(key)
  const file = parseCourseFileRecord(key, envelopeSchema.parse(metadata).data)
  if (!file) throw new Error('Expected lesson file metadata')
  expect(await readFile(join(files(home), file.relativePath), 'utf8')).toBe(
    number === 1 ? original : replacement,
  )
}

function history(store: Store) {
  return { first: rows(store, 1), unrelated: store.table('courses').get(stepId) }
}

for (const stage of stages) {
  test(`recovers the exact course view after stopping at ${stage}`, async ({ onTestFinished }) => {
    const root = await mkdtemp(join(tmpdir(), 'dsh-learn-crash-'))
    onTestFinished(() => rm(root, { recursive: true, force: true }))
    const home = join(root, 'home')
    await initializeProfile(home)
    let prior: unknown
    await withCrashProfile(home, async (store, publish) => {
      await expect(publish(publication('Original', original, 0))).resolves.toStrictEqual({
        kind: 'confirmed',
        changeNumber: 1,
      })
      prior = history(store)
    })
    const published = await readdir(files(home))
    const writerHome = stage === 'file' ? join(root, 'alias') : home
    if (stage === 'file') await symlink(home, writerHome, 'junction')
    await stopWriter(writerHome, stage)
    await withCrashProfile(home, async (store) => {
      const { data } = envelopeSchema.parse(store.table('courses').get(courseId))
      const course = parseCourseRecord(courseId, data)
      if (!course) throw new Error('Expected readable course authority')
      const { changeNumber } = course
      const allowed = stage === 'deciding' ? [1, 2] : [stage === 'acknowledged' ? 2 : 1]
      expect(allowed).toContain(changeNumber)
      expect(history(store)).toStrictEqual(prior)
      expect(course.state).toBe('active')
      expect(course.currentPlanVersion).toBe(changeNumber)
      expect(course.currentCompositions).toStrictEqual([
        { moduleId: stepId, compositionNumber: changeNumber },
      ])
      await expectView(home, store, changeNumber)
      if (changeNumber === 1) expect(rows(store, 2).change).toBeUndefined()
      if (stage === 'file')
        await vi.waitFor(() => expect(readdir(files(home))).resolves.toEqual(published))
    })
  }, 20_000)
}
