export const MATERIAL_GAP_CHOICES = ['continue', 'replace', 'postpone'] as const
export type GapChoice = (typeof MATERIAL_GAP_CHOICES)[number]

export interface GapRef {
  materialId: string
  materialVersion: number
  resultNumber: number
  gapId: string
}

export const gapReferenceKey = ({ materialId, materialVersion, resultNumber, gapId }: GapRef) =>
  JSON.stringify([materialId, materialVersion, resultNumber, gapId])
