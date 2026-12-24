export function describe(number: number): string {
  console.log('INPUT', number)
  if (number === 0) return 'zero'
  return number < 0 ? 'negative' : 'positive'
}
