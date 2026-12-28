# 04: Keep confirmed material and address step retry

**Status:** ready-for-agent

**Blocked by:** 03. Group 4.

## Inputs and ownership

- [Spec D3 case matrix](../spec.md#L37-L50), [Task rules](../../dsh-learn-roadmap/issues/79-stabilize-panel-loading.md#L41-L50), [program contract and retry](../../../docs/contracts/reading.md#L388-L428), [step versions, failure and retry](../../../docs/contracts/reading.md#L599-L633).
- [NAV-30/31/34/46](../../../docs/business-logic/library-and-navigation.md#L288-L326) and [target removed](../../../docs/business-logic/library-and-navigation.md#L355-L363); [STEP-19/20](../../../docs/business-logic/lesson-steps.md#L48-L65).
- [Window navigation/step use](../../../packages/learn/src/client/library/window.ts#L510-L639), [existing material ownership](../../../packages/learn/src/client/reading/step-read.ts#L23-L118), [rendering branch](../../../packages/learn/src/client/reading/step-material.tsx#L246-L306) and the existing [deferred step test](../../../tests/client/step-window.test.tsx#L109-L145).

| Rule | Work |
| --- | --- |
| NAV-31, STEP-20 | Outline-only failure or reread of the same shown step keeps its material; offer newer editions rather than replacing them silently. |
| NAV-30, STEP-19, NAV-46 | A new target uses the shared delayed material shape or target error; retry requests that target, and mark/quote are unavailable in these states. |
| NAV-34 and current revision guards | Preserve existing safe removed-target fallback; no stale replies after new intent, Back or change of course. |

## States and board files

Use [map paths](../map.md#evidence-paths-and-board-ownership). `NAV-LOAD` / `Loading / syllabus`: `f66d7d1d-7e5f-802a-8008-f3092c1dc11d` (300), `bb65c48f-7d07-8089-8008-f30e2987e6ec` (1440). `TEXT-STEP`: ready `56dfeee2-bda7-806c-8008-f105dc76d4eb`, pending `bb65c48f-7d07-8089-8008-f30e14cb564a`, target error `56dfeee2-bda7-806c-8008-f105dc7727fd`, outline-only error `56dfeee2-bda7-806c-8008-f105dc772764`, hidden-outline pending `bb65c48f-7d07-8089-8008-f30e1f6038e7`. Also inspect the indexed 300/480/640 pending/error pairs: lesson header, markers and metrics stay; only the affected region changes. The two hidden-outline wide comparisons still owed are [listed by ID](../spec.md#deferred-design-evidence).

## Expected files and checks

Own program/step presentation wiring in `panel.tsx`, material state if needed in `library/window.ts` and `reading/step-read.ts`, and `reading/step-material.tsx` or `reading/lesson-frame.tsx` where the region renders. Reuse 03's presenter and 02's frame. Extend [step-window target retry](../../../tests/client/step-window.test.tsx#L263-L298) and [outline retry evidence](../../../tests/client/program-refresh.test.tsx#L560-L625) narrowly; reuse existing mounted cases and their independent typed replies for the cases below. Make a change to `step-read.ts` only if its current semantics fail an owned obligation. No second loading timer, store, watch or read API.

## Acceptance criteria

- [ ] First program read can occupy its reserved structure area without moving common parts; rereads and outline-only failures keep confirmed program/material with local retry.
- [ ] Same-step reread/change leaves the confirmed material and eligible existing actions under the version contract; an updated edition is offered, not silently shown.
- [ ] For a different course/step, including Next or retry, reserve the target material region, delay the single shared skeleton and show a target-local error if it fails. No old material or mark/quote in either target state.
- [ ] Retry revalidates the address under the current program and asks for the same target, not an old ordinal. Back, a subsequent navigation and an obsolete reply do not update a different course/step or steal the anchor. Preserve current removed-target/refusal behavior.
