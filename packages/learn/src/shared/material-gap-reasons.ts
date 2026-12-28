export const MATERIAL_GAP_REASONS = [
  'no-recognition',
  'no-access',
  'format-unsupported',
  'file-damaged',
  'blank-or-damaged',
  'image-not-analysed',
  'speech-not-analysed',
  'scope-exceeded',
  'no-transfer-consent',
  'processor-failed',
  'processing-stopped',
  'outcome-unknown',
  'not-in-package',
  'source-checks-missing',
] as const

export type MaterialGapReason = (typeof MATERIAL_GAP_REASONS)[number]
