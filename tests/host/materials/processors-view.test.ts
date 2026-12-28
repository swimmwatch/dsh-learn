import { expect, test } from 'vitest'

import { projectProcessorsView } from '../../../packages/learn/src/host/materials/model/processors-view.ts'

type Observation = Parameters<typeof projectProcessorsView>[0]
type LastCheck = NonNullable<Observation['lastCheck']>
const profile = { cloudOptions: [], selections: [], consents: [] }
const ineligible = {
  kind: 'ineligible',
  missingRequirements: ['Не удалось проверить инструкции процессора'],
} as const
const searchModel = {
  part: 'search-model',
  installation: 'native',
  state: 'ready',
  version: 'b13683',
  modelName: 'Qwen3-Embedding-4B-Q4_K_M',
  sizeBytes: 2_500_000_000,
  downloadedBytes: null,
  speed: [{ unit: 'search-text', seconds: 1.4 }],
  missingRequirements: [],
  reason: null,
} as const
const vectorStore = {
  part: 'vector-store',
  installation: 'native',
  state: 'ready',
  version: '1.21.0',
  modelName: null,
  sizeBytes: 36_000_000,
  downloadedBytes: null,
  speed: [],
  missingRequirements: [],
  reason: null,
} as const
const checkedPair = {
  checkedAt: '2026-12-28T09:30:00.000Z',
  state: 'ready',
  choice: 'accepted',
  parts: [searchModel, vectorStore],
  pendingChange: null,
} satisfies LastCheck

test('reports an eligible pair as missing, not ready, in an unconfigured profile', () => {
  const view = projectProcessorsView({
    lastCheck: null,
    eligibility: {
      kind: 'eligible',
      parts: {
        'search-model': {
          installation: 'native',
          version: 'b13683',
          modelName: 'Qwen3-Embedding-4B-Q4_K_M',
          sizeBytes: null,
        },
        'vector-store': {
          installation: 'container',
          version: '1.21.0',
          modelName: null,
          sizeBytes: 36_000_000,
        },
      },
    },
    cloudOptions: [],
    selections: [],
    consents: [],
  })

  expect(view).toMatchObject({
    environment: {
      state: 'not-installed',
      choice: 'undecided',
      pendingChange: null,
      freeableBytes: null,
      affectedCourses: [],
      updateAvailable: false,
      parts: [
        { part: 'documents', installation: null, state: 'not-supplied' },
        { part: 'speech', installation: null, state: 'not-supplied' },
        {
          part: 'search-model',
          installation: 'native',
          version: 'b13683',
          modelName: 'Qwen3-Embedding-4B-Q4_K_M',
          state: 'missing',
          sizeBytes: null,
          downloadedBytes: null,
          speed: [],
          missingRequirements: [],
        },
        {
          part: 'vector-store',
          installation: 'container',
          version: '1.21.0',
          state: 'missing',
          sizeBytes: 36_000_000,
        },
      ],
    },
    available: [
      { processorId: 'mineru', ready: false },
      { processorId: 'qwen-embedding', ready: false },
      { processorId: 'faster-whisper', ready: false },
    ],
    selections: [],
    consents: [],
  })
})

test('preserves the last checked pair, without exposing details of the record', () => {
  const speed = { unit: 'search-text', seconds: 1.4, endpoint: 'https://private.invalid' } as const
  const checkedModel = { ...searchModel, speed: [speed], apiKey: 'fixture-only' }
  const lastCheck = { ...checkedPair, parts: [vectorStore, checkedModel], port: 4321 }
  const view = projectProcessorsView({
    ...profile,
    lastCheck,
    eligibility: ineligible,
    freeableBytes: 2_536_000_000,
    updateAvailable: true,
  })

  expect(view.environment).toMatchObject({
    state: 'ready',
    choice: 'accepted',
    freeableBytes: 2_536_000_000,
    updateAvailable: true,
    parts: [
      { part: 'documents', state: 'not-supplied' },
      { part: 'speech', state: 'not-supplied' },
      { part: 'search-model', state: 'ready', installation: 'native' },
      { part: 'vector-store', state: 'ready', installation: 'native' },
    ],
  })
  expect(view.available.find(({ processorId }) => processorId === 'qwen-embedding')).toMatchObject({
    ready: true,
    reason: null,
  })
  expect(view.environment.parts[2]?.speed).toEqual([{ unit: 'search-text', seconds: 1.4 }])
  expect(view.environment).not.toHaveProperty('checkedAt')
  expect(view.environment).not.toHaveProperty('port')
  expect(view.environment.parts[2]).not.toHaveProperty('apiKey')
})

test('distinguishes a newly supplied missing part from an unsupplied part', () => {
  const oldDocuments = {
    ...searchModel,
    part: 'documents',
    installation: null,
    state: 'not-supplied',
    version: null,
    modelName: null,
    sizeBytes: null,
    speed: [],
  } as const
  const checkedSpeech = {
    ...vectorStore,
    part: 'speech',
    version: '1.2.1',
    speed: [{ unit: 'media-second', seconds: 0.1 }],
  } as const
  const view = projectProcessorsView({
    ...profile,
    lastCheck: { ...checkedPair, parts: [oldDocuments, checkedSpeech, searchModel, vectorStore] },
    eligibility: ineligible,
    suppliedParts: ['documents', 'speech'],
  })

  expect(view.environment).toMatchObject({
    state: 'partially-ready',
    choice: 'accepted',
    parts: [
      { part: 'documents', state: 'missing' },
      { part: 'speech', state: 'ready', speed: [{ unit: 'media-second', seconds: 0.1 }] },
      { part: 'search-model', state: 'ready' },
      { part: 'vector-store', state: 'ready' },
    ],
  })
  expect(view.available).toMatchObject([
    { processorId: 'mineru', ready: false, reason: 'Компонент не установлен' },
    { processorId: 'qwen-embedding', ready: true, reason: null },
    { processorId: 'faster-whisper', ready: true, reason: null },
  ])
})

test('exposes saved choices and newest consents without changing the catalog or profile', () => {
  const cloudOption = {
    processorId: 'cloud-search',
    processingKind: 'search-data',
    location: 'cloud',
    modelName: 'Cloud search model',
    languages: 'Russian and English',
    paid: true,
    dataSent: 'Фрагменты и поисковые запросы',
    ready: false,
    reason: 'Обработчик не настроен',
  } as const
  const cloudOptions = Object.freeze([
    { ...cloudOption, processorId: 'z-cloud-search' },
    { ...cloudOption, endpoint: 'https://private.invalid', apiKey: 'fixture-only' },
    { ...cloudOption, processorId: 'cloud-documents', processingKind: 'documents' } as const,
  ])
  const oldest = {
    consentId: 'old',
    purpose: 'material-processing',
    recipient: 'Cloud search',
    processingKind: 'search-data',
    data: 'Фрагменты и поисковые запросы',
    grantedAt: '2026-12-27T09:30:00.000Z',
    revokedAt: '2026-12-28T07:30:00.000Z',
  } as const
  const newest = {
    consentId: 'new',
    purpose: 'open-work-review',
    recipient: 'Review provider',
    processingKind: null,
    data: 'Работа на проверку',
    grantedAt: '2026-12-28T09:30:00.000Z',
    revokedAt: null,
  } as const
  const savedSearch = {
    processingKind: 'search-data',
    processorId: 'cloud-search',
    updatedAt: newest.grantedAt,
  } as const
  const observation = {
    lastCheck: null,
    eligibility: ineligible,
    cloudOptions,
    selections: [
      savedSearch,
      { processingKind: 'speech', processorId: null },
      { processingKind: 'image-description', processorId: 'unsupported' },
    ],
    consents: Object.freeze([{ ...oldest, processorId: 'cloud-search' }, newest]),
  } satisfies Observation
  const view = projectProcessorsView(observation)

  expect(view.available.map(({ processorId }) => processorId)).toEqual([
    'cloud-documents',
    'mineru',
    'cloud-search',
    'qwen-embedding',
    'z-cloud-search',
    'faster-whisper',
  ])
  expect(view.available[0]).toMatchObject({ modelName: null, languages: null })
  expect(view.available[2]).toEqual(cloudOption)
  expect(view.selections).toEqual([
    { processingKind: 'search-data', processorId: 'cloud-search', location: 'cloud' },
    { processingKind: 'speech', processorId: null, location: null },
    { processingKind: 'image-description', processorId: 'unsupported', location: null },
  ])
  expect(view.consents).toEqual([newest, oldest])
  expect(projectProcessorsView(observation)).toEqual(view)
})

test('preserves refusal without retaining stale planned routes for an ineligible pair', () => {
  const view = projectProcessorsView({
    ...profile,
    lastCheck: { ...checkedPair, choice: 'declined', state: 'not-installed' },
    eligibility: ineligible,
  })

  expect(view.environment).toMatchObject({ state: 'not-installed', choice: 'declined' })
  expect(view.environment.parts.slice(2)).toMatchObject([
    {
      part: 'search-model',
      installation: null,
      state: 'missing',
      missingRequirements: ['Не удалось проверить инструкции процессора'],
    },
    {
      part: 'vector-store',
      installation: null,
      state: 'missing',
      missingRequirements: ['Не удалось проверить инструкции процессора'],
    },
  ])
})

test('reports progress and the failing part without treating one ready part as usable search', () => {
  const failedStore = {
    ...vectorStore,
    state: 'failed',
    downloadedBytes: 123_456,
    reason: 'Не прошла контрольная запись точки',
  } as const
  const pendingChange = { kind: 'install', stagingPath: 'fixture-private-path' } as const
  const view = projectProcessorsView({
    ...profile,
    lastCheck: {
      ...checkedPair,
      state: 'partially-ready',
      parts: [searchModel, failedStore],
      pendingChange,
    },
    eligibility: ineligible,
  })

  expect(view.environment).toMatchObject({
    state: 'partially-ready',
    choice: 'accepted',
    parts: [
      { part: 'documents' },
      { part: 'speech' },
      { part: 'search-model', state: 'ready' },
      {
        part: 'vector-store',
        state: 'failed',
        version: '1.21.0',
        downloadedBytes: 123_456,
        reason: 'Не прошла контрольная запись точки',
      },
    ],
  })
  expect(view.environment.pendingChange).toEqual({ kind: 'install' })
  expect(view.available.find(({ processorId }) => processorId === 'qwen-embedding')).toMatchObject({
    ready: false,
    reason: 'Не прошла контрольная запись точки',
  })
})

test('preserves an unavailable part and clears the stale plan of its missing partner', () => {
  const view = projectProcessorsView({
    ...profile,
    lastCheck: {
      ...checkedPair,
      state: 'unavailable',
      parts: [
        { ...searchModel, state: 'unavailable', reason: null },
        { ...vectorStore, state: 'missing' },
      ],
    },
    eligibility: ineligible,
  })

  expect(view.environment.state).toBe('unavailable')
  expect(view.environment.parts.slice(2)).toMatchObject([
    { part: 'search-model', state: 'unavailable', installation: 'native' },
    {
      part: 'vector-store',
      state: 'missing',
      installation: null,
      missingRequirements: ['Не удалось проверить инструкции процессора'],
    },
  ])
  expect(view.available.find(({ processorId }) => processorId === 'qwen-embedding')).toMatchObject({
    ready: false,
    reason: 'Компонент не прошёл проверку готовности',
  })
})

test('reports removal without offering semantic search from retained checks', () => {
  const view = projectProcessorsView({
    ...profile,
    lastCheck: { ...checkedPair, state: 'removing', pendingChange: { kind: 'remove' } },
    eligibility: ineligible,
  })

  expect(view.environment).toMatchObject({ state: 'removing', pendingChange: { kind: 'remove' } })
  expect(view.available.find(({ processorId }) => processorId === 'qwen-embedding')).toMatchObject({
    ready: false,
    reason: 'Среда обработки удаляется',
  })
})
