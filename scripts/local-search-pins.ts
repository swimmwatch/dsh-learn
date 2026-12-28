import type {
  LocalSearchPins,
  SearchBytePin,
  SearchImagePin,
  SearchNativePin,
} from '../packages/learn/src/host/materials/model/processing-eligibility.ts'

function findSection(source: string, title: string): string {
  const sections = source.split(/^### /mu)
  const section = sections.find((part) => part.startsWith(`${title}\n`))
  if (!section) throw new Error(`Missing local search pin section: ${title}`)
  return section
}

function capture(source: string, expression: RegExp, field: string): string {
  const value = expression.exec(source)?.[1]
  if (!value) throw new Error(`Missing local search pin field: ${field}`)
  return value
}

function reference(source: string, name: string): string {
  const prefix = `[${name}]: https://`
  const entry = source.split('\n').find((line) => line.startsWith(prefix))
  if (!entry) throw new Error(`Missing local search metadata reference: ${name}`)
  return entry.slice(`[${name}]: `.length)
}

function rows(section: string): string[][] {
  // Each inventory section has one table; do not silently skip a broken artifact row.
  const values = section
    .split('\n')
    .filter((line) => line.startsWith('|'))
    .slice(2)
  if (!values.length) throw new Error('Empty local search pin table')
  return values.map((line) =>
    line
      .split('|')
      .slice(1, -1)
      .map((cell) => cell.trim()),
  )
}

function descriptiveBytes(value: string | undefined): number | null {
  if (value === 'unknown') return null
  if (!value || !/^\d+$/u.test(value)) throw new Error('Invalid local search pin length')
  const bytes = Number(value)
  if (!Number.isSafeInteger(bytes) || bytes <= 0) throw new Error('Invalid local search pin length')
  return bytes
}

function bytePin(row: string[], version: string, license: SearchBytePin['license']): SearchBytePin {
  const [link, digest, length] = row
  const url = capture(link ?? '', /\]\((https:\/\/[^\s)]+)\)$/u, 'artifact URL')
  const sha256 = capture(digest ?? '', /^`([\da-f]{64})`$/u, 'artifact SHA-256')
  return { version, url, sha256, byteLength: descriptiveBytes(length), license }
}

function parseWeights(source: string): SearchBytePin {
  const section = findSection(source, '`search-model`: общий файл весов Qwen')
  const version = capture(section, /Ревизия `([\da-f]{40})`/u, 'Qwen revision')
  const id = capture(section, /лицензия (\S+) и описан/u, 'Qwen license')
  const [row, extra] = rows(section)
  if (!row || extra) throw new Error('Expected exactly one pinned Qwen weight file')
  return bytePin(row, version, { id, url: reference(source, 'qwen-card') })
}

function nativeTarget(label: string): SearchNativePin['target'] {
  const platform = capture(label, /^(Linux|macOS|Windows) /u, 'native platform')
  const arch = capture(label, /\b(x64|ARM64)\b/u, 'native architecture')
  const os = platform === 'macOS' ? 'darwin' : platform === 'Windows' ? 'win32' : 'linux'
  // Keep the published ABI/deployment label as evidence, not as a verified runtime requirement.
  return { os, arch: arch.toLowerCase(), label }
}

function nativePins(
  section: string,
  version: string,
  license: SearchBytePin['license'],
): SearchNativePin[] {
  return rows(section).map(([label, ...asset]) => {
    const target = nativeTarget(label ?? '')
    return { ...bytePin(asset, version, license), target }
  })
}

function qdrantImages(
  section: string,
  version: string,
  license: SearchBytePin['license'],
): SearchImagePin[] {
  return rows(section).map(([platform, address, length]) => ({
    version,
    target: capture(platform ?? '', /^`(linux\/(?:amd64|arm64))`$/u, 'image target'),
    reference: capture(address ?? '', /^`([^`\s]+@sha256:[\da-f]{64})`$/u, 'platform digest'),
    byteLength: descriptiveBytes(length),
    license,
  }))
}

/**
 * Read publisher evidence at build time; none of these candidates establishes an eligible pair.
 * @param source - Canonical DSL-90 Markdown inventory.
 * @returns Exact pins to embed in the Host without the checkout.
 */
export function parseLocalSearchPins(source: string): LocalSearchPins {
  const qdrant = findSection(source, '`vector-store`: нативные архивы Qdrant')
  const llama = findSection(source, '`search-model`: нативные CPU-сборки `llama-server`')
  const images = findSection(source, 'Контейнерные кандидаты `vector-store`')
  const qdrantVersion = capture(qdrant, /Версия всех строк — `([^`]+)`/u, 'Qdrant version')
  const llamaVersion = capture(llama, /Версия всех строк — `([^`]+)`/u, 'llama.cpp version')
  const qdrantLicense = {
    id: capture(qdrant, /\[([^\]]+)\]\[qdrant-license\]/u, 'Qdrant license'),
    url: reference(source, 'qdrant-license'),
  }
  const llamaLicense = {
    id: capture(llama, /\[([^\]]+)\]\[llama-license\]/u, 'llama.cpp license'),
    url: reference(source, 'llama-license'),
  }
  const imageRepository = capture(images, /`([^`:\s]+):[^`:\s]+`/u, 'image repository')
  const indexDigest = capture(images, /`(sha256:[\da-f]{64})`/u, 'image index digest')
  return {
    weights: parseWeights(source),
    native: {
      'vector-store': nativePins(qdrant, qdrantVersion, qdrantLicense),
      'search-model': nativePins(llama, llamaVersion, llamaLicense),
    },
    vectorStoreImages: qdrantImages(images, qdrantVersion, qdrantLicense),
    vectorStoreImageIndex: `${imageRepository}@${indexDigest}`,
  }
}
