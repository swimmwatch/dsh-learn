import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'

import { test } from 'vitest'

type Dict = Record<string, string>
interface Element {
  type: unknown
  props: { children?: unknown; style?: Record<string, string> }
}
interface Tab {
  id: string
  title: () => string
  description: () => string
  single: boolean
  component: (props: object) => Element
}
interface ClientPlugin {
  inject: string[]
  apply: (ctx: object) => void
}

const bundle = readFileSync(new URL('../../packages/learn/lib/client.js', import.meta.url), 'utf8')

// Run the built bundle the way the Web module loader does and return the registration.
function loadBundle(): { id: string; factory: (require: (id: string) => unknown) => ClientPlugin } {
  let registration: unknown
  runInNewContext(bundle, {
    window: { __ModuleLoader__: { load: (r: unknown) => (registration = r) } },
  })
  assert.ok(registration, 'the bundle registers a factory')
  return registration as ReturnType<typeof loadBundle>
}

const element = (type: unknown, props: Element['props']): Element => ({ type, props })
const fakeModules: Record<string, unknown> = {
  react: { useSyncExternalStore: (_subscribe: unknown, snapshot: () => unknown) => snapshot() },
  'react/jsx-runtime': { jsx: element, jsxs: element, Fragment: 'fragment' },
}

// A Client context with the locale and Better Sidebar services the plugin injects.
function fakeContext(active: string) {
  const dictionaries = new Map<string, Record<string, Dict>>()
  const tabs = new Map<string, Tab>()
  const disposers: (() => void)[] = []
  const ctx = {
    effect: (create: () => () => void) => disposers.push(create()),
    locale: {
      register: (ns: string, dicts: Record<string, Dict>) => {
        dictionaries.set(ns, dicts)
        return () => dictionaries.delete(ns)
      },
      bind: (ns: string) => (key: string) => {
        const dicts = dictionaries.get(ns)
        return dicts?.[active]?.[key] ?? dicts?.en?.[key] ?? key
      },
      getSnapshot: () => ({ active }),
      subscribe: () => () => undefined,
    },
    betterSidebar: {
      registerTab: (tab: Tab) => {
        tabs.set(tab.id, tab)
        return () => tabs.delete(tab.id)
      },
    },
  }
  return {
    ctx,
    tabs,
    dictionaries,
    dispose: () => {
      for (const dispose of disposers) dispose()
    },
  }
}

// Collect rendered text and inline style values from an element tree.
function walk(node: unknown, texts: string[] = [], styles: string[] = []): [string[], string[]] {
  if (typeof node === 'string') texts.push(node)
  else if (Array.isArray(node)) node.forEach((child) => walk(child, texts, styles))
  else if (node && typeof node === 'object' && 'props' in node) {
    const { children, style } = (node as Element).props
    styles.push(...Object.values(style ?? {}))
    walk(children, texts, styles)
  }
  return [texts, styles]
}

test('the bundle registers the dsh-learn client factory and requires only shared modules', () => {
  const { id, factory } = loadBundle()
  assert.equal(id, 'dsh-learn')
  const requested: string[] = []
  const plugin = factory((name) => {
    requested.push(name)
    assert.ok(name in fakeModules, `unexpected module request ${name}`)
    return fakeModules[name]
  })
  assert.deepEqual([...plugin.inject], ['betterSidebar', 'locale'])
  assert.ok(requested.every((name) => name === 'react' || name === 'react/jsx-runtime'))
})

test('apply registers one Better Sidebar panel with localized copy and theme tokens', () => {
  for (const [locale, title, body] of [
    ['en', 'DSH Learn', 'DSH Learn is installed. Courses will appear here.'],
    ['ru', 'DSH Learn', 'DSH Learn установлен. Здесь появятся курсы.'],
  ] as const) {
    const plugin = loadBundle().factory((name) => fakeModules[name])
    const { ctx, tabs } = fakeContext(locale)
    plugin.apply(ctx)
    const tab = tabs.get('dsh-learn:panel')
    assert.ok(tab, 'the panel tab is registered')
    assert.equal(tab.single, true)
    assert.equal(tab.title(), title)
    assert.ok(tab.description().length > 0)
    const [texts, styles] = walk(tab.component({}))
    assert.ok(texts.includes(body), `${locale} body text`)
    assert.ok(styles.length > 0 && styles.every((value) => !/#[0-9a-f]{3}|rgb/i.test(value)))
    assert.ok(styles.some((value) => value.includes('var(--dsw-alias-')))
  }
})

test('disposing the plugin removes the panel and its dictionaries', () => {
  const plugin = loadBundle().factory((name) => fakeModules[name])
  const { ctx, tabs, dictionaries, dispose } = fakeContext('en')
  plugin.apply(ctx)
  dispose()
  assert.equal(tabs.size, 0)
  assert.equal(dictionaries.size, 0)
})

test('the Host half exports a plugin entry', async () => {
  const url = new URL('../../packages/learn/lib/index.js', import.meta.url).href
  const host = (await import(url)) as { name: string; apply: unknown }
  assert.equal(host.name, 'dsh-learn')
  assert.equal(typeof host.apply, 'function')
})
