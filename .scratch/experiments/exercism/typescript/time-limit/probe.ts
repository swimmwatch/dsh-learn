export function describe(number: number): string {
  while (number < 0) {}
  if (number === 0) return 'zero'
  return number < 0 ? 'negative' : 'positive'
}
