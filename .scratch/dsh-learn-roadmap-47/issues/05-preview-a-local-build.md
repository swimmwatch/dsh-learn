# 05: Preview a local build

**What to build:** Ask what a local knowledge-base build would cover and receive a read-only, scoped preview with its remaining work and a truthful condition or estimate.

**Blocked by:** 02, 04.

**Status:** ready-for-agent

**Scope:** D2/D4/D5, US-03/04/06, T2/T3. Own `learn_preview:knowledge-base`; 06 consumes it for durable start/resume. No separate confirmation for local builds.

**Screen/state IDs and boards:** None. Chat preview with ready basis or `nothing-to-process`, `processor-not-ready`, `processor-not-selected`; no panel.

## Inputs

- [Spec preview and readiness](../spec.md#d5-operation-interface-and-stopresume) 127–150, 162–172; [preview contract](../../../docs/contracts/creation-materials.md#learn_previewknowledge-base) 2078–2113; [entity coverage](../../../docs/contracts/entities/materials.md#processingpreview) 519–543, 1317–1337.
- [Course tool registry](../../../packages/learn/src/host/library/tools/register-course-tools.ts#L234-L286) 234–286; [native request boundary](../../../packages/learn/src/host/library/tools/course-requests.ts#L290-L343) 290–343 and [ready forwarding](../../../packages/learn/src/host/index.ts#L655-L688) 655–688. [Scoped read pattern](../../../packages/learn/src/host/materials/tools/scoped-material-file.ts#L134-L230) 134–194, 216–230 only if the ordinary local observation is read as a workspace artifact.
- [02's readiness behavior](02-qualify-local-search-pair.md) and [04's eligible snapshot](04-search-eligible-read-material-by-words.md). Read their exact changed symbols before consuming them.

## Expected files

- Planned new: `packages/learn/src/host/materials/service/preview-knowledge-base.ts` (preview and its in-memory basis), `packages/learn/src/host/materials/tools/knowledge-base-requests.ts` (approved variants only), `tests/integration/knowledge-base-preview.test.ts` (existing native tool/temp-store seam). Edit [Host composition](../../../packages/learn/src/host/index.ts) and [native registration](../../../packages/learn/src/host/library/tools/register-course-tools.ts). Estimate: 5 files, about 240–300 lines. The eventual stored remaining-work calculation is supplied to the same owner by 06/11, not baked into a second preview API.

## Acceptance criteria

- [ ] The actual native preview variant validates the addressed course, uses the admitted current material basis and returns model, remaining eligible scope, estimate when supported and the exact local failed checks. `confirmationRequired` is `false`; neither a provider question nor an install or paid action is started.
- [ ] Keep the preview in the invoking authorized conversation with its captured course/versions/results/model basis. A changed basis, different conversation or reopened process cannot reuse the old preview as new authority. Preview itself writes no records or points.
- [ ] A configured pin, a user/model assertion, or one available tool does not mean the pair is ready. Consume the ordinary scoped observation of the two direct tool calls through the existing execution route, and use controlled observations in tests. No persistent installer state, special recipient proof or second transport; the actual build/result producer is 09.

**Smallest check:** existing native tool invocation and temporary store with controlled local-result facts. Verify exact preview variants, estimates or unknown, independent failed checks and zero deciding writes. No vendor probes, replay across different chats or standby service in this ticket.
