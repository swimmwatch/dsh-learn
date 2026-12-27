/** Web client half of DSH Learn: one Better Sidebar panel. */
import contribution from 'dsh-learn/remote'

import type { ClientContext } from './host-types.ts'
import { LibraryWindow } from './library/window.ts'
import { dictionaries, LOCALE_NS } from './locale.ts'
import { createPanel } from './panel.tsx'
import { startWatchChanges } from './watch-changes.ts'

export const PANEL_ID = 'dsh-learn:panel'

const REMOTE_NAMESPACE = 'remote.dsh-learn'

export const inject = ['betterSidebar', 'locale', 'remote']

/**
 * Mount the packaged Remote contribution and register the user-opened tab.
 * @param ctx - Client plugin context.
 * @returns cleanup for the scoped tab and generated contribution.
 */
export async function apply(ctx: ClientContext): Promise<() => Promise<void>> {
  ctx.effect(() => ctx.locale.register(LOCALE_NS, dictionaries))
  const t = ctx.locale.bind(LOCALE_NS)
  const unmount = await ctx.remote.$mount(contribution)
  const tab = ctx.inject([...inject, REMOTE_NAMESPACE], function registerLibrary(scope) {
    const remote = scope.get(REMOTE_NAMESPACE)
    const library = new LibraryWindow(remote.listCourses, document, remote.getProgram)
    const stop = startWatchChanges(scope.remote, remote, library.onChange)
    scope.effect(() => async () => {
      library.dispose()
      await stop()
    })
    scope.effect(() =>
      scope.betterSidebar.registerTab({
        id: PANEL_ID,
        title: () => t('panelTitle'),
        description: () => t('panelDescription'),
        single: true,
        component: createPanel(scope.locale, t, library),
      }),
    )
  })
  return async () => {
    await tab.dispose()
    await unmount()
  }
}
