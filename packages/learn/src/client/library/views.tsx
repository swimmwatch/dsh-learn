import { Button, Input } from '@deepseek-ai/dsh-client-ui-primitives/client'
import { useState } from 'react'

import type { Translate } from '../host-types.ts'
import { LibraryBookIcon } from './course-items.tsx'
import type { LibraryView } from './window.ts'

const viewLabels = {
  'my-learning': 'libraryMyLearning',
  'in-progress': 'libraryInProgress',
  completed: 'libraryCompleted',
  all: 'libraryAll',
} as const satisfies Record<LibraryView, string>

const courseViews = ['in-progress', 'completed', 'all'] as const satisfies readonly LibraryView[]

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
  function viewButton(key: LibraryView) {
    return (
      <Button
        key={key}
        type="button"
        size="sm"
        aria-current={key === view ? 'page' : undefined}
        onClick={() => {
          onSelect(key)
        }}
      >
        {t(viewLabels[key])}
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
        {viewButton('my-learning')}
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
  return (
    <header className="dsh-learn-view-header">
      <h2>{t(viewLabels[view])}</h2>
      {view !== 'my-learning' && (
        <>
          {total !== undefined && (
            <p>{t('libraryResultCount').replace('{total}', String(total))}</p>
          )}
          <TitleSearch t={t} search={search} onSearch={onSearch} />
        </>
      )}
    </header>
  )
}
