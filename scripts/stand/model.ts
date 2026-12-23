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

/**
 * Find the archive the owner's profile installed the Gateway plugin from.
 * @param profileManifest - text of the owner's `profiles/web/package.json`.
 * @returns absolute path of the `.tgz` archive.
 * @throws {Error} when the plugin is absent or was not installed from an archive.
 */
export function gatewayArchive(profileManifest: string): string {
  const { dependencies } = JSON.parse(profileManifest) as { dependencies?: Record<string, string> }
  const spec = dependencies?.[GATEWAY_PACKAGE]
  if (spec === undefined)
    throw new Error(`${GATEWAY_PACKAGE} is not installed in the owner's web profile`)
  const path = /^file:(.+\.tgz)$/.exec(spec)?.[1]
  if (path === undefined) {
    throw new Error(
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
    throw new Error('the owner credentials file is not valid YAML')
  }
  const record = (
    document as { records?: Record<string, { kind?: unknown; key?: unknown }> } | null
  )?.records?.[GATEWAY_KEY_RECORD]
  if (record?.kind !== 'api-key' || typeof record.key !== 'string' || record.key === '') {
    throw new Error(`the owner has no api-key record ${GATEWAY_KEY_RECORD} with a key`)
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
 * @throws {Error} when the stand already has a credentials file.
 */
export function copyGatewayKey(ownerPath: string, standPath: string): void {
  const document = gatewayKeyDocument(readFileSync(ownerPath, 'utf8'))
  try {
    // 'wx' refuses an existing file, so other records of a used stand are never mixed in.
    writeFileSync(standPath, document, { mode: 0o600, flag: 'wx' })
  } catch (error) {
    throw new Error('the stand already has a credentials file; reset the stand first', {
      cause: error,
    })
  }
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
