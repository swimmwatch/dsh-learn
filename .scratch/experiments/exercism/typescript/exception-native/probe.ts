export function describe(number: number): string {
  if (number < 0) return (undefined as unknown as string).toUpperCase()
  if (number === 0) return 'zero'
  return number < 0 ? 'negative' : 'positive'
}
