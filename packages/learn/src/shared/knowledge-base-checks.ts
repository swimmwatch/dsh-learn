const DETAILS = [
  ['nothing-to-process', 'There are no read fragments to build.'],
  [
    'processor-not-ready',
    'The local embedding model and vector store have not both been verified.',
  ],
  ['processor-not-selected', 'Semantic search is turned off.'],
] as const

export type KnowledgeBaseCheckCode = (typeof DETAILS)[number][0]

/**
 * @param code A candidate check identifier, without trusting the rest of the failure.
 * @returns Whether this is a canonical knowledge-base check.
 */
export function isKnowledgeBaseCheck(code: unknown): code is KnowledgeBaseCheckCode {
  return DETAILS.some(([known]) => known === code)
}

/**
 * Rebuild the public details in preview order; no caller text or references can be carried over.
 * @param codes Check identifiers from the workflow outcome.
 * @returns At most one canonical entry per knowledge-base check.
 */
export function knowledgeBaseChecks(codes: ReadonlySet<string>) {
  return DETAILS.flatMap(([code, detail]) =>
    codes.has(code) ? [{ code, detail, moduleIds: [], stepIds: [] }] : [],
  )
}
