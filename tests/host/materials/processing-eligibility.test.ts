import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import fs, { mkdtemp, rm } from 'node:fs/promises'
import os, { tmpdir } from 'node:os'
import { join } from 'node:path'

import { test, vi } from 'vitest'

import {
  planProcessingEligibility,
  type ProcessingMachineFacts,
  type ProcessingPairPlan,
} from '../../../packages/learn/src/host/materials/model/processing-eligibility.ts'
import {
  planPinnedProcessing,
  readProcessingMachineFacts,
} from '../../../packages/learn/src/host/materials/service/processing-machine-facts.ts'
import { parseLocalSearchPins } from '../../../scripts/local-search-pins.ts'

const source = readFileSync(
  new URL('../../../docs/contracts/local-search-installation-plan.md', import.meta.url),
  'utf8',
)
const pins = parseLocalSearchPins(source)
const [qdrant] = pins.native['vector-store']
const [llama] = pins.native['search-model']
assert.ok(qdrant)
assert.ok(llama)

// Synthetic admission bounds, not a measured minimum or production support for these pins.
const nominalMemoryAllowance = 15_500_000_000
const diskLimit = 5_000_000_000
const current: ProcessingMachineFacts = {
  os: 'linux',
  arch: 'x64',
  abi: 'gnu',
  osVersion: { kind: 'kernel', value: [6, 8, 1] },
  instructions: { avx: true, avx2: true, fma: true, f16c: true },
  totalMemoryBytes: nominalMemoryAllowance,
  freeDiskBytes: diskLimit,
  engine: { target: 'linux/amd64' },
}
const native = {
  vectorStore: {
    installation: 'native',
    pin: qdrant,
    requirements: [{ fact: 'abi', equals: 'gnu' }],
  },
  searchModel: {
    installation: 'native',
    pin: llama,
    requirements: [
      { fact: 'osVersion', atLeast: { kind: 'kernel', value: [6, 8, 0] } },
      { fact: 'instruction', instruction: 'avx' },
      { fact: 'instruction', instruction: 'avx2' },
      { fact: 'instruction', instruction: 'fma' },
      { fact: 'instruction', instruction: 'f16c' },
    ],
    weights: pins.weights,
  },
  minimumTotalMemoryBytes: nominalMemoryAllowance,
  minimumFreeDiskBytes: diskLimit,
} satisfies ProcessingPairPlan

const controlledModelImage = {
  version: 'fixture',
  target: 'linux/amd64',
  reference: `example.test/fixture/model@sha256:${'a'.repeat(64)}`,
  byteLength: null,
  license: { id: 'MIT', url: 'https://example.test/fixture/license' },
}
const mixed: ProcessingPairPlan = {
  ...native,
  searchModel: {
    installation: 'container',
    pin: { ...controlledModelImage },
    requirements: native.searchModel.requirements,
    weights: pins.weights,
  },
}
const controlledInventory = { ...pins, searchModelImages: [controlledModelImage] }
const noNativeModel = { ...controlledInventory, native: { ...pins.native, 'search-model': [] } }

test.each([
  [
    'native',
    'vector-store',
    {
      ...native,
      vectorStore: { ...native.vectorStore, pin: { ...qdrant, sha256: 'a'.repeat(64) } },
    },
  ],
  [
    'native',
    'search-model',
    {
      ...native,
      searchModel: { ...native.searchModel, weights: { ...pins.weights, sha256: 'b'.repeat(64) } },
    },
  ],
  ['fallback', 'search-model', mixed],
] as const)('rejects a %s association with a non-inventory %s pin', (route, part, pair) => {
  const result = planProcessingEligibility(current, pins, [pair])
  assert.equal(result.installation, null)
  assert.ok(
    result.missingRequirements.some(
      (reason) =>
        reason.route === route && reason.part === part && reason.code === 'artifact-unavailable',
    ),
  )
})

test('T2 chooses the same exact native pair regardless of Docker and never reports ready', () => {
  for (const engine of [current.engine, null, undefined]) {
    const result = planProcessingEligibility({ ...current, engine }, controlledInventory, [
      mixed,
      native,
    ])
    assert.equal(result.state, 'not-installed')
    assert.ok(result.installation)
    assert.equal(result.installation.vectorStore.pin.version, 'v1.21.0')
    assert.equal(result.installation.vectorStore.installation, 'native')
    assert.equal(result.installation.searchModel.pin.version, 'b13683')
    assert.equal(result.installation.searchModel.installation, 'native')
    assert.equal(result.installation.searchModel.weights.byteLength, 2496703776)
    assert.deepEqual(result.missingRequirements, [])
  }
})

test('T3 returns exactly the approved mixed pair when the native model pin is absent', () => {
  const result = planProcessingEligibility(current, noNativeModel, [mixed])
  assert.ok(result.installation)
  assert.equal(result.installation.vectorStore.installation, 'native')
  assert.equal(result.installation.searchModel.installation, 'container')
  assert.equal(
    result.installation.searchModel.pin.reference,
    `example.test/fixture/model@sha256:${'a'.repeat(64)}`,
  )
  assert.deepEqual(result.missingRequirements, [])
})

test('rejects a stale image digest even when the version and engine target are unchanged', () => {
  const changed = {
    ...controlledModelImage,
    reference: `example.test/fixture/model@sha256:${'b'.repeat(64)}`,
  }
  const inventory = { ...noNativeModel, searchModelImages: [changed] }
  const result = planProcessingEligibility(current, inventory, [mixed])
  assert.equal(result.installation, null)
  assert.deepEqual(result.missingRequirements.at(-1), {
    code: 'artifact-unavailable',
    part: 'search-model',
    route: 'fallback',
  })
})

test('requires a part-specific inventory match for a hypothetical vector-store image route', () => {
  const [image] = pins.vectorStoreImages
  assert.ok(image)
  const candidate = {
    ...native,
    vectorStore: { installation: 'container', pin: { ...image }, requirements: [] },
  } satisfies ProcessingPairPlan
  const result = planProcessingEligibility(current, pins, [candidate])
  const imageRepository = 'docker.io/qdrant/qdrant@sha256:'
  assert.equal(result.installation?.vectorStore.installation, 'container')
  assert.equal(
    result.installation.vectorStore.pin.reference,
    `${imageRepository}0aac489847fb389eb8577cab31db64958ccac6a619f3d5946fbd2afaf16ff68b`,
  )
  assert.equal(result.installation.searchModel.installation, 'native')
})

test.each([
  ['unknown memory', { totalMemoryBytes: undefined }, 'unknown-required-fact', 'totalMemoryBytes'],
  ['insufficient disk', { freeDiskBytes: diskLimit - 1 }, 'unmet-requirement', 'freeDiskBytes'],
  ['no engine', { engine: null }, 'unmet-requirement', 'engine'],
  ['unknown engine', { engine: undefined }, 'unknown-required-fact', 'engine'],
  ['unknown engine target', { engine: {} }, 'unknown-required-fact', 'engineTarget'],
  [
    'wrong engine target',
    { engine: { target: 'linux/arm64' } },
    'unmet-requirement',
    'engineTarget',
  ],
] as const)('T3–T5: no partial offer with %s', (_name, facts, code, requirement) => {
  const result = planProcessingEligibility({ ...current, ...facts }, noNativeModel, [mixed])
  assert.equal(result.installation, null)
  assert.ok(
    result.missingRequirements.some(
      (reason) => reason.code === 'artifact-unavailable' && reason.part === 'search-model',
    ),
  )
  const failed = result.missingRequirements.find((reason) => reason.route === 'fallback')
  assert.equal(failed?.code, code)
  assert.equal(failed.requirement, requirement)
})

test.each([
  ['win32', 'arm64', 'vector-store'],
  ['darwin', 'x64', 'search-model'],
] as const)(
  'T4: %s %s has a pinned-artifact gap even with a compatible engine',
  (os, arch, part) => {
    for (const engine of [current.engine, null]) {
      const result = planProcessingEligibility({ ...current, os, arch, engine }, pins)
      assert.equal(result.installation, null)
      assert.deepEqual(
        result.missingRequirements.find((reason) => reason.code === 'artifact-unavailable'),
        {
          route: 'native',
          part,
          code: 'artifact-unavailable',
          target: { os, arch },
        },
      )
      assert.equal(result.missingRequirements.at(-1)?.code, 'no-approved-fallback')
    }
  },
)

test.each([
  ['os', { os: undefined }, 'unknown-required-fact'],
  ['arch', { arch: undefined }, 'unknown-required-fact'],
  ['arch', { arch: 'arm64' }, 'unsupported-route'],
  ['abi', { abi: undefined }, 'unknown-required-fact'],
  ['abi', { abi: 'musl' }, 'unsupported-route'],
  ['osVersion', { osVersion: undefined }, 'unknown-required-fact'],
  ['osVersion', { osVersion: { kind: 'product', value: [99, 0, 0] } }, 'unknown-required-fact'],
  ['osVersion', { osVersion: { kind: 'kernel', value: [6, 7, 9] } }, 'unmet-requirement'],
  ['totalMemoryBytes', { totalMemoryBytes: undefined }, 'unknown-required-fact'],
  ['totalMemoryBytes', { totalMemoryBytes: nominalMemoryAllowance - 1 }, 'unmet-requirement'],
  ['freeDiskBytes', { freeDiskBytes: undefined }, 'unknown-required-fact'],
  ['freeDiskBytes', { freeDiskBytes: 0 }, 'unmet-requirement'],
] as const)('T5: evaluates %s with facts %j', (requirement, facts, code) => {
  const result = planProcessingEligibility({ ...current, ...facts }, pins, [native])
  assert.equal(result.installation, null)
  const failed = result.missingRequirements.find((reason) => reason.requirement === requirement)
  assert.equal(failed?.code, code)
})

test.each(['avx', 'avx2', 'fma', 'f16c'])(
  'T5: names known missing instruction %s and the VM limit',
  (instruction) => {
    const facts = { ...current, instructions: { ...current.instructions, [instruction]: false } }
    const result = planProcessingEligibility(facts, pins, [native])
    assert.equal(result.installation, null)
    assert.deepEqual(result.missingRequirements[0], {
      code: 'unmet-requirement',
      route: 'native',
      part: 'search-model',
      requirement: 'instruction',
      instruction,
      hint: 'virtual-machine-may-hide-instruction',
    })
  },
)

test('T5: missing instruction evidence differs from known missing instructions', () => {
  const result = planProcessingEligibility({ ...current, instructions: {} }, pins, [native])
  assert.equal(result.installation, null)
  assert.deepEqual(result.missingRequirements[0], {
    code: 'unknown-required-fact',
    route: 'native',
    part: 'search-model',
    requirement: 'instruction',
    instruction: 'avx',
  })
})

test.each(['os', 'arch'] as const)('does not infer an artifact gap when %s is unknown', (fact) => {
  const result = planProcessingEligibility({ ...current, [fact]: undefined }, pins)
  assert.equal(result.installation, null)
  assert.deepEqual(result.missingRequirements.slice(0, 2), [
    { code: 'unknown-required-fact', part: 'vector-store', requirement: fact, route: 'native' },
    { code: 'unknown-required-fact', part: 'search-model', requirement: fact, route: 'native' },
  ])
})

test('T5: accepts exact release and resource boundaries without a descriptive download size', () => {
  const vectorStore = {
    ...native.vectorStore,
    pin: { ...qdrant, byteLength: null },
    installation: 'native',
  } as const
  const facts: ProcessingMachineFacts = {
    ...current,
    osVersion: { kind: 'kernel', value: [6, 8, 0] },
  }
  const unknownSize = parseLocalSearchPins(source.replace('36010553', 'unknown'))
  const result = planProcessingEligibility(facts, unknownSize, [{ ...native, vectorStore }])
  assert.equal(result.state, 'not-installed')
  assert.equal(result.installation?.vectorStore.pin.byteLength, null)
  assert.deepEqual(result.missingRequirements, [])
})

test('does not use list position to break a tie between eligible native associations', () => {
  const [, anotherArchive] = pins.native['vector-store']
  assert.ok(anotherArchive)
  const second: ProcessingPairPlan = {
    ...native,
    vectorStore: { installation: 'native', pin: anotherArchive, requirements: [] },
  }
  const result = planProcessingEligibility(current, pins, [native, second])
  assert.equal(result.installation, null)
  assert.deepEqual(result.missingRequirements[0], {
    code: 'unknown-required-fact',
    route: 'native',
    part: 'pair',
    requirement: 'pair-selection',
  })
})

test('reads observations without treating available RAM or an unverified ABI as evidence', async ({
  onTestFinished,
}) => {
  const volume = await mkdtemp(join(tmpdir(), 'dsh-learn-preflight-'))
  onTestFinished(async () => {
    await rm(volume, { recursive: true })
  })
  const current = await readProcessingMachineFacts(volume)
  assert.ok(current.os)
  assert.ok(current.arch)
  assert.ok(current.osVersion)
  assert.ok(typeof current.totalMemoryBytes === 'number' && current.totalMemoryBytes > 0)
  assert.ok(typeof current.freeDiskBytes === 'number' && current.freeDiskBytes >= 0)
  assert.equal(current.abi, undefined)
  assert.equal(current.engine, undefined)
  assert.equal('freeMemoryBytes' in current, false)
  const unknownDisk = await readProcessingMachineFacts(join(volume, 'absent'))
  assert.equal(unknownDisk.freeDiskBytes, undefined)
})

test('production preflight has neither proven requirements nor a Docker substitute', ({
  onTestFinished,
}) => {
  vi.stubGlobal('__dshLearnLocalSearchPins', pins)
  onTestFinished(() => {
    vi.unstubAllGlobals()
  })
  const result = planPinnedProcessing(current)
  assert.equal(result.state, 'not-installed')
  assert.equal(result.installation, null)
  assert.deepEqual(result.missingRequirements[0], {
    code: 'unknown-required-fact',
    route: 'native',
    part: 'vector-store',
    requirement: 'platform-requirements',
  })
  assert.deepEqual(result.missingRequirements.at(-1), {
    code: 'no-approved-fallback',
    route: 'fallback',
    part: 'pair',
  })
})

test('unreadable release and unsafe byte count stay unknown, even on a known ARM64 machine', async ({
  onTestFinished,
}) => {
  const blockCount = BigInt(Number.MAX_SAFE_INTEGER)
  const disk = vi.spyOn(fs, 'statfs').mockResolvedValueOnce({
    type: 0n,
    bsize: 4096n,
    frsize: 512n,
    blocks: blockCount,
    bfree: blockCount,
    bavail: blockCount,
    files: 1n,
    ffree: 1n,
  })
  const release = vi.spyOn(os, 'release').mockReturnValueOnce('unknown')
  const machine = vi.spyOn(os, 'machine').mockReturnValueOnce('arm64')
  onTestFinished(() => {
    disk.mockRestore()
    release.mockRestore()
    machine.mockRestore()
  })
  const facts = await readProcessingMachineFacts(tmpdir())
  assert.equal(facts.arch, 'arm64')
  assert.equal(facts.osVersion, undefined)
  assert.equal(facts.freeDiskBytes, undefined)
})

test.each([
  [512n, 1536],
  [0n, undefined],
] as const)(
  'uses the filesystem accounting unit %s, not the transfer block size',
  async (frsize, expected) => {
    const disk = vi.spyOn(fs, 'statfs').mockResolvedValueOnce({
      type: 0n,
      bsize: 4096n,
      frsize,
      blocks: 10n,
      bfree: 4n,
      bavail: 3n,
      files: 1n,
      ffree: 1n,
    })
    try {
      const facts = await readProcessingMachineFacts(tmpdir())
      assert.equal(facts.freeDiskBytes, expected)
    } finally {
      disk.mockRestore()
    }
  },
)
