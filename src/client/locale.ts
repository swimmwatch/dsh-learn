/** Locale namespace and dictionaries of the DSH Learn client. */
export const LOCALE_NS = 'dsh-learn'

const en = {
  panelTitle: 'DSH Learn',
  panelDescription: 'Course library and lessons',
  panelBody: 'DSH Learn is installed. Courses will appear here.',
}

export type MessageKey = keyof typeof en

const ru: Record<MessageKey, string> = {
  panelTitle: 'DSH Learn',
  panelDescription: 'Библиотека курсов и уроки',
  panelBody: 'DSH Learn установлен. Здесь появятся курсы.',
}

export const dictionaries = { en, ru }
