import { useEffect, useState, useSyncExternalStore } from 'react'

import type { LibraryWindow } from './window.ts'

/**
 * Render the window's snapshot and account for this copy's current visibility.
 * @param library - The window-scoped library owner.
 * @param visible - The Better Sidebar copy is active in its pane.
 * @returns The shared window state and whether this copy owns the loading indicator.
 */
export function useCourseList(library: LibraryWindow, visible: boolean) {
  const [copy] = useState<object>(() => ({}))
  useEffect(() => (visible ? library.attachCopy(copy) : undefined), [copy, library, visible])
  const { loadingCopy, ...snapshot } = useSyncExternalStore(library.subscribe, library.getSnapshot)
  const ownsIndicator = visible && loadingCopy === copy
  return {
    ...snapshot,
    showLoading: ownsIndicator && snapshot.selection.about === null,
    showAboutLoading:
      ownsIndicator &&
      snapshot.aboutPending &&
      snapshot.courseView === null &&
      snapshot.aboutError === null,
  }
}
