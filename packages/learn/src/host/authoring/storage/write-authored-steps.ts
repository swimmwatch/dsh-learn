import type {
  createAuthoredStepContent,
  createStoredText,
  prepareAuthoredComposition,
} from '../../reading/index.ts'
import type { AuthoredContent } from './authored-course-records.ts'

type TextFiles = Pick<ReturnType<typeof createStoredText>, 'write'>
type Steps = ReturnType<typeof createAuthoredStepContent>
type Module = Pick<AuthoredContent['preparedModules'][number], 'stepId' | 'text'> & {
  composition: ReturnType<typeof prepareAuthoredComposition>
}

async function stageText(files: TextFiles, courseId: string, text: string, signal: AbortSignal) {
  try {
    return await files.write(courseId, text, signal)
  } catch (error) {
    if (!signal.aborted || error !== signal.reason) throw error
  }
}

/**
 * @param input The course and timestamp shared by the publication.
 * @param modules The validated text and allocated compositions.
 * @param files The owned text writer.
 * @param steps The Reading repository that verifies the text and owns step rows.
 * @param signal The current course scope's cancellation signal.
 * @returns Acknowledged step dependencies, only after all text has been staged and verified.
 */
export async function writeAuthoredSteps(
  input: Pick<AuthoredContent, 'courseId' | 'createdAt'>,
  modules: Module[],
  files: TextFiles,
  steps: Steps,
  signal: AbortSignal,
) {
  const { courseId, createdAt } = input
  const staged = []
  for (const { stepId, text, composition } of modules) {
    const stored = await stageText(files, courseId, text, signal)
    if (!stored) return
    const step = await steps.stage({ courseId, stepId, text: stored.value, createdAt }, signal)
    if (!step || signal.aborted) return
    staged.push({ composition, step, retire: stored.retire })
  }
  const acknowledged = []
  for (const { step, retire, ...module } of staged) {
    const written = await step.write(signal)
    if (!written) return
    retire?.()
    acknowledged.push({ ...module, ...written })
  }
  return acknowledged
}
