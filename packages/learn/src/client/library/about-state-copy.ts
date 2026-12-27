const en = {
  libraryAboutDescription: 'Description',
  libraryAboutLoading: 'Loading description',
  libraryAboutLoadFailed: 'The description did not load',
  libraryAboutLoadFailedDetail: 'The description is unavailable for now.',
  libraryAboutProgramHint: 'You can retry or open the course content.',
  libraryAboutRetry: 'Retry loading',
  libraryAboutUnavailable: 'The course cannot be read',
  libraryAboutDamaged: 'The course record is damaged.',
  libraryAboutNewer: 'Update the DSH Learn plugin to read this course.',
  libraryCourseNotFound: 'The course was not found or has already been removed',
  libraryCourseDeleting: 'The course is being removed',
}

const ru: Record<keyof typeof en, string> = {
  libraryAboutDescription: 'Описание',
  libraryAboutLoading: 'Загрузка описания',
  libraryAboutLoadFailed: 'Описание не загрузилось',
  libraryAboutLoadFailedDetail: 'Текст описания пока недоступен.',
  libraryAboutProgramHint: 'Можно повторить загрузку или открыть содержание курса.',
  libraryAboutRetry: 'Повторить загрузку',
  libraryAboutUnavailable: 'Курс не удалось прочитать',
  libraryAboutDamaged: 'Запись курса повреждена.',
  libraryAboutNewer: 'Обновите плагин DSH Learn, чтобы прочитать этот курс.',
  libraryCourseNotFound: 'Курс не найден или уже удалён',
  libraryCourseDeleting: 'Курс удаляется',
}

export const aboutStateDictionaries = { en, ru }
