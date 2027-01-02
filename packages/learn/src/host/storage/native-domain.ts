import type { DomainFacility, DomainSpec } from '@deepseek-ai/dsh-storage-domain'
import { z } from 'zod'

import {
  draftPreservationVersion,
  draftRecordVersion,
  exerciseCheckRecordVersion,
  isNativeRowKey,
  panelPreferencesTable,
  stepContentRecordVersion,
} from './record-formats.ts'
import { storageUnavailable } from './store-error.ts'
import { storeStateVersion } from './store-state.ts'
const json = z.json()
// Use Zod only to validate: its record parser can strip an own __proto__ field.
export const rawSchema = z.unknown().refine((value) => json.safeParse(value).success)
const rawRecord = { valueSchema: rawSchema, recordVersion: 1 }
const nativeOpenFailure = z.object({ code: z.enum(['malformed-medium', 'version-mismatch']) })
// SQLite rc.4 interpolates unescaped keys; validate the complete slot before reporting it.
const malformedRow =
  /^kv unit '([a-z_]+)' holds unparsable JSON at table '([a-z_]+)' key '([\w/-]+)'$/

interface OpenDiagnostic {
  problem: 'not-open' | z.infer<typeof nativeOpenFailure>['code']
  table?: string
  key?: string
}

export const nativeDomain = {
  name: 'dsh_learn',
  version: 1,
  compatibleVersions: [],
  tables: {
    courses: rawRecord,
    plan_versions: rawRecord,
    compositions: rawRecord,
    step_contents: { ...rawRecord, recordVersion: stepContentRecordVersion },
    exercise_checks: { ...rawRecord, recordVersion: exerciseCheckRecordVersion },
    drafts: { ...rawRecord, recordVersion: draftRecordVersion },
    condition_variants: rawRecord,
    submissions: rawRecord,
    closed_submissions: rawRecord,
    course_files: rawRecord,
    course_changes: rawRecord,
    last_places: rawRecord,
    studied_marks: rawRecord,
    diagnostics: rawRecord,
    conversation_links: rawRecord,
    learner_profiles: rawRecord,
    confirmations: rawRecord,
    materials: rawRecord,
    material_versions: rawRecord,
    processing_results: rawRecord,
    gap_decisions: rawRecord,
    operations: rawRecord,
    processing_parts: rawRecord,
    knowledge_bases: rawRecord,
    learner_context: rawRecord,
    practice_choice: rawRecord,
    [panelPreferencesTable]: rawRecord,
    set_aside_records: { ...rawRecord, recordVersion: draftPreservationVersion },
    store_state: { ...rawRecord, recordVersion: storeStateVersion },
  },
} satisfies DomainSpec & { tables: Record<string, typeof rawRecord> }

function diagnoseOpenFailure(error: unknown): OpenDiagnostic {
  const known = nativeOpenFailure.safeParse(error)
  const problem = known.success ? known.data.code : 'not-open'
  if (problem === 'malformed-medium' && error instanceof Error) {
    const message: unknown = error.message
    const [, unit, table = '', key = ''] =
      (typeof message === 'string' ? malformedRow.exec(message) : null) ?? []
    if (unit === nativeDomain.name && isNativeRowKey(nativeDomain.tables, table, key))
      return { problem, table, key }
  }
  return { problem }
}

/**
 * @param facility The routed native domain facility.
 * @param report The private sink for opening diagnostics.
 * @returns The opened Learn domain.
 */
export async function openNativeDomain(
  facility: Pick<DomainFacility, 'open'>,
  report: (diagnostic: OpenDiagnostic) => void,
) {
  try {
    return await facility.open(nativeDomain)
  } catch (error) {
    report(diagnoseOpenFailure(error))
    throw storageUnavailable('not-open', 'Хранилище не открыто.')
  }
}
