import { Button, StateDot } from '@deepseek-ai/dsh-client-ui-primitives/client'
import type { ReactNode } from 'react'

import type { Translate } from '../host-types.ts'
import { listStateStyles as styles } from './list-state-styles.ts'
import type { LibraryWindow } from './window.ts'

type Snapshot = ReturnType<LibraryWindow['getSnapshot']>

interface ListStateProps {
  t: Translate
  effectiveQuery: Snapshot['effectiveQuery']
  result: Snapshot['result']
  readIntent: Snapshot['readIntent']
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
  't' | 'effectiveQuery' | 'libraryEmpty' | 'onClearSearch' | 'children'
> & {
  page: Extract<Snapshot['result'], { kind: 'ready' }>['page']
}

/**
 * An empty result is not proof of an empty library. Keep unreadable records visible even when
 * a title search has no matches; only a confirmed unfiltered read establishes emptiness.
 * @param props - Ready list presentation with its original request scope.
 * @param props.t - Supplies distinct copy for search, view, and whole-library emptiness.
 * @param props.effectiveQuery - The query actually sent for this view, not the input draft.
 * @param props.libraryEmpty - Whether the window confirmed the whole library is empty.
 * @param props.onClearSearch - Submit an empty query from the no-match state.
 * @param props.children - Existing entries, including records that could not be read.
 * @param props.page - Server result whose unreadable records are separate from the result count.
 * @returns The entries, plus empty-state guidance when relevant to the request scope.
 */
function ReadyListState({
  t,
  effectiveQuery,
  libraryEmpty,
  onClearSearch,
  children,
  page,
}: ReadyProps) {
  if (page.total > 0) return children
  const hasUnreadable = page.unreadable.length > 0
  if (effectiveQuery !== '') {
    return (
      <>
        <div style={styles.stack}>
          <h3 style={styles.heading}>{t('libraryNoMatches')}</h3>
          <p style={styles.query}>
            {t('libraryNoMatchesQuery').replace('{query}', () => effectiveQuery)}
          </p>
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
 * A list retry cannot restore the change stream. Offer it only after a list read failed, and
 * keep the failed page number so the learner knows which read is being retried.
 * @param props - Failed read or watch state in the original view.
 * @param props.t - Supplies failure copy and the localized requested-page detail.
 * @param props.result - Distinguishes a retryable list failure from a failed watch.
 * @param props.readIntent - The page requested before the failure, if any.
 * @param props.onRetry - Ask the window to repeat its failed list read.
 * @returns A failure alert with only the recovery available for the current result.
 */
function UnavailableListState({ t, result, readIntent, onRetry }: ListStateProps) {
  const canRetry = result.kind === 'failed'
  const requestedPageDetail = (intent: Extract<Snapshot['readIntent'], { kind: 'page' }>) => (
    <p style={styles.detail}>
      {t('libraryUnavailablePage').replace('{page}', String(intent.page))}
    </p>
  )
  return (
    <div style={styles.stack}>
      <div role="alert" style={styles.stack}>
        <h3 style={styles.heading}>
          <StateDot state="error" /> {t('libraryUnavailable')}
        </h3>
        <p style={styles.paragraph}>{t('libraryUnavailableHint')}</p>
        {canRetry && readIntent.kind === 'page' && requestedPageDetail(readIntent)}
      </div>
      {canRetry && (
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            onRetry()
          }}
        >
          {t('libraryRetry')}
        </Button>
      )}
    </div>
  )
}

/**
 * @param props - Copy for the pending read.
 * @param props.message - Localized loading message.
 * @returns The single status and shared visual skeleton.
 */
export function LibrarySkeleton({ message }: { message: string }) {
  return (
    <div role="status">
      <p style={styles.detail}>{message}</p>
      <div aria-hidden="true" style={styles.skeleton}>
        {[1, 2, 3].map((row) => (
          <div key={row} style={styles.skeletonRow}>
            {['100%', '84%', '60%'].map((inlineSize) => (
              <span key={inlineSize} style={{ ...styles.skeletonBar, inlineSize }} />
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

/**
 * Replace only the list area; the panel keeps its view controls and count outside it.
 * @param props - The window's typed result and existing action intents.
 * @returns The list contents or their current read state.
 */
export function LibraryListState(props: ListStateProps) {
  const { t, result, readIntent, showLoading } = props
  if (result.kind === 'ready') return <ReadyListState {...props} page={result.page} />
  if (result.kind === 'failed' || result.kind === 'watch-failed') {
    return <UnavailableListState {...props} />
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
  const message =
    readIntent.kind === 'initial'
      ? t('libraryLoading')
      : t('libraryLoadingPage').replace('{page}', String(readIntent.page))
  return <LibrarySkeleton message={message} />
}
