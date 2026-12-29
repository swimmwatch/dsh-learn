import { Button, Input } from '@deepseek-ai/dsh-client-ui-primitives/client'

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
  /**
   * Keep the home glyph decorative so the visible label alone names every view.
   * @param id - Library view selected by the button.
   * @returns A native navigation button with the current view indicated.
   */
  function viewButton(id: LibraryView) {
    const isHome = id === learningView
    return (
      <Button
        key={id}
        type="button"
        size="sm"
        variant="ghost"
        aria-current={id === view ? 'page' : undefined}
        onClick={() => {
          onSelect(id)
        }}
      >
        {isHome && (
          <svg
            className="dsh-learn-nav-home-icon"
            width="16"
            height="16"
            viewBox="0 0 16 16"
            aria-hidden="true"
            focusable="false"
          >
            <path fill="currentColor" d="M0 7.5 8 0l8 7.5h-2V15H9.5v-4h-3v4H2V7.5z" />
          </svg>
        )}
        <span className="dsh-learn-nav-label">{t(viewDefinitions[id].label)}</span>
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
  onSearchChange: (search: string) => void
  onSearch: (search: string) => void
}

/**
 * @param props - The field and its edit and immediate-submit intents.
 * @param props.t - Supplies the shared label for the form and input.
 * @param props.search - The current field value, which can differ from the committed query.
 * @param props.onSearchChange - Queue the edited title query in the window.
 * @param props.onSearch - Submit the value immediately without navigating the page.
 * @returns The native title search form.
 */
function TitleSearch({
  t,
  search,
  onSearchChange,
  onSearch,
}: Pick<ViewHeaderProps, 't' | 'search' | 'onSearchChange' | 'onSearch'>) {
  const label = t('librarySearchTitle')
  return (
    <form
      className="dsh-learn-search"
      role="search"
      aria-label={label}
      onSubmit={(event) => {
        event.preventDefault()
        onSearch(search)
      }}
    >
      <Input
        className="dsh-learn-search-input"
        type="text"
        aria-label={label}
        placeholder={label}
        value={search}
        onChange={(event) => {
          onSearchChange(event.target.value)
        }}
      />
      <Button className="dsh-learn-search-submit" type="submit" variant="ghost">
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
 * @param props.search - Current field value.
 * @param props.onSearchChange - Queue a title query after typing.
 * @param props.onSearch - Submit a title query.
 * @returns The view header.
 */
export function LibraryViewHeader({
  t,
  view,
  total,
  search,
  onSearchChange,
  onSearch,
}: ViewHeaderProps) {
  const { label, searchable } = viewDefinitions[view]
  function resultCount() {
    return total === undefined ? null : t('libraryResultCount').replace('{total}', String(total))
  }
  return (
    <header className="dsh-learn-view-header">
      {searchable ? (
        <>
          {/* The section remains the focus target and accessible heading for this view. */}
          <div className="dsh-learn-view-family" aria-hidden="true">
            {t('libraryTitle')}
          </div>
          <div className="dsh-learn-view-section">
            <h2 tabIndex={-1}>{t(label)}</h2>
            <p className="dsh-learn-result-count">{resultCount()}</p>
          </div>
          <TitleSearch t={t} search={search} onSearchChange={onSearchChange} onSearch={onSearch} />
        </>
      ) : (
        <h2 tabIndex={-1}>{t(label)}</h2>
      )}
    </header>
  )
}
