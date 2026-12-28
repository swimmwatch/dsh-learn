import assert from 'node:assert/strict'

import * as primitives from '@deepseek-ai/dsh-client-ui-primitives/client'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import type { ListReply } from '../../packages/learn/src/client/host-types.ts'
import { apply } from '../../packages/learn/src/client/index.ts'
import { accessibilityViolations } from './axe.ts'
import { loadBuiltClient } from './built-client.ts'
import { mountPlugin, noRecentItems, normalPage } from './mounted-panel.ts'

vi.mock('@deepseek-ai/dsh-client-ui-primitives/client', async (importActual) => {
  const { loadNativePrimitives } = await import('./native-primitives.ts')
  return loadNativePrimitives(importActual)
})

afterEach(cleanup)

// Build, Client composition, window and panel change if this ordinary installed-format flow fails.
test('the built Client mounts one generated contribution and reads the visible tab after accept', async () => {
  const { id, plugin, requested } = loadBuiltClient(primitives)
  expect(id).toBe('dsh-learn')
  expect([...plugin.inject]).toEqual(['betterSidebar', 'locale', 'remote'])
  expect(requested).toEqual(
    new Set(['react', 'react/jsx-runtime', 'zod', '@deepseek-ai/dsh-client-ui-primitives/client']),
  )
  const mounted = await mountPlugin(plugin.apply, { language: 'en' })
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
  expect(screen.queryByRole('status')).toBeNull()
  expect(mounted.requests).toEqual([])
  await act(() => {
    mounted.open({ topic: 'opened', cursor: { epoch: 'one', sequence: 0 }, resumed: false })
    return Promise.resolve()
  })
  expect(mounted.calls).toEqual(['accept', 'list', 'list'])
  expect(mounted.requests).toEqual([
    { section: 'in-progress', offset: 0 },
    { section: 'in-progress', hasActivity: true, sort: '-lastActivityAt', limit: 2 },
  ])
  expect(screen.getByText('Concurrency in Python')).toBeDefined()
  expect(screen.queryByRole('status')).toBeNull()
  expect(screen.getByText('Materials: 0%')).toBeDefined()
  expect(screen.getByText('Points: 0 of 0')).toBeDefined()
  expect(document.activeElement).toBe(menu)
  rerender(sidebar('b'))
  expect(screen.getByText('Concurrency in Python')).toBeDefined()
  expect(document.activeElement).toBe(menu)
  expect(mounted.requests).toHaveLength(2)
  expect(await accessibilityViolations(container)).toEqual([])
  act(() => {
    mounted.switchTo('ru')
  })
  expect(screen.getByRole('heading', { name: 'Моё обучение' })).toBeDefined()
  expect(container.querySelector('section')?.getAttribute('style')).toContain('--dsw-alias-')
  unmount()
  await mounted.dispose()
  expect(mounted.calls.slice(-2)).toEqual(['stop', 'unmount'])
  expect(mounted.tabs).toHaveLength(0)
  expect(mounted.dictionaries.size).toBe(0)
})

// Failure changes client/index.ts or its locale copy: Learn owns the descriptor, not the sidebar.
test('the built Client registers the approved decorative open book with localized tab labels', async () => {
  const { plugin } = loadBuiltClient(primitives)
  const mounted = await mountPlugin(plugin.apply, { language: 'en' })
  try {
    const { tab } = mounted
    expect(mounted.tabs).toHaveLength(1)
    expect(tab.id).toBe('dsh-learn:panel')
    expect(tab.single).toBe(true)
    expect(tab.title()).toBe('DSH Learn')
    expect(tab.description()).toBe('Course library and lessons')
    mounted.switchTo('ru')
    expect(tab.title()).toBe('DSH Learn')
    expect(tab.description()).toBe('Библиотека курсов и уроки')

    expect(tab.icon).toBeTypeOf('function')
    const { container } = render(tab.icon?.(23))
    const glyph = container.querySelector('svg')
    assert.ok(glyph, 'Learn renders an SVG tab glyph')
    expect(glyph.getAttribute('width')).toBe('23')
    expect(glyph.getAttribute('height')).toBe('23')
    expect(glyph.getAttribute('aria-hidden')).toBe('true')
    expect(glyph.hasAttribute('tabindex')).toBe(false)
    expect(glyph.getAttribute('viewBox')).toBe('0 0 16 16')
    expect(glyph.getAttribute('fill')).toBe('none')
    expect(glyph.getAttribute('stroke')).toBe('currentColor')
    expect(glyph.getAttribute('stroke-width')).toBe('1.35')
    expect(glyph.getAttribute('stroke-linecap')).toBe('round')
    expect(glyph.getAttribute('stroke-linejoin')).toBe('round')
    expect(glyph.children).toHaveLength(1)
    expect(glyph.querySelector('path')?.getAttribute('d')).toBe(
      'M8 4.65C6.45 3.32 4.44 3.08 2.45 3.7v8.25c2.03-.57 4.02-.25 5.55 1.08 1.53-1.33 3.52-1.65 5.55-1.08V3.7c-1.99-.62-4-.38-5.55.95v8.38',
    )
  } finally {
    await mounted.dispose()
  }
})

// Failure changes panel.tsx, use-course-list.ts or window.ts: only the visible owner shows loading.
test('one visible copy shows loading and another takes over without duplicating a read', async () => {
  const pending = Promise.withResolvers<ListReply>()
  const mounted = await mountPlugin(apply, {
    language: 'en',
    list: (request) => (request.hasActivity ? noRecentItems : pending.promise),
  })
  const Copy = mounted.tab.component
  const pageHidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(false)
  const first = render(<Copy visible />)
  const second = render(<Copy visible />)
  const firstStatus = () => first.container.querySelector('[role=status]')
  const secondStatus = () => second.container.querySelector('[role=status]')
  const firstWait = () => within(first.container).queryByText('Loading courses…')
  const secondWait = () => within(second.container).queryByText('Loading courses…')
  function setHidden(hidden: boolean) {
    act(() => {
      pageHidden.mockReturnValue(hidden)
      document.dispatchEvent(new Event('visibilitychange'))
    })
  }
  try {
    expect(firstStatus()).toBeNull()
    expect(secondStatus()).toBeNull()
    vi.useFakeTimers()
    await act(() => {
      mounted.open({ topic: 'opened', cursor: { epoch: 'one', sequence: 0 }, resumed: false })
      return Promise.resolve()
    })
    const channel = firstStatus()
    expect(channel?.textContent).toBe('')
    await act(() => vi.advanceTimersByTimeAsync(180))
    expect(firstStatus()).toBe(channel)
    expect(channel?.textContent).toBe('Loading courses…')
    expect(secondStatus()?.textContent).toBe('')
    first.rerender(<Copy visible={false} />)
    expect(channel?.textContent).toBe('')
    expect(firstWait()).toBeNull()
    expect(secondWait()).not.toBeNull()
    first.rerender(<Copy visible />)
    setHidden(true)
    expect(secondWait()).toBeNull()
    setHidden(false)
    expect(secondWait()).not.toBeNull()
    expect(secondStatus()?.textContent).toBe('')
    second.unmount()
    expect(firstWait()).not.toBeNull()
    expect(firstStatus()?.textContent).toBe('')
    expect(mounted.requests).toEqual([{ section: 'in-progress', offset: 0 }])
    await act(() => {
      pending.resolve({ ok: true, value: normalPage })
      return Promise.resolve()
    })
    expect(screen.getByText('Concurrency in Python')).toBeDefined()
    expect(screen.queryByRole('status')).toBeNull()
  } finally {
    vi.useRealTimers()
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
  const mounted = await mountPlugin(apply, {
    language: 'ru',
    list: (request) => {
      if (request.hasActivity) return noRecentItems
      const reply = replies.shift()
      if (!reply) throw new Error('Unexpected list read')
      return reply
    },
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
    { section: 'in-progress', hasActivity: true, sort: '-lastActivityAt', limit: 2 },
  ])
  expect(screen.getByText('Concurrency in Python')).toBeDefined()
  unmount()
  await mounted.dispose()
})

// Failure changes library/window.ts or list-state.tsx: a terminal watch cannot retry a list.
test('a terminal watch failure reports unavailability without a Retry control', async () => {
  const mounted = await mountPlugin(apply, { language: 'ru' })
  const Copy = mounted.tab.component
  const { unmount } = render(<Copy visible />)
  await act(() => {
    mounted.open({ topic: 'not-an-opening', cursor: { epoch: 'one', sequence: 0 } })
    return Promise.resolve()
  })
  expect(screen.getByRole('alert').textContent).toContain('Не удалось загрузить курсы.')
  expect(screen.queryByRole('button', { name: 'Повторить загрузку' })).toBeNull()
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
  const mounted = await mountPlugin(apply, {
    language: 'ru',
    list: (request) => {
      if (request.hasActivity) return noRecentItems
      const reply = replies.shift()
      if (!reply) throw new Error('Unexpected list read')
      return reply
    },
  })
  const Copy = mounted.tab.component
  const { unmount } = render(<Copy visible />)
  await act(() => {
    mounted.open({ topic: 'opened', cursor: { epoch: 'one', sequence: 0 }, resumed: false })
    return Promise.resolve()
  })
  expect(mounted.requests).toEqual([
    { section: 'in-progress', offset: 0 },
    { limit: 1 },
    { section: 'in-progress', hasActivity: true, sort: '-lastActivityAt', limit: 2 },
  ])
  expect(screen.getByText('Geometry')).toBeDefined()
  expect(screen.getByText('Курс не читается')).toBeDefined()
  expect(screen.queryByText('Concurrency in Python')).toBeNull()
  expect(screen.queryByText('Курсов пока нет')).toBeNull()
  unmount()
  await mounted.dispose()
})

test('a rejected list call renders a distinct localized fatal message without diagnostics', async () => {
  const pending = Promise.withResolvers<ListReply>()
  const mounted = await mountPlugin(apply, { language: 'ru', list: pending.promise })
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
