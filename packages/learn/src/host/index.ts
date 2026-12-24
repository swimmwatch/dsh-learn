import {
  type TypertHostContextResolver,
  TypertRemoteService,
} from '@deepseek-ai/dsh-typert-protocol'

type Context = NonNullable<Awaited<ReturnType<TypertHostContextResolver>>>

/** Host half of DSH Learn. The Web client half owns the panel. */
export const name = 'dsh-learn'

class DshLearnService extends TypertRemoteService {
  constructor(ctx: Context) {
    super(ctx, 'dshLearn', { namespace: name })
  }
}

/**
 * Start the Host service without requiring storage or exposing Remote methods.
 * @param ctx - owning Host context.
 */
export function apply(ctx: Context): void {
  ctx.plugin(DshLearnService)
}
