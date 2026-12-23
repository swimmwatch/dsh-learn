import assert from 'node:assert/strict'
import { runExercise } from '../src/server/runner.js'

const cases = [
  ['python', 'def two_fer(name="you"):\n    return f"One for {name}, one for me."\n', 'def two_fer(name="you"):\n    return "wrong"\n', 'def two_fer(:\n    pass\n'],
  ['go', 'package twofer\nfunc ShareWith(name string) string { if name == "" { name = "you" }; return "One for " + name + ", one for me." }\n', 'package twofer\nfunc ShareWith(name string) string { return "wrong" }\n', 'package twofer\nfunc ShareWith( {\n'],
  ['typescript', 'export function twoFer(name = "you"): string { return `One for ${name}, one for me.` }\n', 'export function twoFer(name = "you"): string { return "wrong" }\n', 'export function twoFer( {\n'],
]

for (const [language, correct, wrong, invalid] of cases) {
  for (const [label, code] of [['correct', correct], ['wrong', wrong], ['invalid', invalid]]) {
    const result = await runExercise(language, code)
    if (label === 'correct') {
      assert.equal(result.status, 'pass', `${language} ${label}: ${result.message}`)
      assert.ok(result.tests.filter((test) => test.status === 'pass').length >= 3, `${language}: not all cases ran`)
    } else {
      assert.ok(['fail', 'error'].includes(result.status), `${language} ${label}: ${result.status}`)
    }
    console.log(`${language} ${label}: ${result.status} (${result.tests.length} tests)`)
  }
}
