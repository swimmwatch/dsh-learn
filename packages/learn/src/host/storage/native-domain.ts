import { defineDomain, domainTable } from '@deepseek-ai/dsh-storage-domain'
import { z } from 'zod'

const json = z.json()
// Use Zod only to validate: its record parser can strip an own __proto__ field.
const rawRecord = domainTable(z.unknown().refine((value) => json.safeParse(value).success))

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
