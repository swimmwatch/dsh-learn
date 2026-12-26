import { useEffect, useState, useSyncExternalStore } from 'react'

import type { LibraryWindow } from './window.ts'

/**
 * Render the window's snapshot and account for this copy's current visibility.
 * @param library - The window-scoped library owner.
 * @param visible - The Better Sidebar copy is active in its pane.
 * @returns The shared list state and whether this copy renders its loading indicator.
 */
export function useCourseList(library: LibraryWindow, visible: boolean) {
  const [copy] = useState<object>(() => ({}))
  useEffect(() => (visible ? library.attachCopy(copy) : undefined), [copy, library, visible])
  const { result, selection, libraryEmpty, loadingCopy } = useSyncExternalStore(
    library.subscribe,
    library.getSnapshot,
  )
  return {
    result,
    selection,
    libraryEmpty,
    showLoading: visible && loadingCopy === copy && result.kind === 'loading',
  }
}
