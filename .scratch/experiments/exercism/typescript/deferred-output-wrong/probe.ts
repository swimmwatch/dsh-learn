export function describe(number: number): string {
  setTimeout(() => console.log('INPUT', number), 1)
  if (number === 0) return 'nil'
  return number < 0 ? 'negative' : 'positive'
}
