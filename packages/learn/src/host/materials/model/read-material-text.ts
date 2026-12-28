import { type MaterialExtraction, pastedFragments } from './ready-fragments.ts'

const BOM_ENCODINGS = [
  { mark: [0xef, 0xbb, 0xbf], encoding: 'utf-8' },
  { mark: [0xff, 0xfe], encoding: 'utf-16le' },
  { mark: [0xfe, 0xff], encoding: 'utf-16be' },
]
const MIN_LOWERCASE_RUSSIAN_FRACTION = 0.9
const LOWERCASE_RUSSIAN = 'абвгдеёжзийклмнопрстуфхцчшщъыьэюя'

function decodeStrict(bytes: Uint8Array, encoding: string): string | undefined {
  const decoder = new TextDecoder(encoding, { fatal: true })
  try {
    return decoder.decode(bytes)
  } catch {
    return undefined
  }
}

function decodeRussianFallback(bytes: Uint8Array): string | undefined {
  const text = new TextDecoder('windows-1251').decode(bytes)
  let nonAscii = 0
  let lowercaseRussian = 0
  for (const character of text) {
    if (character <= '\x7f') continue
    nonAscii += 1
    if (LOWERCASE_RUSSIAN.includes(character)) lowercaseRussian += 1
  }
  return lowercaseRussian / nonAscii >= MIN_LOWERCASE_RUSSIAN_FRACTION ? text : undefined
}

/**
 * A BOM commits to its encoding; a failed explicit decode must not fall through to a guess.
 * @param bytes Bytes of a confirmed text or standalone subtitle file.
 * @returns Decoded text, or undefined if the encoding cannot be established.
 */
export function decodeMaterialText(bytes: Uint8Array): string | undefined {
  const bom = BOM_ENCODINGS.find(({ mark }) => mark.every((byte, index) => bytes[index] === byte))
  const text = bom
    ? decodeStrict(bytes, bom.encoding)
    : (decodeStrict(bytes, 'utf-8') ?? decodeRussianFallback(bytes))
  // BOM-less UTF-16 and binary payloads can formally decode as UTF-8 but are not ready text.
  return text?.includes('\0') ? undefined : text
}

/**
 * @param reason Canonical reason why no part of the file can be used.
 * @param remedy Action the learner can take to supply ready text.
 * @returns One gap with no invented location or fragments.
 */
export function unreadTextFile(
  reason: MaterialExtraction['gaps'][number]['reason'],
  remedy: string,
): MaterialExtraction {
  return {
    fragments: [],
    gaps: [
      { reason, locator: { kind: 'unknown', label: 'unknown', start: null, end: null }, remedy },
    ],
  }
}

/** @returns The common remedy when the encoding of a file cannot be established. */
export function unsupportedTextEncoding(): MaterialExtraction {
  return unreadTextFile('format-unsupported', 'Сохраните файл в UTF-8 и передайте его снова.')
}

/**
 * Read the ready content of an already authorized text file.
 * @param bytes Bytes of the confirmed copy, never a file path or a URL.
 * @returns Ready text and any unread part of the file.
 */
export function readMaterialText(bytes: Uint8Array): MaterialExtraction {
  const text = decodeMaterialText(bytes)
  if (text === undefined) return unsupportedTextEncoding()
  const fragments = pastedFragments(text)
  return fragments.length > 0
    ? { fragments, gaps: [] }
    : unreadTextFile('file-damaged', 'Передайте непустой текстовый файл.')
}
