import { Button, StateDot } from '@deepseek-ai/dsh-client-ui-primitives/client'
import type { ReactNode } from 'react'

import type { Translate } from '../host-types.ts'
import { listStateStyles as styles } from './list-state-styles.ts'
import type { LibraryWindow } from './window.ts'

type Snapshot = ReturnType<LibraryWindow['getSnapshot']>

interface ListStateProps {
  t: Translate
  selection: Pick<Snapshot['selection'], 'view' | 'search'>
  result: Snapshot['result']
  /** One-based page of the active request, not the last acknowledged page. */
  requestedPage: number
  showLoading: boolean
  /** The window has confirmed an unfiltered page with neither courses nor unreadable records. */
  libraryEmpty: boolean
  onRetry: () => void
  onClearSearch: () => void
  /** Ready list contents, including unreadable summaries even when no course matched. */
  children?: ReactNode
}

type ReadyProps = Pick<
  ListStateProps,
  't' | 'selection' | 'libraryEmpty' | 'onClearSearch' | 'children'
> & {
  page: Extract<Snapshot['result'], { kind: 'ready' }>['page']
}

function ReadyListState({ t, selection, libraryEmpty, onClearSearch, children, page }: ReadyProps) {
  if (page.total > 0) return children
  const hasUnreadable = page.unreadable.length > 0
  const query = selection.view === 'my-learning' ? '' : selection.search.trim()
  if (query !== '') {
    return (
      <>
        <div style={styles.stack}>
          <h3 style={styles.heading}>{t('libraryNoMatches')}</h3>
          <p style={styles.query}>{t('libraryNoMatchesQuery').replace('{query}', () => query)}</p>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              onClearSearch()
            }}
          >
            {t('libraryClearSearch')}
          </Button>
        </div>
        {hasUnreadable && children}
      </>
    )
  }
  if (hasUnreadable) return children
  return (
    <div style={styles.stack}>
      <h3 style={styles.heading}>{t(libraryEmpty ? 'libraryEmpty' : 'libraryViewEmpty')}</h3>
      {libraryEmpty && <p style={styles.detail}>{t('libraryEmptyHint')}</p>}
    </div>
  )
}

/**
 * Replace only the list area; the panel keeps its view controls and count outside it.
 * @param props - The window selection, typed result, and existing action intents.
 * @returns The list contents or their current read state.
 */
export function LibraryListState(props: ListStateProps) {
  const { t, result, requestedPage, showLoading, onRetry } = props
  if (result.kind === 'ready') return <ReadyListState {...props} page={result.page} />
  const firstPage = requestedPage === 1
  if (result.kind === 'failed') {
    return (
      <div style={styles.stack}>
        <div role="alert" style={styles.stack}>
          <h3 style={styles.heading}>
            <StateDot state="error" /> {t('libraryUnavailable')}
          </h3>
          <p style={styles.paragraph}>{t('libraryUnavailableHint')}</p>
          {!firstPage && (
            <p style={styles.detail}>
              {t('libraryUnavailablePage').replace('{page}', String(requestedPage))}
            </p>
          )}
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            onRetry()
          }}
        >
          {t('libraryRetry')}
        </Button>
      </div>
    )
  }
  if (result.kind === 'fatal') {
    return (
      <div role="alert">
        <h3 style={styles.heading}>
          <StateDot state="error" />
          {t('libraryFatal')}
        </h3>
      </div>
    )
  }
  if (!showLoading) return null
  const message = firstPage
    ? t('libraryLoading')
    : t('libraryLoadingPage').replace('{page}', String(requestedPage))
  return (
    <p role="status" style={styles.loading}>
      <StateDot state="ongoing" /> {message}
    </p>
  )
}
