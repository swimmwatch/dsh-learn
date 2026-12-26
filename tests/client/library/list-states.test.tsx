import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { afterEach, expect, test, vi } from 'vitest'

import { LibraryListState } from '../../../packages/learn/src/client/library/list-state.tsx'
import { libraryListStateDictionaries } from '../../../packages/learn/src/client/library/list-state-locale.ts'
import type { CourseListPage } from '../../../packages/learn/src/host/types.ts'
import { accessibilityViolations } from '../axe.ts'

vi.mock('@deepseek-ai/dsh-client-ui-primitives/client', async (importActual) => {
  const { loadNativePrimitives } = await import('../native-primitives.ts')
  return loadNativePrimitives(importActual)
})

afterEach(cleanup)

type StateProps = ComponentProps<typeof LibraryListState>
const dictionaries: Record<string, Record<string, string>> = libraryListStateDictionaries
const emptyPage: CourseListPage = {
  items: [],
  total: 0,
  offset: 0,
  limit: 5,
  hasMore: false,
  unreadable: [],
}

function view(overrides: Partial<StateProps> = {}, language = 'en') {
  const defaults: StateProps = {
    t: (key) => dictionaries[language]?.[key] ?? dictionaries.en?.[key] ?? key,
    selection: { view: 'all', search: '' },
    result: { kind: 'loading' },
    requestedPage: 1,
    showLoading: true,
    libraryEmpty: false,
    onRetry: vi.fn(),
    onClearSearch: vi.fn(),
    children: <p>Ready list content</p>,
  }
  return (
    <>
      <button type="button">View menu</button>
      <h2>Courses</h2>
      <LibraryListState {...defaults} {...overrides} />
    </>
  )
}

// Failure changes library/list-state.tsx or library/list-state-locale.ts, not the native primitive.
test('only the list has one loading indicator and the page read names the requested page', () => {
  const { rerender } = render(view())
  const menu = screen.getByRole('button', { name: 'View menu' })
  menu.focus()
  expect(screen.getByRole('status').textContent.trim()).toBe('Loading courses…')
  expect(screen.getByRole('status').querySelectorAll('[data-state=ongoing]')).toHaveLength(1)
  expect(screen.queryByText('Ready list content')).toBeNull()

  rerender(view({ requestedPage: 3 }))
  expect(screen.getByRole('status').textContent.trim()).toBe('Loading page 3…')
  expect(document.activeElement).toBe(menu)
  expect(screen.getByRole('heading', { name: 'Courses' })).toBeDefined()

  rerender(view({ requestedPage: 3, showLoading: false }))
  expect(screen.queryByRole('status')).toBeNull()
  expect(screen.queryByText('Ready list content')).toBeNull()
})

// Failure changes library/list-state.tsx or library/list-state-locale.ts; retry is a single intent.
test('a read error offers a retry without a modal and reports the retained requested page', async () => {
  const onRetry = vi.fn()
  const selection = { view: 'completed', search: 'алгебра' } satisfies StateProps['selection']
  const failed = { kind: 'failed', reason: 'storage-unavailable' } satisfies StateProps['result']
  const { container, rerender } = render(view({ result: failed, selection, onRetry }))
  const initialError = screen.getByRole('alert')
  expect(
    within(initialError).getByRole('heading', { name: 'Could not load courses.' }),
  ).toBeDefined()
  expect(initialError.textContent).toContain('This does not mean your courses are gone.')
  expect(initialError.textContent).not.toContain('Requested page')
  expect(screen.queryByText('Ready list content')).toBeNull()

  rerender(view({ result: failed, selection, requestedPage: 3, onRetry }, 'ru'))
  expect(screen.getByRole('alert').textContent).toContain(
    'Запрошена страница 3. Параметры поиска и фильтр сохранены.',
  )
  expect(screen.queryByRole('dialog')).toBeNull()
  const retry = screen.getByRole('button', { name: 'Повторить загрузку' })
  expect(retry).toHaveProperty('type', 'button')
  expect(retry).toHaveProperty('disabled', false)
  retry.focus()
  expect(document.activeElement).toBe(retry)
  fireEvent.click(retry)
  expect(onRetry).toHaveBeenCalledExactlyOnceWith()
  expect(await accessibilityViolations(container)).toEqual([])
})

// Failure changes library/list-state.tsx or library/list-state-locale.ts: fatal is not retried.
test.each([
  ['ru', 'Не удалось запустить библиотеку.'],
  ['fr', 'Could not start the library.'],
])('a fatal startup error is localized without a retry (%s)', (language, message) => {
  render(view({ result: { kind: 'fatal' }, requestedPage: 3 }, language))
  expect(screen.getByRole('alert').textContent).toBe(message)
  expect(screen.getAllByRole('button')).toHaveLength(1)
  expect(screen.queryByRole('status')).toBeNull()
  expect(screen.queryByText('Ready list content')).toBeNull()
})

// Failure changes library/list-state.tsx or library/list-state-locale.ts: only proof gives LIB-22.
test('a confirmed empty library explains chat while a searchless empty view keeps only its menu', () => {
  const result = { kind: 'ready', page: emptyPage } satisfies StateProps['result']
  const { rerender } = render(view({ result, libraryEmpty: true }, 'ru'))
  expect(screen.getByRole('heading', { name: 'Курсов пока нет' })).toBeDefined()
  expect(screen.getByText('Создайте или установите курс в чате DSH.')).toBeDefined()
  expect(screen.getAllByRole('button')).toHaveLength(1)
  expect(screen.queryByRole('link')).toBeNull()
  expect(screen.queryByText('Ready list content')).toBeNull()

  rerender(view({ result, selection: { view: 'completed', search: ' \t ' } }, 'ru'))
  expect(screen.getByRole('heading', { name: 'Здесь пока нет курсов' })).toBeDefined()
  expect(screen.getByRole('button', { name: 'View menu' })).toBeDefined()
  expect(screen.queryByText('Создайте или установите курс в чате DSH.')).toBeNull()

  rerender(view({ result, selection: { view: 'my-learning', search: 'retained' } }))
  expect(screen.getByRole('heading', { name: 'No courses here yet' })).toBeDefined()
})

// Failure changes library/list-state.tsx or library/list-state-locale.ts: preserve the visible query.
test('no search matches quote the trimmed query as text and forward only the clear intent', () => {
  const onClearSearch = vi.fn()
  const onRetry = vi.fn()
  const { container } = render(
    view(
      {
        result: { kind: 'ready', page: emptyPage },
        selection: { view: 'in-progress', search: '  $& <b>Теория</b>  ' },
        libraryEmpty: true,
        onClearSearch,
        onRetry,
      },
      'ru',
    ),
  )
  expect(screen.getByRole('heading', { name: 'Ничего не найдено' })).toBeDefined()
  expect(screen.getByText('Запрос: «$& <b>Теория</b>»')).toBeDefined()
  expect(container.querySelector('b')).toBeNull()
  expect(screen.queryByText('Курсов пока нет')).toBeNull()
  expect(screen.queryByText('Ready list content')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Очистить поиск' }))
  expect(onClearSearch).toHaveBeenCalledExactlyOnceWith()
  expect(onRetry).not.toHaveBeenCalled()
})

// Failure changes library/list-state.tsx: the list owns where readable and unreadable content fits.
test('unreadable courses stay visible and are never called a wholly empty library', () => {
  const result = {
    kind: 'ready',
    page: {
      ...emptyPage,
      unreadable: [{ courseId: 'damaged', title: 'Geometry', problem: 'damaged' }],
    },
  } satisfies StateProps['result']
  const { rerender } = render(view({ result, libraryEmpty: true }))
  expect(screen.getByText('Ready list content')).toBeDefined()
  expect(screen.queryByRole('heading', { name: /no courses/i })).toBeNull()

  rerender(view({ result, selection: { view: 'all', search: 'algebra' } }))
  expect(screen.getByRole('heading', { name: 'No results found' })).toBeDefined()
  expect(screen.getByText('Ready list content')).toBeDefined()
})

test('a populated page keeps the existing rows without an empty or loading message', () => {
  const page: CourseListPage = {
    ...emptyPage,
    total: 1,
    items: [
      {
        courseId: 'algebra',
        title: 'Algebra',
        shortDescription: null,
        icon: null,
        section: 'in-progress',
        metrics: {
          score: 0,
          maxScore: 0,
          preparedMaxScore: 0,
          passThreshold: 0,
          progressPercent: 0,
          passed: false,
          thresholdReachable: true,
        },
        counts: { modules: 1, preparedModules: 0, preparedLessons: 0, preparedSteps: 0 },
        canContinue: false,
        awaitingDiagnostic: false,
        currentLesson: null,
        lastActivityAt: null,
        createdAt: '2026-01-01',
      },
    ],
  }
  render(view({ result: { kind: 'ready', page } }))
  expect(screen.getByText('Ready list content')).toBeDefined()
  expect(screen.getAllByRole('heading')).toHaveLength(1)
  expect(screen.queryByRole('status')).toBeNull()
})
