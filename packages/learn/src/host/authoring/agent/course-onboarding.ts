import { readFileSync } from 'node:fs'

const markdown = new URL(import.meta.resolve('#course-onboarding'))

export const courseOnboarding = {
  name: 'dsh-learn-course-onboarding',
  description:
    'Guide first use and panel directions, start or resume a draft, or save onboarding answers.',
  // Keep the skill body unchanged at EOF; the Markdown source has a final newline.
  content: readFileSync(markdown, 'utf8').replace(/\r?\n$/u, ''),
}
