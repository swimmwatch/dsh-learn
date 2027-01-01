import { transform } from 'esbuild'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    // The Windows workers need up to twice the default 5 seconds for tests that pass elsewhere.
    testTimeout: process.platform === 'win32' ? 20_000 : 5_000,
    coverage: {
      provider: 'v8',
      include: ['packages/learn/src/**/*.{ts,tsx}'],
      reporter: ['text-summary', 'html', 'lcov'],
      reportsDirectory: 'coverage',
      // Floors start at the measured level; raise them as coverage grows, never lower them.
      thresholds: { statements: 87.5, branches: 100, functions: 70, lines: 85.71 },
    },
    projects: [
      {
        extends: true,
        plugins: [
          {
            name: 'learn-host-standard-decorators',
            enforce: 'pre',
            async transform(code, id) {
              if (!id.endsWith('/packages/learn/src/host/rpc.ts')) return
              // Keep source-level Host tests on the same decorator lowering as the Host build.
              return transform(code, {
                loader: 'ts',
                target: 'node24',
                sourcefile: id,
                sourcemap: true,
              })
            },
          },
        ],
        test: { name: 'node', include: ['tests/{tooling,integration,host}/**/*.test.ts'] },
      },
      {
        extends: true,
        test: { name: 'client', include: ['tests/client/**/*.test.tsx'], environment: 'jsdom' },
      },
      { extends: true, test: { name: 'stand', include: ['tests/stand/**/*.test.ts'] } },
    ],
  },
})
