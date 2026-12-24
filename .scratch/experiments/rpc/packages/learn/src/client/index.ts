/** Web client half of DSH Learn: one Better Sidebar panel. */
import type {} from '@deepseek-ai/dsh-api-gateway/client'
import type { Context } from '@deepseek-ai/cordis'
import remoteContribution from 'dsh-learn/remote'
import type { ClientContext } from './host-types.ts'
import { dictionaries, LOCALE_NS } from './locale.ts'
import { createPanel } from './panel.tsx'

export const PANEL_ID = 'dsh-learn:panel'

export const inject = ['betterSidebar', 'locale', 'remote']

/**
 * Register the DSH Learn dictionaries and panel.
 * @param ctx - Client plugin context.
 */
export async function apply(ctx: Context & ClientContext): Promise<() => Promise<void>> {
  const unmount = await ctx.remote.$mount(remoteContribution)
  ctx.effect(() => ctx.locale.register(LOCALE_NS, dictionaries))
  const t = ctx.locale.bind(LOCALE_NS)
  ctx.inject(['remote', 'remote.learn-spike'], (scope) => {
    const remote = scope.remote['learn-spike']
    scope.effect(() => ctx.betterSidebar.registerTab({
      id: PANEL_ID,
      title: () => t('panelTitle'),
      description: () => t('panelDescription'),
      single: true,
      component: createPanel(ctx.locale, t, async () => {
        const saved = await remote.record({ key: 'panel', value: 'sample' })
        const missing = await remote.record({ key: 'absent' })
        if (missing.ok || missing.error.code !== 'learn-spike/not-found') {
          throw new Error('Expected typed missing-record error')
        }
        const details: { key: string } = missing.error.details
        const events: number[] = []
        for await (const event of remote.events({ after: 0 })) {
          events.push(event.sequence)
          if (events.length === 2) break
        }
        for await (const event of remote.events({ after: events[1]! })) events.push(event.sequence)
        return { saved, error: { code: missing.error.code, details }, events }
      }),
    }))
  })
  return unmount
}
