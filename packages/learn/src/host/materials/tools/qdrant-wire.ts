import { isDeepStrictEqual } from 'node:util'

import { z } from 'zod'

import type { IndexAddress } from '../model/vector-store.ts'

export const match = (key: string, value: string | number) => ({ key, match: { value } })

export const qdrantError = z.object({
  result: z.undefined().optional(),
  status: z.strictObject({ error: z.string() }),
  time: z.number().nonnegative(),
})

const collectionPrefix = 'dsh_learn__'
export const collectionPath = '/collections/'
export const collection = ({ courseId, baseNumber }: IndexAddress) =>
  `${collectionPrefix}${courseId}__${String(baseNumber)}`
export const pathFor = (address: IndexAddress) => `${collectionPath}${collection(address)}`

/**
 * @param path The literal native request path to round-trip as one numbered index.
 * @returns The exact slot when the address round-trips without aliases.
 */
export function indexPath(path: string) {
  if (!path.startsWith(`${collectionPath}${collectionPrefix}`)) return
  const [courseId, ordinal] = path
    .slice(collectionPath.length + collectionPrefix.length)
    .split('__')
  const baseNumber = Number(ordinal)
  if (!courseId || !Number.isSafeInteger(baseNumber) || baseNumber < 1) return
  const address = { courseId, baseNumber }
  if (pathFor(address) === path) return address
}

export const disableQuantization = { quantization_config: 'Disabled' } as const
export const matchesDisableQuantization = (path: string, body: unknown) =>
  isDeepStrictEqual(body, disableQuantization) && indexPath(path) !== undefined
