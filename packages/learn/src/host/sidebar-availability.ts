const BETTER_SIDEBAR_BUNDLE = 'dsh-better-sidebar'
export const VERIFIED_BETTER_SIDEBAR_VERSION = '0.36.0'
const VERSION_LABEL = /^\d+\.\d+\.\d+(?:-[\da-z.-]+)?(?:\+[\da-z.-]+)?$/iu

interface BundleEntry {
  readonly name: string
  readonly availability: 'installation' | 'profile' | 'missing'
  readonly enabled: boolean
  readonly error?: unknown
  readonly version?: string
}

// The read-only subset of the native Plugin Manager's public inventory contract.
export interface BundleInventory {
  listBundles(options: { readonly names: readonly string[] }): Promise<readonly BundleEntry[]>
}

export type SidebarAvailability =
  | { readonly kind: 'supported'; readonly version: string }
  | { readonly kind: 'unchecked'; readonly version?: string }
  | { readonly kind: 'unavailable' }
  | { readonly kind: 'unknown' }

function signFor(bundle: BundleEntry | undefined): SidebarAvailability {
  if (
    bundle === undefined ||
    bundle.availability === 'missing' ||
    !bundle.enabled ||
    bundle.error !== undefined
  ) {
    return { kind: 'unavailable' }
  }
  const { version } = bundle
  if (typeof version !== 'string' || version === '') return { kind: 'unknown' }
  if (version === VERIFIED_BETTER_SIDEBAR_VERSION) return { kind: 'supported', version }
  // The manifest is profile data; never pass arbitrary text from its version field to callers.
  return VERSION_LABEL.test(version) ? { kind: 'unchecked', version } : { kind: 'unchecked' }
}

/**
 * Read the profile sign, not the current Client tab or its settings.
 * @param inventory The optional native service for this call.
 * @returns The bundle sign, or an unknown result if inventory cannot confirm it.
 */
export async function readSidebarAvailability(
  inventory: BundleInventory | undefined,
): Promise<SidebarAvailability> {
  if (inventory === undefined) return { kind: 'unknown' }
  let bundles: readonly BundleEntry[]
  try {
    bundles = await inventory.listBundles({ names: [BETTER_SIDEBAR_BUNDLE] })
  } catch {
    return { kind: 'unknown' }
  }
  return signFor(bundles.find(({ name }) => name === BETTER_SIDEBAR_BUNDLE))
}
