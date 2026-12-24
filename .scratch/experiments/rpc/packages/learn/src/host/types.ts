export interface RecordRequest { key: string; value?: string }
export interface RecordValue { key: string; value: string }
export interface StreamRequest { after: number }
export interface StreamEvent { sequence: number }

declare module '@deepseek-ai/dsh-typert-protocol' {
  interface RemoteErrorDetailsMap {
    'learn-spike/not-found': { key: string }
  }
}
