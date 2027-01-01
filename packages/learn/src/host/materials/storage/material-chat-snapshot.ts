import type { MaterialAnswerAddress, PublishedCourseStore } from '../../library/index.ts'
import type { CourseWriteQueue } from '../../storage/course-write-queue.ts'
import { storageUnavailable } from '../../storage/store-error.ts'
import type { GapDecisionPorts } from '../service/decide-material-gaps.ts'
import type { MaterialTextReadPorts } from '../service/read-material-page.ts'
import { readConfirmedMaterialGapDecisions } from './material-gap-snapshot.ts'
import {
  captureMaterialAuthority,
  latestMaterialResult,
  type MaterialEntry,
  projectMaterialEntry,
  readMaterialCourse,
} from './material-list-snapshot.ts'
import { type bindSourceSnapshot, hasPinnedMaterialText } from './source-snapshot.ts'

type Choices = ReturnType<typeof readConfirmedMaterialGapDecisions>
export type MaterialChatTextPorts = MaterialTextReadPorts & {
  requireReplayAuthority(address: MaterialAnswerAddress): void
}
const damaged = { kind: 'unreadable', reason: 'record-damaged' } as const
const unavailable = { kind: 'unavailable', reason: 'record-damaged' } as const

function versionFor(entry: MaterialEntry, materialVersion: number, choices: Choices) {
  const { material } = entry
  const version = entry.versions.find((candidate) => candidate.materialVersion === materialVersion)
  if (!version) return
  const result = latestMaterialResult(entry, version)
  const display = projectMaterialEntry({ ...entry, current: materialVersion }, choices)
  return {
    materialId: material.materialId,
    materialVersion,
    version,
    result,
    completeness: display.completeness,
    inForce: entry.planned === materialVersion,
    gaps: display.gaps,
  }
}

/**
 * Join only acknowledged metadata; content is verified separately against the exact result pin.
 * @param store The selected private opening shared by metadata, choice and publication.
 * @param queue The same course queue that can change the latest result during a text read.
 * @param readFragments The existing verified owned-file reader (never the source location).
 * @param requireTranscriptSettled The transcript transition fence of this opening.
 * @returns Narrow snapshots for the gap workflow and the guarded text tool.
 */
export function bindMaterialChatSnapshots(
  store: PublishedCourseStore,
  queue: Pick<CourseWriteQueue, 'within'>,
  readFragments: ReturnType<typeof bindSourceSnapshot>['readPinnedFragments'],
  requireTranscriptSettled: (courseId: string) => void,
): { readGaps: GapDecisionPorts['read']; text: MaterialChatTextPorts } {
  const settledAuthority = (courseId: string) => {
    const capture = captureMaterialAuthority(store, courseId)
    if (capture) requireTranscriptSettled(courseId)
    return capture
  }
  const find = (courseId: string, materialId: string) => {
    const capture = settledAuthority(courseId)
    if (!capture) return { kind: 'course-not-found', courseId } as const
    const entry = capture.entries.find(({ material }) => material.materialId === materialId)
    return entry ?? ({ kind: 'entity-not-found', entity: 'material', id: materialId } as const)
  }
  return {
    readGaps(courseId, requested) {
      try {
        const capture = settledAuthority(courseId)
        if (!capture) return Promise.resolve({ kind: 'unreadable', reason: 'missing' })
        const choices = readConfirmedMaterialGapDecisions(store, courseId)
        const items = capture.entries.map((entry) => projectMaterialEntry(entry, choices))
        const versions = capture.entries.flatMap((entry) => {
          const defaultVersion = entry.current ?? entry.versions[0]?.materialVersion
          const addressed = new Set(
            requested
              .filter(({ materialId }) => materialId === entry.material.materialId)
              .map(({ materialVersion }) => materialVersion),
          )
          if (defaultVersion !== undefined) addressed.add(defaultVersion)
          return [...addressed].flatMap((number) => versionFor(entry, number, choices) ?? [])
        })
        // The native request contains no topic claim. For drafts the agent explains affected topics in chat.
        return Promise.resolve({ kind: 'readable', items, versions, affectedTopics: [] })
      } catch {
        return Promise.resolve(damaged)
      }
    },
    text: {
      requireReplayAuthority(address) {
        const { courseId } = address
        const course = readMaterialCourse(store, courseId)
        if (!course || !hasPinnedMaterialText(store, courseId, address))
          throw storageUnavailable('read-failed', 'Хранилище недоступно.')
      },
      readPlacement({ courseId, materialId }, signal) {
        signal.throwIfAborted()
        const entry = find(courseId, materialId)
        if ('kind' in entry) return entry
        return {
          kind: 'placed',
          currentVersion: entry.current,
          versions: entry.versions.map(({ materialVersion }) => materialVersion),
        }
      },
      /**
       * Keep address resolution and file verification in the same write order as result replacement.
       * @param request The exact selected material version.
       * @param signal The current caller's lifetime; the queue contributes the opening lifetime.
       * @returns The verified content for that result, never permission to disclose it.
       */
      async readSnapshot(request, signal) {
        const { courseId, materialId, materialVersion } = request
        return (
          (await queue.within(
            courseId,
            async (active) => {
              const entry = find(courseId, materialId)
              if ('kind' in entry) return { kind: 'unavailable', reason: 'missing' } as const
              const addressed = versionFor(
                entry,
                materialVersion,
                readConfirmedMaterialGapDecisions(store, courseId),
              )
              if (addressed?.version.storedState === 'erased')
                return { kind: 'unavailable', reason: 'erased' } as const
              if (!addressed?.result) return unavailable
              const { resultNumber } = addressed.result
              const pin = { materialId, materialVersion, resultNumber }
              const content = await readFragments(courseId, pin, active)
              if (content.kind !== 'readable') {
                const reason = content.kind === 'unreadable' ? content.reason : content.kind
                return { kind: 'unavailable', reason } as const
              }
              const fragments = content.value.map(
                ({ locator, fragmentKind, recognised, checkOriginal, text }) => ({
                  locator,
                  fragmentKind,
                  recognised,
                  checkOriginal,
                  text,
                }),
              )
              if (!fragments.length && addressed.result.includedPartCount > 0) return unavailable
              return {
                kind: 'readable',
                value: { ...pin, title: entry.material.title, fragments, gaps: addressed.gaps },
              } as const
            },
            signal,
          )) ?? unavailable
        )
      },
    },
  }
}
