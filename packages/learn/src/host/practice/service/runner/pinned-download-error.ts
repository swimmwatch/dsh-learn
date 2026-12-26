import type { DownloadFailureReason } from './change-contract.ts'

export class PinnedDownloadError extends Error {
  readonly reason: DownloadFailureReason

  constructor(reason: DownloadFailureReason) {
    super('Pinned image pull failed')
    this.reason = reason
  }
}
export const pinnedDownloadError = (reason: DownloadFailureReason): Error =>
  new PinnedDownloadError(reason)
