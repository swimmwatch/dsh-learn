import type { StoreAssembly } from '../../storage/private-store.ts'

export type ReadingOpeningFields = {
  generation: StoreAssembly['generation']
  logger: Pick<StoreAssembly['logger'], 'info' | 'warn'>
}
