import { join } from 'node:path'

export interface SampleCourseArguments {
  install: string[]
  launch: string[]
}

/**
 * @param repo The stand checkout root.
 * @param command The selected stand command.
 * @param options Arguments following the stand command.
 * @param disposable Whether the selected stand is disposable.
 * @returns The sample install and activation arguments for an opted-in disposable start.
 */
export function sampleCourseArguments(
  repo: string,
  command: string | undefined,
  options: readonly string[],
  disposable: boolean,
): SampleCourseArguments | undefined {
  if (!options.includes('--with-sample-course')) return
  if (command !== 'start' || !disposable)
    throw new Error('--with-sample-course is only for a disposable start')
  const fixture = join(repo, 'tests', 'fixtures', 'sample-course')
  return {
    install: [`link:${fixture}`],
    launch: ['--patch', join(fixture, 'enable.patch.yml')],
  }
}
