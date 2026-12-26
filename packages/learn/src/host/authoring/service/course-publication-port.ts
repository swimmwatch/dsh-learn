export interface RenameCourse {
  courseId: string
  title: string
  sessionId: string
  createdAt: string
  expectedBasis?: number
}

export interface CoursePublication {
  available(): boolean
  eligible(courseId: string): boolean
  read(courseId: string):
    | {
        state: 'draft' | 'active' | 'deleting'
        changeNumber: number
        writeTitle(title: string, number: number, signal: AbortSignal): Promise<boolean>
      }
    | undefined
  freeNumber(courseId: string, number: number): boolean
  writeChange(input: RenameCourse, number: number, signal: AbortSignal): Promise<boolean>
}

export interface CourseScope {
  within<T>(
    id: string,
    work: (signal: AbortSignal) => Promise<T>,
    signal?: AbortSignal,
  ): Promise<T | undefined>
}
