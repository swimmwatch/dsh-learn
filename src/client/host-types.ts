/**
 * Narrow views of the Client services DSH Learn injects. Shapes follow the public
 * contracts of DSH 0.3.0-rc.4 (`dsh-client-locale`) and dsh-better-sidebar 0.36.0
 * (`TabDescriptor`); only the members this plugin uses are declared.
 */
import type { ReactNode } from 'react'

export type Translate = (key: string) => string

export interface LocaleService {
  register: (ns: string, dicts: Record<string, Record<string, string>>) => () => void
  bind: (ns: string) => Translate
  getSnapshot: () => unknown
  subscribe: (listener: () => void) => () => void
}

export interface TabDescriptor {
  id: string
  title: () => string
  description: () => string
  single: boolean
  component: () => ReactNode
}

export interface BetterSidebarService {
  registerTab: (descriptor: TabDescriptor) => () => void
}

export interface ClientContext {
  effect: (create: () => () => void) => void
  locale: LocaleService
  betterSidebar: BetterSidebarService
}
