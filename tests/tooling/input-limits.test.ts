import type { RemoteErrorDetailsMap } from '@deepseek-ai/dsh-typert-protocol'
import { expect, expectTypeOf, test } from 'vitest'

import { checkInputLimits } from '../../packages/learn/src/host/input-limits.ts'
import type { ValidationIssue } from '../../packages/learn/src/host/types.ts'

type LearnCode = Extract<keyof RemoteErrorDetailsMap, `dsh-learn/${string}`>

// The ordinary Host typecheck verifies the public augmentation.
expectTypeOf<RemoteErrorDetailsMap['dsh-learn/invalid-input']>().toEqualTypeOf<{
  issues: ValidationIssue[]
}>()
expectTypeOf<LearnCode>().toEqualTypeOf<
  | 'dsh-learn/invalid-input'
  | 'dsh-learn/course-not-found'
  | 'dsh-learn/course-deleting'
  | 'dsh-learn/entity-not-found'
  | 'dsh-learn/module-not-prepared'
  | 'dsh-learn/diagnostic-required'
  | 'dsh-learn/content-unavailable'
  | 'dsh-learn/storage-unavailable'
  | 'dsh-learn/step-version-outdated'
  | 'dsh-learn/wrong-step-kind'
  | 'dsh-learn/draft-conflict'
  | 'dsh-learn/action-not-allowed'
  | 'dsh-learn/write-failed'
>()

test('all invalid fields are reported together without changing the request', () => {
  const first = Object.freeze({ value: '\t  \n' })
  const second = Object.freeze({ value: ' four ' })
  const request = Object.freeze({ answer: Object.freeze([first, second]), source: 'é' })
  expect(() => {
    checkInputLimits(request, [
      { path: 'answer.0.value', value: first.value, max: 5 },
      { path: 'answer.1.value', value: second.value, max: 5 },
      { path: 'source', value: request.source, max: 1, unit: 'bytes' },
    ])
  }).toThrow(
    expect.objectContaining({
      code: 'dsh-learn/invalid-input',
      isDSHRemoteError: true,
      details: {
        issues: [
          { path: 'answer.0.value', reason: 'empty', limit: null },
          { path: 'answer.1.value', reason: 'too-long', limit: 5 },
          { path: 'source', reason: 'too-long', limit: 1 },
        ],
      },
    }),
  )
  expect(request.answer).toEqual([{ value: '\t  \n' }, { value: ' four ' }])
})

test('the 4 MiB inclusive ceiling measures serialized UTF-8 bytes', () => {
  // The JSON object syntax and the final ASCII character add 12 bytes.
  const text = `${'é'.repeat(2_097_146)}x`
  expect(() => {
    checkInputLimits({ text })
  }).not.toThrow()
  expect(() => {
    checkInputLimits({ text: `${text}é`, title: ' ' }, [{ path: 'title', value: ' ', max: 1 }])
  }).toThrow(
    expect.objectContaining({
      code: 'dsh-learn/invalid-input',
      details: {
        issues: [
          { path: 'request', reason: 'too-large', limit: 4_194_304 },
          { path: 'title', reason: 'empty', limit: null },
        ],
      },
    }),
  )
  expect(() => {
    checkInputLimits({ text: `${text}x` })
  }).toThrow(/Request exceeds input limits/)
})
