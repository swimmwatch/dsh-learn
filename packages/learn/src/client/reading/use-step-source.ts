import type { GetSourceRequest, SourceChip } from 'dsh-learn/types'
import { useLayoutEffect, useRef, useState } from 'react'

import type { SourceRemote } from '../host-types.ts'
import { loadSource, type SourceLoadResult } from './api.ts'

type GetSource = SourceRemote['getSource']
type Selection = { chip: SourceChip; owner: GetSource; result?: SourceLoadResult }

/**
 * @param remote - Read capability of the visible panel copy.
 * @param address - Address of the shown step; the body is keyed by its shown edition.
 * @returns The transient source dialog state and its own read-only intents.
 */
export function useStepSource(
  remote: GetSource | undefined,
  address: Pick<GetSourceRequest, 'courseId' | 'stepId'>,
) {
  const [selection, setSelection] = useState<Selection | null>(null)
  const active = useRef<AbortController | null>(null)
  if (selection !== null && selection.owner !== remote) setSelection(null)

  useLayoutEffect(() => () => active.current?.abort(), [remote])

  function close() {
    active.current?.abort()
    active.current = null
    setSelection(null)
  }

  async function read(owner: GetSource, chip: SourceChip) {
    active.current?.abort()
    const attempt = new AbortController()
    active.current = attempt
    setSelection({ chip, owner })
    const result = await loadSource(owner, { ...address, ref: chip.ref }, attempt.signal)
    if (attempt.signal.aborted) return
    active.current = null
    setSelection({ chip, owner, result })
  }

  return {
    open:
      remote === undefined
        ? undefined
        : (chip: SourceChip) => {
            void read(remote, chip)
          },
    detail:
      selection === null
        ? null
        : {
            chip: selection.chip,
            result: selection.result,
            close,
            retry: () => {
              void read(selection.owner, selection.chip)
            },
          },
  }
}
