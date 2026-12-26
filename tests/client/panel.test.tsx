import * as primitives from '@deepseek-ai/dsh-client-ui-primitives/client'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import type { ClientContext, ListReply } from '../../packages/learn/src/client/host-types.ts'
import { apply } from '../../packages/learn/src/client/index.ts'
import type {
  CourseListPage,
  ListCoursesRequest,
  WatchChangesRequest,
} from '../../packages/learn/src/host/types.ts'
import { accessibilityViolations } from './axe.ts'
import { loadBuiltClient } from './built-client.ts'
vi.mock('@deepseek-ai/dsh-client-ui-primitives/client', async (importActual) => {
  const { loadNativePrimitives } = await import('./native-primitives.ts')
  return loadNativePrimitives(importActual)
})

afterEach(cleanup)

type Dicts = Record<string, Record<string, string>>
type Remote = ClientContext['remote']

type ListResponse = ListReply | Promise<ListReply>

function standInRemote(reply: ListResponse | (() => ListResponse)) {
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
      return Promise.resolve(typeof reply === 'function' ? reply() : reply)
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

async function mountPlugin(
  applyClient: typeof apply,
  language: string,
  reply: ListResponse | (() => ListResponse) = { ok: true, value: normalPage },
) {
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
  const dispose = await applyClient(ctx)
  const tab = tabs.find(({ id }) => id === 'dsh-learn:panel')
  if (!tab) throw new Error('DSH Learn did not register its tab')
  function switchTo(next: string) {
    active = next
    for (const listener of listeners) listener()
  }
  return { ...standIn, tab, tabs, dictionaries, switchTo, dispose }
}

// Build, Client composition, window and panel change if this ordinary installed-format flow fails.
test('the built Client mounts one generated contribution and reads the visible tab after accept', async () => {
  const { id, plugin, requested } = loadBuiltClient(primitives)
  expect(id).toBe('dsh-learn')
  expect([...plugin.inject]).toEqual(['betterSidebar', 'locale', 'remote'])
  expect(requested).toEqual(
    new Set(['react', 'react/jsx-runtime', 'zod', '@deepseek-ai/dsh-client-ui-primitives/client']),
  )
  const mounted = await mountPlugin(plugin.apply, 'en')
  const Copy = mounted.tab.component
  expect(mounted.tabs).toHaveLength(1)
  expect(mounted.rawRequests).toEqual([{ after: null }])
  expect(mounted.requests).toEqual([])
  const chat = (sessionId: string) => ({ visible: true, scope: { sessionId } })
  const sidebar = (sessionId: string) => (
    <>
      <button type="button">Sidebar menu</button>
      <Copy {...chat(sessionId)} />
    </>
  )
  const { container, rerender, unmount } = render(sidebar('a'))
  const menu = screen.getByRole('button', { name: 'Sidebar menu' })
  menu.focus()
  const loading = screen.getByRole('status')
  expect(loading.textContent.trim()).toBe('Loading courses…')
  expect(loading.querySelector('[aria-hidden="true"]')?.childElementCount).toBe(3)
  expect(mounted.requests).toEqual([])
  await act(() => {
    mounted.open({ topic: 'opened', cursor: { epoch: 'one', sequence: 0 }, resumed: false })
    return Promise.resolve()
  })
  expect(mounted.calls).toEqual(['listCourses', 'watchChanges', 'accept', 'list'])
  expect(mounted.requests).toEqual([{ section: 'in-progress', offset: 0 }])
  expect(screen.getByText('Concurrency in Python')).toBeDefined()
  expect(screen.getByText('Materials: 0%')).toBeDefined()
  expect(screen.getByText('Points: 0 of 0')).toBeDefined()
  expect(document.activeElement).toBe(menu)
  rerender(sidebar('b'))
  expect(screen.getByText('Concurrency in Python')).toBeDefined()
  expect(document.activeElement).toBe(menu)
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

// Failure changes panel.tsx, use-course-list.ts or window.ts: only the visible owner shows loading.
test('one visible copy shows loading and another takes over without duplicating a read', async () => {
  const pending = Promise.withResolvers<ListReply>()
  const mounted = await mountPlugin(apply, 'en', pending.promise)
  const Copy = mounted.tab.component
  const pageHidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(false)
  const first = render(<Copy visible />)
  const second = render(<Copy visible />)
  const firstStatus = () => first.container.querySelector('[role=status]')
  const secondStatus = () => second.container.querySelector('[role=status]')
  function setHidden(hidden: boolean) {
    act(() => {
      pageHidden.mockReturnValue(hidden)
      document.dispatchEvent(new Event('visibilitychange'))
    })
  }
  try {
    expect(firstStatus()).not.toBeNull()
    expect(secondStatus()).toBeNull()
    await act(() => {
      mounted.open({ topic: 'opened', cursor: { epoch: 'one', sequence: 0 }, resumed: false })
      return Promise.resolve()
    })
    first.rerender(<Copy visible={false} />)
    expect(firstStatus()).toBeNull()
    expect(secondStatus()).not.toBeNull()
    first.rerender(<Copy visible />)
    setHidden(true)
    expect(screen.queryByRole('status')).toBeNull()
    setHidden(false)
    expect(secondStatus()).not.toBeNull()
    second.unmount()
    expect(firstStatus()).not.toBeNull()
    expect(mounted.requests).toEqual([{ section: 'in-progress', offset: 0 }])
    await act(() => {
      pending.resolve({ ok: true, value: normalPage })
      return Promise.resolve()
    })
    expect(screen.getByText('Concurrency in Python')).toBeDefined()
    expect(screen.queryByRole('status')).toBeNull()
  } finally {
    first.unmount()
    pageHidden.mockRestore()
    await mounted.dispose()
  }
})

// Failure changes library/window.ts or panel.tsx: Retry must issue the same list read.
test('Retry of a failed list reads the same request and never shows the Remote diagnostic', async () => {
  const error = { code: 'dsh-learn/storage-unavailable', message: 'Operator read failure' }
  const replies: ListReply[] = [
    { ok: false, error },
    { ok: true, value: normalPage },
  ]
  const mounted = await mountPlugin(apply, 'ru', () => {
    const reply = replies.shift()
    if (!reply) throw new Error('Unexpected list read')
    return reply
  })
  const Copy = mounted.tab.component
  const { unmount } = render(<Copy visible />)
  await act(() => {
    mounted.open({ topic: 'opened', cursor: { epoch: 'one', sequence: 0 }, resumed: false })
    return Promise.resolve()
  })
  expect(screen.getByRole('alert').textContent).toContain('Не удалось загрузить курсы.')
  expect(screen.queryByText(error.message)).toBeNull()
  expect(screen.queryByRole('list')).toBeNull()
  await act(() => {
    fireEvent.click(screen.getByRole('button', { name: 'Повторить загрузку' }))
    return Promise.resolve()
  })
  expect(mounted.requests).toEqual([
    { section: 'in-progress', offset: 0 },
    { section: 'in-progress', offset: 0 },
  ])
  expect(screen.getByText('Concurrency in Python')).toBeDefined()
  unmount()
  await mounted.dispose()
})

// Failure changes library/window.ts or list-state.tsx: a terminal watch cannot retry a list.
test('a terminal watch failure reports unavailability without a Retry control', async () => {
  const mounted = await mountPlugin(apply, 'ru')
  const Copy = mounted.tab.component
  const { unmount } = render(<Copy visible />)
  await act(() => {
    mounted.open({ topic: 'not-an-opening', cursor: { epoch: 'one', sequence: 0 } })
    return Promise.resolve()
  })
  expect(screen.getByRole('alert').textContent).toContain('Не удалось загрузить курсы.')
  expect(screen.queryByRole('button')).toBeNull()
  expect(screen.queryByRole('status')).toBeNull()
  expect(mounted.requests).toEqual([])
  unmount()
  await mounted.dispose()
})

// Failure changes library/window.ts or panel.tsx: the probe supplies summaries, not matching rows.
test('an empty section shows the unreadable summary found by the unfiltered probe', async () => {
  const replies: ListReply[] = [
    { ok: true, value: { ...normalPage, items: [], total: 0 } },
    {
      ok: true,
      value: {
        ...normalPage,
        limit: 1,
        unreadable: [{ courseId: 'damaged', title: 'Geometry', problem: 'damaged' }],
      },
    },
  ]
  const mounted = await mountPlugin(apply, 'ru', () => {
    const reply = replies.shift()
    if (!reply) throw new Error('Unexpected list read')
    return reply
  })
  const Copy = mounted.tab.component
  const { unmount } = render(<Copy visible />)
  await act(() => {
    mounted.open({ topic: 'opened', cursor: { epoch: 'one', sequence: 0 }, resumed: false })
    return Promise.resolve()
  })
  expect(mounted.requests).toEqual([{ section: 'in-progress', offset: 0 }, { limit: 1 }])
  expect(screen.getByText('Geometry')).toBeDefined()
  expect(screen.getByText('Курс не читается')).toBeDefined()
  expect(screen.queryByText('Concurrency in Python')).toBeNull()
  expect(screen.queryByText('Курсов пока нет')).toBeNull()
  unmount()
  await mounted.dispose()
})

test('a rejected list call renders a distinct localized fatal message without diagnostics', async () => {
  const pending = Promise.withResolvers<ListReply>()
  const mounted = await mountPlugin(apply, 'ru', pending.promise)
  const Copy = mounted.tab.component
  const { unmount } = render(<Copy visible />)
  await act(() => {
    mounted.open({ topic: 'opened', cursor: { epoch: 'one', sequence: 0 }, resumed: false })
    return Promise.resolve()
  })
  await act(() => {
    pending.reject(new Error('Missing Client Context adapter'))
    return Promise.resolve()
  })
  expect(screen.getByRole('alert').textContent).toBe('Не удалось запустить библиотеку.')
  expect(screen.queryByRole('list')).toBeNull()
  unmount()
  await mounted.dispose()
})

test('the accessibility check reports a violation', async () => {
  const { container } = render(<img src="panel.png" />)
  expect(await accessibilityViolations(container)).toEqual(['image-alt'])
})
