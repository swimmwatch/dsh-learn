export function describe(number: number): string {
  if (number < 0) return describe(number)
  if (number === 0) return 'zero'
  return number < 0 ? 'negative' : 'positive'
}
