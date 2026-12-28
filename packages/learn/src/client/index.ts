/** Web client half of DSH Learn: one Better Sidebar panel. */
import contribution from 'dsh-learn/remote'
import { createElement } from 'react'

import type { ClientContext } from './host-types.ts'
import { LibraryWindow } from './library/window.ts'
import { dictionaries, LOCALE_NS } from './locale.ts'
import { createPanel } from './panel.tsx'
import { startWatchChanges } from './watch-changes.ts'

export const PANEL_ID = 'dsh-learn:panel'

const REMOTE_NAMESPACE = 'remote.dsh-learn'

export const inject = ['betterSidebar', 'locale', 'remote']

/**
 * Keep the approved open-book outline in the host's color, without adding an accessible name.
 * @param size - Dimension requested by the host for either tab location.
 * @returns The decorative tab glyph.
 */
function renderTabIcon(size: number) {
  return createElement(
    'svg',
    {
      xmlns: 'http://www.w3.org/2000/svg',
      viewBox: '0 0 16 16',
      width: size,
      height: size,
      fill: 'none',
      stroke: 'currentColor',
      strokeWidth: 1.35,
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
      'aria-hidden': true,
    },
    createElement('path', {
      d: 'M8 4.65C6.45 3.32 4.44 3.08 2.45 3.7v8.25c2.03-.57 4.02-.25 5.55 1.08 1.53-1.33 3.52-1.65 5.55-1.08V3.7c-1.99-.62-4-.38-5.55.95v8.38',
    }),
  )
}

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
    const library = new LibraryWindow(remote, document)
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
        icon: renderTabIcon,
        single: true,
        component: createPanel(scope.locale, t, library, remote.getSource),
      }),
    )
  })
  return async () => {
    await tab.dispose()
    await unmount()
  }
}
