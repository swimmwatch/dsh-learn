import { defineConfig } from '@playwright/test'

import { assertLocalBrowserEnvironment } from './scripts/stand/browser-safety.ts'

assertLocalBrowserEnvironment(process.env)
const executablePath = process.env.DSH_LEARN_CHROME
const observeNativeScrollbars =
  process.env.DSH_LEARN_STEP6_CONTINUE_READING === 'russian-design-batch' &&
  process.env.DSH_LEARN_DESIGN_NATIVE_SCROLLBARS === '1'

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
    ...(process.env.DSH_LEARN_STEP6_CONTINUE_READING === 'dsl12-retained-appearance'
      ? { serviceWorkers: 'block' }
      : {}),
    actionTimeout: 12_000,
    launchOptions: {
      ...(executablePath ? { executablePath } : {}),
      chromiumSandbox: true,
      // Allow Chromium to paint its real scrollbars, without changing application styles.
      ...(observeNativeScrollbars ? { ignoreDefaultArgs: ['--hide-scrollbars'] } : {}),
    },
    viewport: { width: 1440, height: 900 },
    locale: 'en-US',
    trace: 'off',
    video: 'off',
    screenshot: 'off',
  },
})
