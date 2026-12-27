const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
const isStatus = (value: unknown) => value === 'pass' || value === 'fail' || value === 'error'
const isVersion = (value: unknown) => value === 1 || value === 2 || value === 3
const invalid = () => new TypeError('Invalid runner report')

function optionalText(value: unknown) {
  const text = value ?? ''
  if (typeof text !== 'string') throw invalid()
  return text || null
}

function parseTest(value: unknown) {
  if (!isRecord(value) || typeof value.name !== 'string' || !isStatus(value.status)) throw invalid()
  const taskId = value.task_id ?? null
  if (taskId !== null && (typeof taskId !== 'number' || !Number.isSafeInteger(taskId)))
    throw invalid()
  return {
    name: value.name,
    status: value.status,
    testCode: optionalText(value.test_code),
    taskId,
    message: optionalText(value.message),
    output: optionalText(value.output),
  }
}

/**
 * Validate the common Exercism shape without assigning profile-specific meanings.
 * @param bytes - UTF-8 bytes already checked against the profile's size limit.
 * @returns The validated report fields, with omitted and empty optional values normalized.
 */
export function parseRunnerReport(bytes: Uint8Array) {
  const value: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes))
  if (!isRecord(value) || !isVersion(value.version) || !isStatus(value.status)) throw invalid()
  const { version, status } = value
  const noTests = status === 'error' || version === 1
  const tests: unknown = noTests ? (value.tests ?? []) : value.tests
  if (!Array.isArray(tests) || (noTests && tests.length !== 0)) throw invalid()
  return { version, status, message: optionalText(value.message), tests: tests.map(parseTest) }
}

const ESC = '\u001B'
const CSI = String.raw`\[[\x30-\x3F]*[\x20-\x2F]*[\x40-\x7E]`
const OSC = String.raw`\]\P{Cc}*(?:\x07|${ESC}\\)`
const controls = new RegExp(String.raw`${ESC}(?:${CSI}|${OSC})|[^\P{Cc}\r\n\t]`, 'gu')
const roots =
  /<solution>|\.(?:solution|usr\.local\.lib)\.|\/(?:opt\/test-runner\/solution|solution|output|tmp|usr\/local\/(?:lib|go)|home\/appuser)\//gu
export const cleanReportText = (text: string | null) =>
  (text ?? '').replace(controls, '').replace(roots, '')

const TEST_OUTPUT_CHARACTERS = 500
export const normaliseTest = (
  test: ReturnType<typeof parseTest>,
  wrong: (message: string) => boolean,
  split?: (text: string) => { message: string; output: string },
) => {
  const text = cleanReportText(test.message)
  const parts = split ? split(text) : { message: text, output: cleanReportText(test.output) }
  const failed = test.status === 'fail' && wrong(text)
  const failure = test.status === 'pass' ? null : failed ? 'wrong-answer' : 'runtime-error'
  const chars = Array.from(parts.output)
  const clipped = chars.slice(0, TEST_OUTPUT_CHARACTERS).join('')
  const shown = clipped || null
  const name = cleanReportText(test.name)
  const testCode = cleanReportText(test.testCode) || null
  const clean = { ...test, name, testCode, message: parts.message || null, output: shown, failure }
  return { clean, truncated: chars.length > TEST_OUTPUT_CHARACTERS }
}
