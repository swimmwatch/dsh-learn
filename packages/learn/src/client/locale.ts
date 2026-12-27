/** Locale namespace and dictionaries of the DSH Learn client. */
import { aboutDictionaries } from './library/about-content-copy.ts'
import { aboutStateDictionaries } from './library/about-state-copy.ts'
import { courseItemsDictionaries } from './library/course-items-copy.ts'
import { libraryListStateDictionaries } from './library/list-state-locale.ts'
import { libraryViewDictionaries } from './library/view-copy.ts'
import { lessonDictionaries } from './reading/lesson-copy.ts'
import { programDictionaries } from './reading/program-copy.ts'

export const LOCALE_NS = 'dsh-learn'

const en = {
  panelTitle: 'DSH Learn',
  panelDescription: 'Course library and lessons',
  ...libraryViewDictionaries.en,
  ...courseItemsDictionaries.en,
  ...libraryListStateDictionaries.en,
  ...aboutDictionaries.en,
  ...aboutStateDictionaries.en,
  ...programDictionaries.en,
  ...lessonDictionaries.en,
}

type MessageKey = keyof typeof en

const ru: Record<MessageKey, string> = {
  panelTitle: 'DSH Learn',
  panelDescription: 'Библиотека курсов и уроки',
  ...libraryViewDictionaries.ru,
  ...courseItemsDictionaries.ru,
  ...libraryListStateDictionaries.ru,
  ...aboutDictionaries.ru,
  ...aboutStateDictionaries.ru,
  ...programDictionaries.ru,
  ...lessonDictionaries.ru,
}

export const dictionaries = { en, ru }
