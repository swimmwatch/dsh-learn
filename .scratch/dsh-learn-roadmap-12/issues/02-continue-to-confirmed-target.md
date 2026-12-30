# 02: Continue to the confirmed target

**What to build:** «Продолжить» on an eligible library row, an existing recent card, or «О курсе» opens the real target from confirmed course facts. The learner sees the ordinary step or program with a reason where needed, a single foreground wait and the existing retry, not a new restoration screen. Recent cards can be supplied through the mounted seam here; real activity projection is 03.

**Blocked by:** [01 — Remember the step actually shown](01-remember-shown-step.md) (authoritative saved place and visible write boundary).

**Status:** ready-for-agent

## Inputs and states

- [Spec D1/D7](../spec.md#L45-L61), [presentation](../spec.md#L95-L99), [target contract](../../../docs/contracts/reading.md#L930-L970) and [eligibility](../../../docs/contracts/reading.md#L163-L177). Use [published composition proof](../../../packages/learn/src/host/reading/storage/step-snapshot.ts#L442-L475), the existing [program navigation owner](../../../packages/learn/src/client/library/window.ts#L726-L857) and [About summary](../../../packages/learn/src/client/library/about-content.tsx#L124-L161). Q3 is the reversible [placement decision](../../dsh-learn-roadmap/issues/12-continue-where-left.md#L193-L197), not a new owner approval.
- **`LIB-PRIMARY`, `LIB-ELIGIBILITY`, `ABOUT`, `PROGRAM`, `READING`, C-02/C-05** use the exact [IDs and original paths](../map.md#existing-state-ids-and-original-paths). Preserve row/card order, the approved upper pager, the three program actions, the summary group at all widths, and the existing program/material wait and failure regions. No board for removal explanation or passed-with-material-left variant; use the existing regional message and row composition.

## Expected file writes

- Host: a small `packages/learn/src/host/reading/model/resume-target.ts` and existing `packages/learn/src/host/reading/storage/step-snapshot.ts` or a colocated `resume-target-snapshot.ts` for the shared confirmed target facts. `packages/learn/src/host/reading/index.ts`, `packages/learn/src/host/index.ts`, `packages/learn/src/host/rpc.ts` and `packages/learn/src/host/types.ts` for thin typed read/binding only. Use one resolver for this actual route and 03's later activity projection; do not extend the storage record or fabricate a historical ancestor.
- Client: `packages/learn/src/client/library/window.ts` (one Continue intent), `packages/learn/src/client/panel.tsx`, `packages/learn/src/client/library/course-items.tsx`, `packages/learn/src/client/library/about-page.tsx`, `packages/learn/src/client/library/about-content.tsx` (existing action slots only), `packages/learn/src/client/host-types.ts`, `packages/learn/src/client/reading/api.ts` and localized labels in `packages/learn/src/client/library/course-items-copy.ts` or the existing About/reading copy owner where needed. No new page, skeleton style or visibility lifecycle.
- Focused witnesses: `tests/host/reading/resume-target.test.ts` (new cases at existing typed model/service seam), `tests/integration/library/native-rpc.test.ts`, `tests/client/step-window.test.tsx` and `tests/client/library/about-navigation.test.tsx`. Keep DTO, action forwarding and locale edits thin; target ≈310–360 changed lines, not parallel Host/Client half-tickets.

## Acceptance criteria

- [ ] The actual lookup returns the first applicable reason/destination: `awaiting-diagnostic`, `nothing-prepared`, `first-step`, `last-place`, `step-removed`, `lesson-removed` or `module-removed`. Current moved/completed steps win by ID; a removed ancestor is proved by the last published composition. An unreadable place falls back without deletion; missing/deleting course returns to the library. Resolver reads never mutate state.
- [ ] All eligible row/card and About actions share the same intent. A passed course with unfinished material remains eligible, a fully passed 100% course or waiting/unreadable course does not. About places the primary action before «Содержание курса» in «В курс входят» without replacing any program action. No chat switches, recreation or automatic preparation.
- [ ] Program fallback and removal reason use existing regions; between lookup and `getStep` an invalidated target causes a fresh lookup for the current intent only. Superseded replies do not move focus, overwrite the new target or show prior material under the new header.
- [ ] One visible wait for Continue across its required reads; failed material uses the ordinary exact-target retry, leaves the previous saved place untouched, and does not hide readable material for outline-only failure. Preserve applicable window/copy focus and no layout change beyond the owned action.

| Rule / owner if it fails | Smallest focused evidence |
| --- | --- |
| D1 / T1; Reading target resolver and confirmed history adapter | Table all seven exact reasons and destination IDs, including multiple removals, a moved step and no prepared module. Extra native fixture only if committed-history proof is not visible at the typed seam. |
| D1/D4 / T3; `host/rpc.ts` and owner read binding | Extend the same ordinary native flow from 01 to follow the saved slot. Assert type/operation refusal distinctions and no write on lookup. Do not fork the adapter test. |
| D1/D7 / T4; `client/library/window.ts`, course items and About group | Mounted routing and layout/focus: supplied eligibility, clicks from each actual slot, one held wait, exact retry, removal between reads and newer intent. Explicit method/target counts, no extra chat operation. |

## Comments

- Planned only. Real recent activity projection and its ordering remain 03; bootstrap and preference persistence remain 04.
