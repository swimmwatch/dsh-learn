import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { apply, PANEL_ID } from '../../packages/learn/src/client/index.ts'
import { accessibilityViolations } from './axe.ts'

afterEach(cleanup)

type Dicts = Record<string, Record<string, string>>

// A Client context with a switchable locale and the Better Sidebar registry the plugin injects.
function mountPlugin(language: string) {
  const dictionaries = new Map<string, Dicts>()
  const listeners = new Set<() => void>()
  const tabs = new Map<string, { title: () => string; component: () => React.ReactNode }>()
  let active = language
  apply({
    effect: (create) => {
      create()
    },
    locale: {
      register: (ns, dicts) => {
        dictionaries.set(ns, dicts)
        return () => dictionaries.delete(ns)
      },
      bind: (ns) => (key) => dictionaries.get(ns)?.[active]?.[key] ?? key,
      getSnapshot: () => active,
      subscribe: (listener) => {
        listeners.add(listener)
        return () => listeners.delete(listener)
      },
    },
    betterSidebar: {
      registerTab: (tab) => {
        tabs.set(tab.id, tab)
        return () => tabs.delete(tab.id)
      },
    },
  })
  const switchTo = (next: string): void => {
    active = next
    for (const listener of listeners) listener()
  }
  return { tabs, switchTo }
}

// Render the registered tab the way Better Sidebar does: as a component.
function Panel({ tabs }: { tabs: Map<string, { component: () => React.ReactNode }> }) {
  const Component = tabs.get(PANEL_ID)?.component
  if (Component === undefined) throw new Error('the panel tab is not registered')
  return <Component />
}

test('the panel shows its heading and placeholder in the active language', () => {
  const { tabs, switchTo } = mountPlugin('en')
  render(<Panel tabs={tabs} />)
  expect(screen.getByRole('heading', { level: 2, name: 'DSH Learn' })).toBeDefined()
  expect(screen.getByText('DSH Learn is installed. Courses will appear here.')).toBeDefined()
  act(() => {
    switchTo('ru')
  })
  expect(screen.getByText('DSH Learn установлен. Здесь появятся курсы.')).toBeDefined()
})

test('the panel has no automatically detectable accessibility violations', async () => {
  const { tabs } = mountPlugin('en')
  const { container } = render(<Panel tabs={tabs} />)
  expect(await accessibilityViolations(container)).toEqual([])
})

test('the accessibility check reports a violation', async () => {
  const { container } = render(<img src="panel.png" />)
  expect(await accessibilityViolations(container)).toEqual(['image-alt'])
})
