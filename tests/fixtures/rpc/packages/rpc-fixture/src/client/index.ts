import type { apply as applyGateway } from '@deepseek-ai/dsh-api-gateway/client'

import contribution from '../../lib/typert.remote-client.js'

/**
 * Mount the generated methods for the life of this Client plugin.
 * @param ctx - Native Client context supplied by the Web loader.
 * @returns The native disposer for the mounted contribution.
 */
export async function apply(ctx: Parameters<typeof applyGateway>[0]): Promise<() => Promise<void>> {
  const unmount = await ctx.remote.$mount(contribution)
  ctx.inject(['remote', 'remote.rpc-fixture'], function observeFixture(scope) {
    if (scope.get('remote.rpc-fixture') === undefined) {
      throw new Error('RPC fixture namespace was not provided')
    }
  })
  return unmount
}
