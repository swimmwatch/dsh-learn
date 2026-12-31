# DSL-47 ticket map

**Approved input:** [specification](spec.md) at `bed6d08bf96467ce7f3a973bf70d724e3a2a014a`, directly read and accepted by Dot. The [parent Task and owner's correction](../dsh-learn-roadmap/issues/47-course-knowledge-base.md#owner-answers) govern the cut. This is the implementation proposal for Dot to approve; no implementation begins here.

**Surface:** native course chat only. No applicable screen group, state IDs, Penpot boards or missing SDK components. In-ticket state names are observable tool/record states. Keep the approved tool, temporary course store, scoped command-result and disposable stand seams; no new public runner, transport, permission or consent seam.

## Groups and blocking edges

Numbers in the blockers column are direct, not transitive. Run only a group whose blockers have
been confirmed. Within a group the listed tickets can run in parallel; the tests and edit sets in
its two lanes must stay disjoint. The normal integrated check/review rule still applies.

| Group | Ticket and completed behavior | Direct blockers | Narrow write owner |
| --- | --- | --- | --- |
| G1 | [01 — Read stored material natively](issues/01-read-stored-material-natively.md) | None | Native `text` page, checked material authority and native page fixture |
| G1 | [02 — Qualify the local search pair](issues/02-qualify-local-search-pair.md) | None | Existing onboarding Markdown and its exposure tests only |
| G2 | [03 — Continue material answers natively](issues/03-continue-material-answers-natively.md) | 01 | Material `more`/anchor, last disclosure-policy removal and native cursor tests |
| G3 | [04 — Search eligible read material by words](issues/04-search-eligible-read-material-by-words.md) | 03 | Native material search dispatch, one eligible snapshot and word fallback |
| G4 | [05 — Preview a local build](issues/05-preview-a-local-build.md) | 02, 04 | Read-only scoped native preview, no operation or local process management |
| G5 | [06 — Admit one durable local build](issues/06-admit-a-durable-local-build.md) | 05 | Actual start/resume/replay admission, strict records and common inventory/write fencing |
| G6 | [07 — Read course build operations](issues/07-read-course-build-operations.md) | 06 | Addressed native operation page and detail with exact actions |
| G7 | [08 — Stop and recover an interrupted build](issues/08-stop-and-recover-an-interrupted-build.md) | 07 | Existing operation binding, deciding stop, executor fence and startup stop slot |
| G8 | [09 — Publish a confirmed local portion](issues/09-publish-a-confirmed-local-portion.md) | 08 | Markdown embedding/write commands, ordinary scoped result binding and portion acknowledgement |
| G9 | [10 — Search meaning in the published base](issues/10-search-meaning-in-the-published-base.md) | 09 | Query skill, material search and answering-base result projection, fixed-set witness |
| G9 | [13 — Clean only the deleted course's index](issues/13-clean-only-the-deleted-courses-index.md) | 09 | Existing authoring deletion/proof and its Host wiring; consume 09's binding without editing it |
| G10 | [11 — Reconcile current index coverage](issues/11-reconcile-current-index-coverage.md) | 10 | Same-base input/coverage changes and interrupted portion reconciliation |
| G11 | [12 — Switch bases after confirmed model replacement](issues/12-switch-bases-after-confirmed-model-replacement.md) | 11 | Answering-base transition through the same deciding publisher |
| G12 | [14 — Show when the plan waits for the base](issues/14-show-when-the-plan-waits-for-the-base.md) | 12 | List/course readiness and existing skill's first-build sequencing |

- **G1 ownership:** 01 edits handlers and material page fixtures; 02 edits the packaged agent text
  and its exposure fixture. 03 consumes 01's native page and closes the temporary interval in which
  the old gate affects only overflow continuation. No release or product acceptance in that interval.
- **Shared wiring:** 03 finishes the existing native material route before 04 changes its branches.
  05 consumes 02/04, and 06 consumes the exact preview basis. 07 exposes admitted records and the
  shared native operation binding before 08 adds stop and observes its effects. 09 uses that fence,
  not an independent executor or write owner. 06 alone integrates the common inventory delta:
  validate current `origin/main` generation/history when implementing it; preserve any concurrent
  Task's established records and review the exact generation and cleanup proof at integration.
- **G9 ownership:** 10 edits result projection through the material branch and onboarding recipe;
  13 edits authoring deletion and only its Host composition. 13 does not change 09's result reader,
  storage table registration or onboarding. 11 and 12 deliberately sequence edits of the same
  publication/answering-basis owner. 14 consumes the final base projection and agent command order
  instead of maintaining a second readiness tracker.
- **Ordinary command data path:** the existing native route, scoped file and command facilities are
  real. 05's native preview consumes a qualified observation of both tools only for the current
  conversation, workspace, store opening, course, model and exact version/result basis. Without it,
  preview reports `processor-not-ready`. 09 owns the real ordinary command-result producer for this
  observation and the admitted portion: document the exact producer/consumer and show that the
  ordinary results reach preview through the existing route. 10/T4 retains the real end-to-end
  product gate; a controlled consumer test is not a substitute for it.
  A fixed candidate pin, a model assertion or a fixture does not establish that runtime path. A
  transport that needs a new public tool, wrapper, silent provider switch, protected handoff for
  consent or broader filesystem access does not meet the approved cut. Use existing scoped data
  admission and validated local results, not a bypass; if a live check remains unavailable, record
  its precise limitation rather than passing it on substitutes.
- **Size:** each ticket names its bounded section/range and expected files. Behavioral cuts target
  approximately 300 lines and six files; 03's extra paths delete mechanical remnants of one gate,
  and 06's extra paths are the coupled native table/key/generation wiring of a single acknowledged
  start. Neither has a useful independent cleanup- or schema-only ticket. If those changes require
  a second independently observable behavior, return that slice to Dot rather than add scope.

## Spec coverage and owned evidence

| Decision / stories | Tickets | Evidence at the approved seam |
| --- | --- | --- |
| D1 — US-07–09 | 01–04, 10 | T1: normal `text`, material-only `more`, words and meaning without a disclosure stub; still reject foreign course/version/cursor/route, corruption, unsettled transcript and cancellation. |
| D2 — US-02/03/15/28 | 02, 05, 09, 10, 14 | T3: native skill controls and bounded local results; pair/scope/timeout decisions and no foreign endpoint. T4: ordinary local inputs and observations, not a vendor matrix. |
| D3 — US-08–17/27 | 04, 10–12 | T1/T2: admitted scope before scoring, exact version/result/place, independent word/meaning ranks and gaps, equal paragraphs and candidate/approved constraints. |
| D4 — US-01/03–06/14/18/20/28 | 02, 05–09, 14 | T2/T3: readiness both orders, initial/repeat and authorized wait/optional continuation; actual derived status, honest timing and known counts. |
| D5 — US-18–21 | 05–09 | T2: scoped preview, one durable start, repeat on reopen, read from another authorized chat, deciding stop before late result, explicit resume only. |
| D6 — US-13/19/20/22–26 | 06, 08–13 | T2/T3: exact portion and publication order, unchanged passages retained, unknown/stale results not published, model replacement and proved course-only cleanup. |
| T4 — US-27/28, native product | 09–10 and 14; run at product check | Real owned adapter integration, actual Learn retrieval, separate RU/EN gates and observed rate. See the [accepted product evidence](#accepted-product-evidence) for the owner's decision on the remaining exact live-native witness. Ticket 10 supplies evidence for the [independent quality review](#independent-t4-quality-review). No repeated vendor test. |

[PRD §11 traceability](spec.md#prd-11-traceability) is unchanged. For scenarios 11–13 see D1/D3–D6;
for 1, 2 and 22 see the search/source contribution only. No story creates a panel screen.

## Product-check witness, not a separate ticket

- Run only when the integrated feature reaches the [product-check step](../../WORKFLOW.md#product-check),
  with ownership of the disposable stand, model and exact test scope checked per the
  [stand guide](../../docs/TEST-STAND.md#live-acceptance). Nothing here starts a stand, populates a
  provider or grants a new permission. Use synthetic material and the normal configured model for
  native text, material `more` and search; prove local ingestion and search without a second consent
  dialog or alternate service. Observe word fallback, honest progress, stop from a second authorized
  chat and explicit resume of the remaining work, preserving confirmed content through interruption.
- For hit@5 use the pinned public [corpus, XQuAD inputs and licenses](../experiments/README.md#vectors)
  and [trial's target mapping](../experiments/vectors/quality.py#L1-L16). Test Learn's ordered whole
  fragment results, with stable expected identity/place for each question. RU→RU and EN→EN each use
  all 1,190 questions against their fixed passages mixed with the specified distractor corpus. An
  empty, invalid or wrong-source result is a miss. Report raw counts and percentage separately; the
  gate is at least 1,071 hits among the first five in **each** set. Do not silently drop questions,
  use cross-language averages, compare only historic saved vectors, or replace Learn results with
  Qdrant's raw points. Cross-language and table/formula samples are reported separately, not gates.
- Use one ordinary real embedding → index → Learn retrieval path on the pinned local pair.
  Distinct failures, races and wire decisions use the existing controlled substitutes. Report
  observed duration, rate, memory and disk for one ordinary material; the 300-page time is an
  estimate, not a second run. Keep candidate identity, command scope, expected/actual results,
  exits and sanitized evidence per the workflow. A missing live route is not covered by an offline
  case, a document, readiness metadata or a historical vendor benchmark.

### Independent T4 quality review

At the existing product check, before accepting T4, assign one independent reviewer who did not
write the benchmark or produce its run. Launch with exactly `provider=openai-codex`,
`model=gpt-6.3-astra`, `reasoning_effort=xhigh`. Run the [T4 review in the spec](spec.md#t4-independent-benchmark-review)
on ticket 10's exact candidate, benchmark/scorer code, pinned corpus and distractors, 1,190 fixed
questions and independently expected passages per language, raw ordered Learn results and report.
Check both 1,071-hit gates, no omitted misses, no golden-input or course/version leakage, and
cite concrete observed edge cases and reproducibility gaps.

Record exact artifact identities, model/effort requested, observed examples, findings and their
disposition with the existing T4 evidence. Correct in-scope substantive and minor findings and
use the same reviewer for a targeted recheck; do not repeat the full benchmark unless a concrete
reason is recorded. No extra task, owner acceptance step, external retrieval, or extra model calls
for the benchmark. The ordinary Sol implementation and review route remains unchanged.

## Not in this Task

- No UI, Penpot export, product components or new events. The C-13 indicators and actual module
  progress are Task 18. Plan choice persistence and plan proposal are Task 16; module execution,
  teacher dialogue and sharing are their own tasks (17/18/20/42/43).
- OCR, recordings and large material processing (49/53/38), version acceptance/erasure (40),
  standalone external processors and cost/unknown-payment handling (55); no cloud/smaller embedding
  fallback or change to open-work consent, execution practice, paid approvals or provider settings.
- No extra installer, vendor runner, lifecycle service, restart watcher, detached worker, security
  grant, protected transport or provider-proof work. Do not run vendor internals matrices or create
  separate tickets for status reporting, screenshots, release, quality evidence or aggregate tests.
- No other Task branch/worktree, issue, lasting stand or owner deployment changes in this cut. When
  `origin/main` advances, preserve its edits and the corrected provider contract at the prescribed
  safe merge boundary, never by rewriting the published Task history.

## Comments

- 2026-12-29 — Cut from the approved specification. Complex `openai-codex/gpt-6.2-sol` / `xhigh`
  confirmed. Requested two researcher calls `openai-codex/gpt-6.1-terra` / `medium` for actual
  command-result and durable-store seams; no other roles or provider selection. Planning only.
- 2026-12-29 — G1 resolved, **2/14**. Two implementation calls and one correction implementer
  requested `openai-codex/gpt-6.2-sol` / `high`; two independent reviewers requested the same model
  with `xhigh`. The correction implementer and reviewers were reused only for targeted follow-up.
  No new researcher or simple calls, provider switch, draft pull request, or stand launch. The
  activation check was not applicable: package dependencies, `cordis.patch.yml` and the Host entry
  did not change. The shared onboarding edit stays in the material/setup regions; later diagnostic
  changes remain separate. G2 is not started.

### Group 1 check receipts

Standards and Spec independently reviewed `77e920ee..9e603b9c`, then closed their findings on
`af593a92`. Both checked only the additional retained-`more` test row on `18b77e47` after the first
aggregate identified its missing witness. The same reviewers found no open critical, major or minor
issue in their respective follow-ups. See [01](issues/01-read-stored-material-natively.md#comments)
and [02](issues/02-qualify-local-search-pair.md#comments) for the rule-to-test records.

All three aggregate attempts used `origin/main` `2c30c40121aba3d483f36b43e3cb2fb568db666f`, Node
24.22.3 and pnpm 11.9.0. The receipt stems below resolve under the ignored Task worktree
`.local/task-runs/dsh-learn-roadmap-47/group-1/`; each has `.meta`, `.stdout`, `.stderr`, `.exit`.
The first LCOV excerpt is `aggregate-uncovered.lcov`. The original focused and correction
receipts are preserved in `01/`, `02/` and `corrections/` in that same directory.

| Head / receipt | Exact command | Observed result |
| --- | --- | --- |
| `c32899109c840ee986b882384e8dad9b4aa12aae`, `aggregate` | `flock --exclusive --close "$HOME/.local/state/dsh-learn/check.lock" pnpm run check` | Exit 1: 3,132 tests passed, 3 skipped, but branch coverage was 9,974/9,975, below 100%. The missed case was a whitespace-only label in the existing `more` refusal. Offline stand tests did not start. |
| `18b77e47e463a3991be458e1a98ed7bd856d1092`, `aggregate-rerun` | Same locked command after adding the retained refusal witness. | Exit 1: 3,131 passed, 3 skipped, the existing archive test exceeded its 5 s timeout. No coverage output or offline stand results on that attempt. |
| `18b77e47e463a3991be458e1a98ed7bd856d1092`, `aggregate-workers2` | `VITEST_MAX_WORKERS=2 flock --exclusive --close "$HOME/.local/state/dsh-learn/check.lock" pnpm run check` | Exit 0: type coverage, lint, formatting and build passed; 3,132 tests passed, 3 skipped, branches 9,975/9,975; 146 offline stand tests passed. Worker count was reduced after the timeout, without changing its limit, test cases or gates. |

The closing status and receipt edit is documentation only; the passing head's executable, skill,
check configuration and test inputs are unchanged. Keep owned worktrees and evidence for the active
unmerged Task; eventual cleanup follows the workflow's final receipt.

### Group 2 check receipts

- 2026-12-29 — G2 resolved, **3/14**. The first review used `ce8a79bb..b5edb407`. Spec's major
  (replay after confirmed deletion) and Standards' literal error assertion were closed by the same
  reviewers on `6efd7549`. The optional rename was deferred. Both rechecked only the additional
  native replay witnesses at `91de5e0d` after the branch gate found three missing cases. No open
  critical or major findings. See [ticket 03](issues/03-continue-material-answers-natively.md#comments).
- One initial and one correction implementer requested `openai-codex/gpt-6.2-sol` / `high`;
  two fresh reviewers requested the same model / `xhigh`. The correction implementer and the same
  reviewers were reused for targeted follow-up. No researcher/simple calls, provider switch or
  draft pull request. Package dependencies, patch and Host entry are unchanged; no stand used.
- G3 was not started. It can extend the same native material route only after this confirmation.

The exact command on both candidates was
`VITEST_MAX_WORKERS=2 flock --exclusive --close "$HOME/.local/state/dsh-learn/check.lock" pnpm run check`,
with Node 24.22.3, pnpm 11.9.0 and base `2c30c40121aba3d483f36b43e3cb2fb568db666f`.
Receipt stems below are in `.local/task-runs/dsh-learn-roadmap-47/group-2/` in the Task worktree
with `.meta`, `.stdout`, `.stderr`, `.exit`. Focused logs are retained in `03/`, `corrections/` and
`coverage/`; `aggregate-uncovered.lcov` preserves the first coverage diagnosis.

| Head / receipt | Observed result |
| --- | --- |
| `793452f12a035fd15285dbb40e763d65fea3652e`, `aggregate` | Exit 1: 3,134 passed, 3 skipped; branch coverage 9,958/9,961. Offline stand tests did not start. No gate or timeout was changed. |
| `91de5e0d9ad0c4d9c3925f4cf6bef100cbf4b1ac`, `aggregate-rerun` | Exit 0: type coverage, lint, formatting and build passed; 3,135 tests passed, 3 skipped; branches 9,961/9,961; 146 offline stand tests passed. |

The status and receipt commit changes documentation only; executable, skill, check configuration
and test inputs are identical to the passing head. Owned worktrees and receipts are retained for
the active, unmerged Task.

### Group 3 check receipts

- 2026-12-29 — G3 resolved, **4/14**. [Ticket 04](issues/04-search-eligible-read-material-by-words.md#comments)
  adds native word search over one confirmed eligible basis, bounded whole hits and named gaps.
  No new consent gate, model/provider path, meaning search, or G4 changes. The merges of main
  `7699b12a` and `ef766324` preserved unrelated edits with no overlaps with the G3 implementation.
- Standards and Spec reviewed `2daf9866..7cd33b92`. The same reviewers closed their findings on
  `25a5e39c` and the scoped follow-up on `2c9c1518`. Two implementer launches and one activation
  operator requested `openai-codex/gpt-6.2-sol` / `high`; two reviewers requested the same model
  with `xhigh`. The correction implementer and the same reviewers were reused for targeted
  follow-up. No researcher/simple calls, provider switch or pull request.
- One no-model [Host-entry activation](../../docs/agents/larger-task-texts.md#implement-spec-step-5)
  on exact `7cd33b92`: `pnpm run stand start --port 43184` exited 0 with HTTP 401 and verified the
  installed archive bytes and activation. The official `stop` exited 1: the launcher stopped,
  cleanup ownership could not be verified and the stand state was preserved. Postflight found no
  listener at 43184. No reset, manual cleanup, browser, model or product scenario. The review
  corrections did not change the Host mounting, package dependencies or patch. The preserved
  disposable state must be considered before the next stand operation.

Private receipts are under `.local/task-runs/dsh-learn-roadmap-47/group-3/`. Each test stem has
separate stdout, stderr and exit; `activation/` holds the sanitized pre-review receipts.

| Head / receipt | Observed result |
| --- | --- |
| `0c30f31503fa68c928f79589b9ce13c845152373`, `focused-coverage` | Targeted diagnosis only: 21 tests passed; the new search owners did not meet the branch floor (129/164), exit 1. |
| `2c9c15189c72a7a572d33af3abde9c76e9aab4fe`, `coverage/` | Both reviewers confirmed the G3-only independent witnesses; 24 tests and 162/162 measured branches, exit 0. No timeout or coverage gate change. |
| `cf8cdaef02171c10d37c1522b4351bd63e04b707`, `aggregate` | Single corrected full run, exit 0: 3,163 tests passed, 3 skipped, branches 10,125/10,125, and 147 offline stand tests passed. Type coverage, lint, formatting and build passed. |

The aggregate used `VITEST_MAX_WORKERS=2 flock --exclusive --close "$HOME/.local/state/dsh-learn/check.lock" pnpm run check`,
Node 24.22.3, pnpm 11.9.0, and base `ef766324556b6718b5d2270994fd380f1a80a8a4`. The closing commit
updates status and receipts only. Owned worktrees and evidence remain for the active unmerged Task.

- 2026-12-29 — At the completed G3 boundary (`9b416455`), recorded the owner's 19:33:59 UTC
  [quality-review addition](#independent-t4-quality-review). The 14 tickets, 12 groups and
  existing G3 results are unchanged. Review is pending the existing T4 product evidence; no extra
  reviewer or benchmark run was started here.

### Group 4 check receipts

- 2026-12-29 — G4 resolved, **5/14**. [Ticket 05](issues/05-preview-a-local-build.md#comments) adds a
  native read-only preview: confirmed course scope, exact version/result and model basis, and
  timing only from a valid, scoped observation. A missing, foreign, stale or invalid observation
  does not establish readiness. No consent, installer, charge, tool execution, point or record
  writes. The actual producer stays in 09, live T4 in 10; the Astra amendment remains in force.
- Standards and Spec reviewed `529838f0..b43689a2` and closed their findings on `7bbc97ac`. The
  focused recheck passed six cases and 72/72 new measured branches. Two implementer launches and
  one activation operator requested `openai-codex/gpt-6.2-sol` / `high`. The two independent
  reviewers requested the same model / `xhigh` and were reused for targeted recheck. No provider
  switch, product/benchmark call or pull request. G5 was not started.
- The G3 stand reported that the retired launcher's ownership and cleanup were unverified. It was
  not reused. A fresh detached worktree at the exact `b43689a2` candidate ran
  `pnpm run stand start --port 43184` once, with no model: exit 0, HTTP 401, installed archive bytes
  and entries verified. The official `stop` stopped the launcher but returned 1 because home
  ownership could not be verified. Postflight found no listener on 43184; both states are preserved.
  No reset or manual cleanup. The corrected group did not change the Host entry/package/patch.

Private receipts are under `.local/task-runs/dsh-learn-roadmap-47/group-4/`; aggregate stems have
separate `.meta`, `.stdout`, `.stderr`, `.exit`. The exact command on all candidates was
`VITEST_MAX_WORKERS=2 flock --exclusive --close "$HOME/.local/state/dsh-learn/check.lock" pnpm run check`,
Node 24.22.3, pnpm 11.9.0, base `50196545de7e403dd5360505c9137aab79cf42d7`.

| Head / receipt | Observed result |
| --- | --- |
| `2ef62cf7e296a08b2766c752af951f1514064f0f`, `aggregate` | Exit 1: types passed; unused type re-export stopped lint before build or tests. |
| `bfddab03e144111613db74e3a556561c0598a6a3`, `aggregate-rerun` | Exit 1: lint/build and all 3,168 selected tests passed, 3 skipped; 10,216/10,217 branches. One redundant collaborator fallback removed without changing mounted behavior. |
| `06c4d696cb8f5602c21932590a745f2ad58a3a2b`, `aggregate-final` | Exit 0: types, lint, formatting, build, 3,168 passed, 3 skipped, 10,216/10,216 branches, and 147 offline stand tests passed. |

No floor or timeout changed. The closing commit changes documentation only; checked behavior and
test inputs are unchanged. Keep owned worktrees and evidence for the active unmerged Task.

### Group 5 check receipts

- 2026-12-29 — G5 resolved, **6/14**. [Ticket 06](issues/06-admit-a-durable-local-build.md#comments)
  validates the scoped preview and current readiness, admits one build through the existing course
  queue, and records the confirmed operation last. Replays use that history. A stopped attempt
  needs a fresh preview to resume; confirmed parts are retained. The plugin does not run local
  tools, install anything, or ask for another consent. The real producer stays in 09, T4 and the
  Astra review remain unchanged, and G6 was not started.
- **Parallel inventory:** published main `50196545de7e403dd5360505c9137aab79cf42d7` has generation
  10. Generation 11 is provisional on this Task branch for `operations`, `processing_parts` and
  `knowledge_bases`. The owner reported DSL-11's separate, unmerged local generation 11 for
  `studied_marks` at `576ac03f`; that branch was not fetched, read or changed. Before eventual main
  merges, re-fetch and serialize them. The second Task must preserve the first published generation
  and history digest, then append its own records cumulatively under the next generation (12 if main
  is otherwise unchanged), in a non-rewriting merge. This remains a main-merge preflight, not a G5
  runtime dependency or a request to stop DSL-11.
- Standards and Spec reviewed `8d838f34..85440e38`; the original reviewers closed corrections on
  `a7aade14` and the error-projection follow-up on `7380fdaf`. Two implementer launches and one
  activation operator requested `openai-codex/gpt-6.2-sol` / `high`. Two reviewers requested that
  model / `xhigh`, reused for targeted rechecks; the correction implementer was reused for the
  aggregate repair. No provider switch, product/benchmark call or PR.
- One fresh no-model activation at exact `85440e38` used `pnpm run stand start --port 43184`: exit 0,
  HTTP 401, installed archive bytes and entries verified. The official `stop` stopped the launcher
  but returned 1 because home ownership could not be verified. Postflight found no listener on
  43184; G3, G4 and G5 stand state remains intact. No reset or manual cleanup. Later corrections did
  not change Host entry, patch or dependencies.

Private receipts are under `.local/task-runs/dsh-learn-roadmap-47/group-5/`; each aggregate stem has
separate `.meta`, `.stdout`, `.stderr`, `.exit`. The same command ran under Node 24.22.3 and pnpm 11.9.0:
`VITEST_MAX_WORKERS=2 flock --exclusive --close "$HOME/.local/state/dsh-learn/check.lock" pnpm run check`.

| Head / receipt | Observed result |
| --- | --- |
| `a536a4a92c2c233dbb5c10c7f6f6b5bd0c95a782`, `aggregate` | Exit 1: types, lint, formatting and build passed; 3,187 passed, one existing shared tool-error test failed, 3 skipped. No coverage report. |
| `7380fdaf82ac1cfe7382f6c289f9508f52b190a1`, `aggregate-rerun` | Exit 0: types, lint, formatting, build, 3,189 passed, 3 skipped, branches 10,426/10,426, and 147 offline stand tests passed. |

No floor or timeout changed. The closing commit changes only status and receipts, with the checked
behavior and test inputs unchanged. Owned worktrees and evidence remain for the active unmerged Task.

### Group 6 check receipts

- 2026-12-30 — G6 resolved, **7/14**. [Ticket 07](issues/07-read-course-build-operations.md#comments)
  reads acknowledged builds for the addressed course, with stable order and whole-row pagination,
  honest counts and actions, and unfinished parts only in addressed details. Large details use the
  ordinary scoped cursor. No writes, local execution, new public exports, or G7 changes.
- Standards and Spec reviewed `4d557fe0..40e998f2` and both closed their findings on `e04b2cbf`.
  Two implementer launches and one activation operator requested `openai-codex/gpt-6.2-sol` / `high`;
  two reviewers requested the same model / `xhigh` and were reused for targeted recheck. The
  corrected focused run has 91 passes and 184/184 measured branches. No provider switch or T4/Astra
  work. The upstream DSL-85 GUI changes were included without a product or browser rerun.
- One fresh no-model activation at exact `40e998f2` used `pnpm run stand start --port 43184`: exit 0,
  HTTP 401, installed archive bytes and entries verified. The official `stop` stopped the launcher
  but returned 1 because home ownership could not be verified. Postflight found no listener on
  43184. All prior and new disposable states remain intact; no reset, reuse or guard bypass. The
  common stop mechanism stays with DSL-15.
- **Parallel inventory:** main `a8ad88a2` still has generation 10. G6 leaves the Task's provisional
  generation 11 unchanged, and the [serialized cumulative merge rule with DSL-11](#group-5-check-receipts)
  still applies. No sibling branch or stand was touched. Upstream PR 187 and the Task's source
  reconciliation, as well as the Astra review rule, remain in force.

Private receipts: `.local/task-runs/dsh-learn-roadmap-47/group-6/`. Preflight initially refused a
stale base before starting any check. Merged the dependency-maintenance documentation from main
`a8ad88a2e70790e7d2902bc9e8fa632fbe321597` with no checked code or test input changes. The single full
run on `da42a8fd781f3373ef4382ae78d3e216c9c05aee` used
`VITEST_MAX_WORKERS=2 flock --exclusive --close "$HOME/.local/state/dsh-learn/check.lock" pnpm run check`,
Node 24.22.3 and pnpm 11.9.0. Exit 0: type coverage, lint, formatting and build passed; 3,200 tests
passed, 3 skipped, 10,598/10,598 branches, and 150 offline stand tests passed. `aggregate` has
separate `.meta`, `.stdout`, `.stderr`, `.exit`. The closing commit changes status and receipts only.

### Group 7 check receipts

- 2026-12-30 — G7 resolved, **8/14**. [Ticket 08](issues/08-stop-and-recover-an-interrupted-build.md#comments)
  stops the addressed build from an authorized chat, preserves confirmed work, fences late results
  by exact admission and recovers interrupted work before presenting it as active. No automatic
  resume, installer, producer or port orchestration. G8 and the final T4/Astra review were not started.
- Standards and Spec reviewed `00aa0230..f0439191`, then closed targeted fixes at `215b0272`,
  `62945071` and the generation follow-up at `4bf9a19b`. Two implementer launches and one activation
  operator requested `openai-codex/gpt-6.2-sol` / `high`; two reviewers requested the same model /
  `xhigh`. The correction implementer and reviewers were reused for targeted follow-ups. No
  additional researcher, simple role, provider switch, product/benchmark call or PR.
- One fresh no-model activation at exact `f0439191`: `pnpm run stand start --port 43184` exited 0,
  HTTP 401, and verified archive-to-install bytes and all entries. Official `stop` returned 1;
  `status` reported unverified cleanup and retained state, with no listener at 43184. All prior and
  current disposable state remains intact. No reset, reuse, guard bypass or common stop change;
  the common mechanism stays with DSL-15.
- **Parallel inventory:** main `a8ad88a2e70790e7d2902bc9e8fa632fbe321597` still has generation 10.
  This Task preserves 1–11 and adds provisional 12 for the strict closed-operation shape. Tables,
  record versions and prior digests are unchanged. Before the eventual serialized merges with
  DSL-11, re-fetch main, keep the full published prefix and append the required later records or
  shape entries cumulatively. If DSL-11 publishes its separate 11 first, append DSL-47's inventory
  and closure entries at the next available numbers, not on top of its existing entry. No sibling
  branch or stand was touched. The PR 187 reconciliation is unchanged.

Private receipts: `.local/task-runs/dsh-learn-roadmap-47/group-7/`. Each aggregate stem has
separate `.meta`, `.stdout`, `.stderr`, `.exit`. Both commands used Node 24.22.3 and pnpm 11.9.0:
`VITEST_MAX_WORKERS=2 flock --exclusive --close "$HOME/.local/state/dsh-learn/check.lock" pnpm run check`.

| Head / receipt | Observed result |
| --- | --- |
| `0e551620c6ae74f451dc1c476035ab51e109c4ce`, `aggregate` | Exit 1: types, lint, formatting and build passed; 3,226 passed, 3 skipped, two strict persisted-shape tooling failures. No coverage report was produced. |
| `4bf9a19b8cdcb1ee4f15c8c521890d36371aea0f`, `aggregate-rerun` | Exit 0: types, lint, formatting, build, 3,228 passed, 3 skipped, branches 10,737/10,737, and 150 offline stand tests passed. |

No floor, timeout, scheduler or common stand guard changed. The closing commit changes status and
receipts only; the passing behavioral and test inputs are unchanged.

### Group 8 check receipts

- 2026-12-30 — G8 resolved, **9/14**. [Ticket 09](issues/09-publish-a-confirmed-local-portion.md#comments)
  observes exact allowed native commands through the existing dispatcher, qualifies the pinned pair
  for preview, and records only acknowledged portions for the exact live admission. Successive
  portions and explicit replay keep the existing response contract; cancellation of a proven
  unwritten portion can be retried under the same live admission, but an uncertain upsert cannot.
  The agent runs the commands. No vendor wrapper, installer, endpoint or additional approval.
- The sizing decision removes the arbitrary 16 MiB ceiling. The [pinned Qdrant REST ceiling](https://github.com/qdrant/qdrant/blob/v1.21.0/config/config.yaml)
  is 32 MiB for one complete upsert; an oversized request fails before writing points and is not
  split. Prior progress is preserved. No new public contract or vendor configuration.
- Standards and Spec reviewed `cd200767..b3711de7`, then checked their findings on the successive
  corrections and the final aggregate repair at `93c5f942`. No open findings. Two implementer
  launches requested `openai-codex/gpt-6.2-sol` / `high`, both reviewers requested that model /
  `xhigh`, and two narrow independent research launches requested `openai-codex/gpt-6.1-terra` /
  `medium` (initial API survey and native-result sufficiency follow-up). The same implementers and
  reviewers were reused. No provider switch or additional reviewer for T4.
- Host entry changed; no live activation was run at the owner's instruction. The qualification,
  dispatch and failure receipts use the real native registry with controlled foreground tool
  results and a temporary store. They do not prove execution of the installed Bash body or live
  vendors. No stand restart, model call, deployment, G9, live T4 or Astra check. Retained stands
  were not reused or reset.
- **Parallel inventory:** main `a8ad88a2` remains at generation 10. Provisional generation 13
  accepts the canonical `processing` part state, keeping 1–12, all tables and record versions.
  Serialize the eventual main merges with DSL-11; keep the actual published prefix and append the
  cumulative inventory/shape changes additively. No sibling branch or stand was touched.

Private receipts: `.local/task-runs/dsh-learn-roadmap-47/group-8/`. Aggregate stems have separate
`.meta`, `.stdout`, `.stderr`, `.exit`; `last/` holds the 168-pass focused receipt (681/681 branches),
and `aggregate-repair/` maps the exact 24 earlier global misses. The full command for both runs:
`VITEST_MAX_WORKERS=2 flock --exclusive --close "$HOME/.local/state/dsh-learn/check.lock" pnpm run check`,
Node 24.22.3, pnpm 11.9.0, base `a8ad88a2e70790e7d2902bc9e8fa632fbe321597`.

| Head / receipt | Observed result |
| --- | --- |
| `edc51259591efa79e17d0a322995bc20e4128bef`, `aggregate` | Exit 1: types, lint, formatting and build passed; 3,299 tests passed, 3 skipped, branches 11,384/11,408. Offline stand tests did not start. |
| `93c5f942699a6be95171023f0e1d559c63df1076`, `aggregate-rerun` | Exit 0: types, lint, formatting, build, 3,307 passed, 3 skipped, branches 11,397/11,397, and 150 offline stand tests passed. |

No floor, timeout or test exclusion changed. The closing commit changes status and receipts only.

### Group 9 implementation and review receipts

- [Ticket 10](issues/10-search-meaning-in-the-published-base.md#comments) owns the native meaning
  search, words fallback, answering-base projection and Markdown recipe. [Ticket 13](issues/13-clean-only-the-deleted-courses-index.md#comments)
  owns confirmed deletion and deletion-specific Host wiring. The independent starting worktrees
  shared no changed path. Dot later approved the narrow existing discard response handoff and
  native observer; the owner then approved retaining the deletion attempt and its result.
- Initial review: `b8cadaa4..c19719bc`, published on the Task branch. Standards and Spec found
  gaps in grouped ranking, exact deletion ownership, reply delivery, and outcome after reopen.
  Both original reviewers closed their findings on the targeted changes through `62852bd3`.
  Final focused receipts: ticket 10, 179 tests and 675/675 branches; ticket 13, 529 selected tests
  and 533/533 branches. The separately built merge witness ran 478 selected tests in 16 suites.
- The ordinary merge `65f6a9e5` integrates published main `4ad684e8` after DSL-11. It preserves
  published generations 1–11 and their digests, then adds cumulative provisional 12 (KB inventory),
  13 (restart closure), 14 (processing), and 15 (retirement receipt) on top. Earlier DSL-47-only
  provisional numbering remains in history, not in the newly composed prefix. No sibling branch
  was read or modified. A prior pending deletion without an authorized index receipt is preserved,
  not reinterpreted as a successful cleanup or moved across an unsafe upgrade.
- At the first G9 checkpoint, progress remained 9/14: both reviews and the full offline gate
  passed, but the canonical disposable run had retained state and no new activation evidence.
  No takeover, alternate port, stop or reset was attempted there. The separate fresh-run evidence
  below closes the activation requirement. No live vendor calls, actual deletes, T4 or Astra check.

The newer published main `8ef4b89a` was folded in without rewriting history at `a545c8f6`.
Dependencies and Windows CI are exactly the published maintenance versions; the one overlapping
deletion fixture retains both the faster in-memory setup and the generation-15 expectation.
The published generation prefix and cumulative provisional 15 did not change. The offline frozen
install and focused dependency-merge build passed.

Private receipts: `.local/task-runs/dsh-learn-roadmap-47/group-9/`. Each aggregate stem has
separate `.meta`, `.stdout`, `.stderr`, `.exit`. Node 24.22.3, pnpm 11.9.0, unchanged command:
`VITEST_MAX_WORKERS=2 flock --exclusive --close "$HOME/.local/state/dsh-learn/check.lock" pnpm run check`.

| Head / receipt | Observed result |
| --- | --- |
| `5168ff7483fd2b4e8c58b631bf4df484e4bd1735`, `aggregate` | Exit 1: types, lint and formatting passed; Typert rejected `Array.findLast` in the Host build. No tests ran. |
| `e7f457850e72bae7653733603a343277f1b3b0db`, `aggregate-build-fix` | Exit 1: build and all 158 test files passed (3,438 passed, 3 skipped); nine global branch misses (12,393/12,402). Offline stand tests did not start. |
| `ba5981f78b3204bb40c47c36a30e2eb05d86b48e`, `aggregate-final` | Exit 0: types, lint, formatting, build, 3,443 passed, 3 skipped, branches 12,393/12,393, and 150 offline stand tests passed. |

The nine-branch correction reuses measured validations for three already-proved subguards and adds
six native or record witnesses. Standards rechecked the delta. No coverage floor, timeout or test
exclusion changed; the receipt commit does not change the checked inputs. Implementers and the
correction used `openai-codex/gpt-6.2-sol` / `high`, both reviewers reused their independent
`openai-codex/gpt-6.2-sol` / `xhigh` roles, and the scoped deletion feasibility check used
`openai-codex/gpt-6.1-terra` / `medium`.

### Group 9 native activation

- 2026-12-30 — **G9 confirmed, 11/14.** The exact candidate `ac29b92ec1b08b9aa6f4516fca484d31f64f9312`
  was checked in a fresh private worktree with its own `.local/stand/`, on this Task's verified
  free reservation 43184. `pnpm install --offline --frozen-lockfile` and
  `pnpm run stand start --port 43184` exited 0 without `--with-model`. The native startup gate
  checked the installed archive bytes, isolated profile, all entries and HTTP health. The owned
  run was verified running with HTTP 401. Archive `dsh-learn-08eed669b2be.tgz`, SHA-256
  `08eed669b2becbb4a6c0e72c8932ccd8d96ce83df0b5258d8706dd95229d542b`. This closes the missing Host
  activation only; the passing aggregate and both reviews were not repeated.
- **Separate cleanup failed.** `pnpm run stand stop` exited 1: `stand launcher stopped; home
  ownership could not be verified; state preserved`. The subsequent `status` exited 0 but named
  unverified cleanup; port 43184 had no listener. No reset, retry, or manual cleanup. The fresh
  activation worktree and its stand are retained; the earlier stand state is untouched.
- The lifecycle script is byte-identical to published `8ef4b89a`. The
  [maintenance receipt](../dsh-learn-maintenance/issues/01-refresh-project-dependencies.md#L226-L242)
  used the separate DSL-15 PID-namespace revision `88ac9602`; neither of its two cited changes
  is an ancestor of the pinned main. No private patch was substituted. The supported next use is
  a fresh owned disposable root after the corrected lifecycle is published and integrated, not
  retroactive reset of either retained root. No real model, vendor, deletion, T4, Astra or G10 run.

Receipts: `.local/task-runs/dsh-learn-roadmap-47/group-9/activation/`, with `activation.meta`,
`verified-start.txt` and separate install, start, stop and status outputs and exit codes. The final
commit changes only Markdown status and receipts; tested execution and package inputs are unchanged.

### Group 10 check receipts

- 2026-12-30 — **G10 confirmed, 12/14.** Only [ticket 11](issues/11-reconcile-current-index-coverage.md#g10-resolution)
  closed. Scope is same-base, same-model reconciliation with exact coverage and deliberate retry.
  Published generations 1–11 and cumulative generations 12–15 remain unchanged. The only new
  persistence is provisional generation 16: optional immutable version/result/count pins on the
  existing operation, as authorized in the [Task record](../dsh-learn-roadmap/issues/47-course-knowledge-base.md).
- The G9 baseline was `2757e9fb83ae549a3842599c9d00c54eea9d691d`. Merge `0fe9d309`
  incorporates published DSL-15 main `5cfbfdac`, keeping both native flows; 349 focused tests and
  build passed. The subsequently published `6e768778` contains unrelated Penpot tooling with no
  changed path in the G10 diff; it was not folded into this group.
- Initial implementation and independent reviews used `openai-codex/gpt-6.2-sol`, `high` for
  implementation and `xhigh` for both review axes. Following the owner's routing decision, new
  implementation and targeted reviews used `dt-gateway/gpt-6.2-sol` with the same respective
  efforts. Standards closed all six original findings, including the final exact repeat; Spec
  closed its remaining three issues on `1d3656af`. The final targeted receipt is
  `targeted-final-b9b49d1f.md`. The 18-suite serial focused gate passed on `ab7b81eb`:
  588/588 tests and 1,697/1,697 branches. Its tree and parent match `456ba6c0`; the owner-authorized
  message-only replacement passed full-message commit lint. The original ticket ref is retained.

**Native activation:** Candidate `4d3411ad` was activated once on a fresh isolated stand at 43184.
The stock lifecycle is byte-identical to published DSL-15. Frozen offline install and no-model
startup exited 0; the native startup entries loaded and HTTP returned 401. Installed archive
`dsh-learn-f2ef619ab7ce.tgz`, SHA-256
`f2ef619ab7ceb6ab171714a52da3f3b99b58e9abf26e26fb9489ca9b727d0bf5`. Stock `stop` and subsequent
`status` exited 0, the namespace retired and port 43184 was free. No old stand root was changed.
Host entry, package manifests, dependencies, Cordis patch and stand lifecycle stayed unchanged
through the later corrections; no additional activation was run.

Private receipts: `.local/task-runs/dsh-learn-roadmap-47/group-10/`, including `activation/`,
`focused-ab7b81eb/` and separate `.meta`, `.stdout`, `.stderr`, `.exit` for each aggregate.
Node 24.22.3, pnpm 11.9.0, unchanged full command:
`VITEST_MAX_WORKERS=2 flock --exclusive --close "$HOME/.local/state/dsh-learn/check.lock" pnpm run check`.

| Head / receipt | Observed result |
| --- | --- |
| `b9b49d1f9063b8771b36d3d017785edf1c4d43ef`, `aggregate` | Exit 1: types passed; unused export `isObserved` failed lint. Build and tests did not start. |
| `1df1dba4be20717f265f0385eaa88f5d840eef34`, `aggregate-export-fix` | Exit 0: the helper became file-private, then types, lint, formatting and build passed; 3,574 tests passed, 3 skipped, 13,347/13,347 branches, 174 offline stand tests passed. |

The closing commit changes only Markdown status and receipts. No G11/G12, live vendor/model,
T4, Astra or owner-host changes.

### Group 11 check receipts

- **G11 confirmed, 13/14.** [Ticket 12](issues/12-switch-bases-after-confirmed-model-replacement.md#g11-resolution)
  is resolved. Its baseline is published G10 `04caf537`. Conflict-free `bd066151` merges published
  main `6e768778` (Penpot tooling only); it did not alter Host or storage inputs. Provisional 17
  appends only the approved optional retirement receipt on the existing base record. Both digests
  and definitions of generations 1–16 were preserved. No package, Host entry or lifecycle change
  required a new activation.
- Initial independent review `2e624dbe`: Standards two major findings; Spec two high and three
  medium findings. Both Standards findings and four Spec findings closed at `61c7caa0`; the original
  Spec reviewer closed the remaining KB-07 correction at `0368b17a`. The original Standards reviewer
  checked the three production owners touched by the branch-gate correction `70800ea4` and found
  no regressions or new major/critical finding. Implementation and correction used
  `dt-gateway/gpt-6.2-sol high`; both review axes used `dt-gateway/gpt-6.2-sol xhigh`.

Private receipts: `.local/task-runs/dsh-learn-roadmap-47/group-11/`, with distinct review,
rotation, coverage and aggregate evidence. The 25-file focused run addressed all 51 measured
misses: 811 passed and 1,480/1,480 branches on eight affected owners. Node 24.22.3, pnpm 11.9.0,
unchanged complete command:
`VITEST_MAX_WORKERS=2 flock --exclusive --close "$HOME/.local/state/dsh-learn/check.lock" pnpm run check`.

| Head / receipt | Observed result |
| --- | --- |
| `0368b17a9f0ada7e099114cabf91f89c6b77bb48`, `aggregate` | Exit 1: types, lint, formatting and build passed; 3,646 tests passed, 3 skipped; 13,662/13,713 branches. Offline stand tests did not start. |
| `70800ea4676ee62fc85b12e89a56a1b501aa220d`, `aggregate-branches-fix` | Exit 0: types, lint, formatting and build passed; 3,678 tests passed, 3 skipped; 13,699/13,699 branches; 174 offline stand tests passed. |

The closing commit changes only Markdown status and receipts. Ticket 14 is next. No live provider,
vendor, stand, T4 or Astra run was used for this group.

### Group 12 check receipts

- **G12 confirmed, 14/14.** [Ticket 14](issues/14-show-when-the-plan-waits-for-the-base.md#g12-resolution)
  is resolved. Fixed G11 `f63b0163`, published main `6e768778`. The owner clarified that setup is
  explained in chat, while the structured result reflects actual readiness and operation status.
  No new approval, installation tracking, dependency, or storage generation was added.
- Standards and Spec reviewed `bd420d26` and rechecked the corrections. The final Standards
  subcase closed at `19b47f28`, preserving acknowledged writes while refusing withdrawn course
  operations and continuations. Spec closed both findings at `c081e140`. Implementation and
  corrections used `dt-gateway/gpt-6.2-sol high`; both review axes used the same route at `xhigh`.
  The expanded focused run passed 913 tests and 1,796/1,796 branches; the write-release correction
  passed 302 tests and 267/267 branches. All original failures are retained separately.
- The initial no-model activation on `bd420d26` passed. After two Host wiring changes, stock
  activation and namespace retirement passed on `c081e140`: HTTP 401, start and stop exit 0,
  port 43184 free. Archive SHA-256 `bbe96fc5c76b8831ea1f5df63a26eb24e7f8ce5845bf7b26fcdcbc7a4eb0ecdb`.
  The later corrections did not change the Host entry, manifests or lifecycle; old roots were
  not touched.

Private receipts: `.local/task-runs/dsh-learn-roadmap-47/group-12/`. Node 24.22.3, pnpm 11.9.0,
unchanged complete command:
`VITEST_MAX_WORKERS=2 flock --exclusive --close "$HOME/.local/state/dsh-learn/check.lock" pnpm run check`.

| Head / receipt | Observed result |
| --- | --- |
| `19b47f28819c18876ef1130df590df02e483a760`, `aggregate` | Exit 1: types, lint, formatting and build passed; 3,695 tests passed, 3 skipped, 13,841/13,842 branches. Offline stand tests did not start. |
| `d75fe3a132a0a8463df546df48a61c86dbb7b434`, `aggregate-branch-fix` | Exit 0: all stages passed; 3,696 tests passed, 3 skipped, 13,842/13,842 branches and 174 offline stand tests. The only change was a mounted regression for the missing Host exception arm. |

This closes the implementation groups, not the whole-Task review or product check. No real model,
T4 benchmark or additional Astra review was run in G12.

### Whole-Task review and locked checks

- Standards and Spec reviewed `6e768778...ccf8ff6f` independently on `dt-gateway/gpt-6.2-sol xhigh`.
  The original reviewers rechecked the changes and closed all findings. Standards closed the late
  portion release and both minor findings at `d0cf4e64`, then the remaining exact DELETE replay at
  `0adf9b7f`. Spec closed bounded ranking, known write refusal and exact excluded-point cleanup at
  `d0cf4e64`, then verified the owner's confirmed-loss recovery rule at `0adf9b7f`.
- The corrected Host entry activated on `d0cf4e64`: HTTP 401, verified namespace retirement and
  43184 free. Archive SHA-256 `e90d07bc501fb022ddc5eabbabb2ef585552e36bc55310254f6a81c7ef0c7e27`.
  Later changes did not change the Host entry, mount, manifests, dependencies or lifecycle.
- Exact receipts are in `.local/task-runs/dsh-learn-roadmap-47/group-12/` under `whole-task-*`.
  Same locked `check`, Node 24.22.3 and pnpm 11.9.0. The final two corrections were test-only.

| Head / receipt | Observed result |
| --- | --- |
| `0adf9b7f`, `whole-task-aggregate` | Exit 1: 3,711 passed, 3 skipped, 13,918/13,919 branches; the native Host no-command arm was uncovered. Offline stand tests did not start. |
| `d87aa6ca`, `whole-task-aggregate-branch-fix` | Exit 1: 3,711 passed, 3 skipped, 13,918/13,919 branches; the Host arm was hit, but the cleanup arm without an origin was uncovered. Offline stand tests did not start. |
| `971a1c1563f7d82f70a0fd0d3dcf639e3496087d`, `whole-task-aggregate-both-arms` | Exit 0: all stages passed; 3,711 tests passed, 3 skipped, 13,919/13,919 branches, 174 offline stand tests. |

At that review boundary no scored T4 or additional Astra review had run. The later product
check and owner decision are recorded separately below.

### Accepted product evidence

On 1 January 2027 at 02:27 MSK (31 December 2026 at 23:27 UTC) the owner chose
«Принять проверенную интеграцию и завершать». The [testing decision](spec.md#testing-decisions)
replaces only the outstanding exact live-native witness, not a product rule or other check.
All 14 implementation tickets are resolved; original whole-Task findings and later affected
review findings were closed. The product tree `955b3cd157a47c15526599015455e2140cf088ac` is identical
at the ordinary pinned fixture head `da23e250`, scored head `d2c8e29e` and integrated head `1d192d0f`.

| Obligation | Accepted evidence and limits |
| --- | --- |
| Read and search in native chat | Real configured chat read both synthetic texts attributed to the learner and found expected passages by words. Short material returned no cursor, so live `more` was not demonstrated. [Ticket 03](issues/03-continue-material-answers-natively.md) covers native replay, authority and refusal at the controlled boundary. |
| Access, scoped writes and retrieval with a configured pair | Ordinary native fixture used the pinned real CPU model and Qdrant: failed anonymous authorization, verified scoped build, then retained whole `meaning` results. Ordinary one-fragment build was 1,107 ms; memory/disk and labelled 300-page extrapolation are retained. Table/formula samples returned their expected first passages and are non-gating. This does not guarantee vendor installation or startup. |
| Authorization, unavailable pair, stop and resume | Installed native tool tests with controlled command responses reject a foreign course and do not infer readiness from unavailable evidence. An authorized second chat stops the operation with 64/65 confirmed; explicit resume issues the last passage only on the same operation and completes 65/65. This is not a real-model stop/resume pass. |
| Fixed quality and isolation | Actual `d2c8e29e` scored run exited 0 with 2,380 attempts and 2,380 outcomes. 2,378 qualified; two invalid RU attempts remain misses. RU **1,171/1,190**, EN **1,183/1,190**, zero outside scope. Independent `openai-codex/gpt-6.3-astra`, effort `xhigh`, accepted hit@5 under the invalid-as-miss rule. Exact saved Learn results, frozen inputs and replay remain separate from the cache update. |
| Exact live gaps | The positive real chat did not complete pair qualification, so live build/stop/resume and semantic search are not demonstrated. The separate physical profile started but its browser returned `forbidden` before login; no learner refusal or search was submitted. Both disposable stands were cleaned and their temporary credentials removed. These are retained limitations, not live passes. |
| Integrated offline and package checks | Exact `1d192d0f` on `6e768778`: locked `check` exit 0, 3,772 tests passed, 3 skipped, 14,079/14,079 branches, 174 stand checks; `check:package` exit 0. Final PR checks are separate. |

Private receipts: `.local/task-runs/dsh-learn-roadmap-47/product-check/` at
`t4-stopped-for-gpu/`, `t4-ollama-final-d2c8e29e/` and `live-native-chat/`. No vendor
startup check, second scored T4 or repeat of the unavailable live witnesses is required by
this acceptance decision.

Milestone 2 reconciliation: the change concerns only DSL-47 evidence, not the behavior that
downstream Tasks consume. DSL-65 already uses an ordinarily configured provider; DSL-72 has
no dependency on either unavailable live witness. No further affected unclaimed file or active
Task was identified. The resolved Tasks 15, 46 and 48 are unchanged.
