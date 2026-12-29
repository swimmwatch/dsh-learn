import { z } from 'zod'

import { PROCESSING_CHANGE, PROCESSING_CHANGE_SUBJECT } from '../../../shared/processing-change.ts'
import {
  type DeletionScopeEvidence,
  deletionScopeEvidence,
} from '../../storage/deletion-scope-evidence.ts'
import { nativeDomain } from '../../storage/native-domain.ts'
import { type RecordContract, recordOwnerSchema } from '../../storage/record-envelope.ts'
import * as formats from '../../storage/record-formats.ts'
import { createRecordReader, type RecordDiagnosticSink } from '../../storage/record-reader.ts'
import type { createRecordWriter } from '../../storage/record-writer.ts'
import { isUnknownWriteFailure } from '../../storage/store-write-errors.ts'
import { contextFactKey } from './learner-context-record.ts'

export { conversationLinkKey } from '../../storage/record-formats.ts'

const LINK_TABLE = 'conversation_links'
const PROFILE_TABLE = 'learner_profiles'
const CONFIRMATION_TABLE = 'confirmations'
type AgentTable = typeof LINK_TABLE | typeof PROFILE_TABLE | typeof CONFIRMATION_TABLE
type Store = { table(name: AgentTable): { entries(): Iterable<[string, unknown]> } }

const validKey = (table: AgentTable, key: string) =>
  formats.isNativeRowKey(nativeDomain.tables, table, key)
const ownValue = (raw: unknown, key: string): unknown =>
  Object.getOwnPropertyDescriptor(raw ?? {}, key)?.value

function agreesWithCourseAddress(table: AgentTable, key: string, courseId: string, data: unknown) {
  const statedCourse = ownValue(data, 'courseId')
  if (statedCourse !== undefined && statedCourse !== courseId) return false
  if (table !== LINK_TABLE) return true
  const sessionId = ownValue(data, 'sessionId')
  return (
    sessionId === undefined ||
    (typeof sessionId === 'string' && key === formats.conversationLinkKey(courseId, sessionId))
  )
}

/**
 * Derive a stable owner even when the payload is opaque, but reject contradictory address evidence.
 * @param table Selects the native address format and applicable record version.
 * @returns The owner checks used before exposing or classifying stored data.
 */
function courseOwnership(
  table: typeof LINK_TABLE | typeof PROFILE_TABLE,
): Pick<RecordContract<unknown>, 'ownerFromKey' | 'verifyOwner'> {
  const ownerFromKey = (key: string) =>
    validKey(table, key) ? formats.courseAtNativeKey(table, key) : undefined
  return {
    ownerFromKey,
    verifyOwner(key, raw, envelope) {
      const owner = ownerFromKey(key)
      if (owner === undefined) return false
      if (!envelope) {
        const statedOwner = recordOwnerSchema.safeParse(ownValue(raw, 'owner')).data
        if (statedOwner !== undefined && statedOwner !== owner) return false
        const data = ownValue(raw, 'data')
        return agreesWithCourseAddress(table, key, owner, data)
      }
      // Future data is opaque, but its stable owner must still agree with the address.
      if (envelope.owner !== owner) return false
      const { v } = envelope
      const { recordVersion } = nativeDomain.tables[table]
      return v > recordVersion || agreesWithCourseAddress(table, key, owner, envelope.data)
    },
  }
}

const linkIdentity = z.object({ courseId: formats.recordId, sessionId: formats.recordSessionId })
const link = z.strictObject({ ...linkIdentity.shape, linkedAt: formats.recordTimestamp })

/**
 * @param key The exact course and conversation address.
 * @param data Untrusted persisted data.
 * @returns A validated link, not its derived role or availability.
 */
export function parseConversationLinkRecord(key: string, data: unknown) {
  const row = link.safeParse(data).data
  return row && key === formats.conversationLinkKey(row.courseId, row.sessionId) ? row : undefined
}

parseConversationLinkRecord.recordSchema = link

export const conversationLinkContract = {
  version: nativeDomain.tables[LINK_TABLE].recordVersion,
  parse: parseConversationLinkRecord,
  ownerOf: ({ courseId }) => courseId,
  ...courseOwnership(LINK_TABLE),
} satisfies RecordContract<z.infer<typeof link>>

const text = z.string().nullable()
const profileIdentity = z.object({ courseId: formats.recordId })
const profile = z.strictObject({
  ...profileIdentity.shape,
  goal: text,
  scope: text,
  motivation: text,
  subjectExperience: text,
  difficulties: text,
  time: z.strictObject({ hoursPerWeek: text, sessionLength: text, deadline: text }).nullable(),
  ownPreferences: z.strictObject({
    language: formats.recordLanguageTag.nullable(),
    detail: text,
    readingLanguages: z.array(formats.recordLanguageTag).nullable(),
    exampleContext: text,
    formatLimits: z
      .strictObject({ impossible: z.array(z.string()), inconvenient: z.array(z.string()) })
      .nullable(),
  }),
  excludedFacts: z.array(contextFactKey).refine((facts) => new Set(facts).size === facts.length),
  updatedAt: formats.recordTimestamp,
})

/**
 * @param key The course ID addressing this profile.
 * @param data Untrusted persisted data.
 * @returns The recorded learner facts and overrides without applying defaults.
 */
export function parseLearnerProfileRecord(key: string, data: unknown) {
  const row = profile.safeParse(data).data
  return row?.courseId === key ? row : undefined
}

parseLearnerProfileRecord.recordSchema = profile

export const learnerProfileContract = {
  version: nativeDomain.tables[PROFILE_TABLE].recordVersion,
  parse: parseLearnerProfileRecord,
  ownerOf: ({ courseId }) => courseId,
  ...courseOwnership(PROFILE_TABLE),
} satisfies RecordContract<z.infer<typeof profile>>

/**
 * @param courseId The owning course's address.
 * @returns A blank profile before adding the current write timestamp.
 */
export function emptyLearnerProfile(courseId: string): Omit<z.infer<typeof profile>, 'updatedAt'> {
  return {
    courseId,
    goal: null,
    scope: null,
    motivation: null,
    subjectExperience: null,
    difficulties: null,
    time: null,
    ownPreferences: {
      language: null,
      detail: null,
      readingLanguages: null,
      exampleContext: null,
      formatLimits: null,
    },
    excludedFacts: [],
  }
}

const sessionIds = z
  .array(formats.recordSessionId)
  .refine((ids) => new Set(ids).size === ids.length)
const confirmationIdentity = z.object({
  confirmationId: formats.recordId,
  courseId: formats.recordId.nullable(),
})
const mainDecision = z.strictObject({
  kind: z.literal('decision'),
  part: z.literal('main'),
  approved: z.boolean(),
})
const courseConfirmation = z.strictObject({
  ...confirmationIdentity.shape,
  courseId: formats.recordId,
  subject: z.union([
    z.strictObject({
      kind: z.literal('delete-course'),
      changeNumber: formats.recordCounter,
      sessionIds,
    }),
    z.strictObject({
      kind: z.literal('delete-damaged-course'),
      basis: deletionScopeEvidence,
      sessionIds,
      lastFailure: z.string().optional(),
    }),
    z.strictObject({
      kind: z.literal('gap-decision'),
      courseId: formats.recordId,
      gaps: formats.gapRefs,
    }),
  ]),
  shown: z.string().min(1),
  answers: z
    .array(
      z.union([
        mainDecision,
        z.strictObject({ kind: z.literal('sessions'), sessionIds }),
        z.strictObject({ kind: z.literal('gap-choice'), choice: formats.gapChoice }),
      ]),
    )
    .min(1)
    .max(2),
  sessionId: formats.recordSessionId,
  callId: z.string().min(1),
  answeredAt: formats.recordTimestamp,
})
const processingConfirmation = z.strictObject({
  ...courseConfirmation.shape,
  courseId: z.null(),
  subject: z.strictObject({
    kind: z.literal(PROCESSING_CHANGE_SUBJECT),
    change: z.strictObject({ kind: z.enum(Object.values(PROCESSING_CHANGE)) }),
  }),
  answers: z.tuple([mainDecision]),
})
const confirmation = z.union([courseConfirmation, processingConfirmation])
type ProfileConfirmation = z.infer<typeof processingConfirmation>

export type DamagedDeletionBasis = DeletionScopeEvidence

function validDamagedBasis(basis: DamagedDeletionBasis, courseId: string, confirmationId: string) {
  return (
    basis.courseId === courseId &&
    basis.inventory.rows.every(({ table, key }) => {
      if (table === CONFIRMATION_TABLE && key === confirmationId) return false
      const addressedCourse = formats.courseAtNativeKey(table, key)
      // Opaque identifiers prove no ownership here. Exact row/file proof is separate.
      return addressedCourse === undefined || addressedCourse === courseId
    })
  )
}

function validConfirmation(data: z.infer<typeof courseConfirmation>) {
  const { answers, subject, courseId, sessionId, confirmationId } = data
  if (subject.kind === 'gap-decision') {
    const [answer] = answers
    return subject.courseId === courseId && answers.length === 1 && answer?.kind === 'gap-choice'
  }
  if (answers.some(({ kind }) => kind === 'gap-choice')) return false
  return validDeletionConfirmation({ answers, subject, courseId, sessionId, confirmationId })
}

type DeletionConfirmation = Omit<
  z.infer<typeof courseConfirmation>,
  'shown' | 'callId' | 'answeredAt' | 'subject'
> & {
  subject: Exclude<z.infer<typeof courseConfirmation>['subject'], { kind: 'gap-decision' }>
}

function validDeletionConfirmation({
  answers,
  subject,
  courseId,
  sessionId,
  confirmationId,
}: DeletionConfirmation) {
  const decisions = answers.filter((answer) => answer.kind === 'decision')
  const [decision] = decisions
  if (!decision || decisions.length !== 1 || subject.sessionIds.includes(sessionId)) return false
  const selection = answers.find((answer) => answer.kind === 'sessions')
  if (selection?.sessionIds.some((id) => !decision.approved || !subject.sessionIds.includes(id)))
    return false
  return (
    subject.kind === 'delete-course' ||
    (decision.approved && validDamagedBasis(subject.basis, courseId, confirmationId))
  )
}

/**
 * @param key The address of the recorded answer.
 * @param data Untrusted persisted data.
 * @returns The answer with any retained basis, not proof authorizing cleanup.
 */
export function parseConfirmationRecord(key: string, data: unknown) {
  const row = confirmation.safeParse(data).data
  if (row?.confirmationId !== key) return
  if (row.courseId === null || validConfirmation(row)) return row
}

parseConfirmationRecord.recordSchema = confirmation

function verifiesProcessingOwner(key: string, owner: string, data: unknown) {
  // The profile subject cannot corroborate a course owner, including a future envelope.
  return (
    owner === '' && ownValue(data, 'courseId') === null && ownValue(data, 'confirmationId') === key
  )
}

function matchesProcessingCall(key: string, raw: unknown, call: ProfileConfirmation) {
  if (!validKey(CONFIRMATION_TABLE, key)) return false
  if (ownValue(raw, 'owner') !== '') return false
  const data = ownValue(raw, 'data')
  if (!verifiesProcessingOwner(key, '', data)) return false
  const subject = ownValue(data, 'subject')
  if (ownValue(subject, 'kind') !== PROCESSING_CHANGE_SUBJECT) return false
  // Match only the stable identity and call fields, never an unreadable answer or future payload.
  return ownValue(data, 'sessionId') === call.sessionId && ownValue(data, 'callId') === call.callId
}

function verifiesLegacyConfirmationOwner(key: string, owner: string, data: unknown) {
  const identity = confirmationIdentity.safeParse(data).data
  return identity?.confirmationId === key && (identity.courseId ?? '') === owner
}

export const confirmationContract = {
  version: nativeDomain.tables[CONFIRMATION_TABLE].recordVersion,
  parse: parseConfirmationRecord,
  ownerOf: ({ courseId }) => courseId ?? '',
  allowsProfileOwner: true,
  /**
   * Never infer a course owner solely from a confirmation key or conflicting subject.
   * @param key The occupied native record address.
   * @param _raw The untrusted original record, not needed once the envelope is classified.
   * @param envelope The structurally valid native envelope, when available.
   * @returns Whether the exact ownership claim is corroborated.
   */
  verifyOwner(key, _raw, envelope) {
    if (!envelope) return true // A confirmation key alone cannot identify its owner.
    const { owner, v, data } = envelope
    const subject = ownValue(data, 'subject')
    const kind = ownValue(subject, 'kind')
    if (kind === PROCESSING_CHANGE_SUBJECT) return verifiesProcessingOwner(key, owner, data)
    if (kind === 'gap-decision') {
      const claimant = formats.recordId.safeParse(ownValue(subject, 'courseId')).data
      // Neither course can exclude this row from deletion if the subject names another owner.
      if (claimant !== undefined && claimant !== owner) return false
    }
    if (v > nativeDomain.tables[CONFIRMATION_TABLE].recordVersion) {
      if (owner === '') return true
      const parsed = formats.recordId.safeParse(owner)
      return parsed.success
    }
    return verifiesLegacyConfirmationOwner(key, owner, data)
  },
} satisfies RecordContract<z.infer<typeof confirmation>>

/**
 * @param writer The writer fenced for the same opening.
 * @param report Metadata-only storage diagnostics.
 * @returns Profile answer lookup and immutable acknowledgement, not environment authority.
 */
export function bindProcessingConfirmation(
  writer: Pick<ReturnType<typeof createRecordWriter>, 'read' | 'writeProfileConfirmation'>,
  report: RecordDiagnosticSink,
) {
  return {
    read(key: string) {
      const raw = writer.read(CONFIRMATION_TABLE, key)
      if (raw === undefined) return { kind: 'missing' } as const
      const reader = createRecordReader(
        CONFIRMATION_TABLE,
        new Map([[key, raw]]),
        confirmationContract,
        report,
        (address) => validKey(CONFIRMATION_TABLE, address),
      )
      const record = reader.read(key)
      if (record.kind === 'readable' && record.data.courseId === null)
        return { kind: 'readable', data: record.data } as const
      if (record.kind === 'unreadable') return record
      return { kind: 'missing' } as const
    },
    /**
     * Write one immutable receipt per conversation call; a reused receipt is never a grant.
     * @param record The proposed exact profile answer.
     * @param signal The held profile scope's cancellation signal.
     * @returns The write acknowledgement or the safe refusal to decide.
     */
    async write(record: ProfileConfirmation, signal: AbortSignal) {
      try {
        const result = await writer.writeProfileConfirmation(
          record.confirmationId,
          record,
          confirmationContract,
          signal,
          (key, raw) => matchesProcessingCall(key, raw, record),
        )
        if (result === 'cancelled') return { kind: 'ABORTED' } as const
        if (result === 'occupied') return { kind: 'duplicate-call' } as const
        return { kind: 'confirmed' } as const
      } catch (error) {
        if (isUnknownWriteFailure(error)) return { kind: 'unknown' } as const
        throw error
      }
    },
  }
}

/**
 * @param store The existing Learn domain or its classified-reader test substitute.
 * @param report The metadata-only storage diagnostic sink.
 * @returns Snapshots retaining unreadable rows and distinguishing course and profile scope.
 */
export function bindCourseAgentRecords(store: Store, report: RecordDiagnosticSink) {
  const bind = <T>(table: AgentTable, contract: RecordContract<T>) =>
    createRecordReader(table, store.table(table), contract, report, (key) => validKey(table, key))
  return {
    conversationLinks: bind(LINK_TABLE, conversationLinkContract),
    learnerProfiles: bind(PROFILE_TABLE, learnerProfileContract),
    confirmations: bind(CONFIRMATION_TABLE, confirmationContract),
  }
}
