import type { GapRef, MaterialGapView, MaterialView } from '../../types.ts'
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

function versionState(version: Version, current: number | null): VersionView['state'] {
  const { storedState, materialVersion } = version
  if (storedState === 'erased') return storedState
  if (materialVersion === current) return 'current'
  return storedState
}

function completeness(result: Result | undefined): VersionView['completeness'] {
  if (!result?.includedPartCount) return 'none'
  return result.gaps.length === 0 ? 'full' : 'partial'
}

/**
 * Project only contract metadata. The private stored address is not a display address.
 * @param material The deciding metadata in the admitted course.
 * @param versions Version metadata, newest first.
 * @param results Latest live result per version.
 * @param current Version selected by course authority, unless erased or unread.
 * @param approved Whether the acting plan names this material.
 * @param choices Already confirmed gap choices with the shown places restored.
 * @returns Metadata only, including gaps for a wholly unread received source.
 */
export function projectMaterialView(
  material: MaterialMetadata,
  versions: readonly Version[],
  results: ReadonlyMap<number, Result>,
  current: number | null,
  approved: boolean,
  choices: Choices,
): MaterialView {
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
    result?.gaps.map(({ gapId, ...details }) => {
      const ref = {
        materialId,
        gapId,
        materialVersion: result.materialVersion,
        resultNumber: result.resultNumber,
      }
      return { ...details, ref, decision: applicableGapChoice({ ...details, ref }, choices) }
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
    transcriptOf,
    addedAt,
    gaps,
    currentVersion: current,
    completeness: completeness(result),
    gapsDecided: clearsGapGate(gaps),
    checkOriginalPlaces: [],
    versions: versions.map(
      ({ materialVersion, origin, copyState, noCopyReason, volume, storedState }) => ({
        materialVersion,
        copyState,
        noCopyReason,
        volume,
        origin: { address: '', readAt: origin.readAt },
        state: versionState(
          { materialVersion, origin, copyState, noCopyReason, volume, storedState },
          current,
        ),
        completeness: completeness(results.get(materialVersion)),
      }),
    ),
  }
}
