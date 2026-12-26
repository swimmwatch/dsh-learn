import { randomBytes } from 'node:crypto'

const TOKEN_BYTES = 32

interface RunnerGrant {
  kind: 'grant'
  payload: { token: string }
}

interface RunnerCredentialProvider<Key> {
  modifyRecord(key: Key, mutate: () => Promise<RunnerGrant>): Promise<unknown>
}

/**
 * Persist a fresh token before it can be handed to the runner.
 * @param credentials Native DSH credential service.
 * @param credentialKey Native DSH key constructor supplied by Host composition.
 * @returns The token for this start, only after the record is written.
 */
export async function issueRunnerToken<Key>(
  credentials: RunnerCredentialProvider<Key>,
  credentialKey: (owner: string, id: string) => Key,
): Promise<string> {
  const token = randomBytes(TOKEN_BYTES).toString('base64url')
  try {
    const saved = await credentials.modifyRecord(credentialKey('dsh-learn', 'runner-token'), () =>
      Promise.resolve({ kind: 'grant', payload: { token } }),
    )
    if (saved === undefined) throw new Error('Runner credential unavailable')
  } catch {
    throw new Error('Runner credential unavailable')
  }
  return token
}
