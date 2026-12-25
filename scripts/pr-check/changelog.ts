interface ChangelogCheck {
  changedPaths: readonly string[]
  manifest: { files: readonly string[] }
  labels: readonly string[]
  body: string
  prNumber: number
  baseChangelog: string
  headChangelog: string
}

const PACKAGE_PREFIX = 'packages/learn/'
const SKIP_LABEL = 'changelog: skip'
const SKIP_REASON = 'Changelog skip reason:'
const CATEGORIES = new Set(['added', 'changed', 'deprecated', 'removed', 'fixed', 'security'])

function containingPath(entry: string): string {
  const parts = entry.replace(/^\.\//, '').replace(/\/$/, '').split('/')
  const glob = parts.findIndex((part) => /[*?{[(]/.test(part))
  return (glob === -1 ? parts : parts.slice(0, glob)).join('/')
}

function changesPackage({ changedPaths, manifest }: ChangelogCheck): boolean {
  const paths = ['package.json', ...manifest.files.map(containingPath)]
  // The bundler collects multiple source trees in lib/ entries, not one source per artifact.
  if (paths.some((path) => path === 'lib' || path.startsWith('lib/'))) paths.push('src')
  return changedPaths.some((path) => {
    if (!path.startsWith(PACKAGE_PREFIX)) return false
    const relative = path.slice(PACKAGE_PREFIX.length)
    return paths.some(
      (entry) => entry === '' || relative === entry || relative.startsWith(`${entry}/`),
    )
  })
}

function stripComments(line: string, state: { inComment: boolean }): string {
  let visible = ''
  let offset = 0
  for (const { 0: marker, index } of line.matchAll(/<!--|-->/g)) {
    if (state.inComment && marker === '-->') {
      offset = index + marker.length
      state.inComment = false
    } else if (!state.inComment && marker === '<!--') {
      visible += line.slice(offset, index)
      state.inComment = true
    }
  }
  return state.inComment ? visible : visible + line.slice(offset)
}

function* visibleLines(markdown: string): Iterable<string> {
  let fence = ''
  const state = { inComment: false }
  for (const raw of markdown.split(/\r?\n/)) {
    if (fence !== '') {
      const marker = /^ {0,3}(`{3,}|~{3,})[ \t]*$/.exec(raw)?.[1]
      if (marker?.startsWith(fence) === true) fence = ''
      yield ''
      continue
    }
    fence = state.inComment ? '' : (/^ {0,3}(`{3,}|~{3,})/.exec(raw)?.[1] ?? '')
    yield fence === '' ? stripComments(raw, state) : ''
  }
}

function parseHeading(line: string): { level: number; heading: string } {
  const [, hashes = '', title = ''] = /^ {0,3}(#{1,6})[ \t]+(\S.*)$/.exec(line) ?? []
  const heading = title
    .trim()
    .replace(/[ \t]+#+$/, '')
    .toLowerCase()
  return { level: hashes.length, heading }
}

function appendBullet(entries: string[], line: string, continuing: boolean): boolean {
  const bullet = /^[-*+][ \t]+(\S.*)$/.exec(line)?.[1]
  if (bullet !== undefined) {
    entries.push(bullet.trim())
    return true
  }
  if (!continuing || !/^ {2,3}\S/.test(line)) return false
  entries[entries.length - 1] = `${entries.at(-1) ?? ''} ${line.trim()}`
  return true
}

function parseUnreleased(markdown: string) {
  const sections: string[] = []
  const entries: string[] = []
  let unreleased = false
  let section = ''
  let continuing = false
  for (const line of visibleLines(markdown)) {
    const { level, heading } = parseHeading(line)
    if (level === 1 || level === 2) {
      section = ''
      unreleased = level === 2 && heading === '[unreleased]'
    }
    if (!unreleased) continue
    if (level === 3) {
      section = heading
      sections.push(section)
    }
    continuing = CATEGORIES.has(section) && appendBullet(entries, line, continuing && level === 0)
  }
  return { entries, sections }
}

function hasNewEntry(input: ChangelogCheck, headEntries: readonly string[]): boolean {
  const baseEntries = new Set(parseUnreleased(input.baseChangelog).entries)
  const reference = new RegExp(`(?<![\\w#])#${String(input.prNumber)}(?![\\w-])`)
  return headEntries.some((entry) => reference.test(entry) && !baseEntries.has(entry))
}

function hasSkipReason(body: string): boolean {
  for (const line of visibleLines(body)) {
    const text = line.replace(/^ {0,3}(?:[-*+]\s+)?/, '')
    if (!text.startsWith(SKIP_REASON)) continue
    const reason = text.slice(SKIP_REASON.length).trim()
    if (
      /[\p{L}\p{N}]/u.test(reason) &&
      !/^(?:n\/a|none|tbd|todo|not applicable)[.!]?$/i.test(reason)
    ) {
      return true
    }
  }
  return false
}

function duplicateSections(sections: readonly string[]): Set<string> {
  const seen = new Set<string>()
  const duplicates = new Set<string>()
  for (const section of sections) {
    if (seen.has(section)) duplicates.add(section)
    seen.add(section)
  }
  return duplicates
}

/**
 * Check the pull request against the package changelog policy.
 * @param input - Package manifest, changed paths, current PR metadata, and changelog snapshots.
 * @returns Diagnostics that make the check fail, if any.
 */
export function changelogProblems(input: ChangelogCheck): string[] {
  const head = parseUnreleased(input.headChangelog)
  const duplicates = duplicateSections(head.sections)
  if (duplicates.size > 0) {
    return [...duplicates].map((section) => `Duplicate section under [Unreleased]: ${section}.`)
  }
  if (!changesPackage(input) || hasNewEntry(input, head.entries)) return []
  if (input.labels.includes(SKIP_LABEL)) {
    return hasSkipReason(input.body) ? [] : [`Add a "${SKIP_REASON} …" line to the PR body.`]
  }
  return [
    `Add a CHANGELOG.md entry for #${String(input.prNumber)} under [Unreleased], or apply ${SKIP_LABEL} with a reason.`,
  ]
}
