import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import type { ClientContext, ListReply } from '../../packages/learn/src/client/host-types.ts'
import { apply, PANEL_ID } from '../../packages/learn/src/client/index.ts'
import type {
  CourseListPage,
  ListCoursesRequest,
  WatchChangesRequest,
} from '../../packages/learn/src/host/types.ts'
import { accessibilityViolations } from './axe.ts'
vi.mock('@deepseek-ai/dsh-client-ui-primitives/client', async (importActual) => {
  const { loadNativePrimitives } = await import('./native-primitives.ts')
  return loadNativePrimitives(importActual)
})

afterEach(cleanup)

type Dicts = Record<string, Record<string, string>>
type Remote = ClientContext['remote']

function standInRemote(reply: ListReply) {
  const calls: string[] = []
  const requests: ListCoursesRequest[] = []
  const rawRequests: WatchChangesRequest[] = []
  const event = Promise.withResolvers<unknown>()
  const end = Promise.withResolvers<undefined>()
  const remote: Remote = {
    $mount: (contribution) => {
      calls.push(...contribution.descriptors.map(({ method }) => method))
      return Promise.resolve(() => {
        calls.push('unmount')
      })
    },
    $stream: (options) => ({
      async *[Symbol.asyncIterator]() {
        const signal = new AbortController().signal
        for await (const value of options.open(signal)) {
          yield {
            generation: 1,
            signal,
            value,
            accept: () => {
              calls.push('accept')
            },
          }
        }
      },
      dispose: () => {
        calls.push('stop')
        end.resolve(undefined)
        return Promise.resolve()
      },
      restart: () => undefined,
    }),
  }
  const methods = {
    listCourses: (request: ListCoursesRequest) => {
      calls.push('list')
      requests.push(request)
      return Promise.resolve(reply)
    },
    async *watchChanges(request: WatchChangesRequest) {
      rawRequests.push(request)
      yield await event.promise
      await end.promise
    },
  }
  return { remote, calls, requests, rawRequests, methods, open: event.resolve }
}

const normalPage: CourseListPage = {
  items: [
    {
      courseId: 'course-a',
      title: 'Concurrency in Python',
      shortDescription: null,
      icon: null,
      section: 'in-progress',
      metrics: {
        score: 0,
        maxScore: 0,
        preparedMaxScore: 0,
        passThreshold: 0,
        progressPercent: 0,
        passed: false,
        thresholdReachable: true,
      },
      counts: { modules: 1, preparedModules: 0, preparedLessons: 0, preparedSteps: 0 },
      canContinue: false,
      awaitingDiagnostic: false,
      currentLesson: null,
      lastActivityAt: null,
      createdAt: '2026-01-01',
    },
  ],
  total: 1,
  offset: 0,
  limit: 5,
  hasMore: false,
  unreadable: [],
}

async function mountPlugin(language: string, reply: ListReply = { ok: true, value: normalPage }) {
  const standIn = standInRemote(reply)
  const dictionaries = new Map<string, Dicts>()
  const listeners = new Set<() => void>()
  const tabs: Parameters<ClientContext['betterSidebar']['registerTab']>[0][] = []
  const disposers: (() => void | Promise<void>)[] = []
  const effects = {
    effect: (create: () => () => void | Promise<void>) => {
      disposers.unshift(create())
    },
  }
  let active = language
  const ctx: ClientContext = {
    ...effects,
    remote: standIn.remote,
    locale: {
      register: (ns, dicts) => {
        dictionaries.set(ns, dicts)
        return () => {
          dictionaries.delete(ns)
        }
      },
      bind: (ns) => (key) =>
        dictionaries.get(ns)?.[active]?.[key] ?? dictionaries.get(ns)?.en?.[key] ?? key,
      getSnapshot: () => active,
      subscribe: (listener) => {
        listeners.add(listener)
        return () => {
          listeners.delete(listener)
        }
      },
    },
    betterSidebar: {
      registerTab: (tab) => {
        expect(standIn.calls).toEqual(['listCourses', 'watchChanges'])
        tabs.push(tab)
        return () => {
          tabs.pop()
        }
      },
    },
    inject: (deps, bind) => {
      expect(deps).toContain('remote.dsh-learn')
      bind({ ...ctx, get: () => standIn.methods })
      return {
        dispose: async () => {
          for (const dispose of disposers.splice(0)) await dispose()
        },
      }
    },
  }
  const dispose = await apply(ctx)
  const tab = tabs.find(({ id }) => id === PANEL_ID)
  if (!tab) throw new Error('DSH Learn did not register its tab')
  function switchTo(next: string) {
    active = next
    for (const listener of listeners) listener()
  }
  return { ...standIn, tab, tabs, dictionaries, switchTo, dispose }
}

// Client index, watch-changes, library window and panel change if this ordinary flow fails.
test('Client mounts one generated contribution and only reads the opened visible tab after accept', async () => {
  const mounted = await mountPlugin('en')
  const Copy = mounted.tab.component
  expect(mounted.tabs).toHaveLength(1)
  expect(mounted.rawRequests).toEqual([{ after: null }])
  expect(mounted.requests).toEqual([])
  const chat = (sessionId: string) => ({ visible: true, scope: { sessionId } })
  const { container, rerender, unmount } = render(<Copy {...chat('a')} />)
  const loading = screen.getByRole('status')
  expect(loading.textContent.trim()).toBe('Loading courses…')
  expect(loading.querySelector('[data-state=ongoing]')).not.toBeNull()
  expect(mounted.requests).toEqual([])
  await act(() => {
    mounted.open({ topic: 'opened', cursor: { epoch: 'one', sequence: 0 }, resumed: false })
    return Promise.resolve()
  })
  expect(mounted.calls).toEqual(['listCourses', 'watchChanges', 'accept', 'list'])
  expect(mounted.requests).toEqual([{ section: 'in-progress', offset: 0 }])
  expect(screen.getByText('Concurrency in Python')).toBeDefined()
  rerender(<Copy {...chat('b')} />)
  expect(screen.getByText('Concurrency in Python')).toBeDefined()
  expect(mounted.requests).toHaveLength(1)
  expect(await accessibilityViolations(container)).toEqual([])
  act(() => {
    mounted.switchTo('ru')
  })
  expect(screen.getByRole('heading', { name: 'Курсы' })).toBeDefined()
  expect(container.querySelector('section')?.getAttribute('style')).toContain('--dsw-alias-')
  unmount()
  await mounted.dispose()
  expect(mounted.calls.slice(-2)).toEqual(['stop', 'unmount'])
  expect(mounted.tabs).toHaveLength(0)
  expect(mounted.dictionaries.size).toBe(0)
})

// Failure changes library/api.ts or panel.tsx: the visible result must not carry operator diagnostics.
test('a failed list renders only the localized outcome, never the Remote diagnostic', async () => {
  const error = { code: 'dsh-learn/storage-unavailable', message: 'Operator read failure' }
  const mounted = await mountPlugin('ru', { ok: false, error })
  const Copy = mounted.tab.component
  const { unmount } = render(<Copy visible />)
  await act(() => {
    mounted.open({ topic: 'opened', cursor: { epoch: 'one', sequence: 0 }, resumed: false })
    return Promise.resolve()
  })
  expect(screen.getByRole('alert').textContent).toBe('Не удалось загрузить курсы.')
  expect(screen.queryByText(error.message)).toBeNull()
  expect(screen.queryByRole('list')).toBeNull()
  unmount()
  await mounted.dispose()
})

test('the accessibility check reports a violation', async () => {
  const { container } = render(<img src="panel.png" />)
  expect(await accessibilityViolations(container)).toEqual(['image-alt'])
})
