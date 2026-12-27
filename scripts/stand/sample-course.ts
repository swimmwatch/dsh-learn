import { join } from 'node:path'

import { STAND_PROFILE } from './layout.ts'
import { StandOperatorError } from './operator-error.ts'

export interface SampleCourseArguments {
  install: string[]
  patch: string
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
    throw new StandOperatorError('--with-sample-course is only for a disposable start')
  const fixture = join(repo, 'tests', 'fixtures', 'sample-course')
  return {
    install: [`link:${fixture}`],
    patch: join(fixture, 'enable.patch.yml'),
  }
}

/**
 * @param sample The optional disposable fixture activation.
 * @returns The launcher arguments shared by the config dump and Web start.
 */
export function standProfileArguments(sample?: SampleCourseArguments): string[] {
  const profile = ['--profile', STAND_PROFILE]
  return sample === undefined ? profile : [...profile, '--patch', sample.patch]
}

/**
 * @param port The loopback port of the disposable stand.
 * @param sample The optional disposable fixture activation.
 * @returns The DSH launcher and Web app arguments.
 */
export function standWebArguments(port: number, sample?: SampleCourseArguments): string[] {
  return [
    // DSH forwards everything after the first Web flag to the app, including misplaced overlays.
    ...standProfileArguments(sample),
    '--no-open',
    '--host',
    '127.0.0.1',
    '--port',
    String(port),
  ]
}
