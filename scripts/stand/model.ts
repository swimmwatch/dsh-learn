/**
 * Model access for the disposable stand: the Doubletapp Gateway plugin the owner's `web` profile
 * installed and its one key record. The owner allowed copying exactly this record to the
 * disposable stand; no other credential, OAuth file or setting is read or copied.
 */
import { readFileSync, writeFileSync } from 'node:fs'

import { parse, parseDocument, stringify } from 'yaml'

export const GATEWAY_PACKAGE = '@doubletapp/dsh-dt-gateway'
// Dependencies of the Gateway plugin with install scripts it does not need; pnpm refuses to
// install while their decision is open.
export const GATEWAY_BUILDS = ['protobufjs']
const GATEWAY_KEY_RECORD = 'dt-gateway/gateway-key'

/** An operator failure built only from stand-owned text and bounded facts. */
export class StandOperatorError extends Error {}

/**
 * Find the archive the owner's profile installed the Gateway plugin from.
 * @param profileManifest - text of the owner's `profiles/web/package.json`.
 * @returns absolute path of the `.tgz` archive.
 * @throws {Error} when the plugin is absent or was not installed from an archive.
 */
export function gatewayArchive(profileManifest: string): string {
  let spec: unknown
  try {
    const manifest = JSON.parse(profileManifest) as {
      dependencies?: Record<string, unknown>
    } | null
    spec = manifest?.dependencies?.[GATEWAY_PACKAGE]
  } catch {
    throw new StandOperatorError('the owner web profile manifest is not valid JSON')
  }
  if (spec === undefined)
    throw new StandOperatorError(`${GATEWAY_PACKAGE} is not installed in the owner's web profile`)
  const path = typeof spec === 'string' ? /^file:(.+\.tgz)$/.exec(spec)?.[1] : undefined
  if (path === undefined) {
    throw new StandOperatorError(
      `${GATEWAY_PACKAGE} in the owner's web profile is not installed from an archive`,
    )
  }
  return path
}

/**
 * Build the stand's credentials document from the owner's one, keeping only the Gateway key.
 * @param ownerCredentials - text of the owner's `.credentials.yaml`.
 * @returns a credentials document with the single Gateway key record.
 * @throws {Error} naming the record, never a value, when it is missing or unusable.
 */
export function gatewayKeyDocument(ownerCredentials: string): string {
  let document: unknown
  try {
    document = parse(ownerCredentials)
  } catch {
    // The parser quotes the offending line, which may hold a secret.
    throw new StandOperatorError('the owner credentials file is not valid YAML')
  }
  const record = (
    document as { records?: Record<string, { kind?: unknown; key?: unknown }> } | null
  )?.records?.[GATEWAY_KEY_RECORD]
  if (record?.kind !== 'api-key' || typeof record.key !== 'string' || record.key === '') {
    throw new StandOperatorError(`the owner has no api-key record ${GATEWAY_KEY_RECORD} with a key`)
  }
  return stringify({
    version: 1,
    records: { [GATEWAY_KEY_RECORD]: { kind: 'api-key', key: record.key } },
  })
}

/**
 * Copy the Gateway key record into a stand that has no credentials file yet.
 * @param ownerPath - the owner's `.credentials.yaml`, only read.
 * @param standPath - the stand's `.credentials.yaml`, created owner-only.
 * @throws {Error} with safe guidance when the credentials file cannot be created.
 */
export function copyGatewayKey(ownerPath: string, standPath: string): void {
  let source: string
  try {
    source = readFileSync(ownerPath, 'utf8')
  } catch {
    throw new StandOperatorError('could not read the owner credentials file')
  }
  const document = gatewayKeyDocument(source)
  let alreadyExists: boolean
  try {
    // 'wx' refuses an existing file, so other records of a used stand are never mixed in.
    writeFileSync(standPath, document, { mode: 0o600, flag: 'wx' })
    return
  } catch (error) {
    alreadyExists = error instanceof Error && 'code' in error && error.code === 'EEXIST'
  }
  if (alreadyExists) {
    throw new StandOperatorError('the stand already has a credentials file; reset the stand first')
  }
  throw new StandOperatorError(
    'could not create the stand credentials file; check that the stand can write to its home',
  )
}

/**
 * Turn off the install scripts of the named packages in a profile's pnpm workspace file.
 * @param workspace - text of `pnpm-workspace.yaml`.
 * @param packages - package names whose scripts stay off.
 * @returns the updated text.
 */
export function denyBuilds(workspace: string, packages: readonly string[]): string {
  const document = parseDocument(workspace)
  for (const name of packages) document.setIn(['allowBuilds', name], false)
  return document.toString()
}
