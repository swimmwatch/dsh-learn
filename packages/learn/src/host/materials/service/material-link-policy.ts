import { isIP } from 'node:net'

import type { MaterialUnavailableReason } from '../../types.ts'

export type MaterialLinkLimit = 'html-bytes' | 'file-bytes' | 'time' | 'redirects'

export class MaterialLinkFailure extends Error {
  readonly reason: MaterialUnavailableReason
  readonly limit: MaterialLinkLimit | undefined

  constructor(reason: MaterialUnavailableReason, limit?: MaterialLinkLimit) {
    super(reason)
    this.reason = reason
    this.limit = limit
  }
}

/**
 * Parses supplied and redirected URLs under the same policy before attempting DNS.
 * @param location Original link or redirect Location.
 * @param base Current URL for resolving a relative redirect.
 * @returns An HTTP(S) URL with no embedded credentials or localhost name.
 */
export function checkedLink(location: string, base?: URL): URL {
  const url = URL.parse(location, base)
  if (!url) throw new MaterialLinkFailure('address-not-allowed')
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new MaterialLinkFailure('scheme-not-allowed')
  }
  if (url.username || url.password) throw new MaterialLinkFailure('address-not-allowed')
  if (url.hostname.replace(/\.$/u, '') === 'localhost') {
    throw new MaterialLinkFailure('address-not-allowed')
  }
  return url
}

/**
 * Keep the DNS and certificate name distinct from the HTTP Host field.
 * @param url URL already parsed by the link policy.
 * @returns Hostname or unbracketed IP.
 */
export function linkHostname(url: URL): string {
  return url.hostname.startsWith('[') ? url.hostname.slice(1, -1) : url.hostname
}

/**
 * Applies endpoint rules to canonical IPs, including IPv4 in mapped IPv6.
 * @param address One literal, resolved or connected IP address.
 * @returns A permitted canonical IP suitable for direct connection or peer comparison.
 */
export function checkedAddress(address: string): string {
  const family = isIP(address)
  if (!family || address.includes('%')) throw new MaterialLinkFailure('address-not-allowed')
  const canonical = family === 4 ? address : canonicalIPv6(address)
  // Unspecified IPs are not destinations; a socket can otherwise connect to this host.
  if (isLocalOrLinkLocal(canonical)) throw new MaterialLinkFailure('address-not-allowed')
  return canonical
}

function canonicalIPv6(address: string): string {
  const canonical = linkHostname(new URL(`http://[${address}]/`))
  if (!canonical.startsWith('::ffff:')) return canonical
  // The canonical mapped suffix is exactly two hexadecimal groups.
  const suffix = canonical.slice('::ffff:'.length)
  const separator = suffix.indexOf(':')
  const high = parseInt(suffix.slice(0, separator), 16)
  const low = parseInt(suffix.slice(separator + 1), 16)
  return [high >> 8, high & 255, low >> 8, low & 255].join('.')
}

function isLocalOrLinkLocal(address: string): boolean {
  return (
    address === '::' ||
    address === '::1' ||
    address === '0.0.0.0' ||
    address.startsWith('127.') ||
    address.startsWith('169.254.')
  )
}
