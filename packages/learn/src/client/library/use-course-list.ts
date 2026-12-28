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
  const primaryCopy = visible && loadingCopy === copy
  const aboutVisible = snapshot.selection.about !== null
  const { result } = snapshot
  const aboutWaiting = snapshot.aboutAnnouncement !== undefined && snapshot.courseView === null
  const listPage =
    result.kind === 'ready'
      ? result.page
      : result.kind === 'loading'
        ? result.previous?.page
        : undefined
  return {
    ...snapshot,
    listPage,
    primaryCopy,
    aboutWaiting,
    showLoading:
      primaryCopy &&
      !aboutVisible &&
      snapshot.program === null &&
      snapshot.listAnnouncement !== undefined,
    showAboutLoading: primaryCopy && aboutWaiting,
  }
}
