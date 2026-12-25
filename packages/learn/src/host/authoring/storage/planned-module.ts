import { z } from 'zod'

import { recordId } from '../../storage/record-formats.ts'
import { sourceRef } from './source-reference.ts'

const hours = z.number().nonnegative()
const workload = z
  .strictObject({ minHours: hours, maxHours: hours })
  .refine(({ minHours, maxHours }) => minHours <= maxHours)
const execution = z
  .strictObject({ required: z.boolean(), languages: z.array(z.string()) })
  .refine(({ required, languages }) => required === languages.length > 0)

export const plannedModule = z
  .strictObject({
    moduleId: recordId,
    title: z.string(),
    learnerActions: z.array(z.string()),
    topics: z.array(z.string()),
    prerequisites: z.array(z.string()),
    sources: z.array(sourceRef),
    fromModelKnowledge: z.boolean(),
    expectedPractice: z.string(),
    workload,
    weightPercent: z.int().positive(),
    maxPoints: z.int().nonnegative(),
    execution,
  })
  .refine(({ sources, fromModelKnowledge }) => sources.length > 0 || fromModelKnowledge)
