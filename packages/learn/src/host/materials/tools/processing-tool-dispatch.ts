import type { ProcessingChangeKind, ProcessingInteraction } from '../model/processing-change.ts'
import { bindProcessingInteraction } from './processing-question.ts'
import type { ProcessingToolRequest } from './processing-tool-requests.ts'
import {
  prepareProcessingChange,
  prepareProcessingView,
  type ProcessingChangeResult,
  ProcessingToolError,
  type ProcessingViewResult,
} from './processing-tool-results.ts'

interface ProcessingOperations {
  read(signal: AbortSignal): Promise<ProcessingViewResult>
  change(
    kind: ProcessingChangeKind,
    interaction: ProcessingInteraction,
    signal: AbortSignal,
  ): Promise<ProcessingChangeResult>
  stop(signal: AbortSignal): Promise<ProcessingViewResult>
}

function fail(
  failure: ConstructorParameters<typeof ProcessingToolError>[0],
  signal: AbortSignal,
): never {
  if (failure.kind === 'ABORTED') signal.throwIfAborted()
  throw new ProcessingToolError(failure)
}

/**
 * Adapt admitted course-tool invocations without taking over native access, registration or lifecycle.
 * @param operations Profile-scoped workflows supplied by the ready facade.
 * @param services The scoped DSH question and approval services used only for changes.
 * @returns Operations that prepare canonical results and metadata for the existing tool wrapper.
 */
export function bindProcessingToolOperations<
  Agent extends { readonly session: { readonly id: string } },
  CallId extends string,
>(
  operations: ProcessingOperations,
  services: Pick<
    Parameters<typeof bindProcessingInteraction<Agent, CallId>>[0],
    'userQuestions' | 'approval'
  >,
) {
  type Caller = { agent: Agent; callId: CallId; signal: AbortSignal }
  return {
    async profileRead(_request: ProcessingToolRequest<'profileRead'>, { signal }: Caller) {
      signal.throwIfAborted()
      const result = await operations.read(signal)
      if (result.kind !== 'view') fail(result, signal)
      return prepareProcessingView('read', result.view)
    },
    async environmentChange(
      { kind }: ProcessingToolRequest<'environmentChange'>,
      { agent, callId, signal }: Caller,
    ) {
      signal.throwIfAborted()
      const interaction = bindProcessingInteraction({ ...services, agent, callId })
      const result = await operations.change(kind, interaction, signal)
      if (result.kind !== 'answer') fail(result, signal)
      // The workflow already owns acknowledged work. A late turn abort cannot undo dispatch.
      return prepareProcessingChange(kind, result.answer)
    },
    async stop(_request: ProcessingToolRequest<'stop'>, { signal }: Caller) {
      signal.throwIfAborted()
      const result = await operations.stop(signal)
      if (result.kind !== 'view') fail(result, signal)
      return prepareProcessingView('stop', result.view)
    },
  }
}
