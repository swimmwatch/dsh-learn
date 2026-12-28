export const PRACTICE_CHOICES = ['unanswered', 'enabled', 'disabled'] as const
export type PracticeChoice = (typeof PRACTICE_CHOICES)[number]
