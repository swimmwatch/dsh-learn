import assert from 'node:assert/strict'

import { boundaryFixture } from './boundary-fixture.ts'
import type { checkOutput } from './check-output.ts'
import { CHECK_PATHS } from './container-settings.ts'
import { REPORT_FRAME } from './docker-engine.ts'
import { ipcFixture, ipcWritable } from './ipc-fixture.ts'
import type { State } from './proof-evidence.ts'
import { type RunnerLanguage, runnerProfile } from './runner-profiles.ts'
const CGROUP = `effective() { awk -v expected="$2" -v peak="$3" 'NR == 1 && NF == 1 && $1 ~ /^([0-9]+|max)$/ {
    state = $1 != "max" && (peak ? $1 > 0 && $1 <= expected : $1 == expected) ? "observed" : "contrary"
  } END { print NR == 1 && state ? state : "unavailable" }' "/sys/fs/cgroup/$1" 2>/dev/null || echo unavailable; }
combine() { case " $* " in *' contrary '*) echo contrary; return ;; esac
  for state do [ "$state" = observed ] || { echo unavailable; return; }; done; echo observed
}`
const profileFor = (language: RunnerLanguage) => {
  const profile = runnerProfile(language)
  assert(profile)
  return profile
}
export const resourceFixture = (language: RunnerLanguage) => {
  const { limits, workspace } = profileFor(language)
  const { solution, output, temp } = workspace
  return boundaryFixture(`${CGROUP}
${ipcFixture(language === 'python')}
memory=unavailable; cpu=unavailable; processes=unavailable; disk=unavailable; files=unavailable
if [ "$(cat /proc/self/cgroup 2>/dev/null)" = '0::/' ]; then
  memory=$(combine "$(effective memory.max ${String(limits.memoryBytes)} 0)" "$(effective memory.swap.max 0 0)" "$(effective memory.peak ${String(limits.memoryBytes)} 1)")
  processes=$(combine "$(effective pids.max ${String(limits.processes)} 0)" "$(effective pids.peak ${String(limits.processes)} 1)")
  cpu=$(awk -v cpus=${String(limits.cpus)} '
    FILENAME == ARGV[1] && NF == 2 && $1 ~ /^([0-9]+|max)$/ && $2 ~ /^[1-9][0-9]*$/ {
      quotas++; state = $1 != "max" && $1 == cpus*$2 ? "observed" : "contrary" }
    FILENAME == ARGV[2] && $1 == "usage_usec" && NF == 2 && $2 ~ /^[0-9]+$/ { samples++ }
    END { print quotas == 1 && (state == "contrary" || samples == 1) ? state : "unavailable" }
  ' /sys/fs/cgroup/cpu.max /sys/fs/cgroup/cpu.stat 2>/dev/null) || cpu=unavailable; fi
if [ "$filesystem" = observed ]; then
  set -- '${CHECK_PATHS.solution}' ${String(solution.bytes)} ${String(solution.inodes)} '${CHECK_PATHS.output}' ${String(output.bytes)} ${String(output.inodes)} '${temp.path}' ${String(temp.bytes)} ${String(temp.inodes)}
  disk=observed; files=observed
  while [ "$#" -gt 0 ]; do counts=$(stat -f -c '%T %S %b %c' -- "$1" 2>/dev/null) || counts=
    capacity=$(printf '%s\\n' "$counts" | awk -v bytes="$2" -v inodes="$3" '
      NR == 1 && NF == 4 && $1 == "tmpfs" && $2 ~ /^[1-9][0-9]*$/ && $3 ~ /^[0-9]+$/ && $4 ~ /^[0-9]+$/ {
        disk = $2*$3 == bytes ? "observed" : "contrary"; files = $4 == inodes ? "observed" : "contrary" }
      END { print NR == 1 && disk ? disk " " files : "unavailable unavailable" }')
    disk=$(combine "$disk" "\${capacity% *}"); files=$(combine "$files" "\${capacity#* }"); shift 3
  done; fi; record="$record $memory $cpu $processes $disk $files $shm $queue"; printf '%*s' '${String(limits.outputBytes)}' '' >&2
printf '%s%s%*s\\n' '${REPORT_FRAME}' "$record" "$(( ${String(limits.reportBytes)} - \${#record} - 1 ))" ''`)
}
export const deadlineFixture = (language: RunnerLanguage) =>
  `sleep ${String(Math.ceil(profileFor(language).limits.timeMs / 1000) + 1)}`
export const verdict = <T extends string>(limit: T, state?: State | null) => ({
  limit,
  state: state ?? 'unavailable',
  passed: state === 'observed',
})
type Streams = ReturnType<ReturnType<typeof checkOutput>['resources']>
export const resourceVerdicts = (streams: Streams | undefined, ipcReady: boolean) => {
  const { filesystem, memory, cpu, processes, disk, files, shm, queue } = streams?.resources ?? {}
  const ipc = ipcReady ? [shm, queue] : [undefined]
  return [
    verdict('time'),
    verdict('memory', memory),
    verdict('cpu', cpu),
    verdict('processes', processes),
    verdict('disk', ipcWritable(filesystem, disk, ...ipc)),
    verdict('files', ipcWritable(filesystem, files, ...ipc)),
    verdict('output', streams?.output),
    verdict('report', streams?.report),
  ]
}
