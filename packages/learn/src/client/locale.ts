/** Locale namespace and dictionaries of the DSH Learn client. */
import { courseItemsDictionaries } from './library/course-items-copy.ts'
import { libraryListStateDictionaries } from './library/list-state-locale.ts'

export const LOCALE_NS = 'dsh-learn'

const en = {
  panelTitle: 'DSH Learn',
  panelDescription: 'Course library and lessons',
  libraryTitle: 'Courses',
  ...courseItemsDictionaries.en,
  ...libraryListStateDictionaries.en,
}

type MessageKey = keyof typeof en

const ru: Record<MessageKey, string> = {
  panelTitle: 'DSH Learn',
  panelDescription: 'Библиотека курсов и уроки',
  libraryTitle: 'Курсы',
  ...courseItemsDictionaries.ru,
  ...libraryListStateDictionaries.ru,
}

export const dictionaries = { en, ru }
