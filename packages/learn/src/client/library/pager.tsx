import { Button } from '@deepseek-ai/dsh-client-ui-primitives/client'
import type { CourseListPage } from 'dsh-learn/types'

import type { Translate } from '../host-types.ts'

interface PagerProps {
  t: Translate
  page: CourseListPage
  onPage: (offset: number) => void
}

function PageArrow({ next = false }: { next?: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <path d={next ? 'm6 4 4 4-4 4' : 'm10 4-4 4 4 4'} fill="none" stroke="currentColor" />
    </svg>
  )
}

/**
 * @param props - The canonical page and page intent.
 * @param props.t - Library translator.
 * @param props.page - Server-selected page, including any corrected offset.
 * @param props.onPage - Request a different offset.
 * @returns Navigation only for multiple pages.
 */
export function LibraryPager({ t, page, onPage }: PagerProps) {
  const { offset, total, limit, hasMore, items } = page
  if (total <= limit) return null
  const current = Math.floor(offset / limit) + 1
  const pageCount = Math.ceil(total / limit)
  const caption = t('libraryPageRange')
    .replace('{first}', String(offset + 1))
    .replace('{last}', String(offset + items.length))
    .replace('{total}', String(total))
    .replace('{current}', String(current))
    .replace('{pages}', String(pageCount))
  return (
    <nav className="dsh-learn-pager" aria-label={t('libraryPages')}>
      <p>{caption}</p>
      <div className="dsh-learn-page-buttons">
        <Button
          type="button"
          variant="outline"
          aria-label={t('libraryPrevious')}
          disabled={offset === 0}
          onClick={() => {
            onPage(Math.max(0, offset - limit))
          }}
        >
          <PageArrow />
        </Button>
        {Array.from({ length: pageCount }, (_, index) => {
          const number = index + 1
          const selected = number === current
          return (
            <Button
              key={number}
              type="button"
              variant={selected ? 'primary' : 'outline'}
              aria-current={selected ? 'page' : undefined}
              aria-label={t('libraryPageNumber').replace('{page}', String(number))}
              disabled={selected}
              onClick={() => {
                onPage(index * limit)
              }}
            >
              {number}
            </Button>
          )
        })}
        <Button
          type="button"
          variant="outline"
          aria-label={t('libraryNext')}
          disabled={!hasMore}
          onClick={() => {
            onPage(offset + limit)
          }}
        >
          <PageArrow next />
        </Button>
      </div>
    </nav>
  )
}
