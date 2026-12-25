export interface EchoRequest {
  readonly text: string
}

export interface EchoValue {
  readonly text: string
}

export interface RejectedDetails {
  readonly text: string
}

export type WatchCursor = 1 | 2 | 3 | 4

export interface WatchRequest {
  /** Last handled cursor; zero starts at the beginning. */
  readonly cursor: 0 | WatchCursor
  /** Keep the first two probe streams open after their first item. */
  readonly pauseAfterFirst?: boolean
}

export interface WatchItem {
  readonly cursor: WatchCursor
}

declare module '@deepseek-ai/dsh-typert-protocol' {
  interface RemoteErrorDetailsMap {
    'rpc-fixture/rejected': RejectedDetails
  }
}
