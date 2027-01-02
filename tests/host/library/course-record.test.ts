import { expect, test } from 'vitest'

import * as library from '../../../packages/learn/src/host/library/index.ts'
import { materialVersionRef } from '../../../packages/learn/src/host/storage/record-formats.ts'

const { courseDescription, courseRules, parseCourseRecord } = library
const courseId = '3f0e5c1a-3d91-4dae-a379-03eae506908a'
const draft = {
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
  changeNumber: 0,
  createdAt: '2026-12-24T10:15:30.001Z',
  creationKey: 'request-1',
  deletion: null,
}

const moduleId = 'c0d0e64f-d85a-4463-9bc5-fa266db90e1b'
const active = {
  ...draft,
  state: 'active',
  shortDescription: '  Measure space.  ',
  description: {
    about: '# Geometry',
    outcomes: 'Measure lengths.',
    audience: '',
    prerequisites: 'None',
    learningFlow: 'Read, then practice.',
  },
  iconFileId: '44ef43e2-d0b4-40d1-ae64-6609c25e9a43',
  currentPlanVersion: 3,
  currentCompositions: [{ moduleId, compositionNumber: 2 }],
  preferences: {
    language: 'en-gB',
    detail: 'Keep it brief.',
    readingLanguages: ['ru', 'en-t-es-u-ca-gregory', 'x-class', 'zh-cmn-Hans', 'i-klingon'],
    exampleContext: null,
    formatLimits: { impossible: ['video'], inconvenient: ['audio'] },
  },
  mainSessionId: 'session:geometry-1',
  lastPackageVersion: 2,
  rules: { passThreshold: 4, attemptLimit: null, countingRule: 'best' },
  changeNumber: 8,
}

const deletion = {
  confirmedAt: '2026-12-25T10:15:30.001Z',
  sessionIds: ['session:geometry-1', 'unrelated-format'],
  lastFailure: 'Cleanup was interrupted.',
}

const packageOrigin = {
  kind: 'package',
  package: {
    packageId: 'aa5bec26-005e-4128-b518-c4a9253b1b59',
    sourceCourseId: '924ae1c2-56fe-4277-9eec-8bf6c5a873ab',
    packageVersion: 1,
    checksum: `sha256:${'0'.repeat(64)}`,
  },
  packageTitle: 'Original Geometry',
}

const installed = { ...active, origin: packageOrigin }
test.each([
  ['draft', draft],
  ['active', active],
  ['installed', installed],
  ['deleting from a draft', { ...draft, state: 'deleting', deletion }],
  ['deleting from an active course', { ...active, state: 'deleting', deletion }],
])('preserves the complete %s course record', (_description, value) => {
  expect(parseCourseRecord(courseId, value)).toStrictEqual(value)
})

test('rejects the source course key for a locally installed course', () => {
  expect(parseCourseRecord(packageOrigin.package.sourceCourseId, installed)).toBeUndefined()
})

test('a retirement receipt requires the existing deleting proof and a supported birth', () => {
  const confirmationId = 'c17416dd-2dad-41ed-a16d-da3bed82b5df'
  const checksum = `sha256:${'a'.repeat(64)}`
  const key = `${courseId}/1`
  const indexRetirement = [
    { confirmationId, key, checksum, pointId: moduleId, pointChecksum: checksum, phase: 'absent' },
  ]
  const scope = {
    courseId,
    generation: 15,
    authorityChecksum: checksum,
    inventory: {
      rows: [
        { table: 'confirmations', key: confirmationId, checksum },
        { table: 'knowledge_bases', key, checksum },
      ],
      files: [],
    },
  }
  const proof = { confirmationId, callingSessionId: 'original-learner', scope }
  const marked = { ...draft, state: 'deleting', deletion: { ...deletion, indexRetirement } }
  expect(
    parseCourseRecord(courseId, { ...marked, deletion: { ...marked.deletion, proof } }),
  ).toBeDefined()
  expect(parseCourseRecord(courseId, marked)).toBeUndefined()
  const older = { ...proof, scope: { ...scope, generation: 14 } }
  expect(
    parseCourseRecord(courseId, { ...marked, deletion: { ...marked.deletion, proof: older } }),
  ).toBeUndefined()
})

test('rejects two current compositions for the same module', () => {
  const currentCompositions = [...active.currentCompositions, { moduleId, compositionNumber: 3 }]
  expect(parseCourseRecord(courseId, { ...active, currentCompositions })).toBeUndefined()
})

const missingDeletion: Partial<typeof draft> = { ...draft }
delete missingDeletion.deletion

const withPreferences = (fields: Record<string, unknown>) => ({
  ...active,
  preferences: { ...active.preferences, ...fields },
})
const withPackage = (fields: Record<string, unknown>) => ({
  ...active,
  origin: { ...packageOrigin, package: { ...packageOrigin.package, ...fields } },
})

test.each([
  ['a missing nullable field', missingDeletion],
  ['foreign record data', { courseId, stepId: moduleId, openedAt: draft.createdAt }],
  ['a derived approval time', { ...active, approvedAt: draft.createdAt }],
  ['draft fields on an active course', { ...draft, state: 'active' }],
  ['compositions on a draft', { ...draft, currentCompositions: active.currentCompositions }],
  ['deletion outside deleting', { ...active, deletion }],
  ['deleting with partial data', { ...active, state: 'deleting', deletion, rules: null }],
  ['foreign deletion fields', { ...draft, state: 'deleting', deletion: { ...deletion, courseId } }],
  ['numeric plan string', { ...active, currentPlanVersion: '3' }],
  ['zero composition', { ...active, currentCompositions: [{ moduleId, compositionNumber: 0 }] }],
  ['a non-UTC timestamp', { ...draft, createdAt: '2026-12-24T11:15:30.001+01:00' }],
  ['foreign description fields', { ...active, description: { ...active.description, topics: [] } }],
  ['a foreign counting rule', { ...active, rules: { ...active.rules, countingRule: 'average' } }],
  ['a zero threshold', { ...active, rules: { ...active.rules, passThreshold: 0 } }],
  ['a missing private-use subtag', withPreferences({ language: 'en-x' })],
  ['a non-ASCII language tag', withPreferences({ language: 'Ko' })],
  ['duplicate variants', withPreferences({ language: 'sl-rozaj-ROZAJ' })],
  ['duplicate extensions', withPreferences({ language: 'en-a-ab-A-cd' })],
  ['foreign format limits', withPreferences({ formatLimits: { impossible: [] } })],
  ['extra created data', { ...draft, origin: { kind: 'created', packageTitle: 'Original' } }],
  ['an invalid package checksum', withPackage({ checksum: 'sha256:abcd' })],
])('rejects %s', (_description, value) => {
  expect(parseCourseRecord(courseId, value)).toBeUndefined()
})

test('rejects a malformed local course ID even when it matches the key', () => {
  expect(parseCourseRecord('geometry', { ...draft, courseId: 'geometry' })).toBeUndefined()
})

test('shares the course description and rules independently of the active record shape', () => {
  const proposedRules = { passThreshold: 1, attemptLimit: 2, countingRule: 'last' }
  expect(courseRules.safeParse(proposedRules).data).toStrictEqual(proposedRules)
  expect(courseDescription.safeParse(active.description).data).toStrictEqual(active.description)
})

test('preserves exact material version references and rejects invalid revisions or extra keys', () => {
  const reference = { materialId: 'be98f5a1-f9f5-4db4-b6dc-e30513e4cff9', materialVersion: 1 }
  expect(materialVersionRef.safeParse(reference).data).toStrictEqual(reference)
  expect(materialVersionRef.safeParse({ ...reference, materialVersion: 0 }).success).toBe(false)
  expect(materialVersionRef.safeParse({ ...reference, courseId }).success).toBe(false)
})
