import { z } from 'zod'

export const match = (key: string, value: string | number) => ({ key, match: { value } })

export const qdrantError = z.object({
  result: z.undefined().optional(),
  status: z.strictObject({ error: z.string() }),
  time: z.number().nonnegative(),
})
