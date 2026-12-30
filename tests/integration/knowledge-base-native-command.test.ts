import assert from 'node:assert/strict'
import { join } from 'node:path'

import { expect, test, vi } from 'vitest'

import { courseId } from '../fixtures/storage/course-crash-profile.ts'
import { buildModelStep, call, mounted, rendered, valueOf } from './fixtures/material-chat.ts'

const preview = { view: 'knowledge-base', courseId }
const alias = 'Qwen3-Embedding-4B-Q4_K_M/1'
const text = 'DSH Learn local embedding control.'
const vector = Array.from({ length: 2560 }, () => 0.125)
const modelPort = 19081
const storePort = 19082

function curl(method: string, port: number, path: string, key?: string, body?: object | string) {
  const json =
    typeof body === 'string' ? `--data-binary '@${body}'` : `--data-raw '${JSON.stringify(body)}'`
  const command = [
    "curl --disable --silent --show-error --noproxy '*' --max-time 60",
    `--request ${method}`,
    ...(key ? [`--header '@./${key}.headers'`] : []),
    ...(body ? [`--header 'Content-Type: application/json' ${json}`] : []),
    "--write-out '\\nLEARN_HTTP:%{http_code}\\n'",
    `'http://127.0.0.1:${String(port)}${path}'`,
  ]
  return command.join(' ')
}

function field(value: unknown, key: string): unknown {
  assert(value && typeof value === 'object')
  return Object.getOwnPropertyDescriptor(value, key)?.value as unknown
}

function textField(value: unknown, key: string) {
  const text = field(value, key)
  assert(typeof text === 'string')
  return text
}

function pointsOf(value: unknown): readonly unknown[] {
  const points = field(value, 'points')
  assert(Array.isArray(points))
  return points
}

test('qualifies only the exact scoped direct commands and hands off an admitted one-point build', async () => {
  await mounted(async (ctx, agent, _sibling, home, store) => {
    await call(ctx, agent, 'learn_course_read', { view: 'course', courseId })
    valueOf(
      await call(ctx, agent, 'learn_material_write', {
        kind: 'add',
        courseId,
        source: { kind: 'chat-text', text: 'Readable paragraph.' },
        title: 'Source',
        addedBy: 'agent',
        purpose: 'basis',
      }),
    )
    const closeWorkspace = ctx.provide('workingDirectory', {
      get: () => home,
      ensure: () => Promise.resolve(home),
      host: () => undefined,
    })
    let response: object = {}
    let status = 200
    let activePortion = false
    let bodyFile: { location: string; bytes: Buffer } | undefined
    const readBody = vi.fn(
      (_target: unknown, { offset, length }: { offset: number; length: number }) =>
        Promise.resolve(bodyFile?.bytes.subarray(offset, offset + length) ?? new Uint8Array()),
    )
    const closeFs = ctx.provide('fs', {
      resolve: (path: string) =>
        Promise.resolve({ targetKey: path === bodyFile?.location ? join(home, path) : path }),
      contains: (root: { targetKey: string }, target: { targetKey: string }) =>
        root.targetKey === home && target.targetKey === join(home, bodyFile?.location ?? ''),
      stat: () =>
        Promise.resolve({
          type: 'file',
          size: bodyFile?.bytes.length,
          version: 'stable-native-body',
        }),
      processPath: (target: { targetKey: string }) => target.targetKey,
      readByteRange: readBody,
    })
    const closeCommand = ctx.tools.register({
      name: 'bash',
      description: 'Controlled direct command through the native registry',
      parameters: { command: { type: 'string' }, timeoutMs: { type: 'number' } },
      output: { schema: { type: 'object' }, render: () => [] },
      execute: () => {
        if (activePortion)
          expect([...store.table('processing_parts').entries()]).toMatchObject([
            [expect.any(String), { data: { state: 'processing' } }],
          ])
        return Promise.resolve({
          kind: 'foreground',
          cwd: home,
          exitCode: 0,
          signal: null,
          timedOut: false,
          aborted: false,
          timeoutMs: 65_000,
          stdout: {
            text: `${JSON.stringify(response)}\nLEARN_HTTP:${String(status)}\n`,
            truncated: false,
          },
          stderr: { text: '', truncated: false },
        })
      },
    })
    const show = () => call(ctx, agent, 'learn_preview', preview, true)
    let next = 0
    async function run(command: string, reply: object, http = 200) {
      response = reply
      status = http
      const {
        results: [outcome],
      } = await ctx.tools.execute({
        agent,
        toolStep: buildModelStep(agent),
        signal: new AbortController().signal,
        calls: [
          {
            type: 'tool-call',
            name: 'bash',
            id: `native-curl-${String(++next)}` as Parameters<
              typeof ctx.tools.execute
            >[0]['calls'][number]['id'],
            arguments: JSON.stringify({ command, timeoutMs: 65_000 }),
          },
        ],
      })
      expect(outcome?.result.isError).toBe(false)
    }
    try {
      await show()
      await run("printf '%s' apparent-ready", { modelVerified: true, storeVerified: true })
      const { answer: cold } = valueOf(await show())
      expect(cold).toMatchObject({ failedChecks: [{ code: 'processor-not-ready' }] })
      await run(curl('GET', modelPort, '/v1/models'), {}, 401)
      await run(curl('GET', modelPort, '/v1/models', 'model'), { data: [{ id: alias }] })
      const embed = (input: string) =>
        curl('POST', modelPort, '/v1/embeddings', 'model', {
          model: alias,
          input: [input],
          encoding_format: 'float',
        })
      const embedded = { model: alias, data: [{ index: 0, embedding: vector }] }
      await run(embed(text), embedded)
      await run(curl('GET', storePort, '/collections'), {}, 401)
      await run(curl('GET', storePort, '/collections', 'store'), { result: { collections: [] } })
      const probe = `/collections/dsh_learn_probe__${textField(cold, 'previewId')}`
      const marker = { probe: 'learn' }
      await run(
        curl('PUT', storePort, probe, 'store', { vectors: { size: 2560, distance: 'Cosine' } }),
        { result: true },
      )
      await run(
        curl('PUT', storePort, `${probe}/points?wait=true`, 'store', {
          points: [{ id: 1, vector, payload: marker }],
        }),
        { result: { status: 'completed' } },
      )
      await run(
        curl('POST', storePort, `${probe}/points/query`, 'store', {
          query: vector,
          limit: 1,
          with_payload: true,
        }),
        { result: { points: [{ id: 1, payload: marker }] } },
      )
      await run(curl('DELETE', storePort, probe, 'store'), { result: true })
      const { answer: ready } = valueOf(await show())
      expect(ready).toMatchObject({ failedChecks: [] })
      const start = await call(ctx, agent, 'learn_work_start', {
        kind: 'knowledge-base',
        courseId,
        previewId: textField(ready, 'previewId'),
      })
      const shown = rendered(start).split('\n')
      const canonical = shown[2]
      assert(canonical)
      expect(JSON.parse(canonical) as unknown).toEqual(valueOf(start).answer)
      expect(valueOf(start).answer).not.toHaveProperty('localPortion')
      const body = shown[6]
      assert(body)
      const framed: unknown = JSON.parse(body)
      const handoff = field(framed, 'localPortion')
      const collection = textField(handoff, 'collection')
      const preparedPoints = pointsOf(handoff)
      expect(handoff).toMatchObject({
        collection: `dsh_learn__${courseId}__1`,
        inputs: ['Readable paragraph.'],
      })
      const indexed = `/collections/${collection}`
      activePortion = true
      await run(curl('GET', storePort, `${indexed}/exists`, 'store'), { result: { exists: false } })
      await run(
        curl('PUT', storePort, indexed, 'store', {
          vectors: { size: 2560, distance: 'Cosine' },
          hnsw_config: { m: 0 },
          optimizers_config: { indexing_threshold: 0 },
        }),
        { result: true },
      )
      const complete = { result: { status: 'completed' } }
      for (const field of ['versionKey', 'fragmentKind', 'batchId'])
        await run(
          curl('PUT', storePort, `${indexed}/index?wait=true`, 'store', {
            field_name: field,
            field_schema: 'keyword',
          }),
          complete,
        )
      await run(embed('Readable paragraph.'), embedded)
      const finished = Promise.withResolvers<undefined>()
      const table = store.table('operations')
      const put = table.put.bind(table)
      using decide = vi.spyOn(table, 'put').mockImplementationOnce(async (key, value) => {
        await put(key, value)
        finished.resolve(undefined)
      })
      const points = {
        points: preparedPoints.map((point) => {
          assert(point && typeof point === 'object')
          return { ...point, vector }
        }),
      }
      await run(
        curl('PUT', storePort, `${indexed}/points?wait=true`, 'store', points) + ' ; true',
        complete,
      )
      expect(decide).not.toHaveBeenCalled()
      const operation = field(valueOf(start).answer, 'operation')
      bodyFile = {
        location: `./dsh-learn-points-${textField(operation, 'operationId')}.json`,
        bytes: Buffer.from(JSON.stringify(points) + ' '.repeat(64_000)),
      }
      await run(
        curl('PUT', storePort, `${indexed}/points?wait=true`, 'store', bodyFile.location),
        complete,
      )
      await finished.promise
      expect(readBody.mock.calls.length).toBeGreaterThanOrEqual(2)
      expect(table.get(decide.mock.calls[0]?.[0] ?? '')).toMatchObject({
        data: {
          state: 'done',
          processingCounts: { ready: 1, unfinished: 0 },
        },
      })
    } finally {
      closeCommand()
      closeFs()
      closeWorkspace()
    }
  })
})
