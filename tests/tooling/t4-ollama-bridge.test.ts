import { expect, test, vi } from 'vitest'

import { openOllamaBridge } from '../qa/t4-ollama/bridge.ts'

test('proxies only the exact authorized single-input request and preserves the returned vector', async () => {
  const vector = Array.from({ length: 2560 }, (_, index) => Number(index === 11))
  const upstream = vi.fn<typeof fetch>(() =>
    Promise.resolve(Response.json({ model: 'qwen3-embedding:4b', embeddings: [vector] })),
  )
  const token = 'ephemeral-fixture-token'
  const bridge = await openOllamaBridge(token, upstream)
  const url = `http://127.0.0.1:${String(bridge.port)}`
  const authorization = { authorization: `Bearer ${token}` }
  const alias = 'Qwen3-Embedding-4B-Q4_K_M/1'
  const input = { model: alias, input: ['exact input'], encoding_format: 'float' }
  const submit = (body: object, path = '/v1/embeddings') =>
    fetch(`${url}${path}`, {
      method: 'POST',
      headers: { ...authorization, 'content-type': 'application/json' },
      body: JSON.stringify(body),
    })
  try {
    expect((await fetch(`${url}/v1/models`)).status).toBe(401)
    expect(
      (await fetch(`${url}/v1/models`, { headers: { authorization: 'Bearer wrong' } })).status,
    ).toBe(401)
    expect(await (await fetch(`${url}/v1/models`, { headers: authorization })).json()).toEqual({
      data: [{ id: alias }],
    })
    expect((await submit({ ...input, model: 'other' })).status).toBe(400)
    expect((await submit({ ...input, input: ['a', 'b'] })).status).toBe(400)
    expect((await submit(input, '/v1/embeddings?other=true')).status).toBe(404)
    expect(upstream).not.toHaveBeenCalled()
    const result = await submit(input)
    expect(result.status).toBe(200)
    expect(await result.json()).toEqual({ model: alias, data: [{ index: 0, embedding: vector }] })
    expect(upstream).toHaveBeenCalledExactlyOnceWith(
      'http://127.0.0.1:11434/api/embed',
      expect.objectContaining({
        method: 'POST',
        redirect: 'error',
        body: JSON.stringify({
          model: 'qwen3-embedding:4b',
          input: ['exact input'],
          truncate: false,
          dimensions: 2560,
        }),
      }),
    )
    upstream.mockResolvedValueOnce(
      Response.json({
        model: 'qwen3-embedding:4b',
        embeddings: [vector.map((value) => value * 2)],
      }),
    )
    expect((await submit(input)).status).toBe(502)
  } finally {
    await bridge.close()
  }
  await expect(fetch(`${url}/v1/models`, { headers: authorization })).rejects.toThrow()
})
