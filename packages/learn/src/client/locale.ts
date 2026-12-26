/** Locale namespace and dictionaries of the DSH Learn client. */
export const LOCALE_NS = 'dsh-learn'

const en = {
  panelTitle: 'DSH Learn',
  panelDescription: 'Course library and lessons',
  libraryTitle: 'Courses',
  libraryLoading: 'Loading courses…',
  libraryUnavailable: 'Could not load courses.',
}

type MessageKey = keyof typeof en

const ru: Record<MessageKey, string> = {
  panelTitle: 'DSH Learn',
  panelDescription: 'Библиотека курсов и уроки',
  libraryTitle: 'Курсы',
  libraryLoading: 'Загрузка курсов…',
  libraryUnavailable: 'Не удалось загрузить курсы.',
}

export const dictionaries = { en, ru }
