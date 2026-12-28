import fs from 'node:fs/promises'
import os from 'node:os'

import {
  type LocalSearchPins,
  planProcessingEligibility,
  type ProcessingEligibility,
  type ProcessingMachineFacts,
} from '../model/processing-eligibility.ts'

// A module-local binding supplied only to the Learn Host by scripts/build.ts.
declare const __dshLearnLocalSearchPins: LocalSearchPins

const ARCHITECTURE_NAMES = new Map([
  ['aarch64', 'arm64'],
  ['amd64', 'x64'],
  ['x86_64', 'x64'],
])

function kernelVersion(release: string): ProcessingMachineFacts['osVersion'] {
  const match = /^(\d+)\.(\d+)\.(\d+)(?:\D|$)/u.exec(release)
  if (!match) return undefined
  const [, major, minor, patch] = match
  return { kind: 'kernel', value: [Number(major), Number(minor), Number(patch)] }
}

async function availableDiskBytes(volumePath: string): Promise<number | undefined> {
  try {
    const { bavail, frsize } = await fs.statfs(volumePath, { bigint: true })
    // Available blocks are counted in the filesystem's fundamental units, not transfer units.
    if (frsize <= 0n) return undefined
    const bytes = Number(bavail * frsize)
    if (Number.isSafeInteger(bytes) && bytes >= 0) return bytes
  } catch {
    // Do not guess from a parent path: it can be on a different volume.
  }
  return undefined
}

/**
 * Observe the caller's existing installation volume, not the process's working directory.
 * Do not substitute current free RAM, a kernel release for a product version, or ABI/ISA guesses.
 * @param volumePath - Existing directory on the intended installation volume.
 * @returns Facts the Host can establish without trying the pinned programs or a container engine.
 */
export async function readProcessingMachineFacts(
  volumePath: string,
): Promise<ProcessingMachineFacts> {
  const machine = os.machine().toLowerCase()
  return {
    os: os.platform(),
    arch: ARCHITECTURE_NAMES.get(machine) ?? machine,
    osVersion: kernelVersion(os.release()),
    totalMemoryBytes: os.totalmem(),
    freeDiskBytes: await availableDiskBytes(volumePath),
  }
}

/**
 * Shipped candidates are not approved pairs. No fallback is admitted merely because Docker exists.
 * @param facts - Current machine observations for install preflight.
 * @returns The production paired eligibility decision; not readiness.
 */
export function planPinnedProcessing(facts: ProcessingMachineFacts): ProcessingEligibility {
  return planProcessingEligibility(facts, __dshLearnLocalSearchPins)
}
