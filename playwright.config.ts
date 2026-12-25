import { defineConfig } from '@playwright/test'

import { assertLocalBrowserEnvironment } from './scripts/stand/browser-safety.ts'

assertLocalBrowserEnvironment(process.env)
const executablePath = process.env.DSH_LEARN_CHROME

export default defineConfig({
  testDir: './tests/e2e',
  outputDir: process.env.DSH_LEARN_E2E_OUTPUT ?? '.local/stand/playwright-unconfigured',
  workers: 1,
  retries: 0,
  timeout: 90_000,
  expect: { timeout: 12_000 },
  reporter: [['list', { printSteps: true }]],
  use: {
    browserName: 'chromium',
    actionTimeout: 12_000,
    launchOptions: { ...(executablePath ? { executablePath } : {}), chromiumSandbox: true },
    viewport: { width: 1440, height: 900 },
    locale: 'en-US',
    trace: 'off',
    video: 'off',
    screenshot: 'off',
  },
})
