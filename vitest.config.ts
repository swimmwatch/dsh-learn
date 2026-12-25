import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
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
