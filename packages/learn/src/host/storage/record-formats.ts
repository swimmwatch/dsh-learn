import { Buffer } from 'node:buffer'

import { z } from 'zod'

import { isLanguageTag } from '../../shared/language-tag.ts'
import { gapReferenceKey, MATERIAL_GAP_CHOICES } from '../../shared/material-gap-reasons.ts'
import { numberedPartId } from '../../shared/processing-part-id.ts'
import { recordId } from '../../shared/record-id.ts'
import type { GapChoice, GapRef } from '../types.ts'

export { recordId }
export const recordTimestamp = z.iso.datetime({ precision: 3 })
export const recordVersion = z.int().positive()
export const recordCounter = z.int().nonnegative()
export const recordPartId = z
  .string()
  .regex(/^p\d{4,16}$/u)
  .refine((id) => {
    const ordinal = Number(id.slice(1))
    const parsed = recordVersion.safeParse(ordinal)
    return parsed.success && id === numberedPartId(ordinal)
  })
export const recordSessionId = z.string().min(1)
const checksumPrefix = 'sha256:'
export const formatChecksum = (hex: string) => `${checksumPrefix}${hex}`
export const matchesChecksum = (hex: string, stored: string) =>
  formatChecksum(hex) === stored.toLowerCase()
export const recordChecksum = z.string().regex(new RegExp(`^${checksumPrefix}[0-9a-fA-F]{64}$`))
export const profileKey = 'profile'
export const legacyProfileRecordTables = ['learner_context', 'practice_choice'] as const
export const panelPreferencesTable = 'panel_preferences'
export const panelPreferencesPreservationVersion = 5
export const draftPreservationVersion = 6
export const stepContentRecordVersion = 3
export const exerciseCheckRecordVersion = 2
export const draftRecordVersion = 2
export const profileRecordTables = [...legacyProfileRecordTables, panelPreferencesTable] as const
export const isProfileRecordTable = (table: string) =>
  profileRecordTables.some((name) => name === table)
export type KnowledgeBaseTable = 'operations' | 'processing_parts' | 'knowledge_bases'
export const isKnowledgeBaseTable = (table: string): table is KnowledgeBaseTable =>
  table === 'operations' || table === 'processing_parts' || table === 'knowledge_bases'

export const profileRecordOwnership = {
  ownerOf: () => '',
  ownerFromKey: () => '',
  verifyOwner(key: string, raw: unknown) {
    // The address and an explicit empty owner must both corroborate profile scope.
    if (key !== profileKey) return false
    const owner: unknown = Object.getOwnPropertyDescriptor(raw ?? {}, 'owner')?.value
    return owner === ''
  },
}

/**
 * @param key The occupied singleton slot.
 * @param raw The original native row, independent of any course inventory.
 * @param supported The table version in the live inventory.
 * @returns Why the slot cannot be excluded from a destructive course operation.
 */
export function profileRecordProblem(key: string, raw: unknown, supported: number) {
  if (!profileRecordOwnership.verifyOwner(key, raw)) return 'record-damaged'
  const stated: unknown = Object.getOwnPropertyDescriptor(Object(raw), 'v')?.value
  const version = recordVersion.safeParse(stated).data
  if (version !== undefined && version > supported) return 'record-newer'
}

// DSH owns the opaque session ID. Encode it without case folding or string normalization.
export const conversationLinkKey = (courseId: string, sessionId: string) =>
  `${courseId}/${Buffer.from(sessionId, 'utf16le').toString('base64url')}`

const canonicalSessionSlot = (slot: string) => {
  const bytes = Buffer.from(slot, 'base64url')
  return bytes.length > 0 && bytes.length % 2 === 0 && bytes.toString('base64url') === slot
}

const compositeKeyFormats = new Map<
  string,
  readonly (typeof recordId | typeof recordVersion | typeof recordPartId)[]
>([
  ['plan_versions', [recordId, recordVersion]],
  ['compositions', [recordId, recordId, recordVersion]],
  ['step_contents', [recordId, recordId, recordVersion, recordCounter]],
  ['exercise_checks', [recordId, recordId, recordVersion, recordVersion]],
  ['drafts', [recordId, recordId, recordVersion]],
  ['condition_variants', [recordId, recordId, recordVersion, recordId]],
  ['course_files', [recordId, recordId]],
  ['course_changes', [recordId, recordVersion]],
  ['studied_marks', [recordId, recordId]],
  ['materials', [recordId, recordId]],
  ['material_versions', [recordId, recordId, recordVersion]],
  ['processing_results', [recordId, recordId, recordVersion, recordVersion]],
  ['processing_parts', [recordId, recordPartId]],
  ['knowledge_bases', [recordId, recordVersion]],
])
const courseIdKeyTables = new Set(['courses', 'last_places', 'learner_profiles'])
const opaqueIdKeyTables = new Set([
  'diagnostics',
  'set_aside_records',
  'confirmations',
  'gap_decisions',
  'operations',
  'submissions',
  'closed_submissions',
])

/**
 * @param table The native table of a previously validated slot.
 * @param key The previously validated native row key.
 * @returns The encoded course scope, if the table's key includes one.
 */
export function courseAtNativeKey(table: string, key: string): string | undefined {
  if (courseIdKeyTables.has(table)) return key
  // An operation UUID in a portion key is not a course UUID.
  if (table === 'processing_parts') return
  if (table === 'conversation_links' || compositeKeyFormats.has(table)) return key.split('/', 1)[0]
}

function isConversationLinkKey(key: string) {
  const [courseId, sessionSlot, extra] = key.split('/')
  if (extra !== undefined) return false
  const parsed = recordId.safeParse(courseId)
  if (!parsed.success) return false
  return canonicalSessionSlot(sessionSlot ?? '')
}

/**
 * @param tables The tables registered in the native domain.
 * @param table The native table named by the opening error.
 * @param key The key captured from the error.
 * @returns Whether the key is safe to include in a private diagnostic.
 */
export function isNativeRowKey(tables: object, table: string, key: string): boolean {
  if (!Object.hasOwn(tables, table)) return false
  if (table === 'store_state' || isProfileRecordTable(table)) return key === profileKey
  if (courseIdKeyTables.has(table) || opaqueIdKeyTables.has(table))
    return recordId.safeParse(key).success
  if (table === 'conversation_links') return isConversationLinkKey(key)
  const parts = key.split('/')
  const formats = compositeKeyFormats.get(table)
  if (formats?.length !== parts.length) return false
  return formats.every((format, index) => {
    const part = parts[index]
    const value = format === recordVersion || format === recordCounter ? Number(part) : part
    if (String(value) !== part) return false
    const parsed = format.safeParse(value)
    return parsed.success
  })
}

export const materialVersionRef = z.strictObject({
  materialId: recordId,
  materialVersion: recordVersion,
})

export const recordGapId = z.string().min(1).max(64)
const gapRef = z.strictObject({
  ...materialVersionRef.shape,
  resultNumber: recordVersion,
  gapId: recordGapId,
}) satisfies z.ZodType<GapRef>

export const gapRefs = z
  .array(gapRef)
  .min(1)
  .refine((refs) => new Set(refs.map(gapReferenceKey)).size === refs.length)

export const gapChoice = z.enum(MATERIAL_GAP_CHOICES) satisfies z.ZodType<GapChoice>

export const recordLanguageTag = z.string().refine(isLanguageTag)
