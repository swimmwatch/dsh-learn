import { z } from 'zod'

export const recordId = z.uuid().refine((value) => value === value.toLowerCase())
export const recordTimestamp = z.iso.datetime({ precision: 3 })
