# DSL-81 implementation map

**Plan:** On 2026-12-28 UTC Dot accepted [the specification](spec.md#L1-L115) automatically after reading it in full at `be97f56d62b426b9636555958dc053d9b3c00972`, including its 30 PRD scenarios, eight screen groups, owned About and Program scope, existing test seams and [two exact fresh PNG debts](spec.md#L114). Planning base: `779709de9d49b71c31171606154ed9b720e22c66` (DSL-79 merged). [DSL-81, GitHub #139](../dsh-learn-roadmap/issues/81-polish-about-program.md) stays `claimed`. Complex: `openai-codex/gpt-6.2-sol`, `xhigh` (confirmed). No children, product code, export or stand work in planning.

## Groups and blocking edges

| Group | Ticket | Direct blockers | Owned outcome | Planned change |
| --- | --- | --- | --- | --- |
| G1 | [01 — Restore About summary and actions](issues/01-about-summary-and-actions.md) | None within DSL-81 | **Resolved** — A1/A4/A5 summary, full description/topics, selected navigation and three program actions; local About read presentation and control states. | Up to 5 files, about 150–220 lines. |
| G1 | [02 — Restore program hierarchy and read states](issues/02-program-hierarchy-and-read-states.md) | None within DSL-81 | **Resolved** — P1/P3/P4 number tiles, module and lesson rows, spacing and regional Program read states; exact error family with verified 300/480 registrations. | Up to 6 files, about 220–280 lines. |
| G2 | [03 — Restore the About and Program course rails](issues/03-about-and-program-course-rails.md) | 01 and 02 resolved | **Resolved** — A2/A3/P2: wide rails, course identity and existing return controls; narrow About title and scoped transition observations, pending actual capture. | Up to 6 files, about 180–260 lines. |

G1 ran 01 and 02 in parallel in disjoint production and test files; G2 then built 03 on their integrated result. They use the merged DSL-79 frame, fixture and read seams. G2's About rail/layout shares `about-page.tsx` and `about-styles.ts` with 01; its Program rail/layout shares the Program view/style owner with 02. The only capture extension was the scoped rail/return geometry check in the existing owner. These edges serialized overlapping edits, not About and Program behavior. No edge to DSL-80 or DSL-82. **3/3 implementation tickets resolved; whole-Task code review complete.** The separate live product/design check is still open.

## Group 1 receipt

- 2026-12-28 UTC — Integrated and pushed review head `396b08effca0e0b43da892d0297e8b8a05dc4cf4`, fixed point `ec001f2368fda2d173dcf6491e3965a350ac5cd7`. Independent Standards and Spec reviewers found no critical or major issues. Corrected four findings at `be45570f10e7d9c3e65c1d93d9563983c6c5605c`; the same reviewers closed them in the targeted recheck. [One inherited capture minor](issues/02-program-hierarchy-and-read-states.md#comments) remains documented and does not let a blocked image pass. Ordinary `openai-codex/gpt-6.2-sol` `high` confirmed; three implementer calls requested `openai-codex/gpt-6.2-sol` `high`, two independent reviewers requested `openai-codex/gpt-6.2-sol` `xhigh`. The correction and original ticket receipts are retained under the Task's `.local/task-runs/dsh-learn-roadmap-81/`.
- The first locked `pnpm run check` at `9364a3a7baeb42caa3579f8474742854875c2775` on `779709de9d49b71c31171606154ed9b720e22c66` exited 1 on the [roadmap citation rule](../../tests/tooling/roadmap.test.ts#L320-L328), not the changed UI. After fixing the Task's section links, the focused rule passed, and the locked rerun on `581eb6efaa710af067b0ae3bd03516c073636a34` at that base exited 0 (2,581 passed, 3 skipped, 141 offline). These receipts remain at `g1/aggregate-9364a3a/`, `g1/citation-fix/` and `g1/aggregate-581eb6e/` respectively.
- Official `main` then advanced with [CI-01 / PR #171](https://github.com/swimmwatch/dsh-learn/pull/171). Its verification inputs changed, so the earlier pass was not reused for the new base. Merged its changes without conflict; the reviewed DSL-81 diff stayed byte-identical. The coordinator's [locked aggregate](../../docs/agents/task-runs.md#full-local-check) exited **0** on `23364143ceda925b00c2289ca195bebd571bf4f9`, base `42d3c50653cdda8dabb4706650019987d09f81bd`: type coverage, lint, formatting and build passed; **2,585 Node/client passed, 3 skipped; 141 offline stand regressions passed**. Exact command, inputs, separate outputs and exit are retained in `g1/aggregate-2336414/`. Applies to G1, not final hosted CI or the running panel. The three owned ticket/correction worktrees were cleaned up after retaining their receipts. No stand, browser capture, port, PR or G2 work was started.

## Group 2 receipt

- 2026-12-29 UTC — Review head `ac65f39e7208abcf42b49541d3224ce22e833cec` from `1356075957875bb7096dc95147b4a8021b25d6a6`, with scoped follow-ups `57e0c7834d87c0bbc6058e8fcca085a1212fee2b` and `93cb8e5a98ae61845c016ce37f3e71daf7aba99a`. Both original reviewers closed their G2 findings in the [ticket's targeted rechecks](issues/03-about-and-program-course-rails.md#comments). Ordinary `openai-codex/gpt-6.2-sol` `high` confirmed; two fresh implementers requested Sol `high`, two reviewers requested Sol `xhigh`, all `openai-codex`. The correction implementer and original reviewers were reused only for the open targeted follow-up. No stand or re-export.
- The coordinator's [locked aggregate](../../docs/agents/task-runs.md#full-local-check) exited **0** on `dadac46d2d46edfbea9788aca2a485300235fa4c`, official base `42d3c50653cdda8dabb4706650019987d09f81bd`. Type coverage, lint, format and build passed; **2,585 Node/client passed, 3 skipped; 141 offline stand regressions passed**. Inputs, command, separate outputs and exit: `.local/task-runs/dsh-learn-roadmap-81/g2/aggregate-dadac46d/`. This is the one corrected G2 aggregate, not a live check or final hosted CI result. The two owned G2 worktrees were cleaned up after receipt preservation.
- **Product-check prerequisite for Dot:** the original Russian design batch used 43182 for both the owned listener and private sign-in. Ordinary appearance mode does not produce the addressed batch. See [the approved scoped 43180 route](#owned-product-check-on-43180); do not reuse prior homes, bypass ownership, or claim a batch pass from another mode. Both exact PNG debts below remain open.

## Final whole-Task code review

- 2026-12-29 UTC — Two fresh `openai-codex/gpt-6.2-sol` `xhigh` reviewers independently reviewed `e783a15a7532e327b7e3e134ad402f8cf8a74caa` from fresh `origin/main` `42d3c50653cdda8dabb4706650019987d09f81bd`. Both found no critical or major issues. They used the locked G2 pass and matching focused receipts; `e783a15a` adds only Markdown to the checked candidate. No extra aggregate or live check was run for these axes.
- **Standards A–C.** [Checklist A–C](../../docs/agents/refactoring-checklist.md#L11-L44): A1/A4 clean (feature boundaries and public rendering seam), A2/A3 not applicable (no entry-point or transport changes), A5 minor; B6–11/B13/B42 clean (existing native controls, read seams and rule owners), B12 not applicable (no dependencies); C14/C15/C17–19 clean (the existing read lifecycle and vocabulary are preserved), C16 minor. A5/C16 is the five-argument `railJourney` in the [scoped test owner](../../tests/e2e/russian-design-about-program.ts#L842-L893). Leave it as a bounded nonblocking test-maintainability finding; no new abstraction, runtime behavior or scope split is needed to exercise the approved path. The earlier capture `Promise<void>` limitation remains recorded for 02, with blocked images still separate from captured evidence.
- **Standards live follow-up.** For the wide About selected label and underline, [the current ancestor-only contrast helper](../../tests/e2e/library-appearance.ts#L185-L205) does not see the sibling rail backdrop behind the translucent selection. Measure contrast against the actual painted backdrop in the required theme pass. A green ancestor-only ratio is not that evidence; no below-threshold product contrast has been established.
- **Spec.** The separate read-only threshold is on About; Program keeps its existing material/points figures, as D2 and the Program read states require. No new Program threshold is implied by the combined PRD mapping row. Nonblocking evidence gap: the existing [Program load-error verifier](../../tests/e2e/russian-design-about-program.ts#L208-L227) checks Retry availability, and mounted coverage proves the exact same-course retry, but the batch does not yet measure Program failure → Retry → pending → ready. In the separate product check, collect that geometry once on the owned path; do not rerun unrelated capture families, or infer it from the mounted check or stills.
- Dot owns the next step: align the exact addressed batch with the intended free isolated 43180 while preserving the original ownership checks and prior homes, obtain both fresh PNGs, and run the live product/design checks for the 24 owned states. All five hosted checks remain mandatory on the exact final PR head. No port reservation, live acceptance, PR or merge is implied by this review.

## Board files and comparison scope

Board IDs and state names are in the tickets and [accepted preparation](../dsh-learn-roadmap/issues/81-polish-about-program.md#L90-L110). Read the applicable original from `.local/task-runs/dsh-learn-roadmap-81/design/<board ID>.png` relative to the owning Task worktree, including from ticket worktrees. `dsl-79-originals.tsv` and `native-and-pinned.tsv` in that directory record provenance. Keep the existing PNGs and receipts out of Git. The 24 in-scope board states and four sheets are shared inputs, not three separate full screenshot campaigns. Use one paired full-height neutral base Light comparison per owned state on the integrated candidate; 01 and 02 own the respective content, 03 assesses rail and return geometry on those same pairs. Keep the theme, input-modality, contrast and axe checks from [the spec](spec.md#L97-L103).

| Open final comparison evidence | Exact board ID | Preparation reference |
| --- | --- | --- |
| `02 Errors / Error / syllabus / load / 640 / Full content` | `6355b972-e08b-8059-8008-f1051e895cde` | `<board ID>.rev2295.png` plus matching live identity, structure and copy; not a fresh PNG. |
| `02 Errors / Error / syllabus / load / 1440 / Full content` | `56dfeee2-bda7-806c-8008-f105dc775049` | `<board ID>.rev2295.png` plus matching live identity, structure and copy; not a fresh PNG. |

Obtain each exact fresh PNG read-only before its final comparison. Only then add its verified digest to the scoped capture inventory if needed. No historical raster, guessed digest, geometry readback, unrelated board, or candidate screenshot settles the original-PNG debt. Neither debt blocks code planning; both block final design acceptance until their verified live PNGs and matching candidate comparisons are recorded. No re-export in this step.

## Owned product check on 43180

For Dot only, from the integrated Task worktree after recording the 43180 reservation in the Task file, confirming the port is free at first start and establishing a fresh isolated Linux `.local/stand/` with no foreign state. Do not copy or reset older homes. Provision the existing `web` profile and Russian sample without a model:

```bash
export PATH=/home/harness/.local/bin:/opt/dsh-worker/current/app/node_modules/.bin:$PATH
pnpm run stand start --port 43180 --with-sample-course=russian-reading
```

After readiness and candidate artifact verification, set `DSL81_DESIGN_IDS` to a nonempty comma-separated list of only the exact DSL-81 board IDs for this run, from the [Task inventory](../dsh-learn-roadmap/issues/81-polish-about-program.md#preparation). Use only registered IDs with verified originals; do not pass either outstanding error ID until its fresh original is verified and registered in the [capture inventory](../../tests/e2e/russian-design-cells.ts). Then run the existing addressed batch:

```bash
DSH_LEARN_STEP6_CONTINUE_READING=russian-design-batch \
  DSH_LEARN_RUSSIAN_DESIGN_PORT=43180 \
  DSH_LEARN_STEP6_CHANGE_SAMPLE=0 \
  DSH_LEARN_DESIGN_FULL_IDS="${DSL81_DESIGN_IDS:?Set the exact registered DSL-81 board IDs}" \
  DSH_LEARN_DESIGN_CAPTURED_IDS= \
  pnpm run stand:browser /home/harness/.cloakbrowser/chromium-146.0.7680.177.5/chrome
```

An unset override keeps 43182; explicit values other than `43180` are refused in this batch. The 43180 route requires the matching private state, sample launch, exact `web` launcher arguments and a single identified `127.0.0.1:43180` listener with the owned parent and canonical workspace. Only after that proof and private sign-in may the browser register the canonical workspace on a fresh stand. The launch URL stays private; matched reads have an exact clean loopback endpoint. Keep native reads, synthetic presentation and captured/blocked results separate. No capture, stand operation or port reservation was performed by the test-only change.

## Verification and handoff

- Use only the tickets' owned mounted cases and the existing scoped browser route; do not extend the fixture, read-fault control, shared frame or layout source. 01 owns About content/actions evidence, 02 owns Program rows and local retry evidence, 03 owns shared-edge and return/resize evidence for the two changed views. Reuse an existing named witness where it proves a preserved rule. Each implementer records the rule-to-test link, exact command/results and calls `ticket-self-check`; this plan runs no product tests.
- No stand start by a ticket implementer. If live evidence is needed, use the authorized coordinator's candidate/receipts, or report it pending if unavailable; never report visual or runtime acceptance from a component pass. Before the first authorized disposable start Dot checks and reserves a free unreserved port under the [allocation rule](../../docs/agents/task-runs.md#L55-L57). No port is reserved by this plan. Keep the Russian fixture's native zero results, synthetic board values and original Penpot evidence separate.
- After each group's integration, do the required review and targeted recheck, then the coordinator runs the aggregate once through [the existing check lock](../../docs/agents/task-runs.md#L69-L78) on the corrected candidate. Keep the whole-Task review and scoped running-panel design review before PR/merge. Do not rerun unrelated DSL-79 board families. Follow [the current hosted CI and merge route](../../WORKFLOW.md#pull-request-and-merge): exact resolved pushed head with fresh `main`, Linux/macOS/Windows, `package` and `commits`. No Task change to CI, check gates or the lock.

## Not in this Task

- DSL-80's library, cards, search and pager; DSL-82's strip, lesson/material, outline (including `Program 2.1/2.2` and `program21/22 / navigation`) and image reservation. DSL-79's shared frame, palette, router/window state, shared course icon, read control and opted-in fixture are used unchanged.
- Tab glyph (DSL-83), motion (84/85), all-screen theme acceptance (86), marks/progress (11), durable continuation (12), preparation (17/18), practice and scoring (21–25), quoting (41) and C-10's sample Theory/Practice content or C-11's prototype breadcrumb/step rows. No changes to Host/RPC, data, source content or chat behavior.
- Penpot edits, exporter diagnosis or a testing-only ticket. Keep the two unresolved raster receipts and the scoped live review as final gates, not implementation slices. No changes to other worktrees, GitHub cards or the lasting stand; the latter stays deferred until the next acceptance.
