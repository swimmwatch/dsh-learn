import { describe, expect, it, vi } from 'vitest'

import { copyOwnedQdrantPoints } from '../../../packages/learn/src/host/materials/service/copy-owned-qdrant-points.ts'

const collection = { name: 'dsh_learn__course__1', vectorSize: 3, configuration: {} }
const first = { id: 'alpha', vector: [0.1, 0.2, 0.3], payload: { batchId: 'original' } }
const second = { id: 'beta', vector: [0.4, 0.5, 0.6], payload: null }

function fixture() {
  const source = {
    collections: vi.fn().mockResolvedValue([collection]),
    count: vi.fn().mockResolvedValue(2),
    scroll: vi
      .fn()
      .mockResolvedValueOnce({ points: [first], next: 'alpha' })
      .mockResolvedValueOnce({ points: [second], next: null }),
  }
  const destination = {
    create: vi.fn().mockResolvedValue(undefined),
    count: vi.fn().mockResolvedValue(2),
    write: vi.fn().mockResolvedValue(undefined),
    query: vi.fn().mockResolvedValue([{ id: 'alpha', score: 1 }]),
  }
  const signal = new AbortController().signal
  return { source, destination, signal }
}

describe('owned Qdrant update copy', () => {
  it('moves each page with its original vectors and payloads and searches using a copied vector', async () => {
    const { source, destination, signal } = fixture()

    await expect(copyOwnedQdrantPoints(source, destination, signal)).resolves.toBeUndefined()

    expect(destination.create).toHaveBeenCalledWith(
      { name: 'dsh_learn__course__1', vectorSize: 3, configuration: {} },
      signal,
    )
    expect(source.scroll.mock.calls).toEqual([
      ['dsh_learn__course__1', { offset: null, withVector: true, withPayload: true }, signal],
      ['dsh_learn__course__1', { offset: 'alpha', withVector: true, withPayload: true }, signal],
    ])
    expect(destination.write.mock.calls).toEqual([
      [
        'dsh_learn__course__1',
        [{ id: 'alpha', vector: [0.1, 0.2, 0.3], payload: { batchId: 'original' } }],
        signal,
      ],
      ['dsh_learn__course__1', [{ id: 'beta', vector: [0.4, 0.5, 0.6], payload: null }], signal],
    ])
    expect(destination.query).toHaveBeenCalledWith(
      'dsh_learn__course__1',
      { id: 'alpha', vector: [0.1, 0.2, 0.3] },
      signal,
    )
  })

  it('never writes a page with a missing or invalid vector', async () => {
    const { source, destination, signal } = fixture()
    source.scroll
      .mockReset()
      .mockResolvedValueOnce({ points: [{ ...first, id: 1, vector: [0.1, NaN, 0.3] }], next: null })

    await expect(copyOwnedQdrantPoints(source, destination, signal)).rejects.toMatchObject({
      reason: 'point-copy-mismatch',
    })

    expect(destination.write).not.toHaveBeenCalled()
    expect(destination.query).not.toHaveBeenCalled()
  })

  it('fails closed on a repeated scroll cursor before writing the repeated page', async () => {
    const { source, destination, signal } = fixture()
    source.scroll
      .mockReset()
      .mockResolvedValueOnce({ points: [first], next: 'alpha' })
      .mockResolvedValueOnce({ points: [second], next: 'alpha' })

    await expect(copyOwnedQdrantPoints(source, destination, signal)).rejects.toMatchObject({
      reason: 'point-copy-mismatch',
    })

    expect(destination.write).toHaveBeenCalledTimes(1)
    expect(destination.query).not.toHaveBeenCalled()
  })

  it('rejects a source count that changed while reading even if the destination count matches the scan', async () => {
    const { source, destination, signal } = fixture()
    source.count.mockResolvedValueOnce(2).mockResolvedValueOnce(3)

    await expect(copyOwnedQdrantPoints(source, destination, signal)).rejects.toMatchObject({
      reason: 'point-copy-mismatch',
    })

    expect(destination.query).not.toHaveBeenCalled()
  })

  it('preserves an empty owned collection without performing a trial against a nonexistent point', async () => {
    const { source, destination, signal } = fixture()
    source.count.mockResolvedValue(0)
    source.scroll.mockReset().mockResolvedValueOnce({ points: [], next: null })
    destination.count.mockResolvedValue(0)

    await expect(copyOwnedQdrantPoints(source, destination, signal)).resolves.toBeUndefined()

    expect(destination.create).toHaveBeenCalledTimes(1)
    expect(destination.write).not.toHaveBeenCalled()
    expect(destination.query).not.toHaveBeenCalled()
  })
})
