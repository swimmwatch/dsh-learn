import { Buffer } from 'node:buffer'

import { z } from 'zod'

export const recordId = z.uuid().refine((value) => value === value.toLowerCase())
export const recordTimestamp = z.iso.datetime({ precision: 3 })
export const recordVersion = z.int().positive()
export const recordCounter = z.int().nonnegative()
export const recordSessionId = z.string().min(1)
const checksumPrefix = 'sha256:'
export const formatChecksum = (hex: string) => `${checksumPrefix}${hex}`
export const recordChecksum = z.string().regex(new RegExp(`^${checksumPrefix}[0-9a-fA-F]{64}$`))
export const profileKey = 'profile'

// DSH owns the opaque session ID. Encode it without case folding or string normalization.
export const conversationLinkKey = (courseId: string, sessionId: string) =>
  `${courseId}/${Buffer.from(sessionId, 'utf16le').toString('base64url')}`

const canonicalSessionSlot = (slot: string) => {
  const bytes = Buffer.from(slot, 'base64url')
  return bytes.length > 0 && bytes.length % 2 === 0 && bytes.toString('base64url') === slot
}

const compositeKeyFormats = new Map<string, readonly (typeof recordId | typeof recordVersion)[]>([
  ['plan_versions', [recordId, recordVersion]],
  ['compositions', [recordId, recordId, recordVersion]],
  ['step_contents', [recordId, recordId, recordVersion, recordCounter]],
  ['course_files', [recordId, recordId]],
  ['course_changes', [recordId, recordVersion]],
])

/**
 * @param tables The tables registered in the native domain.
 * @param table The native table named by the opening error.
 * @param key The key captured from the error.
 * @returns Whether the key is safe to include in a private diagnostic.
 */
export function isNativeRowKey(tables: object, table: string, key: string): boolean {
  if (!Object.hasOwn(tables, table)) return false
  if (table === 'store_state') return key === profileKey
  if (
    [
      'courses',
      'last_places',
      'diagnostics',
      'set_aside_records',
      'learner_profiles',
      'confirmations',
    ].includes(table)
  )
    return recordId.safeParse(key).success
  if (table === 'conversation_links') {
    const [courseId, sessionSlot, extra] = key.split('/')
    return (
      extra === undefined &&
      recordId.safeParse(courseId).success &&
      canonicalSessionSlot(sessionSlot ?? '')
    )
  }
  const parts = key.split('/')
  const formats = compositeKeyFormats.get(table)
  if (formats?.length !== parts.length) return false
  return formats.every((format, index) => {
    const part = parts[index]
    const value = format === recordId ? part : Number(part)
    return String(value) === part && format.safeParse(value).success
  })
}

export const materialVersionRef = z.strictObject({
  materialId: recordId,
  materialVersion: recordVersion,
})

// RFC 5646 syntax, including extlangs, private use and grandfathered tags.
const privateUse = /-x(?:-[a-z0-9]{1,8})+/
const grandfatheredLanguageTag =
  /^(?:en-gb-oed|i-(?:ami|bnn|default|enochian|hak|klingon|lux|mingo|navajo|pwn|tao|tay|tsu)|sgn-(?:be-fr|be-nl|ch-de)|art-lojban|cel-gaulish|no-(?:bok|nyn)|zh-(?:guoyu|hakka|min(?:-nan)?|xiang))$/
const languageTag = new RegExp(
  '^(?:[a-z]{2,3}(?:-[a-z]{3}){0,3}|[a-z]{4,8})' +
    '(?:-[a-z]{4})?(?:-[a-z]{2}|-\\d{3})?' +
    '(?<variants>(?:-[a-z0-9]{5,8}|-\\d[a-z0-9]{3})*)' +
    '(?<extensions>(?:-[0-9a-wyz](?:-[a-z0-9]{2,8})+)*)' +
    `(?:${privateUse.source})?$`,
)

export const recordLanguageTag = z.string().refine((value) => {
  if (!/^[a-z0-9-]+$/i.test(value)) return false
  const lower = value.toLowerCase()
  if (/^x(?:-[a-z0-9]{1,8})+$/.test(lower) || grandfatheredLanguageTag.test(lower)) return true
  const groups = languageTag.exec(lower)?.groups
  if (!groups) return false
  return Object.entries(groups).every(([name, value]) => {
    const parts = name === 'variants' ? value.split('-') : (value.match(/-[a-z0-9]-/g) ?? [])
    return new Set(parts).size === parts.length
  })
})
