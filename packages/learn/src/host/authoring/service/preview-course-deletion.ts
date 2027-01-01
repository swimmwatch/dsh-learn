interface SlotEvidence {
  readonly checksum: string
}

export interface CourseDeletionScope {
  readonly courseId: string
  readonly generation: number
  readonly authorityChecksum: string | null
  readonly inventory: {
    readonly rows: readonly (SlotEvidence & { readonly table: string; readonly key: string })[]
    readonly files: readonly (SlotEvidence & { readonly fileId: string; readonly name: string })[]
  }
}

interface CourseLink {
  readonly sessionId: string
  readonly linkedAt: string
}

export type DeletionRefusal =
  | {
      kind: 'content-unavailable'
      entity: 'course'
      id: string
      reason: 'record-newer' | 'record-damaged'
      requiredVersion?: string
    }
  | { kind: 'storage-unavailable'; reason: 'read-failed' }
  | { kind: 'course-not-found'; courseId: string }
  | { kind: 'course-deleting'; courseId: string; lastFailure: string | null }

export type ProvenCourse = { readonly links: readonly CourseLink[] } & (
  | { kind: 'readable'; scope: CourseDeletionScope; title: string; changeNumber: number }
  | { kind: 'damaged'; scope: CourseDeletionScope & { authorityChecksum: string } }
)

interface ConversationFact {
  readonly sessionId: string
  readonly title: string | null
  readonly otherCourseTitles: readonly string[]
  readonly canArchive: boolean
}

interface DeletionContext {
  readonly archiveSupported: boolean
  readonly conversations: readonly ConversationFact[]
  readonly operations: readonly { readonly operationId: string; readonly title: string }[]
  readonly sentExternally: boolean
  readonly charged: boolean
  readonly lastSelected?: boolean
}

interface DeletionPreviewSource {
  read(courseId: string): ProvenCourse | DeletionRefusal
  describe(
    courseId: string,
    linkedSessionIds: readonly string[],
    signal?: AbortSignal,
  ): DeletionContext | Promise<DeletionContext>
}

const kept = Object.freeze([
  'Оригиналы файлов, страницы по ссылкам и данные других курсов',
  'Общие сведения, предпочтения, согласия, выбор обработчиков и среды',
  'Экспортированные пакеты и исходный пакет курса',
  'История переписки и вложения в беседах DSH',
])

const rowEffects = [
  [['plan_versions'], 'План и его версии'],
  [
    ['compositions', 'step_contents', 'exercise_checks', 'condition_variants'],
    'Модули, уроки и содержание шагов',
  ],
  [['knowledge_bases'], 'Поисковый индекс базы знаний этого курса'],
  [['learner_profiles'], 'Профиль ученика этого курса'],
  [['diagnostics'], 'Диагностика этого курса'],
  [['drafts'], 'Черновики ответов этого курса'],
  [['submissions', 'closed_submissions'], 'Отправки и попытки этого курса'],
  [['last_places'], 'Последнее место в курсе'],
  [['course_changes', 'confirmations'], 'История изменений и подтверждения курса'],
  [['conversation_links'], 'Связи курса с беседами'],
  [['set_aside_records'], 'Отложенные повреждённые записи курса'],
] as const

function removedEffects(scope: CourseDeletionScope, lastSelected: boolean | undefined) {
  const tables = new Set(scope.inventory.rows.map(({ table }) => table))
  const removed = ['Запись курса']
  for (const [kinds, summary] of rowEffects)
    if (kinds.some((table) => tables.has(table))) removed.push(summary)
  if (tables.has('course_files') || scope.inventory.files.length)
    removed.push('Принадлежащие курсу локальные копии и записи файлов')
  if (lastSelected) removed.push('Выбор этого курса в панели')
  return Object.freeze(removed)
}

function conversationsFor(links: ProvenCourse['links'], facts: DeletionContext, caller: string) {
  const indexed = new Map(facts.conversations.map((fact) => [fact.sessionId, fact]))
  const available = links
    .filter(({ sessionId }) => sessionId !== caller)
    .map((link) => {
      const fact = indexed.get(link.sessionId)
      return Object.freeze({
        sessionId: link.sessionId,
        linkedAt: link.linkedAt,
        title: fact?.title ?? null,
        otherCourseTitles: Object.freeze([...(fact?.otherCourseTitles ?? [])].sort()),
        canArchive: fact?.canArchive === true,
      })
    })
  const conversations = available.filter(({ canArchive }) => !facts.archiveSupported || canArchive)
  const unoffered = available.filter(({ canArchive }) => facts.archiveSupported && !canArchive)
  return { conversations: Object.freeze(conversations), unoffered }
}

function workDisclosure(facts: DeletionContext) {
  return [
    ...(facts.operations.length
      ? [`Активная работа остановится: ${facts.operations.map(({ title }) => title).join(', ')}.`]
      : []),
    ...(facts.sentExternally
      ? ['Данные, уже отправленные внешнему обработчику, вернуть нельзя.']
      : []),
    ...(facts.charged ? ['Оплата не вернётся.'] : []),
  ]
}

/**
 * Derive what may be shown before asking; this snapshot has no authority to make changes.
 * @param source The read-only proof and same-profile context ports.
 * @param courseId The addressed course.
 * @param callingSessionId The current conversation from trusted call context.
 * @param signal The current invocation or deciding scope's lifetime.
 * @returns A question preview with its evidence, or a refusal before any disclosure.
 */
export async function previewCourseDeletion(
  source: DeletionPreviewSource,
  courseId: string,
  callingSessionId: string,
  signal?: AbortSignal,
) {
  const course = source.read(courseId)
  if (course.kind !== 'readable' && course.kind !== 'damaged') return course
  const facts = await source.describe(
    courseId,
    course.links.map(({ sessionId }) => sessionId),
    signal,
  )
  const { conversations, unoffered } = conversationsFor(course.links, facts, callingSessionId)
  const basis =
    course.kind === 'readable'
      ? {
          basis: 'readable' as const,
          changeNumber: course.changeNumber,
          title: course.title,
          scope: course.scope,
        }
      : { basis: 'damaged' as const, title: `Курс ${courseId}`, scope: course.scope }
  const removed = removedEffects(course.scope, facts.lastSelected)
  const shown = [
    `«${basis.title}». Удаление необратимо.`,
    ...(basis.basis === 'damaged' ? ['Запись курса повреждена.'] : []),
    `Будет удалено: ${removed.join('; ')}.`,
    `Останется: ${kept.join('; ')}.`,
    ...workDisclosure(facts),
    ...(unoffered.length
      ? [
          `Без изменений: ${unoffered.map(({ title, otherCourseTitles }) => `«${title ?? 'Без названия'}»${otherCourseTitles.length ? ' (общая беседа)' : ''}`).join(', ')}.`,
        ]
      : []),
  ].join('\n')
  return Object.freeze({
    kind: 'preview' as const,
    ...basis,
    courseId,
    callingSessionId,
    removed,
    kept,
    conversations,
    conversationRemoval: facts.archiveSupported ? ('archive' as const) : ('unsupported' as const),
    operations: Object.freeze(
      facts.operations.map(({ operationId, title }) => Object.freeze({ operationId, title })),
    ),
    shown,
  })
}
