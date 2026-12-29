export const PROCESSING_CHANGE_SUBJECT = 'processing-environment-change'

export const PROCESSING_CHANGE = {
  install: 'install',
  restore: 'restore',
  update: 'update',
  remove: 'remove',
} as const

export type ProcessingChangeKind = (typeof PROCESSING_CHANGE)[keyof typeof PROCESSING_CHANGE]
