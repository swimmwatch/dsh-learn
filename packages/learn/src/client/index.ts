/** Web client half of DSH Learn: one Better Sidebar panel. */
import type { ClientContext } from './host-types.ts'
import { dictionaries, LOCALE_NS } from './locale.ts'
import { createPanel } from './panel.tsx'

export const PANEL_ID = 'dsh-learn:panel'

export const inject = ['betterSidebar', 'locale']

/**
 * Register the DSH Learn dictionaries and panel.
 * @param ctx - Client plugin context.
 */
export function apply(ctx: ClientContext): void {
  ctx.effect(() => ctx.locale.register(LOCALE_NS, dictionaries))
  const t = ctx.locale.bind(LOCALE_NS)
  ctx.effect(() =>
    ctx.betterSidebar.registerTab({
      id: PANEL_ID,
      title: () => t('panelTitle'),
      description: () => t('panelDescription'),
      single: true,
      component: createPanel(ctx.locale, t),
    }),
  )
}
