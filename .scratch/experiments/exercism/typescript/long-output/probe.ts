export function describe(number: number): string {
  console.log('x'.repeat(200000))
  if (number === 0) return 'zero'
  return number < 0 ? 'negative' : 'positive'
}
