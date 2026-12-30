# 06: Mark a text step and check an uncertain save

**What to build:** From the current text material the learner can mark, see one stable saving
state, keep reading after a known failure and check an uncertain save without automatic
resubmission. Tab copies and windows keep the right step, focus and progress when the response is
late, the chat changes or another window marks the same step. Use the exact native action and
status dialog geometry and copy.

**Blocked by:** 03 (confirmed `getStep` and approved public DTOs).

**Status:** resolved

Develop at the existing mounted fake seam independently of 05; land with 05, not as a
standalone runtime release.

## Inputs and states

- [Spec D4–D6](../spec.md#L136-L203), [T4/T5](../spec.md#L248-L254), and
  [Task transitions and edge cases](../../dsh-learn-roadmap/issues/11-mark-studied-progress.md#L73-L100).
  Apply [window/visibility](../../../docs/contracts/conventions.md#L553-L588),
  [repeats](../../../docs/contracts/conventions.md#L378-L393),
  [LIB-29](../../../docs/business-logic/library-and-navigation.md#L95-L101) and
  [design acceptance](../../../docs/agents/design-acceptance.md#L7-L31).
- All 11 `STUDIED` and four `REQ-STATUS` states use the **exact** state IDs and PNG paths
  in the [delivery map](../map.md#exact-board-evidence-to-read-not-export), with indexed names
  in the [spec trace](../spec.md#L227-L233). Pending/saved at 300, 480, 640 and both 1440 outline
  variants; failed 640 as the authority for responsive failure; 268 at panel 300 and 440 at
  panel 480/640/1440 for the dialog. For desktop overlay ID
  `bb65c48f-7d07-8089-8008-f31816d8b112`, the missing raster title is **not** to be reproduced;
  the agreed title/body/action and other references supply it. Do not export the boards again.
- See [one mounted stream](../../../packages/learn/src/client/index.ts#L44-L64),
  [current progress decoder](../../../packages/learn/src/client/watch-changes.ts#L105-L143),
  [window navigation and read owner](../../../packages/learn/src/client/library/window.ts#L633-L740), and
  [material action row](../../../packages/learn/src/client/reading/step-material.tsx#L207-L265).
  The window owns operation state and authoritative read ordering. Reuse its stream, focus and
  invalidation mechanisms; components forward intent. A small mark-specific async owner can
  live under Reading if needed, not another window, router, stream or generic job framework.
  Plan ≈300–350 lines with localized markup/style, thin adapters and parameterized mounted cases.

## Expected file writes

```text
packages/learn/src/client/host-types.ts (bound native study call only)
packages/learn/src/client/reading/api.ts (study reply discrimination only)
packages/learn/src/client/library/window.ts (mark/recheck operation and accepted scoped readbacks only)
packages/learn/src/client/panel.tsx (StepMaterial binding and visible copy/focus owner only)
packages/learn/src/client/reading/step-material.tsx (current action/Next and inline feedback)
packages/learn/src/client/reading/studied-status.tsx (new if needed: the shared native dialog composition)
packages/learn/src/client/reading/lesson-copy.ts (EN/RU labels for owned states)
packages/learn/src/client/reading/lesson-styles.ts (mark/feedback layout only; existing tracks are 02)
tests/client/mounted-panel.ts (approved study remote fixture hook)
tests/client/mark-studied.test.tsx (new: apply(ctx) end-to-end UI/operation cases)
```

Only if the existing fixture cannot represent the new states for the later T5 check, reserve the
new mark-only inputs in `tests/fixtures/sample-course/russian-reading-data.ts` and mark-specific
assertions under `tests/e2e/russian-design-reading.ts` on this ticket; the existing shared driver,
runner and routes remain read-only. Fresh main `ef766324` includes DSL-84's `imageOrigin` and
`fixtureFile` ownership checks in that reading harness and a separate native-control witness;
do not alter those functions, their port/stand guards or their `stand.spec.ts` orchestration.
Plan the source change before crossing the reserved size or
ownership boundary. Runtime event decode and tab registration are existing consumption points,
not invitation to rewrite native motion, selection or chat integration. The future video
placement and other status-dialog callers are not implemented here.

## Acceptance criteria

- [ ] Only the explicit current text action sends the typed mark request. Viewing/scrolling, Next, former content and exercise cannot mark. At 300 the full-width mark precedes Next; at 480/640/1440 keep the approved row and both 1440 outline contexts. Saving is in-button only and disables Next; no optimistic mark, second indicator or confirmation.
- [ ] Confirmation supplies only its relevant current values and disabled «Изучено», with «Отметка сохранена» until leaving. A later open has only «Изучено». Counters/markers use confirmed facts (3/6 steps, same 4/6 points in the specimen). Known write failure presents the exact inline text, permits retry, and «К материалу» dismisses and focuses the heading without a request. Version/removed refusal uses the current read or program recovery, without automatic resubmission.
- [ ] Unknown save makes one automatic `getStep` at the original course/step with no old version and no write. Found/absent readback resolves it without an overlay when the check succeeds; only a failed check opens the native dialog with «Не удалось получить ответ», «Пока не удалось подтвердить, сохранена ли отметка. Проверьте статус этой же операции без повторной отправки.» and «Проверить статус». The action rechecks single-flight, Escape restores invoking focus without a write or clearing the unknown state, and an ordinary read error uses the ordinary retry.
- [ ] One window operation survives chat switch, right/bottom copies and remounts; a late response never navigates or overrides newer state. A scoped `progress` invalidation refreshes the applicable reads in another visible panel, catches up once on show if hidden, and doesn't reload unrelated material or move anchors.
- [ ] The 15 reference states retain their action/feedback order and narrow/wide geometry, semantic focus and tone; no prototype links, stale sample totals or extra narrow captions. The installed T5 comparison accounts for the title-free desktop raster, and verifies keyboard, resize, disabled/retry states and 3:1 meaningful contrast in the approved modes without copying that omission.

| Rule / owner if it fails | Smallest evidence |
| --- | --- |
| STUDY-02/04/05/06/08/11/12, LIB-29, NAV-34/46: reading API, mark state, material and dialog | Focused mounted `tests/client/mark-studied.test.tsx` through `apply(ctx)` and the existing [fake/native service seam](../../../tests/client/mounted-panel.ts#L204-L257); drive named controls, check literal Russian copy, tested focus target, request counts and no inferred successful mark. |
| STEP-22 and D4: window lifecycle and scoped refresh | Same mounted file, using the existing [two copies and hidden-read prior art](../../../tests/client/step-window.test.tsx#L823-L874); independent counted read/write assertions for the current/late target, one recheck and an unrelated event. Do not test DSH's stream implementation. |
| D6 and T5: action/overlay geometry, actual visible contrast and readback after restart | Installed confirmation later through [the existing Russian reading seam](../../../tests/e2e/russian-design-reading.ts#L2194) under product check. Use approved retained references and program values; test actual geometry and state distinctions, not new design export, vendor components or another broad snapshot campaign. |

## Comments

Implementation receipt. Role: one ticket implementer (`gpt-6.2-sol`), no delegated work. This
ticket remains `ready-for-agent`; independent Standards/Spec reviews, the aggregate and T5 belong
to the coordinator. The source-only checkpoint was `c51d661bddab544afee611b18068a23d97672067`
on the `8495f186d625fef7b8307ff186f3d3fd40c6aa41` base. Merged the coordinator-approved 05 tip
`4a496596b77c2697a1597cba3fc8c60f34763458` in this ticket branch; the ordinary build generated the
real descriptor and the existing mounted fixture now checks `markStudied` in its exact ordered list.

| Rule / owned change | Smallest evidence and limit |
| --- | --- |
| STUDY-02/12, 03 effective presentation, D4: only user intent on current text; exact `courseId`, `stepId` and shown `stepVersion` | [Window](../../../packages/learn/src/client/library/window.ts), [mounted mark suite](../../../tests/client/mark-studied.test.tsx): `only an explicit text action…` and `ordinary Next and retained historical formatting…` check literal request, no write on scroll/Next, current-version older presentation and an exercise marker. Existing native 05 test is the actual read/write proof, not this substitute. |
| STUDY-04/05/08/11, NAV-46: stable Next and mark, one indicator, authoritative mark and no point change | [Material](../../../packages/learn/src/client/reading/step-material.tsx) and [Window](../../../packages/learn/src/client/library/window.ts): the explicit case holds the follow-up program read pending and proves `3/6`, `4/6`, disabled completion, action order/identity and disabled Next. The late-copy case observes exactly one owned ring and one write; reopening has no receipt. Module facts come from an ordinary program read. No scoring calculation, confirmation or reset action. |
| STUDY-06, exact failed copy, no-request return and explicit repeat | [Material](../../../packages/learn/src/client/reading/step-material.tsx): `known failure preserves the material…` checks both full Russian strings, reads unchanged, heading focus and explicit retry. |
| STUDY-12, NAV-34 and D5 determinate refusals | [Reading API](../../../packages/learn/src/client/reading/api.ts) and [Window](../../../packages/learn/src/client/library/window.ts): `recovers the exact selected material…`, `uses ordinary recovery after definite refusal…` and `a late refusal cannot replace newer accepted material…` cover current reread without retrying the write, a removed step with retained body and notice, ordinary library/diagnostic/preparation recovery, and retiring obsolete refusal. Ordinary step read/retry remains covered by the [existing window suite](../../../tests/client/step-window.test.tsx). |
| Conventions on repeat and unknown outcomes, LIB-29, D5 and neutral status copy | [Reading API](../../../packages/learn/src/client/reading/api.ts), [Window](../../../packages/learn/src/client/library/window.ts), [status card](../../../packages/learn/src/client/reading/studied-status.tsx): `uncertain save rechecks once…` confirms exact unpinned address for observed presence and absence; `a failed check opens the neutral status dialog…` observes exact title/body/action, single-flight repeat by read, Escape focus back, no write on close and one explicit subsequent write. A generic step read failure is not a request-status overlay. |
| STEP-22, window visibility, late acknowledgement and confirmed-read ordering | [Window](../../../packages/learn/src/client/library/window.ts): `a late acknowledgement survives copy replacement…`, `an addressed progress event catches up once on show…`, `ordinary invalidation can confirm a save…`, `a concurrent progress read takes precedence…`, `a late ordinary absence does not dismiss…`, `late unmarked read refreshes…` and `disposing the window aborts…`. Each tests a distinct stale read/write, lifecycle or scope obligation through the exact mounted service, not the SDK's stream; visible marker/heading nodes and focus are retained. |
| D6 boards: STUDIED 300 saving/saved | [Action styles](../../../packages/learn/src/client/reading/lesson-styles.ts): full-width mark before Next, width-specific container rule, quiet status below both. Mounted case checks DOM order and stable actions, not painted widths. |
| D6 boards: STUDIED 480 and 640 saving/saved; 640 failure | Same style owner: one 232 + 16 + 196 row when it fits, then status or icon/title, explanatory body and outlined return. Mounted cases check order, busy/disabled states and real return focus. No prototype strip or extra saved captions. |
| D6 boards: STUDIED 1440 shown/hidden, saving and saved | Same style owner inside the existing [lesson material](../../../packages/learn/src/client/reading/lesson-frame.tsx); no change to outline layout or routing. Retained visual review covers all four references, while the actual 1440 browser comparison remains T5. |
| D6 boards: REQ-STATUS 268 in panel 300 and width 440 in panels 480/640/1440 | [Native status card](../../../packages/learn/src/client/reading/studied-status.tsx): the mounted status case supplies panel widths, observes the same dialog's content width after each resize and tests Escape with native focus. The title missing from the desktop raster is not omitted; the three smaller renditions and D5 give the exact title. |
| Design acceptance and T5 | Opened all 15 exact PNGs before edits. Per-board action order, sizes and exceptions recorded in local `boards.md`. Mounted tests prove supplied geometry, node identity and native focus handoff only. The real browser pairs, 3:1 contrast, keyboard/pointer/responsive painting and restart are not proved here and were not run. No stand, screenshot, export, animation work or changes to Host/RPC policy in this ticket. |

Focused verification: Node 24.22.3, pnpm 11.9.0, frozen install; exact product/test candidate
`cb6d303341b1d733196120182786607bba39f0b7` on integrated 05 baseline above. Logs are under ignored
`.local/task-runs/dsh-learn-roadmap-11/ticket-06/` with distinct stdout, stderr and exit receipts.
Baseline `pnpm run build`: exit 0. TDD first reds on the owned mounted module: missing Mark
(`red-mark`), missing known-failure feedback (`red-known`), absent scoped recheck (`red-unknown`),
missing current/removed recovery (`red-refusal`), and a superseded refusal erasing the material
(`red-late-refusal`): each exited 1. First known and unknown greens are separate (`green-*`);
the initial neighbor rerun found two regressions from unconditional empty status markup and failed,
then passed with that markup scoped to a mark-capable material. The first type/lint failures,
including exact optional properties, test fixture types and complexity, are kept separately.

- `pnpm run build`, `pnpm run typecheck`, scoped `pnpm exec eslint --max-warnings 0` and scoped
  `pnpm exec prettier --check`: exit 0; type coverage 99.81% Host/tools and 100% Client.
- `pnpm exec vitest run --project client tests/client/mark-studied.test.tsx tests/client/step-window.test.tsx tests/client/step-material.test.tsx tests/client/library/window.test.tsx`:
  103 tests passed, exit 0. `pnpm exec vitest run --project node tests/integration/library/native-rpc.test.ts`:
  one test passed, exit 0; the combined build's real Host operation and generated descriptor both checked.
- `VITEST_MAX_WORKERS=2 pnpm exec vitest run --project client --coverage`: 287/287 tests passed,
  command exit 1. This Client-only run does not meet the unchanged global floors and reports the
  unexecuted Host RPC decorator remap error; it is not an aggregate pass. LCOV on changed Client
  lines is **243/260** branches. Notably unhit are a mismatched success DTO, acknowledgement while
  a different lesson/module is shown with no intervening program read, leaving before a known
  refusal settles, and disposing during a recheck. The receipt also lists defensive control,
  detached focus and modal anchor branches. No threshold was lowered and no test of an SDK
  component in isolation was added. The coordinator needs this gap list before the corrected
  integrated aggregate; T5 and real theme/geometry acceptance remain separate.

### Group 3 review correction — 2026-12-29 UTC

Checked implementation and regressions at `eaaeba8f85b231e75a16a136c52350564737ab77` against
review base `62a02dacd45f899ba8333586f4de48fcfb80f0ab`. Status remains `ready-for-agent`; the prior
self-check still covers unchanged actions, boards and lifecycle contracts.

| Rule / owner if it fails | Smallest independent evidence |
| --- | --- |
| D5, STUDY-06/12 and NAV-34: keep same-edition refusals; genuine edition changes or confirmation supersede them. [Window](../../../packages/learn/src/client/library/window.ts#L831-L865). | [Mounted same-edition reread](../../../tests/client/mark-studied.test.tsx#L781-L813) retains the known write-failure message and original heading or reads the new version without replaying. The existing different-presentation case retains its replacement offer instead of accepting an obsolete refusal. |
| D4/D5, STUDY-06/07/13, LIB-29: a read sent after the check started decides found/absent while the check is still pending. Earlier absence cannot decide; a late failed/absent check cannot reopen or clear confirmation. [Window](../../../packages/learn/src/client/library/window.ts#L891-L982) and [ordinary read](../../../packages/learn/src/client/library/window.ts#L1128-L1212). | Mounted [automatic found and absent](../../../tests/client/mark-studied.test.tsx#L636-L682), [manual found, ordinary confirmation overtaking a manual check and disposal](../../../tests/client/mark-studied.test.tsx#L554-L609), and the previous pre-check absence case verify the visible state before and after the late result, exact reads, and no repeat write. [Wrong-subject success DTO](../../../tests/client/mark-studied.test.tsx#L534-L553) requires a scoped read without presenting the other step's result as saved. |
| D4, STEP-22: keep the original mark through a pre-acknowledgement load, without moving the route or trusting a mismatched lesson placement. [Window](../../../packages/learn/src/client/library/window.ts#L979-L1002) and [ordinary read](../../../packages/learn/src/client/library/window.ts#L1176-L1212). | [Returning A→B→A with no stream event](../../../tests/client/mark-studied.test.tsx#L815-L844) keeps the confirmed mark but not a fresh receipt after leaving A; [same-anchor refresh](../../../tests/client/mark-studied.test.tsx#L710-L738) keeps the receipt when the learner didn't leave. [Move to another lesson](../../../tests/client/mark-studied.test.tsx#L846-L897) leaves the selected heading and stale lesson projection intact until the canonical program arrives. |
| D5/D6, NAV-46: native dialog owns Escape; the invoking Learn button predates its async opening. [Material](../../../packages/learn/src/client/reading/step-material.tsx#L250-L278), [window and panel](../../../packages/learn/src/client/library/window.ts#L788-L819). | [Two visible mounted copies](../../../tests/client/mark-studied.test.tsx#L236-L306) restore the non-primary invoker on Escape after keyboard focus moved to another control before the native dialog opened. [Detached invoker](../../../tests/client/mark-studied.test.tsx#L308-L332) restores the surviving copy. Neither Escape sends a write or clears uncertainty. Layout/surface ownership is unchanged; `StudyDisplay` has one type owner and a type-only public re-export. |
| COURSE-103: read and known write refusal explain newer-plugin records in RU and EN without generic Retry. [Error mapping](../../../packages/learn/src/client/reading/api.ts#L127-L151), [ready and retry policy](../../../packages/learn/src/client/reading/step-read.ts#L23-L30), [localized UI](../../../packages/learn/src/client/reading/step-material.tsx#L67-L97). | [Initial read, background read and explicit refusal](../../../tests/client/mark-studied.test.tsx#L899-L964) exercise literal copy and absence of false retry. [Ordinary recovery](../../../tests/client/step-material.test.tsx#L395) keeps legitimate read retry; the prior known write-failure case still allows explicit retry. |

First reds are retained under `.local/task-runs/dsh-learn-roadmap-11/g3-corrections/`: initial
missing generated descriptor `06-red-causal` (exit 1), fixture build `build` (exit 0), then the actual
mounted six regressions in `06-red-mounted` (exit 1), and the three placement and compatibility
regressions in `06-red-move-newer` (exit 1). The latter failed on an early lesson patch and missing
RU/EN copy. `lint-first`, `lint-rerun` and `lint-final` retain the first lint failures separately
from the corrected lint. Each receipt keeps stdout, stderr, revision, command and exit.

Focused rerun in the correction worktree (Node 24.22.3, pnpm 11.9.0, frozen install):

```bash
common=(tests/host/reading/mark-studied.test.ts tests/host/library/rpc-errors.test.ts
  tests/client/mark-studied.test.tsx tests/client/step-window.test.tsx
  tests/client/step-material.test.tsx tests/client/library/window.test.tsx)
pnpm exec vitest run --project node --project client "${common[@]}" tests/integration/library/native-rpc.test.ts
pnpm exec vitest run --project node --project client "${common[@]}" --coverage \
  --coverage.include='packages/learn/src/{host/reading/service/mark-studied.ts,client/{library/window.ts,panel.tsx,reading/{api.ts,step-read.ts,step-material.tsx,lesson-copy.ts,studied-status.tsx}}}' \
  --coverage.reporter=text --coverage.reporter=lcov \
  --coverage.reportsDirectory=.local/task-runs/dsh-learn-roadmap-11/g3-corrections/coverage-checked
```

- `checked-focused`: 175/175 tests in seven suites (116 Client and 59 Host/adapter, including
  one actual native round trip), exit 0.
- `checked-lcov`: 174/174 tests, exit 1 on the unchanged global 100% branch floor (88.27% across
  selected files). `checked-branch-delta` measures **73/73 Client and 8/8 Host** branches on lines
  added or changed since the review base, not the earlier ticket-wide 243/260 denominator.
- `checked-build`, `checked-typecheck`, `checked-lint`, `checked-format` and `checked-whitespace`:
  exit 0. Type coverage 99.81% Host/tools and 100% Client; ESLint and Prettier were scoped to 11
  changed TypeScript files, with exact lists in their receipts.

No aggregate, activation, visual comparison, browser, stand or model check ran in this correction.
The coordinator retains the integrated checks and T5. No registration, generation, unrelated
ticket, hook or remote change was made.

### Group 3 reviewer recheck follow-up — 2026-12-29 UTC

Checked code `bc8940d55e8eac58e0ac271f8d4b83bf1625d0d0` on review checkpoint `c8cb3a50`.
Status remains `ready-for-agent`; the G3 branch coverage comparison starts at `8495f186`, not at
the previous correction commit. Ticket 05's production and wire seam are unchanged.

| Recheck obligation / owner if it fails | Independent evidence |
| --- | --- |
| D4/D5, STUDY-07/13: a pre-acknowledgement load may retain a fact learned in flight; a later load can prove absence (e.g. a damaged mark) and must permit explicit repair. [Window](../../../packages/learn/src/client/library/window.ts#L1173-L1249). | [Later absence](../../../tests/client/mark-studied.test.tsx#L835) clears the former receipt and allows exactly one further explicit mark. The existing pre-acknowledgement A→B→A survival test still confirms one write with no progress event. |
| D4, STEP-22: only compatible ordered marker identities can be patched into an accepted lesson/program. Incompatible topology waits for canonical `getProgram`. [Window](../../../packages/learn/src/client/library/window.ts#L1028-L1042). | [Membership and order changes with unchanged lesson ID](../../../tests/client/mark-studied.test.tsx#L1172) keep the selected heading, projections and markers until a deferred program read resolves. A separate compatible acknowledgement replaces its own lesson, not the actively viewed different lesson or module. |
| D4/D5, LIB-29: ordinary confirmation resolving a pending check invalidates scoped surfaces when the carrier and event did not. Already-invalidated reads do not request the same program twice. [Window](../../../packages/learn/src/client/library/window.ts#L1210-L1250). | [Ordinary confirmation on return](../../../tests/client/mark-studied.test.tsx#L965) refreshes stale totals once with no stream event. The existing manual/progress races still count one refresh; the new earlier ordinary read cases exercise both a known mark and a late unmarked response. |
| D5/D6, NAV-46: after Escape a detached invoker returns to the surviving same-step Mark even when another marker had focus at dialog opening. Native modal remains in charge of Escape. [Panel ownership](../../../packages/learn/src/client/panel.tsx#L257) supplies the mounted panel, and [feedback](../../../packages/learn/src/client/reading/step-material.tsx#L247-L303) gets the actual mounted Mark. | [Detached invoker and intervening marker focus](../../../tests/client/mark-studied.test.tsx#L327) and existing two-copy focus/resize witnesses use the owned mounted seam. [Actual Window port](../../../tests/client/step-window.test.tsx#L156) proves stale dismissal, recheck and Next callbacks do not send a request after Escape, after leaving, or while saving, as applicable. |
| COURSE-103: retained readable material and Next stay available on background or write refusal with `record-newer`, with RU/EN read-only explanation, no Mark or generic Retry. Without readable material the foreground refusal is terminal. [Step readiness](../../../packages/learn/src/client/reading/step-read.ts#L97-L122). | [Foreground and known refusal](../../../tests/client/mark-studied.test.tsx#L1243) and [background refusal](../../../tests/client/mark-studied.test.tsx#L1272) compare literal copy and the pre-existing heading and Next controls while withholding the unsafe action. |

Before fixes, `followup-red` failed all three repair and topology cases (exit 1), and
`followup-red-more` failed all five no-event, detached-focus and read-only cases (exit 1).
`followup-lint-first` and `followup-lint-second` preserve the early complexity/JSDoc failures.
Receipts remain in `.local/task-runs/dsh-learn-roadmap-11/g3-corrections/` with distinct command,
revision, stdout, stderr and exit files.

- `followup-exact-focused`: 199/199 tests in 8 selected suites (the four Client suites above,
  Host mark, step snapshot and RPC adapter, plus one actual native RPC round trip), exit 0.
- `followup-exact-lcov`: 198/198 tests in the same scope without the native round trip, exit 1
  on the unchanged branch floor (91.03% over selected files). The G3 diff has **325/325 Client**
  and **54/55 instrumented Host** branches. The sole Host miss is the original pre-acknowledgement
  non-`StoreError` rethrow in `studied-mark-write.ts`; the actual Host mounting is outside this
  source LCOV. The exact include and reports path appear in `followup-exact-lcov.meta`.
- `followup-exact-build`, `followup-exact-typecheck`, `followup-exact-lint`,
  `followup-exact-format`, `followup-exact-whitespace`: exit 0. No aggregate, browser or stand run.

### Pinned-main merge and final precise recheck — 2026-12-29 UTC

Pre-merge receipt `93cdd1d7fde12181a49a627cc7cbb871cd8bd068`; pinned main
`a0bac0add708ed3106aa4cafbf004b387be5bb4b`; two-parent merge
`eb230923dd60523202e3272a1768aa85ebbb93ef`. Conflict resolution only combined React imports and put
both About assertions in the existing mounted case: stable receipt/heading/focus and the arriving
region's identity and paint cleanup. The exact merge-only `pinned-merge-mounted` run (mark, About,
lesson frame and step window) passed 95/95, exit 0. No change to the imported motion behavior.

Checked the precise follow-up on `26243e0c7cbe4aa6a185e9865df92f61e6b6a081`, still
`ready-for-agent`. `pinned-exact-red` failed the changed placement number, same-edition compatibility
refresh (RU and EN), and generic-event refresh cases before source edits (four cases, exit 1).
`pinned-exact-green` passed those four plus the bound Host pre-acknowledgement witness (exit 0).

| Rule / owner if it fails | Independent evidence |
| --- | --- |
| D4, STEP-22: a lesson may keep the same ID and ordered step IDs while its program number/placement changes. [Window](../../../packages/learn/src/client/library/window.ts#L150) waits for the full program on either mismatch. | The mounted topology table includes unchanged IDs and order but a new `2.1` number. It asserts the old projection during the deferred authoritative read and the new confirmed projection afterward. |
| COURSE-103: an ordinary same-edition read is not permission to write. [Step reconciliation](../../../packages/learn/src/client/reading/step-read.ts#L58) keeps the read-only notice while preserving readable content/Next. | Both locale cases now deliver a successful same-edition `getStep` after a definite compatibility refusal, with the original heading, the explanation, and no Mark or generic Retry. |
| D4/D5, LIB-29: only progress for the addressed step in the same attempt already requests post-confirmation projections; a generic course event can race before the write. [Window](../../../packages/learn/src/client/library/window.ts#L1173) does not treat the latter as causal proof. | A mounted generic event returns stale totals; its ordinary `getStep` then confirms the mark and requires one further program read. The existing scoped progress and manual-check cases still assert no duplicate refresh. |

Final pinned receipts in the same local log directory:

- `pinned-final-focused`: `pnpm exec vitest run --project node --project client` on the eight
  pre-merge focused suites plus `tests/client/library/about-navigation.test.tsx` and
  `tests/client/lesson-frame.test.tsx`: **228/228 in 10 suites**, exit 0. No new snapshots.
- `pinned-final-lcov`: same minus the native integration test, **227/227**, exit 1 only because
  selected files measured 94.66% against the unchanged global 100% branch floor. Exact options and
  paths in its `.meta`; `pinned-final-branch-delta` compares pinned main `a0bac0ad` with checked
  `26243e0c`, excluding motion code imported unchanged from main. All measured ticket-introduced
  branches were hit: **338/338 Client, 63/63 instrumented Host**. The report lists other files not
  instrumented by this focused run; the actual native mount was tested separately above.
- `pinned-final-build`, `pinned-final-typecheck`, `pinned-final-lint`, `pinned-final-format`, and
  `pinned-final-whitespace`: exit 0. No aggregate, stand, browser or activation run.

- 2026-12-29 UTC — Coordinator resolved 06 after both reviewers accepted the scoped coherence,
  status and restored focus corrections. The [passing group gate](../map.md#group-3-receipt)
  covers the merged native and mounted outcomes. Installed appearance, contrast and restart
  readback remain T5; the activation smoke is not evidence for those checks.

### Final review correction — 2026-12-30 UTC

Status remains `resolved`; this is separate from the passing Group 3 gate. Checked the source/test
diff fingerprint `9d5a63aa839d60519835cf3278752e77a0b7ec41` (`git diff --binary -- packages tests`
piped to `git hash-object --stdin`) over published `40a4e639976666dec9f81f89515f83f9d48c28a0`,
containing pinned main `a0bac0add708ed3106aa4cafbf004b387be5bb4b`.

| Rule / owner if it fails | Independent evidence |
| --- | --- |
| D5/NAV-46: the displayed step's operation, not mark eligibility, controls both Next guards and the one saving indicator. A known outdated refusal refreshes retained material despite a version or presentation notice; other stale refusals remain suppressed. [Window](../../../packages/learn/src/client/library/window.ts), [material](../../../packages/learn/src/client/reading/step-material.tsx). | [Mounted edition cases](../../../tests/client/mark-studied.test.tsx) retain the same saving control and disable Next, then load the current heading on the outdated refusal without resending; a stale diagnostic refusal cannot replace the retained material. [Window port](../../../tests/client/step-window.test.tsx) makes a direct Next intent while a precheck read announces the new edition, and confirms no navigation read or callback. |
| D4/D5: a delayed reply cannot reassert a mark after a fresher authoritative absence. The stream and plain read do not correlate a commit with the write response; a contradictory earlier absence warrants one scoped, unpinned read after the acknowledgement, not a resubmission. [Window](../../../packages/learn/src/client/library/window.ts). | The [mounted delayed acknowledgement](../../../tests/client/mark-studied.test.tsx) receives an addressed progress invalidation with a readable durable mark, then reads absence after simulated damage and receives the old acknowledgement. The scoped read leaves the action repairable. Its precommit-absence counterpart confirms the same mark instead. The unchanged immediate and A→B→A tests still adopt an acknowledgement with no intervening accepted absence (no extra step read); the [window port](../../../tests/client/step-window.test.tsx) separates retained material from superseded mark facts. |
| D4: an authoritative course withdrawal releases that course's operation and invoking copy, not another course's mark or unresolved status. [Window](../../../packages/learn/src/client/library/window.ts). | The [two-course window port](../../../tests/client/step-window.test.tsx) shows a generic course event leaves the first write pending; only withdrawal aborts it; the other course retains its unresolved dialog anchor and the late result dispatches neither a read nor a write. |
| D5/D6, LIB-29: native REQ-STATUS receives localized body and actions from the caller. [Status](../../../packages/learn/src/client/reading/studied-status.tsx), [material](../../../packages/learn/src/client/reading/step-material.tsx). | The unchanged [mounted dialog case](../../../tests/client/mark-studied.test.tsx) checks the literal neutral copy, native Escape, focus and single-flight Check. The retained saving board `bb65c48f-7d07-8089-8008-f3231163418b` and status board `bb65c48f-7d07-8089-8008-f32f9f2711b8` show the same action placement and status hierarchy; D5's approved neutral text takes precedence over the status raster. No geometry, DSL-85 motion, DSL-21/32 integration or new visual claim. |

Focused receipts are in `.local/task-runs/dsh-learn-roadmap-11/final-review/`, with separate
command/revision, stdout, stderr and exit files. Frozen offline install used the existing lock.
`red-edition`, `red-delayed`, `red-removal` and `red-preservation` each exited 1 before the fix;
`lint-first` also failed (complexity, void-return and import boundary), then passed on rerun.

- `final-build`, `final-types`, `final-lint`, `final-format` and `final-commit-lint`: exit 0.
- `final-focused`: `pnpm exec vitest run --project node --project client` on the mounted mark,
  step, material, lesson frame, window and About suites, the mark/step/RPC source suites and two
  native integration suites (`library/native-rpc`, `storage-generation`): **273/273 passed**, exit 0.
- `final-lcov`: same scope without the integration suites, with LCOV for touched production
  modules (exact include in `.meta`): **236/236 passed**, exit 1 only on the unchanged overall
  branch floor (94.93% vs. 100%). `final-branch-delta.stdout`: **66/66** instrumented branches
  on final-review changed lines; no measured changed-branch gaps.

No aggregate, activation, browser, stand, capture, generation, registration or remote change.
The coordinator retains the final-review recheck and aggregate; installed appearance and restart
remain separate from this receipt.

### Same-reviewer residuals — 2026-12-30 UTC

Status remains `resolved`. Checked product/test diff fingerprint `839ef1eab068e29a07f2712334f76568c57d95de`
against exact integration tip `3af62a7cd9b33a4163925a1660903d03926ff9a5`.

| Rule / owner if it fails | Independent evidence |
| --- | --- |
| D5: unknown status remains available on the retained step even when eligibility changed. [Window](../../../packages/learn/src/client/library/window.ts), [material](../../../packages/learn/src/client/reading/step-material.tsx). | [Mounted version and presentation notices](../../../tests/client/mark-studied.test.tsx) show REQ-STATUS after a failed automatic check, recheck the same address once without a write, and leave the dialog unresolved after an older reply. Escape restores the original non-writable Mark anchor; only accepting the new content restores normal mark intent. |
| D4/D5: reject mark and recovery side effects of obsolete content along with the content itself. [Reading edition authority](../../../packages/learn/src/client/reading/step-read.ts), [window](../../../packages/learn/src/client/library/window.ts). | The [window port](../../../tests/client/step-window.test.tsx) preserves confirmed marks against obsolete versions and presentations, allows repair after same/newer authoritative absence, and accepts a scoped confirmation offscreen without replacing another step. The [mounted in-flight case](../../../tests/client/mark-studied.test.tsx) also preserves the acknowledgement learned while an obsolete read was pending. |

Receipts: `.local/task-runs/dsh-learn-roadmap-11/final-review-residual/`. `red` reproduced the
missing dialog and both stale-absence failures (exit 1). `red-inflight` reproduced the interim
regression of restoring the dispatch snapshot (exit 1). `lint-first` flagged check complexity;
exact lint, formatting, type check, commit-message check, build and whitespace checks passed.
`exact-mounted`: **170/170**, exit 0, Client suites `mark-studied`, `step-window`, `step-material`,
`lesson-frame`, `library/window`, `library/about-navigation`. `exact-lcov`: **170/170** in the
same scope, **47/47** branches on changed lines; exit 1 only on the unchanged branch floor
(95.26% vs. 100% in the selected modules). No new Host/native, aggregate, browser or activation
run; the earlier native receipts are unchanged.

### Offline T5 heading-order correction — 2026-12-30 UTC

Status remains `resolved`; [T5 is not accepted](../map.md#t5-product-and-design-check--not-accepted).
The retained visual run at runner `23d519e289b49e9dc1bb8675a3f91dad95612ed6` identified
`heading-order` in the Learn step material but did not identify a node. In Russian 1.1 the
[fixture](../../../tests/fixtures/sample-course/reading-fixture.ts#L782-L798) supplies one Markdown
heading. The mounted rejection reproduced both the `h1` → `h3` skip and that scoped axe rule.

| Rule / owner if it fails | Independent evidence |
| --- | --- |
| D5/T4–T5: the known-refusal heading follows a level-one body heading without a level skip. [Inline feedback](../../../packages/learn/src/client/reading/step-material.tsx#L275-L282). | Existing [mounted known-failure case](../../../tests/client/mark-studied.test.tsx#L181-L230) asserts the material heading order `H1`, `H2` and absence of the scoped axe `heading-order` violation. It tests the Learn output, not heading normalization of arbitrary Markdown. |
| D5/STUDY-06: keep the Russian failure and explanation, unchanged step count, no-request return to the material heading and explicit retry. [Inline feedback and return](../../../packages/learn/src/client/reading/step-material.tsx#L275-L294). | The same case still checks the exact text, unchanged read count, focus and explicit retry with and without a body heading. With no body heading, focus returns to the lesson heading. |
| D6 and [640 failed reference](../map.md#exact-board-evidence-to-read-not-export), board `6355b972-e08b-8059-8008-f1051e895b72`: retain order, icon and title emphasis, body and return-action layout. [Refusal styles](../../../packages/learn/src/client/reading/lesson-styles.ts#L249-L269). | Opened the retained board. Only the two refusal selectors change from `h3` to `h2`, preserving the declarations; alert, action row and focus logic are unchanged. Static scope check, not a painted comparison. |

Checked from published `d8fbadab0abda751f4c4568602cdee47dd7e241c`; final product/test diff fingerprint
`0b395eb3b1f61a28b884a7132ef1bf25d640b6b1` (`git diff --binary -- packages tests` piped to
`git hash-object --stdin`). Node 24.22.3, pnpm 11.9.0. Separate command/revision, stdout, stderr
and actual exit receipts are in `.local/task-runs/dsh-learn-roadmap-11/t5-offline-heading/` in
the correction worktree.

```bash
pnpm exec vitest run --project client tests/client/mark-studied.test.tsx \
  -t 'known failure lets the learner focus the material'
```

- `red`: exit 1; headed case observed `['H1', 'H3']` and `heading-order`; unheaded case passed.
- `green` and `green-final`: both selected cases passed, exit 0; heading order is `['H1', 'H2']`
  and scoped axe no longer reports `heading-order` in the headed mounted case.
- `types` (`pnpm exec tsc -p tsconfig.client.json`) first exited 2 on `Element` passed to `within`;
  `types-final` passed after narrowing the test's material element to `HTMLElement`. `lint-final`
  and `format-final`: exit 0, scoped to the three changed TypeScript files.

No rebuild was needed for the source-mounted cases with the existing Host artifacts. No browser,
stand, new snapshot, aggregate or activation ran. The original live axe node remains unknown;
the corrected live result and broader T5 acceptance are still unverified.
