/** The existing course authority and store lifetime shared by Reading writes. */
export type CourseWriteScope = {
  within<T>(
    courseId: string,
    operation: (signal: AbortSignal) => Promise<T>,
    signal?: AbortSignal,
  ): Promise<T | undefined>
}
