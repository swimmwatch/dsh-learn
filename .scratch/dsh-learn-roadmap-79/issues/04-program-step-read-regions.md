# 04: Keep confirmed material and address step retry

**Status:** resolved

**Blocked by:** 03. Group 4.

## Inputs and ownership

- [Spec D3 case matrix](../spec.md#L37-L50), [Task rules](../../dsh-learn-roadmap/issues/79-stabilize-panel-loading.md#L41-L50), [program contract and retry](../../../docs/contracts/reading.md#L388-L428), [step versions, failure and retry](../../../docs/contracts/reading.md#L599-L633).
- [NAV-30/31/34/46](../../../docs/business-logic/library-and-navigation.md#L288-L326) and [target removed](../../../docs/business-logic/library-and-navigation.md#L355-L363); [STEP-19/20](../../../docs/business-logic/lesson-steps.md#L48-L65).
- [Window navigation/step use](../../../packages/learn/src/client/library/window.ts#L663-L759), [existing material ownership](../../../packages/learn/src/client/reading/step-read.ts#L23-L118), [rendering branch](../../../packages/learn/src/client/reading/step-material.tsx) and the existing [deferred step test](../../../tests/client/step-window.test.tsx#L109-L145).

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

- [x] First program read uses a reserved structure area; rereads and outline-only failures keep confirmed program/material with local retry. Actual box positions remain for 06.
- [x] Same-step reread/change leaves the confirmed material and eligible existing actions under the version contract; an updated edition is offered, not silently shown.
- [x] For a different course/step, including Next or retry, reserve the target material region, delay the single shared skeleton and show a target-local error if it fails. No old material or mark/quote in either target state.
- [x] Retry revalidates the address under the current program and asks for the same target, not an old ordinal. Back, a subsequent navigation and an obsolete reply do not update a different course/step or steal the anchor. Preserve current removed-target/refusal behavior.

## Comments

### G4 completion receipt

- 2026-12-28 — Dot confirmed G3 `d38aaba`. Before the first edit, merged fresh main `a847c7051fcd299bd8786fa4d493559b2cb87bc9` (DSL-14), fixing the G4 review baseline at `fa97d78`. The main implementer owned the panel/window/reading integration; an independent worktree wrote the mounted tests. Reviewed candidate `746969b`, corrected and verified at `86637822cf2989c0abb38469bfd86b13a181e74c`. The later `main b6ea5894` was merged as docs-only after verification; no tested code, dependency, fixture or workflow changed in that merge. `main 5a5547d2` then added DSL-89 Host progress code; integrate fresh main before 05 rather than crediting G4's checks to that newer source.

| Rule | Implemented behavior | Evidence |
| --- | --- | --- |
| NAV-31, NAV-46 | Initial program reserves the structure region; only a long missing read uses the shared 180 ms skeleton. A confirmed program keeps its tree on a refresh or local failure; the failure copy distinguishes a retained tree from first-load absence. An outline-only failure keeps the lesson and retries only the outline/program request, without a banner above material. | [Program page](../../../tests/client/program-page.test.tsx) and [program refresh](../../../tests/client/program-refresh.test.tsx) cover first read, refresh, scoped retry and EN/RU failure copy. |
| STEP-20, NAV-30 | Same-step reread keeps the confirmed edition and valid actions, and offers a newer edition rather than silently replacing it. Next holds the confirmed origin until the next address is accepted, then withholds old material and source actions immediately and uses the same delayed region for the new target. | [Step material](../../../tests/client/step-material.test.tsx) and [window navigation](../../../tests/client/step-window.test.tsx) cover quick/long, same-edition refresh, explicit replacement, exact Next and late read. |
| NAV-46, narrow/overlay | The indicator belongs to a copy where material is actually visible. A narrow overlay cannot consume the live claim while a wide peer shows the material; the shared timer and one-use claim survive handoff without another read. | [Material copy handoff](../../../tests/client/step-material.test.tsx#L616-L654). DOM only; no screen-reader or pixel result is claimed. |
| NAV-30/34, STEP-19, LIB-56 | Retry keeps the target-local pending action while revalidating its exact ID. It starts `getStep` and its delayed region only after acceptance. A confirmed missing target restores only the known prior step still present in the current course; a typed diagnostic refusal hides Retry until the unlock event. | [Exact retry](../../../packages/learn/src/client/library/window.ts#L663-L705) and [watch/removal/diagnostic cases](../../../tests/client/step-window.test.tsx#L728-L820) prove no premature getStep, safe fallback and retained address on unlock. |

- **Review and gates:** Standards found a major (hidden overlay ownership) and a minor (failure copy); Spec found the removed-target fallback, diagnostic refusal, and the same overlay issue. One correction and targeted recheck by the same reviewers closed all findings. Final integrated `pnpm run check` and `check:package` both exited 0 at `8663782`: 2,572 passed, 3 skipped, 135 offline stand tests, 100% measured branches (7,173/7,173). The prior ticket check initially stopped on formatting and passed after the formatting fix. Task evidence `g4-integrated-check.{stdout,stderr,exit}` and `g4-integrated-package.{stdout,stderr,exit}`. Model: `openai-codex/gpt-6.2-sol` high ×3 implementers, xhigh ×2 reviewers including their targeted rechecks.
- **Remaining evidence:** 13 saved input boards were opened. No new Penpot export or edit, no live stand/browser, no fixture, glyph, workflow, provider or Host mounting change by G4. Runtime geometry, theme and pointer evidence remains for 06; all ten deferred wide boards must still be checked in final design acceptance. Next group: 05 only.
