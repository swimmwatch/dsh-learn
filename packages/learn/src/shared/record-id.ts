import { z } from 'zod'

export const recordId = z.uuid().refine((value) => value === value.toLowerCase())
