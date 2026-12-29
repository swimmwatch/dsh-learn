import type { GapRef, MaterialGapView, MaterialView, SourceLocator } from '../../types.ts'
import { applicableGapChoice, clearsGapGate } from './material-gap-decisions.ts'

type VersionView = MaterialView['versions'][number]
type Gap = Pick<MaterialGapView, 'locator' | 'reason' | 'remedy'> & { gapId: GapRef['gapId'] }
export type MaterialMetadata = Pick<
  MaterialView,
  | 'materialId'
  | 'title'
  | 'kind'
  | 'addedBy'
  | 'purpose'
  | 'packageTransfer'
  | 'packagedState'
  | 'transcriptOf'
  | 'addedAt'
> & { storedState: Exclude<MaterialView['state'], 'approved'>; sourceLocation: string | null }
type Version = Pick<
  VersionView,
  'materialVersion' | 'origin' | 'copyState' | 'noCopyReason' | 'volume'
> & {
  storedState: Extract<VersionView['state'], 'received' | 'closed' | 'declined' | 'erased'>
}
type Result = {
  materialVersion: number
  resultNumber: number
  includedPartCount: number
  gaps: readonly Gap[]
}
type Choices = Parameters<typeof applicableGapChoice>[1]
type Authority = {
  current: number | null
  approved: boolean
  previous: ReadonlySet<number>
}

/**
 * @param stored Published provenance and state, independent of the requested title/purpose.
 * @param suppliedBy Proven source of the repeat in the current request.
 * @param courseState Only a draft can promote a recorded source without a plan change.
 * @returns The only lifecycle fields an acknowledged repeat may change.
 */
export function repeatMaterialState(
  stored: Pick<MaterialMetadata, 'addedBy' | 'storedState'>,
  suppliedBy: MaterialMetadata['addedBy'],
  courseState: 'draft' | 'active',
): Pick<MaterialMetadata, 'addedBy' | 'storedState'> {
  const firstLearnerSupply = stored.addedBy === 'agent' && suppliedBy === 'learner'
  const restored = stored.storedState === 'excluded'
  const draftFactCheck = stored.storedState === 'recorded' && courseState === 'draft'
  return {
    addedBy: firstLearnerSupply ? 'learner' : stored.addedBy,
    storedState:
      restored || (firstLearnerSupply && draftFactCheck) ? 'candidate' : stored.storedState,
  }
}

function versionState(
  storedState: Version['storedState'],
  isCurrent: boolean,
  wasCurrent: boolean,
  read: VersionView['completeness'],
): VersionView['state'] {
  if (storedState === 'erased') return storedState
  if (isCurrent) return 'current'
  if (wasCurrent) return 'previous'
  if (storedState === 'received' && read !== 'none') return 'proposed'
  return storedState
}

function completeness(result: Result | undefined): VersionView['completeness'] {
  if (!result?.includedPartCount) return 'none'
  return result.gaps.length === 0 ? 'full' : 'partial'
}

function displayLocator({ kind, label, start, end }: SourceLocator): SourceLocator {
  if (start === null) return { kind, label, start: null, end: null }
  return { kind, label, start, end }
}

function displayVolume(volume: VersionView['volume']): VersionView['volume'] {
  if (volume === null) return null
  const { pages, durationSeconds, byteSize } = volume
  return { pages, durationSeconds, byteSize }
}

/**
 * Project only contract metadata. The private stored address is not a display address.
 * @param material The deciding metadata in the admitted course.
 * @param versions Version metadata, newest first.
 * @param results Latest live result per version.
 * @param authority The selected surviving version, acting plan membership and prior versions.
 * @param choices Already confirmed gap choices with the shown places restored.
 * @returns Metadata only, including gaps for a wholly unread received source.
 */
export function projectMaterialView(
  material: MaterialMetadata,
  versions: readonly Version[],
  results: ReadonlyMap<number, Result>,
  authority: Authority,
  choices: Choices,
): MaterialView {
  const { current, approved, previous } = authority
  const {
    materialId,
    title,
    kind,
    addedBy,
    purpose,
    storedState,
    packageTransfer,
    packagedState,
    transcriptOf,
    addedAt,
  } = material
  const shown = current ?? versions[0]?.materialVersion
  const result = shown === undefined ? undefined : results.get(shown)
  const gaps =
    result?.gaps.map(({ gapId, locator, reason, remedy }) => {
      const ref = {
        materialId,
        gapId,
        materialVersion: result.materialVersion,
        resultNumber: result.resultNumber,
      }
      const place = displayLocator(locator)
      return {
        ref,
        locator: place,
        reason,
        remedy,
        decision: applicableGapChoice({ ref, locator: place }, choices),
      }
    }) ?? []
  return {
    materialId,
    title,
    kind,
    addedBy,
    purpose,
    state: approved ? 'approved' : storedState,
    packageTransfer,
    packagedState,
    transcriptOf: transcriptOf && {
      materialId: transcriptOf.materialId,
      materialVersion: transcriptOf.materialVersion,
    },
    addedAt,
    gaps,
    currentVersion: current,
    completeness: current === null ? 'none' : completeness(result),
    gapsDecided: clearsGapGate(gaps),
    // Ready-text publication creates no recognition warnings; this view never opens content files.
    checkOriginalPlaces: [],
    versions: versions.map(
      ({ materialVersion, origin, copyState, noCopyReason, volume, storedState }) => {
        const read = completeness(results.get(materialVersion))
        return {
          materialVersion,
          copyState,
          noCopyReason,
          volume: displayVolume(volume),
          origin: { address: '', readAt: origin.readAt },
          state: versionState(
            storedState,
            materialVersion === current,
            previous.has(materialVersion),
            read,
          ),
          completeness: read,
        }
      },
    ),
  }
}
