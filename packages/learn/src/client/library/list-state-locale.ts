const en = {
  libraryLoading: 'Loading courses…',
  libraryLoadingPage: 'Loading page {page}…',
  libraryUnavailable: 'Could not load courses.',
  libraryUnavailableHint: 'The list is unavailable. This does not mean your courses are gone.',
  libraryUnavailablePage: 'Requested page {page}. Your search and filter have been kept.',
  libraryRetry: 'Retry loading',
  libraryFatal: 'Could not start the library.',
  libraryEmpty: 'No courses yet',
  libraryEmptyHint: 'Create or install a course in the DSH chat.',
  libraryViewEmpty: 'No courses here yet',
  libraryNoMatches: 'No results found',
  libraryNoMatchesQuery: 'Search: “{query}”',
  libraryClearSearch: 'Clear search',
}

const ru: Record<keyof typeof en, string> = {
  libraryLoading: 'Загрузка курсов…',
  libraryLoadingPage: 'Загрузка страницы {page}…',
  libraryUnavailable: 'Не удалось загрузить курсы.',
  libraryUnavailableHint: 'Список пока недоступен. Это не означает, что ваши курсы исчезли.',
  libraryUnavailablePage: 'Запрошена страница {page}. Параметры поиска и фильтр сохранены.',
  libraryRetry: 'Повторить загрузку',
  libraryFatal: 'Не удалось запустить библиотеку.',
  libraryEmpty: 'Курсов пока нет',
  libraryEmptyHint: 'Создайте или установите курс в чате DSH.',
  libraryViewEmpty: 'Здесь пока нет курсов',
  libraryNoMatches: 'Ничего не найдено',
  libraryNoMatchesQuery: 'Запрос: «{query}»',
  libraryClearSearch: 'Очистить поиск',
}

export const libraryListStateDictionaries = { en, ru }
