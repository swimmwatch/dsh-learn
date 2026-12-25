import { ISOLATION_LIMITS, PROFILE_STATES, type RunnerStatus, STATUS } from './status-contract.ts'

type Check = (value: unknown) => boolean
type Shape<T> = Record<keyof T, Check>
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
const matches = (value: unknown, shape: Record<string, Check>) =>
  isRecord(value) &&
  Object.keys(value).length === Object.keys(shape).length &&
  Object.entries(shape).every(([key, check]) => check(value[key]))
const isString = (value: unknown) => typeof value === 'string'
const isBoolean = (value: unknown) => typeof value === 'boolean'
const nullableString = (value: unknown) => value === null || isString(value)
const isCount = (value: unknown) =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
const isLimit = (value: unknown) =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0
const memberOf =
  (choices: readonly unknown[]): Check =>
  (value) =>
    choices.includes(value)
const arrayOf =
  (check: Check): Check =>
  (value) =>
    Array.isArray(value) && value.every(check)

const docker = { available: isBoolean, engineVersion: nullableString, reason: nullableString }
const isolationCheck = {
  limit: memberOf(ISOLATION_LIMITS),
  passed: isBoolean,
  detail: nullableString,
}
const limits = {
  timeMs: isLimit,
  memoryBytes: isLimit,
  cpus: isLimit,
  processes: isLimit,
  files: isLimit,
  diskBytes: isLimit,
  outputBytes: isLimit,
  reportBytes: isLimit,
} satisfies Shape<RunnerStatus['profiles'][number]['limits']>
const profile = {
  languageProfileId: isString,
  state: memberOf(PROFILE_STATES),
  reason: nullableString,
  imageDigest: isString,
  architecture: isString,
  emulated: isBoolean,
  limits: (value) => matches(value, limits),
  verifiedAt: nullableString,
} satisfies Shape<RunnerStatus['profiles'][number]>
const status = {
  apiVersion: (value) => value === STATUS.apiVersion,
  serverVersion: isString,
  docker: (value) => matches(value, docker),
  isolation: arrayOf((value) => matches(value, isolationCheck)),
  isolationVerifiedAt: nullableString,
  profiles: arrayOf((value) => matches(value, profile)),
  activeRuns: isCount,
  changeId: nullableString,
} satisfies Shape<RunnerStatus>

export const isRunnerStatus = (value: unknown): value is RunnerStatus => matches(value, status)
