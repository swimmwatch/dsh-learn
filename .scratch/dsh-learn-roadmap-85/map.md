# DSL-85: Shared panel motion — ticket plan

The [Task](../dsh-learn-roadmap/issues/85-panel-transitions.md#preparation) remains `claimed`. Dot
approved the exact [specification](spec.md) at `26e38fad75622ba12bcadb96a9bc329951e3c010`. Its
then-pending sheet receipts are now closed in [Preparation](../dsh-learn-roadmap/issues/85-panel-transitions.md#visual-evidence-and-source-receipts).
The spec blob is unchanged. This plan is for Dot to read and approve before implementation.

## Groups and blockers

| Group | Ticket | Blocked by | Observable result | Planned change (including tests) |
| --- | --- | --- | --- | --- |
| G1 | [01 — Acknowledge a new panel destination](issues/01-acknowledge-view-arrival.md) | None | A brief themed view change with immediate Back, focus, scroll and next eligible action. This first complete route establishes the shared presentation boundary. | 170–240 lines, 4 files |
| G2 | [02 — Settle the current read region](issues/02-settle-read-region.md) | 01 | No fast-read flash; a real wait or local error settles at the right address without hiding confirmed content. | 210–280 lines, 6 files |
| G2 | [03 — Open, close and recover the outline](issues/03-transition-course-outline.md) | 01 | Existing overlay/adjacent behavior stays immediate and stable through toggle, resize and outline-only Retry. | 150–225 lines, 3 files |
| G2 | [04 — Animate the confirmed progress fill](issues/04-animate-confirmed-fill.md) | 01 | Only the fill moves when an existing course or module track receives a different confirmed value. | 160–240 lines, 4 files |

Dot read and approved the exact ticket plan at `04170b0c598bba7dcbbdd9281829c9b734cf6466`.
**G1 is resolved (1/4)** with the [corrected check receipt](issues/01-acknowledge-view-arrival.md#g1-resolved--2026-12-29-utc).
**G2 is resolved (4/4 total)**; its three slices had no internal dependency. Each reused 01's motion
policy. No separate SDK-probe, refactor or interruption ticket: the first route proves the
shared policy, and each user-visible slice owns its own fast-input and reduced-motion behavior.
Section inputs are bounded in each ticket; the full screen index and the full evidence archive are
not ticket inputs. No Host, schema, RPC, dependency, packaging setup or wiring of a new test seam.

## Exact ownership between groups and concurrent Tasks

| Region | DSL-85 ownership | Leave unchanged |
| --- | --- | --- |
| Panel frame | 01: presentation at the existing route composition, mount the shared motion module (`client/library/panel-motion.ts`) and declare the reusable region policy. | Current route selection, scroll/focus algorithms, actions, read delay and announcements; shell and shared frame geometry. |
| List, description, standalone program, text material | 02: only the changing content/read regions of those views; share the policy without editing it. Intra-lesson Next/step changes belong here; cross-view/lesson arrival belongs to 01. | DSL-84's native row, tab, menu and button behavior; DSL-11's values, reads, writes and study-action content. Do not layer two effects on the same region if route and result arrive together. |
| Course outline | 03: outline visibility and the active local failure/recovery region in the lesson frame. Use the existing layout/outline read state. | No edits to module disclosure, lesson-row buttons, outline progress values or pin/menu behavior. DSL-84 owns native effects; DSL-11 owns progress semantics. |
| Existing fill selectors | 04: only the fill-specific CSS block in the new shared motion module, after 01; 02/03 only consume 01's common policy. | Row/outline rendering, labels, accessible values, solid track dimensions and weights. No writes in the existing row/outline component owners. |
| Existing browser witnesses | 01: arrival/return in the About/Program witness. 02: only library pending in its helper; use existing About, Program and Next witnesses without rewriting them. 03: only outline toggle/retry in the reading helper. 04: only the populated-outline scale witness in the same reading helper, existing library-scale witness and narrow test-only reply projection. | No duplicate driver or route, fixture changes, new browser phase for each ticket, or edits to shared credential/startup/theme handling. |

G2's two planned hunks in the reading browser helper are disjoint: 03 uses the existing outline
error/Retry witness, 04 the existing populated-outline scale witness; see the ticket ranges.
Coordinate imports and any actual overlap before dispatch. If the candidate requires the same
region or helper, sequence that edit instead of widening the scope or moving a file. Confirm the
same boundaries with DSL-84 and DSL-11 before edits; do not make either run a prerequisite. Dot
serializes the eventual merges. Record the affected rule and evidence in each ticket, then run one
required aggregate per corrected integrated group, not per ticket.

## Board paths and state registry

Use the 114 exact product rows in `.local/task-runs/dsh-learn-roadmap-85/design/approved-originals-verified.tsv`
in the DSL-85 worktree (`group`, `width`, `page_id`, `board_id`, `state`, `path`, and the verified
source digest). For each ticket, select the listed groups and state names; `path` is the exact PNG,
not a candidate or a screenshot of the current UI. The maintained tables below also resolve every
board ID without reading the full state index.

`A79`, `A80`, `A81` and `A82` below denote `$HOME/workspaces/dsh-learn-worktrees/approved-penpot-originals-20261229/dsl79`,
the corresponding `dsl80/after`, `dsl81` and `dsl82` directories. They are the approved read-only
handoff, not other task worktrees. `L2295` is the absolute archive root
`/home/harness/workspaces/dsh-learn/.scratch/design-screen-defects/gate-20261220/light-2295`.

| Board family | Exact state and ID register | Exact original path |
| --- | --- | --- |
| Library ready, `LIB-LIST` | [All, InProgress, Completed and My Learning incl. page 2](../dsh-learn-roadmap-80/map.md#lib-list-board-addresses) (lines 40–52). The eight `LIST-ALL-1` and `LIST-MY-1` IDs use the approved top-pager revision. | `A80/<board_id>.png` for the eight approved boards, `A79/<board_id>.png` for the other 20. |
| Library waiting, `LIB-LOAD` | [Seven states per width](../dsh-learn-roadmap-80/map.md#lib-load-board-addresses) (lines 54–64): `LOAD-MY`, `LOAD-ALL`, `LOAD-IP` 1/2 and `LOAD-DONE-1`. | `A79/<board_id>.png`. |
| About, standalone Program | [About ready/pending/description error and Program ready/pending/initial error](../dsh-learn-roadmap/issues/81-polish-about-program.md#L96-L108) at all four widths. | `A79/<board_id>.png` except standalone `NAV-ERROR` initial Program errors, `A81/<board_id>.png`. |
| Text-step ready/wait/failure, including beside or hidden outline | [All 16 exact `TEXT-STEP` states](../dsh-learn-roadmap-82/map.md#text-step-originals) (lines 102–115); the wide outline-only failure keeps material and Next. | `A79/<board_id>.png`. |
| Narrow outline ready/refusal/recovery | [Six ready `Program 2.1/2.2` states](../dsh-learn-roadmap-82/map.md#ready-outline-originals-and-sheets) (lines 117–125) and [12 narrow refusal/recovery IDs](../dsh-learn-roadmap-82/spec.md#L221-L243) at 300/480/640. | Ready: `A79/<board_id>.png`; the six `NAV-ERROR` and six `NAV-RESTORE` outline IDs: `A82/<board_id>.png`. |
| Component references | C-05 `e24280e9-9035-8039-8008-eaad05365601`; C-11 `e24280e9-9035-8039-8008-eaad0591e88d`; C-13 `e24280e9-9035-8039-8008-eaad05c12691`. [Verified source receipts](../dsh-learn-roadmap/issues/85-panel-transitions.md#visual-evidence-and-source-receipts). | `A79/e24280e9-9035-8039-8008-eaad05365601.png`, `L2295/C-11/e24280e9-9035-8039-8008-eaad0591e88d.png`, `L2295/C-13/e24280e9-9035-8039-8008-eaad05c12691.png`. |

Do not treat PNGs or the byte-identical wide All pending pair as evidence of timing, focus or which
page a read requested. Preserve the approved current retention rules over dated pending drawings.

## Not in this Task

- Native list/row, tab, menu, button and disclosure effects (DSL-84); study, including the neutral
  `REQ-STATUS` decision, confirmed progress reads/writes, labels, calculation and scoring (DSL-11/89).
- Base frame, scroll/read state and skeleton policy (DSL-79), library/pager and About/Program and
  text/outline composition (DSL-80–82), launcher glyph (DSL-83), theme-role refactor and milestone
  theme acceptance (DSL-86). No changes to Penpot, no new exports, no library, router or host CSS.
- Saved place and real Continue (DSL-12), video/exercise destinations (DSL-10 and DSL-21 onward),
  C-05/C-13 preparation, attempt, threshold, best/last and feedback specimens (DSL-18, DSL-21–29,
  DSL-58). No chat, diagnostic, quote, storage or RPC work. Prototype footers, breadcrumbs,
  outline step rows and inert decorations are not product requirements.

## Verification handoff

Use the agreed mounted `apply(ctx)` seams and first reuse the existing hold/refusal/native paths on
the DSL-79 disposable fixture. Ticket checks cover only their patches; the coordinator collects
the installed comparisons and frames once for affected 300/480/640/1440 px states in Base and
Claude Style, Light and Dark. Check meaningful contrast, axe, and real keyboard/pointer behavior.
The focused checks and original receipts are not final visual acceptance. No product checks run
in the ticket-planning step.

## Group two check

- 2026-12-29 UTC — Both independent G2 reviews closed all findings on their targeted rechecks.
  Initial review `3e331f6333a0c2898e05f945a64da2cadec00b69`, fixed point
  `a8bc869eee370792ada9e4e4b4d9c668a37b7959`, corrected code
  `8aaaf8dc9c6cfbd3267b72afabd4a8e80219519f`. Three ticket implementers and one fresh correction
  implementer used `openai-codex/gpt-6.2-sol` / `high`; both reviewers used the same provider/model
  / `xhigh`, including their respective rechecks. No route switch.
- The single corrected locked `pnpm run check` with `VITEST_MAX_WORKERS=2` ran on
  `065ae43cca4443eae2bdac90aabcdf03b9a98e19` (base `2c30c40121aba3d483f36b43e3cb2fb568db666f`),
  exit 0. Typecheck, lint, formatting and build passed; 3,144 Node/Client tests passed, 3 skipped,
  100% branches (10,100/10,100), and 146 offline stand tests passed. Exact inputs, split output and
  exit are retained in `.local/task-runs/dsh-learn-roadmap-85/g2/aggregate-065ae43c/`.
- No plugin mount changes, stand start or installed result. The library scale witness now checks
  the actually bound CSS on the existing track, but the approved fixture has no second accepted
  value for that same mounted track. Actual interpolation on it is not counted as passed. The
  install, frames and affected-theme checks remain for the product-check step, not DSL-86's wider
  milestone matrix. The Task is still `claimed`.

## Whole-Task review

- 2026-12-29 UTC — Two fresh `openai-codex/gpt-6.2-sol` / `xhigh` reviewers independently used
  `origin/main` at `ef766324556b6718b5d2270994fd380f1a80a8a4` against the published G2 head
  `2c4b82064e0521f7957c7814fbf9d5fb9aeff622` (merge-base `2c30c40121aba3d483f36b43e3cb2fb568db666f`).
  The shared browser source file also changed upstream in independent image/fixture hunks; no
  concrete incompatibility was found. This review did not integrate the newer base.
- **Standards:** initially two major and one minor. The About reduced-motion witness now isolates
  the 180 ms timer and checks the paused paint immediately before reduced motion; the existing list
  witness distinguishes a visible wait from quiet retained paging; the animation restart comment
  explains the styling flush. The same reviewer closed S1–S3 and confirmed checklist A and B
  unchanged, C18 clean after correction, and no open item in C.
- **Spec:** initially one major and two minor. Retained paging no longer paints merely because a
  hidden wait timer expired. Current material and About paint ignore settled reads of unrelated
  regions. The reduced-motion witness can now distinguish cancellation from timer expiry. The
  same reviewer closed all three, without claiming the installed witness ran.
- A fresh `openai-codex/gpt-6.2-sol` / `high` implementer produced correction
  `34b37fb213b801ac0a8a595989cc692a5fa1c70c`; only 01/02 were corrected. The two mounted regressions
  went red to green; 271 focused tests passed with 100% branches in the two owned Client files.
  Type checking, scoped lint/format and Playwright collection passed. Split receipts are retained
  under `.local/task-runs/dsh-learn-roadmap-85/final-review/correction/`. The prior G2 aggregate is
  valid for its recorded candidate; the new production correction requires validation on the
  corrected whole-Task candidate. No installed product-check result or application to the owner's DSH.
- After those code changes and both rechecks, the locked whole-Task validation used
  `VITEST_MAX_WORKERS=2` and `flock --exclusive --close "$HOME/.local/state/dsh-learn/check.lock" pnpm run check`
  at `809881b3538b6295fa01cc407c6d5db2045c4cc0`, exit 0. Typecheck, lint, formatting and build
  passed; 3,144 Node/Client tests passed, 3 skipped, branch coverage 100% (10,102/10,102),
  and 146 offline tests passed. Exact command, base, head, output and exit are retained in
  `.local/task-runs/dsh-learn-roadmap-85/final-review/aggregate-809881b3/`. No change to gates;
  this run validates changed production code, not a second run on the G2 candidate.

## Product and design check

**Step 6 did not pass.** The 4/4 implementation receipts precede this step; they are not browser
acceptance. The Task is still `claimed`. No pull request, merge to `main`, deployment, model or
new Penpot export. Current tested product candidate:
`27d6cd61b4d55eede1a9418d7c54ac69278190c6`, based on `ef766324556b6718b5d2270994fd380f1a80a8a4`.

| Attempt and owner | Actual result | Evidence (relative to `.local/task-runs/dsh-learn-roadmap-85/` unless noted) |
| --- | --- | --- |
| `697193206a5566b47d281744261a9a0a1f0f1761`: existing native Playwright, Russian reading fixture, 25 selected IDs on 43188. PR #186's already merged guard and image-origin work was integrated into the Task only; the focused 43188 literal host/PID selection regression passed 24/24. | Start exited 0, HTTP 401 before sign-in, Learn archive `f412579e12f46002d2e1527c597954fe769c4320609246b0b044c25ba7d82081`, 22/22 installed files. Browser batch exited 1: ready library, pending library, outline/material passed; About/Program failed; separate library-refusal phase skipped. | `step6-69719320/archive.txt`, `run-FFQMM8/`, and `base-light-pairs.tsv` (exact original and candidate IDs, PNG paths, widths and hashes). |
| Same installed build; diagnostics `ba0a806a09a4f5fc234b30e795d911320deb5942`, CSS-time witness correction `c93c63aab18a4abeacade03eda3c79bc82a826bd`. | First scale and About/Program diagnostic checks exited 1 on equivalent `.2s` and `0.2s`. The test-only unit-normalized recheck passed for wide About (exit 0; input and return geometry, initial/mid-flight Back paint and reduced motion). Wide Program state and 480 Retry had been captured in the diagnostic; the three Program position samples were stable. The normalized outline test exited 1 at mid-flight reduced motion: two running fill transitions were not cancelled. | `step6-69719320/populated-outline-only/`, `followup-ba0a806a/`, and `case-{a-populated-outline,b-about-pending}/`; associated PNGs and receipt JSON under the initial stand's own `.local/stand/evidence/`. |
| `79a671a18d533585a3c1af9b80b7239b82b90ebd`: fresh no-model stand, explicit `transition-property: none` only on the existing fills under reduced motion. Installed Learn `892ad0c1c139fcb50a38e00dd5909ba5d48a201855c4603177fd3ff14312b508`, 22/22; pinned Claude Style 0.24.0, `e98ec4a9baf98aba7a8682a30cbc477a5b90551c799bf71db82678baa576f16e`, 130/130. | Actual same-node outline correction **passed locally in the failed scenario**: accepted fixture projection 0/0 → 5/50 rendered intermediate extents, then native 0/0 immediately updated the labels. Switching to reduce during the decrease changed positive extents (`0.11147`, `0.11217`) to zero, active transitions 2→0, without changing tracks, current lesson, or geometry. Whole witness still exited 1 later at an expected Base marker with Claude active. Ordinary `stand:browser` also exited 1 at its Base marker before the mandatory smoke/axe assertions. | `step6-79a671a1/{verified-archives.txt,A-populated-outline,C-ordinary-browser-smoke,retained-frames/playwright-dsl85-A/}`; `russian-outline-reduced-motion-samples.json` and separate native/synthetic receipts. |
| `79a671a1` existing 640 px route audit in Base and Claude Style Light/Dark, scoped to affected regions. | All four route cells completed with zero reported page/console errors or scoped axe exceptions, but audit exited 1. Six contrast assertions failed: horizontal and vertical outline tracks against the opening surface, one Base pair `2.93934:1` (scheme not recorded in failure), Claude Light `2.88834:1`, Claude Dark `2.96474:1`, each below 3:1. The pre-existing static track CSS was unchanged, and the later PNG samples were ≥3:1 in all four cells; the early live failure cannot be classified as an already accepted static theme defect. | `step6-79a671a1/B-transition-appearance/` and `retained-frames/playwright-dsl85-B/`. |
| `27d6cd61b4d55eede1a9418d7c54ac69278190c6`: replaced only the outline arrival tint with an inset top-edge cue, preserving the original track and surface colors. Fresh no-model stand with pinned skin; Learn archive `e4d545e36848c24344a9e9a090e69b28d44eeb01ef6cc15c60f0a69b86d2b99f`, 22/22, Claude 130/130. | Scoped correction recheck exited 1: only Base Light reached, then the native Claude skin restoration assertion failed; no comparable four-cell result or current high-contrast frame proved the fix. No page/console errors reported. Focused Client tests 28/28, TypeScript (Node and browser), scoped lint, format, `git diff --check` and Conventional Commit verification passed. No full check on this new product candidate. | `step6-27d6cd61/` and `dsl85-step6-outline-contrast`'s own `.local/stand/evidence/playwright-outline-contrast-kih4dz/`. |

### Independent review and remaining checks

Fresh independent `openai-codex/gpt-6.2-sol` / `xhigh` opened all 25 Base Light pairs (50 images)
and checked the focused receipts. No new critical or major composition defect was established in
the static pairs. The four first-page library comparisons used the owner-approved revision 2350
with the pager above the rows, not their older runner hashes; the manifest is unchanged. The one
real reduced-motion fill cancellation defect is corrected and observed on `79a671a1`. The in-flight
outline contrast finding remains **major, not verified closed** on `27d6cd61`; no waiver. Simple
browser executors used `openai-codex/gpt-6-luna` / `low`; the read-only progress researcher used
`openai-codex/gpt-6.1-terra` / `medium`. The reviewer compared current visual evidence independently
but did not perform a separate installed interaction pass.

- Confirmed on the addressed path: retained library rows and stable search/header on pending and
  refusal/Retry, local About Retry and Program Retry, same-target outline-only Retry (one program
  read, zero step reads), outline toggle/resize/Escape and reduced-motion behavior, and fast initial
  Program result without inserting a skeleton. Do not equate these with every condition from the
  existing ticket scenarios; separate narrow outline recovery pairs, installed same-step reread,
  rapid competing step input and the complete scoped theme/axe result remain incomplete.
- The native fixture has one confirmed library progress value, 0. This test confirmed the native
  library's CSS transition binding, not interpolation on one mounted row. The outline rise used
  the existing acknowledged synthetic fixture projection, with separate literal native zero
  readback. Need a supported second accepted value on the same row, not SetStyle or a fabricated
  native success; do not extend the fixture/feed without Dot's scope decision.
- Separate, previously recorded DSL-84 → DSL-86 defect: Claude Light source dialog download link
  `4.09:1` against `4.5:1`. The DSL-82/83 vendor/native syntax and launcher audit cases were not
  repeated and are not new DSL-85 findings. They do not excuse the current outline finding.
- All three native starts were on the exclusive 43188. Each native guarded stop exited 1 after
  stopping its launcher: home ownership could not be verified and state was preserved. Status
  exited 0; independent TCP and UDP checks confirm 43188 free. No reset, force or write to any
  other stand. The Task and both owned detached candidate homes remain for evidence.

Next: Dot coordinates a verified Base smoke and narrow current contrast/interaction recheck on an
authorized fresh stand and settles the second accepted library progress witness. No product gate,
PR or merge on the partial result. To try the visible change on the disposable build only: open
About from Courses, return, then open a lesson's outline and toggle reduced motion while it is
changing. This is not a request to install anything on the owner's working DSH.

## Product check correction continuation

The requested correction scope passed; it is not a complete Step 6 or permission to open a pull
request. The installed product remained `27d6cd61b4d55eede1a9418d7c54ac69278190c6` on base
`ef766324556b6718b5d2270994fd380f1a80a8a4`. The standard no-model start reused an existing DSL-85
worktree slot and the same exclusive 43188; retained homes stayed untouched. Learn SHA-256
`e4d545e36848c24344a9e9a090e69b28d44eeb01ef6cc15c60f0a69b86d2b99f` and 22/22 installed files
matched the earlier corrected stand. Claude Style 0.24.0 matched its pinned archive and all 130
files. No production, progress logic, storage, vendor, fixture data or DSL-11 changes here. All
25 earlier original/candidate pairs were rehashed and retained, as were the already proved
outline fill, timing and geometry receipts; none was recaptured.

| Actual run | Result and verified scope |
| --- | --- |
| `theme-01`, runner `b35862ea2ee9920fa540cb166349ce716510ca7a` | Exit **1** overall. The ordinary Base Light/Dark library accessibility check used by `stand:browser` and the two Base 640 px outline cells completed successfully. The follow-on Claude route failed looking for `All Courses` because switching the skin preserved the reading destination. A separate lifecycle receipt retained the primary error and recorded clean restoration; this does not retroactively diagnose the earlier masked exception. |
| `claude-02`, runner `73324e6d5da0fa6497ac05077ea57489896d536c` | Exit **0**, 1 passed. The runner explicitly left reading through My Learning after switching skin. Only the two remaining Claude 640 px cells ran; the prior Base smoke and Base cells were preserved. The native switch and effective skin matched the recorded initial state on restoration. |
| `library-01`, runner `73324e6d5da0fa6497ac05077ea57489896d536c` | Exit **0**, 1 passed. Same-track interpolation and mid-flight interruption were observed; this run did not establish a rapid accepted reversal before switching motion off. |
| `library-02`, runner `0a271e30fc3fc8d74d4a37525679caa659e582ba` | Exit **0**, 1 passed. Six exact searches for one Python course returned native acknowledged progress 0. Only three responses carried the test-only mapped 16%, accepted by the real client. On the same mounted 550 px track: increase `0 → 68.23 → 88 px`; decrease `19.75 px` mid-flight; rapid accepted reversal `72.67 → 88 px` settled before reduce. A separate decrease stopped at `0 px` when reduce became true. The next accepted 16% immediately rendered `88 px` without an effect and was confirmed on a fresh DOM sample. Boxes, scroll, track color, points and status stayed stable. The midpoint seeks a real CSS transition for deterministic sampling; it is neither a timing benchmark nor stored progress. |
| Locked corrected aggregate, `0a271e30fc3fc8d74d4a37525679caa659e582ba` | Exit **0**: `VITEST_MAX_WORKERS=2 NO_COLOR=1`, `flock --exclusive --close "$HOME/.local/state/dsh-learn/check.lock" pnpm run check`, 3,148 passed, 3 skipped, 147 offline passed, 100% branches (10,102/10,102). Exact `aggregate-0a271e30/` inputs, stdout, stderr and exit retained. |

The design reviewer opened eight new outline PNGs: the brief upper edge was visible at opening
and absent when settled. For both tracks the opening and settled contrast against the surface
was identical: Base Light `3.17934:1`, Base Dark `3.21136:1`, Claude Light `3.07737:1`, Claude Dark
`3.29485:1`. Scoped axe checks completed without violations or undecided results. The browser
diagnostics report no page or console errors. The same design reviewer closed the earlier 640 px
opening contrast Major and confirmed the final library receipts. The Standards and Spec reviewers
closed their findings on targeted recheck (exact nav, separate scroll check, preserved failure
samples, accepted rapid retarget and settled readback). Roles used: one Sol/high implementer, one
Terra/medium researcher, one Luna/low browser executor, and three Sol/xhigh reviewers (including
the returning design reviewer); all `openai-codex`.

The first failed exit, exact commands, validated capture hashes and `library-02`'s separate native
and projected JSON are under `.local/task-runs/dsh-learn-roadmap-85/step6-continuation/`. The prior
shell `stand:browser` failure is not rewritten as a shell pass: the ordinary Base smoke functions
ran inside the authorized batch. No wider DSL-86 matrix, separate narrow outline pairs, same-step
reread or other previously unrun scenarios were added. Native stop exited 1 after the launcher
stopped; status exited 0 with cleanup unverified, and 43188 is free on TCP and UDP. The isolated
home, earlier homes and evidence remain without reset. The Task is still `claimed`. No pull
request, merge to main or deployment in this step.

At a later authorized pull-request boundary retain the checked head/base and all required hosted,
commit and package checks. Refresh the base before any merge. If the merged tree differs, the
[post-merge rule](../../docs/agents/task-runs.md#merge) still requires the locked check on the fetched
merge and the separate package check when package contents changed; the pre-merge receipt is not a
substitute.

## Remaining Step 6 witnesses

**The remaining requested scenarios were exercised, but the strict Step 6 gate failed.** No new
major or critical defect in DSL-85 motion was found in the covered interactions. PR #187's
documentation-only base `50196545de7e403dd5360505c9137aab79cf42d7` was integrated on the Task
branch at `5ec0e7726a7384e7f9710f2c39f8f066c7030f95`. The new reconciliation rule does not require
editing other Tasks here: this work changed no business rule, product contract, PRD, technical
design or owner's decision. The installed Learn remained byte-identical to `27d6cd61`: SHA-256
`e4d545e36848c24344a9e9a090e69b28d44eeb01ef6cc15c60f0a69b86d2b99f`, 22/22 files; pinned Claude
Style 0.24.0 also matched 130/130. The exact launcher/fixture revision was
`212d98bfe4f36f70305b4a25d53a54f472589f90`. An existing vacant DSL-85 ticket worktree hosted the
normal fresh disposable on 43188 (unauthenticated HTTP 401). The combined test-only fixture puts
the existing Russian and source-reread courses in the same profile and only offers the owned
source-retirement command, with the exact no-model port and a fresh-profile guard. Prior homes,
25 verified pairs, 640 theme cells, same-track fill and other proved scenarios were not replayed.

| Witness (expected) | Actual result and evidence |
| --- | --- |
| Narrow outline only at 300, 480, 640: error and Retry return the same 2.1 / 2.2 learner context. | 12/12 `captured`, none blocked; source/hash/width matched the 12 retained originals. Six controlled `getProgram` refusals kept the same material; six native same-course Retry results restored the original lesson (1 refusal read + 1 Retry read, zero `getStep` calls). Independent reviewer opened all 24 images, accepted the neutral pairs without a major finding, and noted the shared refusal text does not repeat the lesson number. Exact per-state results `narrow-actual.tsv` and `browser-01-artifacts/`. |
| Current edition stays mounted through native same-step reread. | Positive native source read, isolated fixture source retirement, real native `dsh-learn/entity-not-found`, then actual same-step `getStep` held while the original edition-1 node remained attached and visible with no material skeleton. The same edition 1 was observed after release; no newer edition was published and no progress write ran. `browser-01-artifacts/*/native-same-step-reread.json` and before/held/after frames. |
| Newer step wins; resize and Back while a material target is held do not replay the older target. | Normal and reduced paths passed. Actual Next and competing keyboard marker, then held material during 480→1440 resize and native Back; latest label, selection, focus and material or My Learning remained current after release. Both older browser carriers settled **cancelled**, not delivered. The mounted [late reply tests](../../tests/client/step-material.test.tsx#L628-L658) separately exercise an offered stale result; installed cancellation does not prove delivery. The reduced path compared shared geometry at fixed width and scroll 0 before/pending and on each stable destination after late release; no Learn region or skeleton animation started, and visible waits had no shimmer. See settlement JSON in `browser-01-artifacts/` and `browser-02-artifacts/`, plus reduced frame/paint metrics. |
| Missing theme cells at 300/480/1440, with retained 640 cells: actual outline paint, focus, contrast and stable opening/settled geometry. | All 16 addressed outline cells are indexed in `theme-final-scoped.tsv`. The 12 new measurements passed their ratios; both outline tracks reached at least `3.07737:1`. Six narrow samples initially scrolled during screenshot capture; the target recheck captured the containing pane and verified equal opening/settled boxes and scroll 0, without changing production CSS. The wide geometry also matched. Library, About, Program and material route observations and actual axe results are separate in `theme-observed.tsv` and per-cell JSON; the earlier wide Base About/Program samples were preserved, not re-audited. No whole-window or milestone-wide theme certification. |

Commands used the ordinary `pnpm run stand:browser` route with the exact completion inventory and
the installed sandboxed Chromium; after the initial batch only missing or failed cells were
selected. Under `.local/task-runs/dsh-learn-roadmap-85/step6-completion/`: `narrow-expected.tsv`,
`theme-expected.tsv`, `interactive-expected.tsv`, archive verification, split results, and
`browser-01-summary.txt` identify the expected and actual conditions. The first executor's raw
streams remained in its tool result rather than the requested streams files; the full safe
original matcher and restored theme were retained in the browser lifecycle JSON. Later runs have
saved stdout, stderr, inputs, and exit files. No such output includes sign-in or credential data.

| Browser receipt | Actual exit, without relabelling an earlier failure |
| --- | --- |
| `browser-01`, `2d8d7baf615de55096d4e60028b54d609b98fb3c` | **1** (3 passed, 1 failed, 1 skipped). The three interaction/pair phases and Base Light 300/480 finished; the first missing wide cell hit the generic Next keyboard focus assertion. |
| `browser-02-run`, `788f8ed9eef7ca3ab7d1d7e58e3ccf801e9b1dab` | **1**, reduced-only interruption passed. Theme audit reached Base Light 1440 and encountered capture-induced scroll and beside-pane axe findings; the subsequent Base Dark 300 focus assertion failed. An earlier missing runner-local inventory preflight did not launch a browser and was separately recorded. |
| `browser-03`, `dcd2c47f8ccfee2d43376a52c3beea55b762d24f` | **1**. All ten remaining theme cells produced scoped numeric and route reports. Wide geometry was stable; six narrow captures showed scroll-induced movement, strict tests recorded the other findings below, and the original skin was restored. |
| `browser-04`, `ebdc37b136bf225a5022178daf0c87998be53b4f` | **1**. Only the six unproved narrow geometry checks and three Claude Light Program diagnostics. The tested outline stayed in place and the outline scope passed; three Program diagnostics reproduced the same strict contrast failure. |
| `browser-05`, `0fc6716f66645099c0624dedb5501eb5278db4df` | **1**. Exactly one settled Claude Light Program cell, at 300, confirmed absent arrival paint and the same metrics failure; no previous pair, motion or width was repeated. Original skin restored. |
| Corrected offline aggregate, `0fc6716f66645099c0624dedb5501eb5278db4df` | **0** on base `50196545de7e403dd5360505c9137aab79cf42d7`: once, `VITEST_MAX_WORKERS=2 NO_COLOR=1`, `flock --exclusive --close "$HOME/.local/state/dsh-learn/check.lock" pnpm run check`; 3,148 passed, 3 skipped, 150 offline passed, 100% branches (10,102/10,102). Earlier focused stand tests: 57/57. Inputs, exit and both streams in `aggregate-0fc6716f/`. |

**Strict axe findings remain, not waivers.** In Claude Light 300/480/1440, 14 px Program lesson
metrics `#70696b` on `#ebebeb` measure `4.49156242:1`, below `4.5:1`. At 300 the same finding was
present without the arrival attribute; the [metrics style](../../packages/learn/src/client/reading/program-style.ts#L17-L20)
is unchanged from the base. This does not establish sole theme ownership. Base Light 1440 beside
matches the [known DSL-82 native syntax signature](../dsh-learn-roadmap/issues/82-polish-text-lesson-outline.md#base-light-ownership-diagnosis-and-t12-preparation):
12 contrast violations and two `shortTextContent` incomplete results. The narrow material
`scrollable-region-focusable` findings are separate: Base Dark and Claude Light/Dark at 300/480;
precise node ownership is not established by the compact audit and these are not declared vendor
findings or passes. No changes were made to Program colors, vendor code, native rendering or
these audit rules. Runtime diagnostics contained no page or console errors. The affected native
input paths were exercised; the numeric sample of Next's focus-visible paint is not a claim about
every intervening native tab stop.

Independent review covered fixture isolation, test scope and all 12 new visual pairs; the returning
reviewer found no open critical/major in the observed motion and independently confirmed the strict
limits. Roles: one Sol/high implementer, one Terra/medium researcher, three Luna/low browser
executors, and three Sol/xhigh reviewers including the returning design reviewer, all `openai-codex`.
The recorded launcher stopped; native stop exited 1 because home cleanup ownership was unverified.
Native status exited 0 with state preserved; TCP and UDP 43188 are independently free. No reset.
The Task is `claimed`, and the local record does not authorize PR, merge or deployment. Next: Dot
records the concrete Program palette and narrow scroll-focus cases at the existing theme/material
boundary, with ownership still open where noted, and applies the strict gate without a waiver.
The hosted, package and [post-merge obligations](../../docs/agents/task-runs.md#merge) remain.

## Owner acceptance of the verified transition scope

At **01:47:56 MSK on 30 December 2026** (22:47:56 UTC on 29 December), the owner answered
**«Да, принять и перенести в DSL-86»** for the [exact published Step 6 receipt](https://github.com/swimmwatch/dsh-learn/blob/334457ce8f980f6d745c7d791031deff186e97bf/.scratch/dsh-learn-roadmap-85/map.md#remaining-step-6-witnesses).
The acceptance covers only the verified DSL-85 transitions: the retained 25 pairs, the 12 new
outline refusal/recovery pairs, the 16 measured outline cells, retained progress interpolation,
same-step reread, and competing input, resize and Back in normal and reduced motion. For a late
result, the [passed mounted Learn test](../../tests/client/step-material.test.tsx#L628-L658) offers
the stale reply after newer input and Back; the installed browser witnessed cancellation only,
not delivery. This supersedes the earlier hold on preparing the PR, not the failed strict axe
result, and is not approval to merge or deploy.

The owner accepted the three exact remaining strict findings only as limitations of this
transition check and assigned their diagnosis to the existing
[DSL-86 stage-2 screen acceptance](../dsh-learn-roadmap/issues/86-panel-theme-acceptance.md#task-85-transition-acceptance-handoff).
The findings and their provenance remain in the [actual Step 6 record](#remaining-step-6-witnesses);
none is declared fixed, passed, a proven DSL-85 regression, or automatically owned by a vendor.
Only demonstrated Learn causes are corrected in DSL-86; native/vendor and unresolved cases are
recorded separately. No wider waiver, new business rule, model, browser run or design export.
