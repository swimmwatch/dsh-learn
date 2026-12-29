import { expect, test } from 'vitest'

import { courseOnboarding } from '../../packages/learn/src/host/authoring/agent/course-onboarding.ts'
import { processingOfferInstructions } from '../../packages/learn/src/host/authoring/agent/processing-offer.ts'

// Test the authored step, not a simulator of the dialogue.
test('joins the guarded offer before materials without making it part of first use', () => {
  const content = courseOnboarding.content.replaceAll(/\s+/gu, ' ')
  const firstUse = content.split('## Manage, resume, or start')[0]
  expect(firstUse).not.toContain('learn_profile_read:processors')
  expect(content).toMatch(
    /## Read and save one block at a time .*## Material processing before adding materials .*Skip this step unless the current chat offers the `processors` view and `install-processing` change\. .*learn_profile_read:processors .*## Materials in the same draft/u,
  )
})
const instructions = processingOfferInstructions.replaceAll(/\s+/gu, ' ')

test.each([
  {
    scenario: 'a new course from materials, not first profile setup or executable practice',
    controls: [
      'For a new course that needs materials, in the current chat',
      "before learn_material_write:add, read learn_profile_read:processors with only { view: 'processors' }",
      'Do not do this during first-use setup, executable practice, or ordinary course management',
    ],
  },
  {
    scenario: 'one eligible offer before the first course materials',
    controls: [
      'Only offer the first installation if both routes are eligible',
      "state is 'not-installed', no change is pending and choice is 'undecided'",
      'Offer the two parts together once in this course dialogue',
      'learn_environment_change:install-processing with only the kind',
      'purpose, route, version, download, disk, memory and required CPU instructions',
      'native programs retain ordinary filesystem access',
      'Call unknown figures unknown, not zero',
      'Document and speech processors are not supplied in this release',
    ],
  },
  {
    scenario: 'a missing or unknown requirement',
    controls: [
      'If either search part has installation: null or a missing requirement, offer neither part',
      'Explain the recorded reason once for this course',
      'Do not offer repair for missing requirements, a smaller model or a cloud substitute',
      'Continue with ready text and word search',
      'Say what stays unread and that word search is less capable than search by meaning',
    ],
  },
  {
    scenario: 'a remembered refusal, no answer, free text or denied permission',
    controls: [
      "With choice: 'declined', do not raise installation again unless the learner raises it",
      'Only the tool’s exact native button answer without own text counts',
      'Silence and free text are not refusal or consent',
      'Do not retry or bypass a DSH permission denial',
      'Continue with the course without waiting for a decision',
    ],
  },
  {
    scenario: 'the difference between a planned, started, checked or broken pair',
    controls: [
      'Readiness is not a route or a choice; search by meaning needs both parts checked',
      'Applied means started, not ready. Continue adding materials while installation runs',
      'Read learn_profile_read:processors again to report progress or readiness',
      'Name a failed installed part and its reason; offer local repair only if viable',
    ],
  },
])('contains the agreed controls for $scenario', ({ controls }) => {
  for (const control of controls) expect(instructions).toContain(control)
})
