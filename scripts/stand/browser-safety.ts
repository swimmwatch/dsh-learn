const EXTERNAL_CONTROLS = new Set([
  'PW_TEST_CONNECT_WS_ENDPOINT',
  'PW_TEST_CONNECT_HEADERS',
  'PW_TEST_CONNECT_EXPOSE_NETWORK',
  'PW_TEST_REPORTER',
  'PW_TEST_SOURCE_TRANSFORM',
  'PW_TEST_SOURCE_TRANSFORM_SCOPE',
  'PW_TEST_REUSE_CONTEXT',
])

/**
 * Reject ambient Playwright controls before a caller can navigate the local signed URL.
 * @param env - Environment inherited by the browser runner.
 */
export function assertLocalBrowserEnvironment(env: NodeJS.ProcessEnv): void {
  for (const key of Object.keys(env)) {
    if (EXTERNAL_CONTROLS.has(key.toUpperCase())) {
      throw new Error('External Playwright controls are not allowed for disposable stand checks')
    }
  }
}

/**
 * Keep bounded diagnostic detail, without signed URLs, headers or opaque values.
 * @param text - Browser diagnostic text.
 * @param privateValues - Values parsed privately from the signed navigation.
 * @returns Redacted diagnostic text suitable for evidence.
 */
export function redactBrowserDetail(text: string, privateValues: readonly string[]): string {
  return redactStandEvidence(text, privateValues).slice(0, 1000)
}

/**
 * @param text - Complete owned command output, before writing any artifact.
 * @param privateValues - Known private values from the same run.
 * @returns Untruncated evidence with sensitive values removed.
 */
export function redactStandEvidence(text: string, privateValues: readonly string[]): string {
  let detail = text
  for (const value of privateValues) {
    for (const form of new Set([value, encodeURIComponent(value)])) {
      if (form) detail = detail.replaceAll(form, '[private]')
    }
  }
  return detail
    .replace(/\b(?:https?|wss?|file):\/\/[^\s"'<>]+/giu, '[url]')
    .replace(
      /\b(?:set-cookie|cookie|authorization|api[-_ ]?key|token|password)["']?\s*[:=][^\r\n]*/giu,
      '[credential]',
    )
    .replace(/\bbearer\s+\S+/giu, '[credential]')
    .replace(/[\w+-]{32,}/gu, '[opaque]')
}

/**
 * Retain the error summary and stack frames, not Playwright's raw call log or causes.
 * @param error - Error received from the browser or test runner.
 * @param privateValues - Values parsed privately from the signed navigation.
 * @returns Redacted diagnostic summary and stack frames.
 */
export function browserErrorDetail(error: unknown, privateValues: readonly string[]): string {
  if (!(error instanceof Error)) return 'Non-Error browser failure'
  const firstLine = error.message.split('\n')[0] ?? ''
  const frames = (error.stack ?? '')
    .split('\n')
    .filter((line) => line.trimStart().startsWith('at '))
  return redactBrowserDetail(
    [`${error.name}: ${firstLine}`, ...frames.slice(0, 5)].join('\n'),
    privateValues,
  )
}
