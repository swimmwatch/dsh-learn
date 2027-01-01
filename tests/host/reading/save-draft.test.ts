import { describe, expect, it, vi } from 'vitest'

import {
  createResetDraft,
  createSaveDraft,
  saveDraftIssues,
  type SaveDraftPorts,
} from '../../../packages/learn/src/host/reading/service/save-draft.ts'
import type { ChoiceSpec, SaveDraftRequest } from '../../../packages/learn/src/host/types.ts'

const request: SaveDraftRequest = {
  courseId: '4a9f6b30-8742-4c48-9f4d-40c102b25611',
  stepId: 'd921fdee-51d9-4add-a16b-91a93879ca09',
  stepVersion: 2,
  variantId: null,
  answer: { kind: 'text', value: '' },
  revision: 0,
}
const now = '2026-12-31T12:00:00.000Z'
const saved = {
  stepVersion: 2,
  variantId: null,
  answer: { kind: 'text', value: '' } as const,
  revision: 1,
  updatedAt: now,
}

const current = {
  kind: 'current',
  stepKind: 'exercise',
  stepVersion: 2,
  proveForm: () => undefined,
} as const
const variants = { latest: vi.fn(), exact: vi.fn(), issue: vi.fn() }

function admitted(overrides: Partial<SaveDraftPorts> = {}) {
  const ports = {
    subject: vi.fn<SaveDraftPorts['subject']>().mockResolvedValue(current),
    read: vi.fn<SaveDraftPorts['read']>().mockReturnValue({ state: 'none' }),
    put: vi.fn<SaveDraftPorts['put']>().mockResolvedValue(true),
    publish: vi.fn<SaveDraftPorts['publish']>(),
    now: () => now,
    variants,
  }
  const queue = {
    within: <T>(_id: string, work: (signal: AbortSignal) => Promise<T>) =>
      work(new AbortController().signal),
  }
  const bound = { ...ports, ...overrides }
  return { ...ports, save: createSaveDraft(queue, bound), reset: createResetDraft(queue, bound) }
}

describe('saveDraft', () => {
  it('confirms one complete empty answer and publishes its address only after scope release', async () => {
    let active = false
    const put = vi.fn(() => {
      expect(active).toBe(true)
      return Promise.resolve(true)
    })
    const publish = vi.fn(() => {
      expect(active).toBe(false)
    })
    const save = createSaveDraft(
      {
        async within(courseId, work) {
          expect(courseId).toBe(request.courseId)
          active = true
          try {
            return await work(new AbortController().signal)
          } finally {
            active = false
          }
        },
      },
      {
        subject: () => Promise.resolve(current),
        read: () => ({ state: 'none' }),
        put,
        publish,
        now: () => now,
        variants,
      },
    )

    await expect(save(request)).resolves.toEqual({ kind: 'saved', value: saved })
    expect(put).toHaveBeenCalledExactlyOnceWith(
      { ...saved, courseId: request.courseId, stepId: request.stepId, resetFromRevision: null },
      false,
      expect.any(AbortSignal),
    )
    expect(publish).toHaveBeenCalledExactlyOnceWith(request.courseId, request.stepId, 1)
  })

  it('uses the typed fixture address and independent short-answer and revision limits', () => {
    expect(saveDraftIssues(request)).toStrictEqual([])
    expect(
      saveDraftIssues({ ...request, answer: { kind: 'text', value: '🧩'.repeat(2_000) } }),
    ).toStrictEqual([])
    expect(
      saveDraftIssues({
        ...request,
        courseId: 'other',
        stepId: 'elsewhere',
        stepVersion: 0,
        revision: 1.5,
        variantId: 'foreign-variant',
        answer: { kind: 'number', value: `\n${'x'.repeat(2_000)}` },
      }),
    ).toStrictEqual([
      { path: 'courseId', reason: 'format', limit: null },
      { path: 'stepId', reason: 'format', limit: null },
      { path: 'stepVersion', reason: 'too-small', limit: 1 },
      { path: 'revision', reason: 'not-integer', limit: null },
      { path: 'variantId', reason: 'unknown-value', limit: null },
      { path: 'answer.kind', reason: 'unknown-value', limit: null },
      { path: 'answer.value', reason: 'format', limit: null },
      { path: 'answer.value', reason: 'too-long', limit: 2_000 },
    ])
  })

  it('passes absent and unreadable publication decisions through before any draft access', async () => {
    const { subject, read, put, save, publish } = admitted()
    for (const failure of [
      { kind: 'course-not-found', courseId: request.courseId },
      { kind: 'course-deleting', courseId: request.courseId, cleanupFailed: true },
      { kind: 'diagnostic-required', courseId: request.courseId },
      { kind: 'module-not-prepared', courseId: request.courseId, moduleId: 'module' },
      { kind: 'entity-not-found', entity: 'step', id: request.stepId },
    ] as const) {
      subject.mockResolvedValueOnce(failure)
      await expect(save(request)).resolves.toStrictEqual(failure)
    }
    subject.mockResolvedValueOnce({ ...current, stepVersion: 3 })
    await expect(save(request)).resolves.toStrictEqual({
      kind: 'step-version-outdated',
      stepId: request.stepId,
      requestedVersion: 2,
      currentVersion: 3,
    })
    subject.mockResolvedValueOnce({ ...current, stepKind: 'text' })
    await expect(save(request)).resolves.toStrictEqual({
      kind: 'wrong-step-kind',
      stepId: request.stepId,
      stepKind: 'text',
    })
    subject.mockResolvedValueOnce({
      ...current,
      proveForm: () => ({
        kind: 'content-unavailable',
        entity: 'step-version',
        id: `${request.stepId}/2`,
        reason: 'record-damaged',
      }),
    })
    await expect(save(request)).resolves.toStrictEqual({
      kind: 'content-unavailable',
      entity: 'step-version',
      id: `${request.stepId}/2`,
      reason: 'record-damaged',
    })
    expect(read).not.toHaveBeenCalled()
    expect(put).not.toHaveBeenCalled()
    expect(publish).not.toHaveBeenCalled()
  })

  it('distinguishes unchanged replay, stored conflict, absent revision and exhausted revision', async () => {
    const { read, save, put, publish } = admitted()
    await expect(save({ ...request, revision: 1 })).resolves.toStrictEqual({
      kind: 'invalid-input',
      issues: [{ path: 'revision', reason: 'unknown-value', limit: null }],
    })
    const stored = { ...saved, revision: 3, answer: { kind: 'text', value: 'previous' } as const }
    read.mockReturnValue({ state: 'loaded', draft: stored })
    await expect(save({ ...request, answer: stored.answer })).resolves.toStrictEqual({
      kind: 'saved',
      value: stored,
    })
    await expect(save(request)).resolves.toStrictEqual({ kind: 'draft-conflict', current: stored })
    read.mockReturnValueOnce({
      state: 'loaded',
      draft: { ...stored, revision: Number.MAX_SAFE_INTEGER },
    })
    await expect(save({ ...request, revision: Number.MAX_SAFE_INTEGER })).resolves.toStrictEqual({
      kind: 'invalid-input',
      issues: [{ path: 'revision', reason: 'too-large', limit: 9_007_199_254_740_990 }],
    })
    expect(put).not.toHaveBeenCalled()
    expect(publish).not.toHaveBeenCalled()
  })

  it('allows a new damaged-slot input at any revision, without claiming a non-acknowledgement', async () => {
    const { read, save, put, publish } = admitted()
    read.mockReturnValue({ state: 'failed' })
    put.mockResolvedValueOnce(false)
    const answer = { kind: 'text', value: '  partial  ' } as const
    await expect(save({ ...request, revision: 40, answer })).resolves.toStrictEqual({
      kind: 'storage-unavailable',
      reason: 'not-open',
    })
    expect(put).toHaveBeenCalledExactlyOnceWith(
      {
        ...saved,
        courseId: request.courseId,
        stepId: request.stepId,
        answer,
        resetFromRevision: null,
      },
      true,
      expect.any(AbortSignal),
    )
    expect(publish).not.toHaveBeenCalled()
  })

  it('keeps ack success after cancellation or an unavailable post-release observer', async () => {
    const controller = new AbortController()
    const put = vi.fn<SaveDraftPorts['put']>().mockImplementation(() => {
      controller.abort()
      return Promise.resolve(true)
    })
    const publish = vi.fn(() => {
      throw new Error('Observer unavailable')
    })
    const { save } = admitted({ put, publish })
    await expect(save(request, controller.signal)).resolves.toStrictEqual({
      kind: 'saved',
      value: saved,
    })
    expect(publish).toHaveBeenCalledExactlyOnceWith(request.courseId, request.stepId, 1)
  })

  it('does not prepare a write when course-order admission ends', async () => {
    const subject = vi.fn<SaveDraftPorts['subject']>()
    const save = createSaveDraft(
      { within: () => Promise.resolve(undefined) },
      {
        subject,
        read: vi.fn(),
        put: vi.fn(),
        publish: vi.fn(),
        now: () => now,
        variants,
      },
    )
    await expect(save(request)).resolves.toStrictEqual({
      kind: 'storage-unavailable',
      reason: 'not-open',
    })
    const cancellation = new Error('Cancelled before admission')
    await expect(save(request, AbortSignal.abort(cancellation))).rejects.toBe(cancellation)
    expect(subject).not.toHaveBeenCalled()
  })

  it('does not announce a reset when the deciding draft has not acknowledged', async () => {
    const { subject, put, reset, publish } = admitted()
    const spec: ChoiceSpec = {
      form: {
        kind: 'single-choice',
        options: [
          { itemId: 'a', markdown: 'A' },
          { itemId: 'b', markdown: 'B' },
        ],
        shuffled: false,
        shownCount: null,
      },
      maxPoints: 1,
      grading: { kind: 'exact' },
      hasVariants: false,
      scoringText: 'One point',
      successText: 'Choose one',
      origin: { origin: 'created', source: null, changes: null, checkIsOwn: true, licence: null },
    }
    subject.mockResolvedValueOnce({
      ...current,
      proveForm: () => ({
        kind: 'choice',
        spec,
        correctIds: ['a'],
        prepareView: () => vi.fn(),
        checking: () => undefined,
      }),
    })
    put.mockResolvedValueOnce(false)
    await expect(
      reset({ courseId: request.courseId, stepId: request.stepId, stepVersion: 2, revision: 0 }),
    ).resolves.toStrictEqual({
      kind: 'storage-unavailable',
      reason: 'not-open',
    })
    expect(publish).not.toHaveBeenCalled()
  })
})
