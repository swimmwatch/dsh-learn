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
  return {
    version,
    status,
    message: optionalText(value.message),
    tests: tests.map((test: unknown) => parseTest(test)),
  }
}
