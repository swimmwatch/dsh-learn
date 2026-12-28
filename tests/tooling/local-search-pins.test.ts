import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

import { test } from 'vitest'

import { parseLocalSearchPins } from '../../scripts/local-search-pins.ts'

const source = readFileSync(
  new URL('../../docs/contracts/local-search-installation-plan.md', import.meta.url),
  'utf8',
)

test('reads the exact model transfer evidence and license from the canonical plan', () => {
  const pins = parseLocalSearchPins(source)
  const revision = 'f4602530db1d980e16da9d7d3a70294cf5c190be'
  assert.deepEqual(pins.weights, {
    version: revision,
    url: `https://huggingface.co/Qwen/Qwen3-Embedding-4B-GGUF/resolve/${revision}/Qwen3-Embedding-4B-Q4_K_M.gguf`,
    sha256: '2b0cf8f17b4c723c27303015383c27ec4bf2d8314bb677d05e920dd70bb0f16b',
    byteLength: 2496703776,
    license: {
      id: 'Apache-2.0',
      url: `https://huggingface.co/Qwen/Qwen3-Embedding-4B-GGUF/blob/${revision}/README.md`,
    },
  })
})

test('retains the native availability gaps and the Qdrant platform image digests', () => {
  const pins = parseLocalSearchPins(source)
  assert.deepEqual(
    pins.native['vector-store'].map((pin) => pin.target.label),
    [
      'Linux x64, GNU',
      'Linux x64, musl',
      'Linux ARM64, musl',
      'macOS Intel x64, Darwin',
      'macOS Apple Silicon ARM64, Darwin',
      'Windows x64, MSVC',
    ],
  )
  assert.deepEqual(
    pins.native['search-model'].map((pin) => pin.target.label),
    [
      'Linux x64 (сборка Ubuntu)',
      'Linux ARM64 (сборка Ubuntu)',
      'Windows x64',
      'Windows ARM64',
      'macOS Apple Silicon ARM64 (Darwin, цель развёртывания 13.3)',
    ],
  )
  assert.deepEqual(pins.native['vector-store'][0], {
    version: 'v1.21.0',
    url: 'https://github.com/qdrant/qdrant/releases/download/v1.21.0/qdrant-x86_64-unknown-linux-gnu.tar.gz',
    sha256: '77c84ab3fea38257456df2da6a3d5e0579d4d710310df3fbd2137ff671ec7438',
    byteLength: 36010553,
    license: { id: 'Apache-2.0', url: 'https://github.com/qdrant/qdrant/blob/v1.21.0/LICENSE' },
    target: { os: 'linux', arch: 'x64', label: 'Linux x64, GNU' },
  })
  const imageRepository = 'docker.io/qdrant/qdrant@sha256:'
  assert.deepEqual(pins.vectorStoreImages[1], {
    version: 'v1.21.0',
    reference: `${imageRepository}5de7dd6626c73262ec30811e4db537750a1842e23db9207d2373b4f2bfd5a2ae`,
    target: 'linux/arm64',
    byteLength: 73448062,
    license: { id: 'Apache-2.0', url: 'https://github.com/qdrant/qdrant/blob/v1.21.0/LICENSE' },
  })
  assert.equal(
    pins.vectorStoreImageIndex,
    `${imageRepository}2cbc4543e574deb7df55e41eea0acfe577765ed5c3eebd850e9b6000466aeb23`,
  )
})

test('preserves an explicitly unknown descriptive length without changing the exact pin', () => {
  const pins = parseLocalSearchPins(source.replace('36010553', 'unknown'))
  const pin = pins.native['vector-store'][0]
  assert.equal(pin?.byteLength, null)
  assert.equal(pin.sha256, '77c84ab3fea38257456df2da6a3d5e0579d4d710310df3fbd2137ff671ec7438')
})

test('rejects malformed or missing byte evidence instead of dropping a candidate', () => {
  for (const invalid of ['', '0', '-1', '12 MB', '9007199254740992']) {
    assert.throws(() => parseLocalSearchPins(source.replace('36010553', invalid)), /pin length/u)
  }
  assert.throws(() => parseLocalSearchPins(source.replace('77c84ab3', 'wrong')), /SHA-256/u)
})

test('embeds the canonical build input in the packed Host entry only', () => {
  const lib = new URL('../../packages/learn/lib/', import.meta.url)
  const host = readFileSync(new URL('index.js', lib), 'utf8')
  const publicTypes = readFileSync(new URL('host-types.js', lib), 'utf8')
  assert.ok(host.startsWith('const __dshLearnLocalSearchPins = {'))
  assert.ok(host.includes('"version":"b13683"'))
  assert.ok(host.includes('"byteLength":2496703776'))
  assert.ok(
    host.includes('"sha256":"204f52da70a6dc6b2efb8e28566a622c5cc5dad8b869578543d6c03c3677446a"'),
  )
  assert.ok(!host.includes('docs/contracts/local-search-installation-plan.md'))
  assert.ok(!publicTypes.includes('__dshLearnLocalSearchPins'))
})
