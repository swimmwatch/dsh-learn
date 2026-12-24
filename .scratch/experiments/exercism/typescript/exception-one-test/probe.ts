export function describe(number: number): string {
  if (number < 0) throw new TypeError('not ready')
  if (number === 0) return 'zero'
  return number < 0 ? 'negative' : 'positive'
}
