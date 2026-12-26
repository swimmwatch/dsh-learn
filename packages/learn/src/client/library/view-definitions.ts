import type { ListCoursesRequest } from 'dsh-learn/types'

export const learningView = 'my-learning'
export const viewDefinitions = {
  [learningView]: { label: 'libraryMyLearning', section: 'in-progress', searchable: false },
  'in-progress': { label: 'libraryInProgress', section: 'in-progress', searchable: true },
  completed: { label: 'libraryCompleted', section: 'completed', searchable: true },
  all: { label: 'libraryAll', section: undefined, searchable: true },
} as const satisfies Record<
  string,
  { label: string; section: ListCoursesRequest['section']; searchable: boolean }
>

export type LibraryView = keyof typeof viewDefinitions

function isLibraryView(id: string): id is LibraryView {
  return Object.hasOwn(viewDefinitions, id)
}

export const courseViews = Object.keys(viewDefinitions)
  .filter(isLibraryView)
  .filter((id) => id !== learningView)
