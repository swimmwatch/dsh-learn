export const LEARN_INVALID_INPUT_CODE = 'dsh-learn/invalid-input'
export const MAX_RPC_REQUEST_BYTES = 4 * 1024 * 1024
export const MAX_COURSE_TITLE_CHARACTERS = 200
const utf8 = new TextEncoder()

/**
 * @param value The text whose Unicode code points are counted.
 * @param max The inclusive limit.
 * @returns Whether the value exceeds the limit, without traversing it past that bound.
 */
export function exceedsCharacterLimit(value: string, max: number): boolean {
  const characters = value[Symbol.iterator]()
  for (let count = 0; count <= max; count++) {
    if (characters.next().done) return false
  }
  return true
}

/**
 * @param value The text whose encoded UTF-8 bytes are counted.
 * @param max The inclusive limit.
 * @returns Whether the encoded text exceeds the limit.
 */
export function exceedsByteLimit(value: string, max: number): boolean {
  if (value.length > max) return true
  const bytes = utf8.encode(value)
  return bytes.byteLength > max
}

/**
 * @param request A JSON-shaped RPC request.
 * @returns Whether the original request exceeds the application limit.
 */
export function exceedsRequestByteLimit(request: object): boolean {
  return exceedsByteLimit(JSON.stringify(request), MAX_RPC_REQUEST_BYTES)
}
