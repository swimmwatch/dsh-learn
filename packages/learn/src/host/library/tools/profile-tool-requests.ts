import { z } from 'zod'

import { PRACTICE_CHOICES } from '../../../shared/practice-choice.ts'

export const profileRead = z.strictObject({ view: z.literal('practice') })
export const learnerWrite = z.strictObject({
  kind: z.literal('practice'),
  choice: z.enum(PRACTICE_CHOICES),
})
