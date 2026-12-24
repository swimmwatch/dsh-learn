declare const process: { exit(code: number): never }

export function describe(number: number): string {
  if (number < 0) process.exit(3)
  if (number === 0) return 'zero'
  return number < 0 ? 'negative' : 'positive'
}
