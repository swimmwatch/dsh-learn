import { z } from 'zod'

import { recordChecksum, recordId, recordVersion } from '../../storage/record-formats.ts'

const packageIdentity = z.strictObject({
  packageId: recordId,
  sourceCourseId: recordId,
  packageVersion: recordVersion,
  checksum: recordChecksum,
})

export const courseOrigin = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('created') }),
  z.strictObject({
    kind: z.literal('package'),
    package: packageIdentity,
    packageTitle: z.string(),
  }),
])
