export function describe(number: number): string {
  const text: string = number
  if (number === 0) return 'zero'
  return number < 0 ? 'negative' : 'positive'
}
