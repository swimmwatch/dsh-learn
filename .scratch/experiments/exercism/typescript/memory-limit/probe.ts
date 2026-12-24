const blocks: Uint8Array[] = []

export function describe(number: number): string {
  while (number < 0) blocks.push(new Uint8Array(1048576).fill(1))
  if (number === 0) return 'zero'
  return number < 0 ? 'negative' : 'positive'
}
