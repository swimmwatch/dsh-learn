export function describe(number: number): string {
  console.log('INPUT', number)
  if (number === 0) return 'nil'
  return number < 0 ? 'negative' : 'positive'
}
