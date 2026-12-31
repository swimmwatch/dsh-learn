import assert from 'node:assert/strict'

import { defineConfig } from 'vitest/config'

import baseline from '../../../vitest.config.ts'

const native = baseline.test?.projects?.find((project) => {
  if (!project || typeof project !== 'object' || !('test' in project)) return false
  return project.test.name === 'node'
})
assert(native && typeof native === 'object' && 'plugins' in native)

// Not used by the root Vitest configuration, normal checks, or stand tests.
export default defineConfig({
  plugins: native.plugins,
  test: { include: ['tests/qa/t4-ollama/live.test.ts'], fileParallelism: false },
})
