import { expect, test } from 'vitest'

import {
  localSearchCommand,
  localSearchResponse,
} from '../../../packages/learn/src/host/materials/tools/native-local-search-command.ts'

const prefix = "curl --disable --silent --show-error --noproxy '*' --max-time 60"
const marker = "--write-out '\\nLEARN_HTTP:%{http_code}\\n'"
const target = "'http://127.0.0.1:8080/v1/embeddings'"
const body = `--header 'Content-Type: application/json' --data-raw '{"input":["text"]}'`
const post = `${prefix} --request POST`
const direct = { command: `${post} ${body} ${marker} ${target}`, timeoutMs: 65_000 }

test.each([
  ['execution in a different directory', { ...direct, workdir: './other' }],
  ['a detached invocation', { ...direct, run_in_background: true }],
  [
    'an unsupported method',
    { ...direct, command: `${prefix} --request PATCH ${marker} ${target}` },
  ],
  ['another option owner', { ...direct, command: `${post} --output out.json ${marker} ${target}` }],
  [
    'a shell-expandable body',
    {
      ...direct,
      command: `${post} --header 'Content-Type: application/json' --data-raw "$JSON" ${marker} ${target}`,
    },
  ],
  [
    'invalid JSON data',
    {
      ...direct,
      command: `${post} --header 'Content-Type: application/json' --data-raw '{' ${marker} ${target}`,
    },
  ],
  ['missing native HTTP status recording', { ...direct, command: `${post} ${body} ${target}` }],
  [
    'an invalid loopback port',
    { ...direct, command: `${post} ${body} ${marker} 'http://127.0.0.1:65536/v1/embeddings'` },
  ],
  [
    'an unbounded argument instead of an admitted file body',
    {
      ...direct,
      command: `${post} ${body.replace('text', 'x'.repeat(96_000))} ${marker} ${target}`,
    },
  ],
] as const)('does not capture %s as owned command intent', (_reason, args) => {
  expect(localSearchCommand(args)).toBeUndefined()
})

const foreground = {
  kind: 'foreground',
  cwd: '/course',
  exitCode: 0,
  signal: null,
  timedOut: false,
  aborted: false,
  timeoutMs: 65_000,
  stdout: { text: '{"result":true}\nLEARN_HTTP:200\n', truncated: false },
  stderr: { text: '', truncated: false },
}

test.each([
  ['a native timeout different from the capture', { timeoutMs: 64_000 }],
  [
    'oversized stdout even when marked complete',
    { stdout: { ...foreground.stdout, text: `${' '.repeat(64_001)}${foreground.stdout.text}` } },
  ],
  ['a process failure with a success-looking HTTP marker', { exitCode: 7 }],
  ['ambiguous diagnostic output', { stderr: { text: 'uncertain', truncated: false } }],
  [
    'generic stdout with no native HTTP status marker',
    { stdout: { text: '{"result":true}', truncated: false } },
  ],
] as const)('does not accept %s as an HTTP receipt', (_reason, override) => {
  expect(localSearchResponse({ ...foreground, ...override }, '/course', 65_000)).toBeUndefined()
})
