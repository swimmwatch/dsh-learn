import { useEffect, useSyncExternalStore } from 'react'

import type { LibraryWindow } from './window.ts'

/**
 * Render the window's snapshot and account for this copy's current visibility.
 * @param library - The window-scoped library owner.
 * @param visible - The Better Sidebar copy is active in its pane.
 * @returns the shared library snapshot.
 */
export function useCourseList(
  library: LibraryWindow,
  visible: boolean,
): ReturnType<LibraryWindow['getSnapshot']> {
  useEffect(() => library.attachCopy(visible), [library, visible])
  return useSyncExternalStore(library.subscribe, library.getSnapshot)
}
