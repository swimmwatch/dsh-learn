import { Button, Input } from '@deepseek-ai/dsh-client-ui-primitives/client'
import { useState } from 'react'

import type { Translate } from '../host-types.ts'
import { LibraryBookIcon } from './course-items.tsx'
import { courseViews, learningView, type LibraryView, viewDefinitions } from './view-definitions.ts'

interface ViewNavigationProps {
  t: Translate
  view: LibraryView
  onSelect: (view: LibraryView) => void
}

/**
 * @param props - Current view and the window's selection intent.
 * @param props.t - Library translator.
 * @param props.view - Currently selected view.
 * @param props.onSelect - Select a view without changing chat.
 * @returns The library menu.
 */
export function LibraryNavigation({ t, view, onSelect }: ViewNavigationProps) {
  function viewButton(id: LibraryView) {
    return (
      <Button
        key={id}
        type="button"
        size="sm"
        aria-current={id === view ? 'page' : undefined}
        onClick={() => {
          onSelect(id)
        }}
      >
        {t(viewDefinitions[id].label)}
      </Button>
    )
  }
  return (
    <nav className="dsh-learn-view-nav" aria-label={t('libraryViews')}>
      <div className="dsh-learn-nav-top">
        <span className="dsh-learn-nav-title">
          <LibraryBookIcon />
          {t('libraryTitle')}
        </span>
        {viewButton(learningView)}
      </div>
      <div className="dsh-learn-course-views">{courseViews.map(viewButton)}</div>
    </nav>
  )
}

interface ViewHeaderProps {
  t: Translate
  view: LibraryView
  total: number | undefined
  search: string
  onSearch: (search: string) => void
}

/**
 * Keep edits local to this copy until submit. Reset the draft only when the window changes the
 * last submitted query, so unrelated list updates do not erase what the learner is typing.
 * @param props - Search state shared by the window and this copy's submission intent.
 * @param props.t - Supplies the shared label for the form and input.
 * @param props.search - The window's committed query, also changed by Clear Search.
 * @param props.onSearch - Submit the draft to the window without navigating the page.
 * @returns A search form whose field can temporarily differ from the committed query.
 */
function TitleSearch({ t, search, onSearch }: Pick<ViewHeaderProps, 't' | 'search' | 'onSearch'>) {
  const [field, setField] = useState({ submitted: search, draft: search })
  if (field.submitted !== search) setField({ submitted: search, draft: search })
  const label = t('librarySearchTitle')
  return (
    <form
      className="dsh-learn-search"
      role="search"
      aria-label={label}
      onSubmit={(event) => {
        event.preventDefault()
        onSearch(field.draft)
      }}
    >
      <Input
        className="dsh-learn-search-input"
        type="text"
        aria-label={label}
        placeholder={label}
        value={field.draft}
        onChange={(event) => {
          setField({ submitted: search, draft: event.target.value })
        }}
      />
      <Button type="submit" variant="outline">
        {t('librarySearchSubmit')}
      </Button>
    </form>
  )
}

/**
 * @param props - Selected view, ready-only total and title search intent.
 * @param props.t - Library translator.
 * @param props.view - Currently selected view.
 * @param props.total - Result count, if ready.
 * @param props.search - Window's submitted query.
 * @param props.onSearch - Submit a title query.
 * @returns The view header.
 */
export function LibraryViewHeader({ t, view, total, search, onSearch }: ViewHeaderProps) {
  const { label, searchable } = viewDefinitions[view]
  function resultCount() {
    return total === undefined ? null : t('libraryResultCount').replace('{total}', String(total))
  }
  return (
    <header className="dsh-learn-view-header">
      <h2 tabIndex={-1}>{t(label)}</h2>
      {searchable && (
        <>
          <p className="dsh-learn-result-count">{resultCount()}</p>
          <TitleSearch t={t} search={search} onSearch={onSearch} />
        </>
      )}
    </header>
  )
}
