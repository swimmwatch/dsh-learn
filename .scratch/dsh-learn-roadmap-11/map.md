# DSL-11: Delivery map

**Approved specification:** [DSL-11 spec](spec.md), exact commit
`ccc92435257876842b0e08481e4f7810d69c1d60`, automatically approved and reported read in full.
**Initial planning baseline:** `origin/main` `7699b12a209544f784355051b5116100418f1542` (PR #185,
documentation). **Ownership recheck before push:** `ef766324556b6718b5d2270994fd380f1a80a8a4`
(PR #186, DSL-84 merged). The Learn package, generation and workflow were unchanged. The merge
added native-control evidence and changed stand/reading-test port binding; the cut preserves both.
The [Task](../dsh-learn-roadmap/issues/11-mark-studied-progress.md) stays `claimed`. This publishes
the ticket cut for Dot's readback, not approval of that cut or permission to start implementation.

## Groups and blocking edges

| Group | Ticket | Blocked by | Observable handoff | Target changed LOC |
| --- | --- | --- | --- | --- |
| 1 · parallel | [01 — Preserve the first studied mark in durable storage](issues/01-preserve-studied-mark.md) | None | A temporary native opening owns/reopens the exact slot and preserves a damaged original before replacement. | ≈300–340, including narrow table/key/registry/fence edits |
| 1 · parallel | [02 — Show confirmed progress without moving the reading surfaces](issues/02-show-confirmed-progress.md) | None | Mounted consumers display supplied fields and unchanged separate points on the existing geometry; no dependency on a new writer. | ≈200–285, primarily existing components/tests |
| 2 · parallel | [03 — Read the confirmed mark for the exact step version](issues/03-read-confirmed-step.md) | 01 | Existing `getStep` returns the confirmed mark for the current subject, without granting actions on historical content. | ≈220–280 |
| 2 · parallel | [04 — Project the same confirmed progress into each course read](issues/04-project-confirmed-progress.md) | 01 | Reading, library and existing agent reads agree from one set of confirmed facts, with the DSL-89 calculation unchanged. | ≈280–340, including narrow caller/fixture wiring |
| 3 · parallel | [05 — Accept an explicit mark once and notify other readers](issues/05-accept-studied-mark.md) | 03, 04 | Actual owner RPC writes through the existing queue, returns today's lesson and metrics, and emits one scoped event. | ≈280–330 |
| 3 · parallel | [06 — Mark a text step and check an uncertain save](issues/06-mark-and-recheck-in-panel.md) | 03 | Mounted panel runs the exact save and recheck interaction using the approved native DTO and fake transport; installed product path is checked after combining with 05. | ≈300–350, with thin mount/locale adapters |

- 01 and 02 write different halves. 02 consumes DTO fields that already exist, using independent
  supplied numbers at the mounted seam, not a production fixture override. 03 and 04 both need the
  real slot/classifier of 01, but do not edit each other's source or tests. 03 also publishes the
  browser-safe mark request/result **types** under the existing types entry; it does not register
  a method that cannot run. 04 owns the current program/metric readback used by 05, not its RPC.
- 05 needs the correct step and program facts and the real returned values; it cannot expose the
  new RPC before 03/04. 06 needs the exact `StepView` and public types from 03 but can implement and
  check the client independently of 05 via the mounted seam. Land 05 before wiring the exposed
  client in 06 on the integration branch; do not ship either alone, add a runtime fallback, or
  call fake Client evidence a native pass. 06 does not own generated transport sources. No
  dependency between projections or on a presentation change just to sequence a shared file.
- Three groups are necessary on this cut: the persisted slot and preservation must exist before
  confirmed projections, and the actual RPC needs those projections before it can truthfully
  acknowledge a result. Smaller or parallel mechanical edit sets do not remove that path.
  Every other independent behavior starts on its first usable group. If a necessary write falls
  outside a reservation, stop that edit and update the grouping with Dot rather than making two
  concurrent writers or inventing a cross-feature bridge.

## File ownership and adjacent Tasks

The exact paths and regions are in each ticket. `01` alone owns native table, key, preservation,
generation inventory/history and its storage tests; `03` alone owns existing `getStep` snapshot,
projection and public DTO declarations. `04` owns the program and course-list/detail/agent
projections, including only the ready-opening read bindings in Host composition. `05` owns the
mark write workflow, generated RPC **inputs**, one post-confirmation invalidation and its native
integration test. `02` owns the already-corrected progress-value emitters and tracks; `06` owns
window mark/recheck state, material action row, overlay, localized feedback and their tests.
If `lesson-styles.ts` needs changes, 02 may touch only the existing track region, 06 only the
mark/feedback region after it; leave existing marker/menu/disclosure/transition rules intact.

- [DSL-84](../dsh-learn-roadmap/issues/84-native-panel-motion.md#L29-L35) owns native library row,
  tab, menu and disclosure effects. No changes here to those lists, control adapters or their
  timing. [DSL-85](../dsh-learn-roadmap/issues/85-panel-transitions.md#L29-L35) owns shared route,
  skeleton and progress **motion**. DSL-11 supplies real values, accessible names and stable
  track geometry, not animation. Verify only the changed value/layout regions even where a
  containing surface is shared. Do not copy timing/theme aliases or bring in an effects library.
  The merged DSL-84 native-control witness, exact image address and authorized port checks are
  inherited read-only. Add mark-specific assertions without touching those blocks; inspect the
  fresh reading harness at the eventual integration before using its older line anchors.
- [DSL-15](../dsh-learn-roadmap/issues/15-start-diagnostic.md#L11-L36) owns chat-only diagnostic
  tools; [DSL-47](../dsh-learn-roadmap/issues/47-course-knowledge-base.md#L29-L45) owns search and
  related long operations/provider handling. No tool or prompt changes for them, no consent or
  configuration gate. Recheck shared Host registration/inventory/generation after preceding
  merges on fresh main with Dot. Do not allocate an ordinal on this plan, pre-reserve a
  generation row, edit a published row, or touch a sibling branch. The current checked base
  has generation 10; that is evidence, not the next value. Serialize merges and preserve any
  preceding additions. See the [parallel plan](../../docs/agents/milestone-2-parallel-plan.md#L30-L44)
  and [current inventory](../../packages/learn/src/host/storage/generation-history.ts#L116-L123).
- The [DSL-89 calculator](../../packages/learn/src/host/reading/model/program-progress.ts#L25-L78)
  remains unchanged; no second formula. Wire each consumer from its correct confirmed facts.
  A local host composition adapter can pass an existing Reading projection into Library without
  adding a reverse import into the Reading internals. Shared test data changes are reserved to
  the named owner only; never use other Task worktrees as a source of code or evidence.

## Exact board evidence to read, not export

Use the [preparation receipt](../dsh-learn-roadmap/issues/11-mark-studied-progress.md#L250-L297).
`retained2295` below means the **absolute** approved Light 2295 screenshot root already named in
the [screen registry](../dsh-learn-roadmap/screens.md#L5-L13), read-only. `desktop` means the
DSL-11 Task worktree's `.local/task-runs/dsh-learn-roadmap-11/design/`, evidenced by the retained
`desktop-originals.tsv` in that directory. Paths below end in `<exact ID>.png` as printed; do not
look up by drawable title, copy a whole archive or make a new export. `sheet` means the retained
DSL-80 evidence at `~/.local/state/dsl80-evidence/dsl80-png-remaining-g3-g4-1217/evidence/png/`,
read-only, rev 2351; its [receipt and pinned digest](../dsh-learn-roadmap/issues/11-mark-studied-progress.md#L250-L256)
apply. No new screenshots or stand operation in ticketing.

| Ticket / state | Exact reference path |
| --- | --- |
| 02 · C-13 MaterialProgress (empty/partial/full) | `sheet/e24280e9-9035-8039-8008-eaad05c12691.png` |
| 06 · STUDIED saving 300 | `retained2295/V300-13/bb65c48f-7d07-8089-8008-f3231163418b.png` |
| 06 · STUDIED saved 300 | `retained2295/V300-15/bb65c48f-7d07-8089-8008-f324890d216d.png` |
| 06 · STUDIED saving 480 | `retained2295/V480-07/bb65c48f-7d07-8089-8008-f32c51229812.png` |
| 06 · STUDIED saved 480 | `retained2295/V480-08/bb65c48f-7d07-8089-8008-f32c6f9309db.png` |
| 06 · STUDIED saving 640 | `retained2295/V640-16/f0c9a63a-0f71-80d0-8008-f3375d41d033.png` |
| 06 · STUDIED saved 640 | `retained2295/V640-18/f0c9a63a-0f71-80d0-8008-f33852957f42.png` |
| 06 · STUDIED failed 640 | `retained2295/V640-06/6355b972-e08b-8059-8008-f1051e895b72.png` |
| 06 · STUDIED saving 1440 outline shown | `desktop/78092807-2bb1-80e8-8008-f348a4d9b147.png` |
| 06 · STUDIED saving 1440 outline hidden | `desktop/78092807-2bb1-80e8-8008-f348adec9ccc.png` |
| 06 · STUDIED saved 1440 outline shown | `desktop/78092807-2bb1-80e8-8008-f3491be22561.png` |
| 06 · STUDIED saved 1440 outline hidden | `desktop/78092807-2bb1-80e8-8008-f34926394805.png` |
| 06 · REQ-STATUS 268 in panel 300 | `retained2295/V300-13/bb65c48f-7d07-8089-8008-f31d98d4454f.png` |
| 06 · REQ-STATUS 440 in panel 480 | `retained2295/V480-07/bb65c48f-7d07-8089-8008-f32c355de100.png` |
| 06 · REQ-STATUS 440 in panel 640 | `retained2295/V640-15/bb65c48f-7d07-8089-8008-f32f9f2711b8.png` |
| 06 · REQ-STATUS 440 in panel 1440 | `desktop/bb65c48f-7d07-8089-8008-f31816d8b112.png` |

Use the [known exceptions](spec.md#L193-L203): saved 3/6 steps, not the board's stale 2/6;
points stay 4/6, no prototype links or two narrow extra captions. The desktop overlay raster's
invisible title is not a product instruction. Use the approved title/neutral body/button.

## Evidence and integration order

- Each ticket owns the smallest named tests and one rule-to-test receipt. No new framework,
  vendor checks, arithmetic matrix duplication, stand or aggregate in ticket worktrees.
  Once a group is integrated, run one fresh Standards/Spec review on its exact range; apply
  corrections and have the same reviewers recheck just findings and touched lines. Then run
  [the locked full local check](../../docs/agents/task-runs.md#L70-L79) **once** on the corrected
  integrated group. No speculative first aggregate, aggregate per ticket, or aggregate per
  reviewer. The workflow's activation smoke only applies to a group that changes the mounting
  boundary; keep the final whole-Task review and hosted checks separate.
- After implementation groups, [T5](spec.md#L243-L254) is the existing product-check path, not
  a seventh ticket or a second per-group test sweep. Run on the owned disposable reservation
  `43180` only after its ordinary pre-start checks, no real model. Compare with the already
  retained refs, including 1440 shown/hidden outlines, inspect control and contrast in the
  required four theme modes, and measure unchanged geometry on progress refresh. Prove an
  actual mark, reconnect/unknown outcome and restart with the existing Russian fixture, keeping
  native restart readback separate from fake failure timing. Retain the normal candidate
  evidence at that stage without any additional Penpot export campaign.

## Not in this Task

- No changes to DSL-10 video mounting, DSL-12 resume, DSL-15 diagnostic chat, DSL-16 weight
  validation, DSL-18 preparation or DSL-19 change proposals. No scoring, attempts/limits,
  passing, result/feedback forms, or chat-only C-13 examples. DSL-21/32 own their overlay use.
- No DSL-47 knowledge-base/provider changes, DSL-84 controls motion, DSL-85 route/track effects,
  theme replacement, new dependencies, new test seam, additional screenshots in this step,
  new design, other branch writes, or implementation before Dot reads this cut.

## Group 1 receipt

- 2026-12-29 UTC — Dot approved Group 1 only at `e608a7091ca6b8c25528d9b08182d72bab60c77c`.
  [01](issues/01-preserve-studied-mark.md) and [02](issues/02-show-confirmed-progress.md) are
  resolved. Group 1 chart: 2/6 tickets overall; no Group 2 or Group 3 work started.
  Main at the generation allocation, integration and final check: `ef766324556b6718b5d2270994fd380f1a80a8a4`,
  with live generation 10 and no conflicting inventory hunk. Appended generation 11 for
  `studied_marks` v1 and mark-specific preservation v4; prior storage proofs are unchanged.
  02 verifies existing confirmed-value rendering and stable mounted state; no Client
  production changes. DSL-89, DSL-84/85 motion, diagnostic chat and search/provider are unchanged.
- Initial integrated review head `3e72b5047b6a45ae382e9a8efddc0bd0c65aab1e` was pushed first.
  One full two-axis review: Standards 2 major/1 minor (Reading policy ownership, newer
  envelope, duplicate helper); Spec 2 major/1 minor (newer envelope, isolation of a damaged
  record, same-number reread). Corrections `65544b0d7c12cc9fa171fe565179a607c8f36a96`;
  both original reviewers rechecked their findings and the subsequent gate-only changes.
  All closed; no open critical, major or minor. Role launches: three implementers (two ticket
  workers and one correction worker) at `openai-codex/gpt-6.2-sol` `high`; two reviewers at
  `openai-codex/gpt-6.2-sol` `xhigh`, reused for targeted rechecks. No other delegated role.
- [Earlier failure](issues/01-preserve-studied-mark.md#comments) `65544b0d`: exit 1, missing
  `studied_marks` from the exact integration-test table list and line-based citations in the
  roadmap. `6fba40ff2` corrected both (23 affected tests passed); all 3156 application tests
  passed with 3 skipped, but that aggregate exited 1 on branch coverage 99.97% with three
  new storage branches missed. Neither failed attempt ran offline stand tests. Two boundary
  regressions and removal of a redundant v3 parse closed that gap without lowering the threshold.
- **Passing candidate:** `130661f7d60e5fc71ac637350ef4f046ec2b8de6` on the main base above,
  Node 24.22.3 and pnpm 11.9.0. Started 20:45:12 UTC, ended 20:50:31 UTC, real exit 0:

  ```bash
  VITEST_MAX_WORKERS=2 flock --exclusive --close "$HOME/.local/state/dsh-learn/check.lock" pnpm run check
  ```

  Type checks and type coverage, lint, formatting, build, 3158 Node/Client tests (3 skipped,
  148 files), 100% branch coverage (10049/10049) and 146 offline stand tests (9 files) passed.
  The two failed attempts, focused correction receipts and passing metadata/stdout/stderr/exit/LCOV
  are separate under `.local/task-runs/dsh-learn-roadmap-11/group-1/`. Passing stdout SHA-256:
  `568dcadbe8a9c191f4e6b31195ec2bf13411e6479e559145d56234497eccbd45`.
  This receipt commit changes only Markdown records; the checked product, test and config tree
  is unchanged. No activation trigger: Host entry, manifest and plugin dependencies are unchanged.
  No stand start, model run, screenshot or export. Keep the three owned implementation worktrees
  with their focused receipts until verified merge/cleanup. Next: Dot directs Group 2 separately.

## Group 2 receipt

- 2026-12-29 UTC — Dot approved Group 2 only from the published G1 receipt
  `576ac03f6a1b637b6e1da0d2e833004d747408f2`. [03](issues/03-read-confirmed-step.md) and
  [04](issues/04-project-confirmed-progress.md) are resolved: **4/6** overall. Exact frontier
  implementation commits: 03 `6999fa3336774f1a6dc4311507a2a9e16841bcfe`, 04
  `4d79098249611335acfe0185a3e3ba4836403bf6`. Published review candidate
  `1aa96f0312e7a9be54cc7f93c85967c86be7b9a7`. Fetched main approached from `ef766324` and
  advanced to `50196545de7e403dd5360505c9137aab79cf42d7` (PR #187, documentation and future
  reconciliation workflow; no changes to the in-scope read code, generation, fixtures, or
  studied-read contracts). No sibling branch edits or shared diagnostic/material registrations
  changed. Generation 11 and the DSL-89 calculator were retained. No write RPC or Client edit.
- **Activation** (required by the read-only Host entry binding): on the review candidate,
  single `pnpm run stand start --port 43180` exit 0. Packed and installed archive comparison,
  native activation guard and HTTP readiness passed (401 on the unauthenticated loopback
  request, as expected). Correction commits do not change the mounted entry or its inputs.
  **Teardown not verified:** the documented `pnpm run stand stop` exited 1 after the launcher
  stopped because home ownership could not be verified. Post-stop status exited 0 but reported
  unverified cleanup; port 43180 had no listener. Keep this Task's stand state untouched; no
  reset, re-run, credential read, model, UI browser or capture. Dot coordinates verification
  of ownership before any reuse. Separate metadata-only receipts are under
  `.local/task-runs/dsh-learn-roadmap-11/group-2/activation/` (`preflight.txt`, `start.txt`,
  `stop.txt`). This is not a pass for teardown or the later T5 product check.
- **Review**: once on both axes against `576ac03f`. Standards: one major (plural module
  progress), two minors (optional projection port type and slot key), one possible duplicate
  fact adapter. Spec: three majors (plural module progress, retained diagnostics, filter/page
  locality). Corrections `c639206ea20c059dc3eb04fc3cdbd8d310f2e663`, same-reviewer targeted
  rechecks passed. Standards records one nonblocking typing limitation: the metadata-only
  snapshot seam does not require the callback at compile time, but both native bindings supply
  it. The duplicate-code heuristic was withdrawn; distinct fact sources reuse one calculation.
  No open critical or major. Launches: three implementers (two tickets and one corrections) and
  one activation operator, all `openai-codex/gpt-6.2-sol` `high`; two reviewers on the same
  provider/model `xhigh`, reused for rechecks. Coordinator ordinary `high`; no fallback.
- **Aggregate**: first locked run on `c639206e` passed 3165 app tests (3 skipped) but exited 1 on
  99.99% branch coverage, so offline stand tests did not start. The existing image-authority
  witness was corrupting an older, no longer selected presentation. The fixture-only fix
  restored the literal branch; the isolated case passed with three hits (partial coverage
  command exit 1 on full floors). Same reviewers accepted the changed lines. No gate change.
- **Passing checked candidate** `0cb13215cb2906cfbee5aac870ba6141f3c1a9d6`; observed main
  `50196545de7e403dd5360505c9137aab79cf42d7`, Node 24.22.3, pnpm 11.9.0. Started 21:46:15 UTC,
  ended 21:55:12 UTC, exit 0:

  ```bash
  VITEST_MAX_WORKERS=2 flock --exclusive --close "$HOME/.local/state/dsh-learn/check.lock" pnpm run check
  ```

  Type checks and type coverage, lint, formatting, build, 3165 Node/Client tests (3 skipped,
  148 files), 100% branch coverage (10094/10094) and 146 offline stand tests (9 files) passed.
  The failed and passing metadata/stdout/stderr/exit/LCOV receipts are separate under
  `.local/task-runs/dsh-learn-roadmap-11/group-2/`. Passing stdout SHA-256:
  `4ae67793433b00b444efd90417e01b66a1a8304b9c64701324d9f3e49ff75141`. This receipt changes
  only Markdown records. Own ticket/correction worktrees retain focused evidence until verified
  merge/cleanup. Group 3 was not started; Dot directs it separately.

## Group 3 integration checkpoint

- 2026-12-29 UTC — Dot approved 05 and 06 only from published G2 receipt
  `8495f186d625fef7b8307ff186f3d3fd40c6aa41`. Local branches were developed in parallel.
  [05](issues/05-accept-studied-mark.md) landed first at `4a496596b77c2697a1597cba3fc8c60f34763458`;
  [06](issues/06-mark-and-recheck-in-panel.md) then integrated at
  `07cf043a286c930b139d3d0bd2df90a6048aafb0`, including the exact generated-descriptor fixture
  expectation. The Host and Client contributions are built together by the existing build,
  not hand-edited. Generation 11, DSL-89, DSL-15 diagnostic/learner-write, DSL-47 material/KB
  and DSL-85 route/track motion remain unchanged. Fresh main
  `50196545de7e403dd5360505c9137aab79cf42d7` (PR #187) has no new in-scope drift. This delivers
  the agreed contract without changing source rules or renaming an interface, so no
  unclaimed Task description required reconciliation at this checkpoint. No sibling edited.
- **Ticket evidence, not the group gate.** 05 reports 200 focused tests, including the native
  generated-Client round trip; its scoped Reading run passed with 100% branches. 06 opened all
  15 retained board references, reports 103 nearest Client and one native RPC test pass, and
  287 Client tests passed in the partial coverage run. The latter command still exited 1 on
  the global floors; changed Client branch evidence was 243/260, not a coverage pass. Exact
  obligations and logs are in each ticket's Comments. No installed geometry, contrast or restart
  claim. Requested roles: two implementers `openai-codex/gpt-6.2-sol` `high`; coordinator
  ordinary `high`; no fallback, activation operator or reviewers started for this group yet.
  Coordinator `pnpm run build && pnpm run typecheck` on the combined code head `07cf043a`
  exited 0, with exact metadata/stdout/stderr/exit under `.local/task-runs/dsh-learn-roadmap-11/group-3/`.
- **Activation blocked before review.** The 05 registration changes the Host entry. The
  [required ordered activation](../../docs/agents/larger-task-texts.md#implement-spec-step-5)
  therefore applies. G2's `stop` exited 1 and left this Task's owned `.local/stand/` state
  with home ownership unverified; that path is still present. Port 43180 being free does not
  clear this guard. [Stand isolation](../../README.md#test-stand) says `start` and `reset` refuse
  that retained run. No start, reset, deletion, state inspection or fresh environment in G3.
  Dot needs to coordinate authorized ownership verification and an eligible activation path
  before review. The group review, locked corrected aggregate, whole-Task final review and T5
  are not run. 05/06 stay `ready-for-agent`; overall status remains **4/6**.

## Group 3 receipt

- Dot authorized one stock no-model activation in a pre-existing, vacant Task-owned ticket
  worktree at the already reserved port 43180. The canonical `ticket-dsh-learn-roadmap-11-06`
  slot had exact clean code `07cf043a286c930b139d3d0bd2df90a6048aafb0`, the same non-Markdown
  tree as published review head `62a02dacd45f899ba8333586f4de48fcfb80f0ab`, and no `.local/stand`.
  The first preflight assertion about the parent `.local` was corrected without starting a
  stand; the successful preflight verified that owned parent and absence of the stand root.
  The single `pnpm run stand start --port 43180` exited 0: packed/installed archive
  `dsh-learn-72a0c1c1f777.tgz` verified, native activation guard and running status passed,
  HTTP 401 without authentication. The independent GET also returned 401 with curl exit 0;
  its wrapper exited 1 only because it incorrectly required 200 beyond the native criterion.
- **Teardown unverified, independently of activation:** one normal `stop` exited 1 after
  the launcher stopped because home ownership could not be verified. Post-stop status exited
  0 but reported unverified cleanup; port 43180 had no listener. Both G2's integration stand
  state and G3's `ticket-dsh-learn-roadmap-11-06/.local/stand` were retained; no restart, reset,
  replay, extra slot, alternate port, credential read or product check. Activation logs are
  under `.local/task-runs/dsh-learn-roadmap-11/group-3/activation/`. Later corrections and
  upstream merge did not change the DSH mounting inputs or Host entry relative to this smoke.
- **Group review** on `8495f186..62a02dac`: Standards four major, one minor and a possible
  composition smell; Spec four major and one minor (some findings overlap). Same-reviewer
  targeted checks closed the ACK classification, stable reply/reading and progress races,
  focus, read-only compatibility and duplicate type findings. The possible LastPlaceService
  composition smell remains nonblocking: keep the current mounting interface; the separate
  study service owns the workflow. Correction code `eaaeba8f`, `bc8940d5`, `26243e0c`; final
  focused 228 passed, including generated native RPC and existing mounted motion checks.
  Roles: three implementers (two ticket, one correction) and one activation operator,
  `openai-codex/gpt-6.2-sol` `high`; two reviewers, same provider/model `xhigh`, reused for
  exact rechecks. Coordinator ordinary `high`; no fallback.
- Fetched and integrated `a0bac0add708ed3106aa4cafbf004b387be5bb4b` (main, DSL-85 PR #189) at
  `eb230923`. Resolved only the panel composition/React import and About mounted witness
  hunks, retaining both earlier motion and progress assertions. No source rule or public
  name changed under PR #187 reconciliation; active DSL-15 and DSL-47 scopes were not edited.
  Current main generation 10; Task generation 11 remains provisional and unchanged. Native
  merge ordering still requires a fresh inventory check by the owning merge step.
- First locked full check on `7794fc5f` exited 1 (3238 passed, 3 skipped) because the independent
  exact archive witness omitted the new method in its checked contract. Only that fixture
  and its receipt changed. Targeted archive rerun passed, and both reviewers accepted the hunk.
- **Passing checked candidate** `743853952c3bbb285f776293176ef33b9f0d27ac` on `a0bac0ad`,
  Node 24.22.3 and pnpm 11.9.0. Started 23:48:16 UTC, finished 23:53:24 UTC, exit 0:

  ```bash
  VITEST_MAX_WORKERS=2 flock --exclusive --close "$HOME/.local/state/dsh-learn/check.lock" pnpm run check
  ```

  The aggregate passed type and type coverage, lint, formatting, build, 3239 application tests
  (3 skipped, 150 files), branch coverage 100% (10560/10560), and 150 offline stand tests
  (9 files). Passing stdout SHA-256 `5b8376b36f7e261c8fb13b8bfa12d3f6774aceaf683c831aa3d8438966467d39`.
  Separate first/final check metadata, output, actual exits and final LCOV are in
  `.local/task-runs/dsh-learn-roadmap-11/group-3/`. All six local tickets are resolved; this
  receipt only changes Markdown. It does not claim whole-Task final review, T5 or merge.

## Whole-Task review and verification

- 2026-12-30 UTC — Group receipt was published at `40a4e639976666dec9f81f89515f83f9d48c28a0`.
  The checked tree `74385395` equals `b5312660` after a correction to an unpublished commit
  scope; no published history changed. Two fresh final reviewers reviewed the **whole Task**
  at that published head against actual `origin/main` `a0bac0add708ed3106aa4cafbf004b387be5bb4b`.
  Subsequent main `a8ad88a2e70790e7d2902bc9e8fa632fbe321597` (PR #191) changed only roadmap and
  maintenance documentation and was merged at `3af62a7c` without changing the product tree.
  The final diff is relative to that current main; generation 11 remains provisional and
  unchanged (main: 10). No reconciliation changes to active DSL-15 or DSL-47; the inherited
  DSL-85 motion owners, SDK controls and retained board evidence were not modified.
- **Standards A–C**: one major and three minors at first review. A/C: the current operation
  owns busy independently of its eligible action immediately after a new-edition read, and
  confirmed course removal retires only that course's attempts. B: the same gated operation
  drives the Next control and the Next command; the DSL-89 calculator stays the only one.
  C: marked-write ports are named rather than positional types. The existing thin Host
  validation/topic binding remains a documented nonblocking minor; a mounting refactor is
  not part of this Task. The earlier G2 metadata callback note and G3 possible composition
  smell remain recorded. No open major or critical Standards finding after rechecks.
- **Spec**: three major findings and one minor at first review. The mounted cases now cover
  busy/Next and known outdated replies across retained editions, an address-scoped status
  check when the first reply is lost, and accepting genuinely newer absence without letting
  an obsolete read hide a confirmed mark. Owned future preservation refuses only the first
  addressed mark with typed `record-newer`, retaining prior LastPlace/Authoring behavior.
  REQ-STATUS receives its localized body and actions from its caller. The same final reviewers
  accepted the precise follow-ups; all four Spec findings closed. The separate T5 paint,
  contrast and installed mark/restart evidence are still not claimed.
- Correction commits `65160c5b`, `dc278040`, `6fa115dc`. Focused 273 and 170 passed; after the
  first post-review aggregate failed on two existing LastPlace cases (3252 other tests passed,
  3 skipped), the fence was narrowed. Both original LastPlace fixtures (source and built),
  2 Authoring fixtures, and 20 mark/native cases passed without changing their expectations.
  Full G3 and final-review failures and reruns have separate outputs, not adjusted thresholds.
- **Final checked candidate** `6fa115dca204f5a07a6183952d7f6f1414b953da` on fresh main
  `a8ad88a2e70790e7d2902bc9e8fa632fbe321597`, Node 24.22.3, pnpm 11.9.0. Started 00:44:28 UTC,
  finished 00:55:49 UTC, exit 0. The same two-worker locked `pnpm run check` passed: type
  checks/coverage, lint, formatting, build, **3255 application tests** (3 skipped, 150 files),
  **100% branches** (10598/10598), **150 offline stand tests** (9 files). Passing stdout SHA-256
  `0acf6ff81c020ca3f0fee0a21e3cd34252a0e56010b7d9194ba7da0d48e3cbb4`. Metadata, stdout, stderr,
  exit and LCOV under `.local/task-runs/dsh-learn-roadmap-11/group-3/` (`final-review-check-narrowed`).
  This receipt changes only Markdown.
- G3 through final review role totals: **four implementers and one activation operator**
  `openai-codex/gpt-6.2-sol` `high`; **four reviewers** same provider/model `xhigh` (two group,
  two final, reused for targeted rechecks). No fallback. All six tickets resolved; no PR,
  product step or merge. G2 and G3 disposable roots and focused evidence in own worktrees
  are retained. The final correction changed no installation or mounting input; no second
  activation. Port 43180 remains free but home cleanup is unverified. Next: Dot routes T5
  separately and coordinates an eligible owned stand before that step.

## T5 product and design check — not accepted

- 2026-12-30 UTC — The owner authorized panel-only local PNGs, a narrow mark exercise in
  the existing Playwright runner, and Claude Style 0.24.0 in the one existing clean
  `ticket-dsh-learn-roadmap-11-final-review-fixes` slot, on the already reserved `43180`.
  Published candidate `0221cbdd342949afdd535169fb398d3ea483f55b`; product sources match
  checked `6fa115dca204f5a07a6183952d7f6f1414b953da`. The local test-only runner advanced
  `2eccd927` → `886640f3` → `23d519e289b49e9dc1bb8675a3f91dad95612ed6`; no change to the
  packaged product or old guarded test modes. Local checks included TypeScript, lint,
  formatting and selected Playwright collection. The runner is retained on its own branch,
  not presented as an accepted test or landed on the Task branch.
- **Installation.** Canonical clean owned slot with no stand root, TCP port free, DSH
  `0.3.0-rc.4`, Chromium sandbox enabled. First provisioning dispatch failed before execution
  on a missing workdir; corrected dispatch installed the exact pinned Claude Style archive,
  verified all 130 files. One ordinary `pnpm run stand start --port 43180 --with-sample-course=russian-reading`
  exited 0, HTTP 401. Installed Learn archive SHA-256
  `cd79eabca7beb28e2b2b42bd924a34a7c84126a2046d48f888dec765e1e3f7cc`. No model or stand
  outside the one slot, no Penpot/export/laptop operation. Original stock browser check
  exited 1 before axe: installed Claude was active while the Base check required it off.
  Exact Base audit via the permitted native skin switch (`stock-base`, `886640f3`) exited 0:
  Light/Dark accessibility, page and console errors empty, initial skin restored. This is
  separate from the step/mark audits below.
- **Live native witness, but exercise exit 1.** One explicit browser mark reached the Host on
  synthetic Python lesson 1.1. The correlated native reply proves version 1 and first time
  `2026-12-30T01:51:04.768Z`. The runner then dropped that response and refused the automatic
  read synthetically; the status button performed the real unpinned `getStep` and matched
  the first confirmed mark. No second write. Repeated reads preserved it, and delivery or
  cancellation of a held step reply after a later selection did not restore the old route.
  Step/lesson 0→1 of 6, module 0→16%, course 0→1%, points unchanged (course 0/100, lesson
  0/0). The exercise saw saving with one indicator and disabled Next, then the saved action
  and active Next; local mark-row geometry was preserved through recovery. No claim for
  the design's synthetic 2→3/6 and 4/6 points from this actual course. The initial reruns
  before the write stopped on a course-row locator and then a wrong 480 width expectation;
  both held/failed without native forwarding. The latest exercise stopped **after** the
  confirmed write at the Base Light Next focus assertion; cause not isolated as test or
  product. Other three skin/scheme cells did not run. `pageErrors: []`; one console
  `net::ERR_FAILED`, not attributed; skin restored. No attempt to repeat the mark.
- **Synthetic refusal and independent design.** Final `visual` exit 1: the known-refusal
  alert appears and was captured at 640, without an actual write. Scoped axe reports
  `heading-order` on Learn step material (`incomplete: []`); the retained safe report does
  not identify the node. Pending/saved match the local mark/Next composition at 300, in
  one row at 480/640/1440 and with both 1440 outline states. Independent visual reviewer
  opened all 16 originals and 14 current PNGs: 10 pending/saved, failed 640, REQ-STATUS 1440,
  C-13 empty and partial represented by the native outline. The 440-card title and wording
  follow exact accepted D5; the old raster does not override them. The 300/480/640 status
  frames and full C-13 are missing. The first-lesson fixture differs from the reference
  content, so only local controls, geometry in the frames and state distinctions were
  compared; not long-page density, hover/focus contrast or independent live interaction.
  Minor: indicator ring less visible; exact 3:1 evidence absent. Blocker: actual
  `heading-order`; four-theme/keyboard/design proof remains incomplete. Neither scoped
  visual comparison nor the passing library Base audit is a full design or product pass.
- **Cleanup unresolved; restart not run.** Normal stop on this slot once exited 1 with
  `stand launcher stopped; home ownership could not be verified; state preserved`.
  Post-stop status exited 0 with cleanup unverified, not a fully verified stop; TCP and UDP
  43180 had no listeners. No additional stop/start, replay, reset, deletion, or other slot.
  All three stand states remain untouched after their refusals. The native first mark was
  proved before shutdown, not after restart. Role calls: one `researcher` Terra `medium`,
  one `simple` Luna `low`, one runner implementer Sol `high`, one fresh design reviewer Sol
  `xhigh`, all `openai-codex`; exact follow-ups reused agents; no fallback.
- Evidence in the owned slot: `.local/task-runs/dsh-learn-roadmap-11/product-check/` for
  provisioning/start, first and corrected browser outputs and guarded stop/status;
  `.local/stand/evidence/playwright-LbtOla/dsl11-native-mark.json` (SHA-256
  `04145c17dce271657ff65208fb1d349d8b5ad47fb261b96b589a12cb69557ede`), its exercise PNGs,
  and the failed 640 image in `playwright-a1GVsU`. No credential, launch URL or browser
  error-context content copied. **Claim remains open.** No PR, merge, or product
  acceptance. Next: Dot coordinates a verified supported lifecycle for replay and exact
  axe/focus correction; the independent reviewer rechecks the affected and missing states
  before the pull-request step.

## T5 offline correction — live gate still open

- 2026-12-30 UTC — Compared the exact saved `visual-23d519` and `exercise-23d519` stdout/stderr,
  the private runner `23d519e289b49e9dc1bb8675a3f91dad95612ed6`, and current main
  `a8ad88a2e70790e7d2902bc9e8fa632fbe321597`. The existing axe receipt localizes
  `heading-order` to Learn step material, not to a specific live node. The same fixture shape
  (Russian 1.1 Markdown starting with one `h1`) reproduces **`H1 → H3` plus `heading-order`**
  in the mounted known-refusal case. Main has no studied-refusal heading. The new Learn-owned
  `StudyFeedback` now uses `h2`, with the same scoped style declarations, copy, layout and
  return focus. Commit `634d9dcc015fca75fae9b3b1c7c548684b47dc0d`; no other heading, theme or
  motion change. [Ticket 06](issues/06-mark-and-recheck-in-panel.md#offline-t5-heading-order-correction--2026-12-30-utc)
  records the red (exit 1) and green (2 passed, 52 skipped, exit 0); Client typecheck,
  focused lint/format and commit checks passed. Fresh targeted reviewer accepted the offline
  change; no live axe pass or updated PNG is claimed.
- **Next remains unresolved.** The saved exercise records `tabTo`/`toBeFocused` in the Base
  Light audit, with no active element or actual width. The existing helper counts buttons in
  the pane but sends document-wide Tab; resize/outline toggles can change the origin, and the
  count misses other Tab stops. Both the shared helper and pane motion are unchanged from
  main; the new private witness calls them, and DSL-11 has a legitimate Next disable gate
  only while the mark operation is busy. The earlier saved mark confirmed Next enabled there,
  not after this later audit setup. Neither a false guard in this actual run nor a product
  focus defect is proved. No change to either. On authorized retest, record exact width,
  readiness/disabled state and bounded role/inside-pane focus before and during actual Tab
  after resize/outline changes. If limited traversal is proved, correct only the private
  starting point/bound; never focus Next by script as a substitute. The [DSL-86 handoff](../dsh-learn-roadmap/issues/86-panel-theme-acceptance.md#task-85-transition-acceptance-handoff)
  describes different findings (`color-contrast`, `scrollable-region-focusable`, and separate
  focus observations); neither result is assigned to that debt by analogy.
- **Only four unmatched comparisons remain in the capture matrix.** This does not clear the
  separate keyboard, axe, contrast, long-page density and replay obligations:

  | Missing state | Approved ID | Smallest follow-up |
  | --- | --- | --- |
  | REQ-STATUS at 300, card 268 | `bb65c48f-7d07-8089-8008-f31d98d4454f` | Exact 300 pane; scoped synthetic carrier loss and one refused automatic read; no Host write. Measure card, use actual keyboard status/escape and compare a card-only crop. |
  | REQ-STATUS at 480, card 440 | `bb65c48f-7d07-8089-8008-f32c355de100` | Same guarded status setup at 480; only that card crop. |
  | REQ-STATUS at 640, card 440 | `bb65c48f-7d07-8089-8008-f32f9f2711b8` | Same guarded status setup at 640; only that card crop. |
  | C-13 full (100%) | `e24280e9-9035-8039-8008-eaad05c12691` | One visible full Learn course track and separate point label. Use a single `100` row from the existing typed Russian completed visual fixture with the approved page-local read-only projection; no store seed, marks, or arithmetic. Label the capture synthetic and compare only the full bar, not unrelated cards on the sheet. |

  The existing private `visual` phase already contains exactly the three status widths, after
  the affected failed-640 accessibility check. **Unrun command, gated on a separately proven
  owned lifecycle and exact corrected packed candidate plus the guarded test-only runner**:

  ```sh
  DSH_LEARN_DSL11_MARK_PHASE=visual pnpm run stand:browser /home/harness/.cloakbrowser/chromium-146.0.7680.177.5/chrome
  ```

  Use the runner's required authorised, unmarked addressed fixture for this no-Host-write phase;
  do not clear the actual retained mark to satisfy that precondition. Do not select `exercise`,
  which would resubmit and only supplies C-13 empty/partial. For strictly four new pictures,
  reuse `syntheticStatus` at the named widths with the corrected failed-640 axe proof rather
  than reopening any previously accepted panels; reuse the read-only projection to select just
  one completed course row. There is no existing runner command that selects these four alone,
  and the current `visual` command is not evidence for the C-13 full capture. A future narrow
  capture selector must keep original checks and ports intact; do not run the separate broad
  completed-badge workflow or treat the former fixture projection as native persistence.
- No stand/status/start/stop/restart, browser, model, credential access, new environment, PR or
  merge in this offline step. Existing home ownership refusal remains in force: lack of a
  listener does not prove cleanup, and #190/DSL-82 are not permission to change the guard.
  No repeated progress, activation or aggregate. Retain all original receipts and snapshots.
  Correction roles: two researchers `openai-codex/gpt-6.1-terra` `medium`, one implementer
  `openai-codex/gpt-6.2-sol` `high`, one fresh reviewer `openai-codex/gpt-6.2-sol` `xhigh`;
  no route changes. Dot must establish the supported ownership proof before any live retest.

## T5 post-fix offline and archive receipt

- 2026-12-30 UTC — No exact post-fix aggregate or archive receipt existed. Ran once on
  `a728b1cf7f32832be23a50f29152faebbf95d065` (tree `e83fc4a673d27d01df6a51a6d100f6d38d068e9f`,
  heading fix `634d9dcc015fca75fae9b3b1c7c548684b47dc0d`) with current merged `origin/main`
  `a8ad88a2e70790e7d2902bc9e8fa632fbe321597`, Node 24.22.3 and pnpm 11.9.0. All three
  stages exited 0; the offline run lasted 02:12:43–02:17:42 UTC. Commands from the Task worktree,
  with `receipt` equal to `.local/task-runs/dsh-learn-roadmap-11/t5-post-fix-offline`:

  ```bash
  receipt=.local/task-runs/dsh-learn-roadmap-11/t5-post-fix-offline
  VITEST_MAX_WORKERS=2 flock --exclusive --close "$HOME/.local/state/dsh-learn/check.lock" pnpm run check
  pnpm --dir "$PWD/packages/learn" pack --pack-destination "$PWD/$receipt/archive"
  node scripts/package-check.ts "$receipt/archive/dsh-learn-0.0.0.tgz"
  ```

- **Full check:** 3255 application tests passed (3 skipped, 150 files), branch coverage
  **100%** (10598/10598), 150 offline stand tests passed (9 files); type/type coverage, lint,
  formatting and build passed. Full stdout SHA-256
  `56c944ff3af1f9b4c116541138572696a5922d5f09d1c18ccfbd1fd04e7d728d`.
- **Pack and check:** retained `archive/dsh-learn-0.0.0.tgz` (279661 bytes), SHA-256
  `85f586413ebbae800c1dbdf98759fd12d8231e8513309420bf2399bba6bcaf1c`.
  Used the same archive checker as `check:package` on the retained file, reusing the aggregate's
  completed build rather than rebuilding or packing a second file. Not installed or published.
  Exact metadata, command stdout/stderr/exit, LCOV, archive length and digest are retained
  separately under the receipt root above. This receipt commit changes only Markdown.
- **T5 remains open.** No safe disposable port available for this Task: `43180` retained,
  `43182` reserved for DSL-15, `43184` for DSL-47, `43186`/`43188` retained for #190.
  No stand operation, browser, model, install, new environment, PR or merge. Preserve all
  existing homes and evidence; a free listener alone does not establish ownership. The
  targeted live witness remains unrun. Dot coordinates the next eligible disposable slot.

## T5 targeted live follow-up

- 2026-12-30 UTC — Used the existing clean, owned `ticket-dsh-learn-roadmap-11-05` worktree
  for one new disposable home on this Task's already reserved `43180`. The slot had no
  `.local/stand` (including symlinks); TCP and UDP were free. Retained homes were not
  reused or inspected. The installed unprivileged namespace primitive proved PID 1, same UID,
  no new privileges and no capabilities. Reused the exact DSL-15 lifecycle prerequisite
  `a72f7f815b78ea67fdc1dec0f6905c038ba56531` and reviewed fix
  `2b5589cce715f8a7a78c52f74ce421cbe613832c` (DSL-15 checked candidate `88ac9602`) locally only.
  The transplant `bb2cad37` retains DSL-85's fresh-profile guard and diagnostic fixture;
  namespace and launcher modules and their ownership tests match the reviewed blobs. Focused
  lifecycle tests: 99/99, exit 0. No second mechanism, shared commit, or foreign change.
- **Exact build.** Local combined runner and lifecycle head `11a69fd34001043756f27c2ac02a87ea8c74648c`
  differs from Task `cb2aabc9` only in stand tooling, test runner and related documentation.
  One normal `pnpm run stand start --port 43180 --with-sample-course=russian-reading` exited 0.
  The installed Learn package matched the post-fix offline archive SHA-256
  `85f586413ebbae800c1dbdf98759fd12d8231e8513309420bf2399bba6bcaf1c`. Synthetic fixture,
  no model, no native mark, no repeat of the prior progress, activation or full check.
- **Four remaining scoped visual comparisons: 4/4 accepted independently in Base Light.**

  | State | Existing original | Current result |
  | --- | --- | --- |
  | REQ-STATUS 300 | `bb65c48f-7d07-8089-8008-f31d98d4454f` | 268 px card, icon/title/approved neutral copy/action visible without clipping; scoped axe passed. |
  | REQ-STATUS 480 | `bb65c48f-7d07-8089-8008-f32c355de100` | 440 px card, same content; scoped axe passed. |
  | REQ-STATUS 640 | `bb65c48f-7d07-8089-8008-f32f9f2711b8` | 440 px card, same content; scoped axe passed. |
  | C-13 full | `e24280e9-9035-8039-8008-eaad05c12691` | One full bar, 100% materials and separate 18/20 points from the existing read-only visual projection. |

  The three dialogs used synthetic dropped/rejected responses, with zero native mark forwards;
  the fourth crop is a rendered synthetic projection, not a persistence result. Independent
  review found no blocking visual difference: native icon/radii, slightly shorter card/padding
  and different wrap at 300, and a darker full accent were minor. No prior comparison was repeated.
- **Next focus: complete for the requested Base Light widths.** `missing-receipts` exited 1:
  300/480/640 passed actual Tab, focus-visible, reading contrast and axe, but at 1440 the
  receipt shows Next already focused (carried from 640), and the witness sent another Tab.
  Next was enabled and focus-visible before that Tab. Corrected only the local test entry
  (`52d551f9`, combined `b0be2206ccc1a34b965d5bd453d1c444f73008fc`); no product or shared
  focus change. The one scoped `DSH_LEARN_DSL11_MARK_PHASE=next-1440 pnpm run stand:browser`
  on the same live package exited 0: retained Next at 1440 → actual Shift+Tab to an in-pane
  control → actual Tab back to focus-visible Next, with contrast and axe. The disabled
  studied action was based only on the guarded read-only projection; no native write or
  programmatic focus. The first run had `pageErrors: []` and three console `net::ERR_FAILED`
  messages; their source was not individually attributed. The initial exit 1 is retained.
- **Positive stop proof.** One guarded `stop` exited 0 (`stand stopped; no stand processes remain`);
  normal `status` exited 0 (`stopped`, `stand namespace init: none`); 43180 had no TCP/UDP
  listener. No reset, restart, deletion or commands against an older home. Both operator
  logs (including early failure and scoped pass) and images stay in the owned slot:
  `.local/task-runs/dsh-learn-roadmap-11/t5-targeted-live-20261230/`,
  `.local/stand/evidence/playwright-IdGSCA/` and `.local/stand/evidence/playwright-MK9e32/`.
  Exact four PNG and two focus receipt digests: Task
  `.local/task-runs/dsh-learn-roadmap-11/t5-targeted-live/scoped-evidence.sha256`.
- **Disposition.** The requested four remaining comparisons and Next focus are complete.
  Reused existing native-mark/readback evidence and post-heading-fix offline check unchanged.
  This does not claim a restart/readback of the old marked home, a fresh four-theme audit,
  or global acceptance evidence outside the requested follow-up. No product delta, PR or
  merge; the launcher patches and runner remain local only. Dot coordinates shared lifecycle
  landing once via DSL-15 and the next Task gate. Roles: two implementers Sol `high`, one
  operator Terra `medium`, one independent design reviewer Sol `xhigh`, all `openai-codex`.

## Pull request gate

- 2026-12-30 UTC — Dot read the published Task and live receipt
  `18717c8d03bcd91ab547c98bab25a7daec30e050` and confirmed the owner-required T5 is complete.
  Opened ordinary [PR #193](https://github.com/swimmwatch/dsh-learn/pull/193), closing #19 upon
  merge, against fetched and already integrated `origin/main`
  `a8ad88a2e70790e7d2902bc9e8fa632fbe321597`. Local checked head
  `a728b1cf7f32832be23a50f29152faebbf95d065`; all later changes are documentation or the PR's
  `Unreleased` entry. Product, base, check configuration and packed files did not change; reused
  the exact post-fix offline and packed-archive evidence. No stand restart or repeated suite.
- **Local gates:** locked check exit 0 (3255 app passed, 3 skipped, 150 offline stand tests,
  100% branches); archive checker exit 0, SHA-256
  `85f586413ebbae800c1dbdf98759fd12d8231e8513309420bf2399bba6bcaf1c`. Original
  metadata/stdout/stderr/status and archive: `.local/task-runs/dsh-learn-roadmap-11/t5-post-fix-offline/`.
  Whole-Task Standards and Spec and the targeted heading recheck are accepted; no blocking
  finding remains in the reviewed scope.
- **T5 scope:** one genuine mark and native readback after the lost answer, unchanged points,
  independent acceptance of four remaining Base Light comparisons, Next keyboard focus at
  four widths, verified stop of the fresh slot. Prior homes remain fenced and untouched;
  restart of the old marked profile and a new four-theme audit are not claimed. Existing
  SDK/theme observations remain in [DSL-86](../dsh-learn-roadmap/issues/86-panel-theme-acceptance.md#task-85-transition-acceptance-handoff).
  The DSL-15 lifecycle reuse and scoped test runner were local proof only; neither is in this PR.
- **Hosted gate:** required Linux, macOS, Windows, `package` and `commits` on the resolved,
  pushed head. Store exact CI receipts separately and link them in the PR comment. No merge
  until the owner explicitly approves the verified head. Do not update the lasting stand.
