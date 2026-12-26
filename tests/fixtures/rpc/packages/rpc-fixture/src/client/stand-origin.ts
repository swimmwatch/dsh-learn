export const fixtureOrigin = 'http://127.0.0.1:43182'

/**
 * @param port - Explicit port for the first active Task's disposable stand.
 * @returns The single origin authorized for this fixture build and browser run.
 */
export function selectFixtureOrigin(port: string | undefined): string {
  if (port === undefined) return fixtureOrigin
  if (port === '43180') return 'http://127.0.0.1:43180'
  throw new Error('RPC fixture port must be unset or 43180')
}
