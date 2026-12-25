import { defineDomain, type DomainFacility, domainTable } from '@deepseek-ai/dsh-storage-domain'
import { RemoteError } from '@deepseek-ai/dsh-typert-protocol'
import { z } from 'zod'

const json = z.json()
// Use Zod only to validate: its record parser can strip an own __proto__ field.
const rawRecord = domainTable(z.unknown().refine((value) => json.safeParse(value).success))
const nativeOpenFailure = z.object({ code: z.enum(['malformed-medium', 'version-mismatch']) })

interface OpenDiagnostic {
  problem: 'not-open' | z.infer<typeof nativeOpenFailure>['code']
}

export const nativeDomain = defineDomain({
  name: 'dsh_learn',
  version: 1,
  compatibleVersions: [],
  tables: {
    courses: rawRecord,
    plan_versions: rawRecord,
    compositions: rawRecord,
    step_contents: rawRecord,
    course_files: rawRecord,
    course_changes: rawRecord,
    last_places: rawRecord,
    set_aside_records: rawRecord,
    store_state: rawRecord,
  },
})

/**
 * @param facility The routed native domain facility.
 * @param facility.open Opens the domain through the native backend.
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
    const known = nativeOpenFailure.safeParse(error)
    report({ problem: known.success ? known.data.code : 'not-open' })
    throw new RemoteError('dsh-learn/storage-unavailable', 'Хранилище не открыто.', {
      reason: 'not-open',
    })
  }
}
