import type {
  BuildHistory,
  BuildSource,
  KnowledgeBaseBuild,
  SearchModel,
} from './knowledge-base.ts'
import { compareBuildOrder } from './knowledge-base.ts'

type State = 'none' | 'building' | 'ready' | 'partly-ready' | 'failed' | 'outdated'
type Source = BuildSource & { title: string; indexedCount: number }
export type AnsweringBaseView = {
  state: State
  model: SearchModel | null
  operationId: string | null
  expectedSeconds: null
  reason: string | null
  sources: Omit<Source, 'resultNumber'>[]
}

const reasons: Record<State, string | null> = {
  none: 'База знаний ещё не построена. Постройте её для поиска по смыслу.',
  building: 'База знаний строится; доступна только подтверждённая часть.',
  ready: null,
  'partly-ready': 'Часть материалов ещё не вошла в базу. Проверьте ход и пробелы.',
  failed: 'Построение базы завершилось ошибкой. Проверьте операцию и оставшуюся часть.',
  outdated: 'База знаний не соответствует всему текущему набору материалов. Проверьте остаток.',
}

/**
 * A running or failed replacement cannot outrank the last published base.
 * @param history Acknowledged, joined build records for one course.
 * @returns The base that may answer, and the newest build for status.
 */
export function answeringBuild(history: BuildHistory) {
  const builds = [...history.builds].sort((a, b) => compareBuildOrder(b, a))
  const latest = builds[0]
  if (!latest) return
  const published = builds.filter((build) => build.published !== false && !build.base.retirement)
  const answering = published.find(({ base }) => base.completedAt !== null) ?? published.at(-1)
  if (answering) return { latest, answering }
}

type StatusInput = {
  build: ReturnType<typeof answeringBuild>
  sources: Source[]
  hasGaps: boolean
}

const basisChanged = (sources: Source[], pins: KnowledgeBaseBuild['base']['sources']) =>
  sources.some(
    ({ version, resultNumber }) =>
      !pins.some(
        (pin) =>
          pin.version.materialId === version.materialId &&
          pin.version.materialVersion === version.materialVersion &&
          pin.resultNumber === resultNumber,
      ),
  )

const incomplete = (sources: Source[], hasGaps: boolean) =>
  hasGaps || sources.some(({ indexedCount, fragmentCount }) => indexedCount < fragmentCount)

const replacingModel = ({ latest, answering }: NonNullable<StatusInput['build']>) =>
  latest.base.baseNumber !== answering.base.baseNumber

function stateOf({ build, sources, hasGaps }: StatusInput): State {
  if (!build || sources.length === 0) return 'none'
  const { latest, answering } = build
  const operation = latest.operation.state
  if (replacingModel(build)) return operation === 'failed' ? 'failed' : 'outdated'
  if (operation === 'running' && answering.base.completedAt === null) return 'building'
  if (sources.every(({ indexedCount }) => indexedCount === 0)) return 'none'
  // The uncompleted first base is still useful; newly eligible input cannot make it a replacement.
  if (operation === 'stopped' && answering.base.completedAt === null) return 'partly-ready'
  return settledState(latest, answering, sources, hasGaps)
}

function settledState(
  latest: KnowledgeBaseBuild,
  answering: KnowledgeBaseBuild,
  sources: Source[],
  hasGaps: boolean,
): State {
  const operation = latest.operation.state
  if (operation === 'failed') return 'failed'
  if (latest !== answering || basisChanged(sources, answering.base.sources)) return 'outdated'
  return incomplete(sources, hasGaps) ? 'partly-ready' : 'ready'
}

function searchReason(state: State, input: StatusInput, unavailable: boolean) {
  const { build, sources } = input
  const replacement = build && replacingModel(build)
  if (unavailable)
    return replacement
      ? 'Локальная пара прежней модели недоступна или её ответ не подтверждён. Использован поиск по словам.'
      : 'Локальная пара поиска недоступна или её ответ не подтверждён. Использован поиск по словам.'
  if (replacement && sources.every(({ indexedCount }) => indexedCount === 0))
    return 'В прежней базе нет подтверждённых фрагментов действующих версий. Использован поиск по словам.'
  return reasons[state]
}

/**
 * Unread gaps and durable coverage are separate. A missing pair does not erase confirmed progress.
 * @param input The current sources, joined build records and unread gaps.
 * @param unavailable Whether the local pair could not serve the indexed subset.
 * @param allSources Include the entire basis on the material list, not just search gaps.
 * @returns The same derived state for both consumers.
 */
export function answeringView(
  input: StatusInput,
  unavailable: boolean,
  allSources = false,
): AnsweringBaseView {
  const state = stateOf(input)
  const { build, sources } = input
  const operation = build?.latest.operation
  const model = build?.answering.base.model ?? null
  return {
    state,
    model: state === 'none' ? null : model,
    operationId: operation && operation.state !== 'done' ? operation.operationId : null,
    expectedSeconds: null,
    reason: searchReason(state, input, unavailable),
    sources: sources.flatMap(({ version, title, indexedCount, fragmentCount }) =>
      allSources || indexedCount < fragmentCount
        ? [{ version, title, indexedCount, fragmentCount }]
        : [],
    ),
  }
}
