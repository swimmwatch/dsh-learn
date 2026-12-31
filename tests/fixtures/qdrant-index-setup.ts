export const indexProfile = {
  vectors: { size: 2560, distance: 'Cosine' },
  hnsw_config: { m: 16, ef_construct: 100, full_scan_threshold: 10000 },
  optimizers_config: { indexing_threshold: 10000 },
}
export const indexFields = ['versionKey', 'fragmentKind', 'batchId'] as const
export const keywordSchema = Object.fromEntries(
  indexFields.map((field) => [field, { data_type: 'keyword', points: 0 }]),
)

export const setupMarker = (courseId: string, baseNumber: number, operationId: string) => ({
  dsh_learn_setup: { courseId, baseNumber, operationId },
})

/**
 * @param payloadSchema Fixture for the independently reported payload schema.
 * @param legacy Whether to report the previous unmodified exact setup.
 * @param metadata The collection's independently reported creation marker, when present.
 * @returns A Qdrant collection-info reply, including config and keyword evidence.
 */
export function indexInfo(payloadSchema = keywordSchema, legacy = false, metadata?: object) {
  return {
    result: {
      config: {
        params: { vectors: indexProfile.vectors },
        hnsw_config: legacy
          ? { m: 0, ef_construct: 100, full_scan_threshold: 10000 }
          : indexProfile.hnsw_config,
        optimizer_config: legacy ? { indexing_threshold: 0 } : indexProfile.optimizers_config,
        ...(metadata && { metadata }),
      },
      payload_schema: payloadSchema,
    },
  }
}
