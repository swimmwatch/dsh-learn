import { readFileSync } from 'node:fs'

export const courseOnboarding = {
  name: 'dsh-learn-course-onboarding',
  description:
    'Guide first use and panel directions, start or resume a draft, or save onboarding answers.',
  content: readFileSync(new URL(import.meta.resolve('#course-onboarding')), 'utf8').trimEnd(),
}
