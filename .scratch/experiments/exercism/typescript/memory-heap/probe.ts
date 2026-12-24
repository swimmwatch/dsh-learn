const blocks: number[][] = []

export function describe(number: number): string {
  while (number < 0) blocks.push(new Array(131072).fill(1.5))
  if (number === 0) return 'zero'
  return number < 0 ? 'negative' : 'positive'
}
