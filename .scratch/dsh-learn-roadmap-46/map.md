# DSL-46 — Ticket map

## Current scope

The [owner's Markdown-only decision](spec.md#owner-decision) supersedes implementation tickets **01–15**. There is no active implementation frontier. Previously resolved 01–13 and partial local 14–15 are all `superseded`, not accepted work for the new scope. Do not resume their runtime implementation or checks.

| Delivery | Evidence or gate |
| --- | --- |
| Remove the abandoned implementation from the Task delta | Against fresh `main`, the only Host change may read the packaged skill text; no installer, build, storage or test changes. |
| Put the [course dependency rule](spec.md#rule-for-the-course-creation-skill) in the existing onboarding skill | Ship the Markdown body. Verify its prior text and the existing native activation from the packed plugin. |

## Historical implementation record

All former frontiers, approvals and results below are retained as history, not instructions. Read the [old specification](https://github.com/swimmwatch/dsh-learn/blob/fbd8560bcce3d3606d624384a4e02f2f92060267/.scratch/dsh-learn-roadmap-46/spec.md) against the [pre-supersession tree](https://github.com/swimmwatch/dsh-learn/tree/fbd8560bcce3d3606d624384a4e02f2f92060267) for the retired implementation and its source references.

**Approved input:** Dot directly read and auto-approved the complete [specification](https://github.com/swimmwatch/dsh-learn/blob/fbd8560bcce3d3606d624384a4e02f2f92060267/.scratch/dsh-learn-roadmap-46/spec.md) at `46b7ce7222debc7ae8fee0b0fb4518089452cd18` on 2026-12-28: stories 1–22, D1–D6, PRD scenario mapping, no screens or boards. Cut route confirmed: `openai-codex/gpt-6.2-sol` xhigh; no subagents. Integrate on `task-dsh-learn-roadmap-46`. This cut does not authorize implementation before the plan readback in the workflow.

## Frontiers

Blockers below are direct inputs. A ready ticket owns a verifiable behavior at the nearest existing seam. Early slices run through typed real code with controlled collaborators; only 15 mounts the complete public tool chain. No temporary production tool or fabricated successful route. The size column is an estimate of document input / changed lines / changed files, tests included; expect at most about ten relevant code inputs per ticket. The Task is wider than the initial ticket-count estimate: keeping the behaviors small prevents one serial owner or a single oversized runtime/storage integration.

| Group | Ticket | Direct blockers | Behavior | Planned size |
| --- | --- | --- | --- | --- |
| 1 | [01](issues/01-decide-paired-eligibility.md) | None | Decide from the canonical pins and machine facts; fail closed. | 24 KB / 300 / 6 |
| 1 | [02](issues/02-stage-verified-artifacts.md) | None | Resume, verify and stage exact owned assets. | 11 KB / 300 / 5 |
| 1 | [03](issues/03-own-local-processes.md) | None | Start, reuse, and retire only owned isolated processes. | 16 KB / 310 / 6 |
| 1 | [04](issues/04-check-search-model.md) | None | Prove local embedding readiness and measure the control batch. | 12 KB / 220 / 4 |
| 1 | [05](issues/05-check-vector-store.md) | None | Prove authenticated Qdrant identity and trial point lifecycle. | 14 KB / 260 / 4 |
| 1 | [06](issues/06-project-first-course-offer.md) | None | Project safe processor status and author the first-course offer. | 17 KB / 250 / 4 |
| 1 | [07](issues/07-admit-confirmed-changes.md) | None | Admit a change only after two answers, recheck and acknowledgement. | 22 KB / 300 / 5 |
| 2 | [08](issues/08-install-stop-and-resume.md) | 01, 02, 03, 04, 05, 07 | Execute authorized paired install; stop and continue it safely. | 19 KB / 310 / 5 |
| 2 | [09](issues/09-restore-unavailable-parts.md) | 02, 03, 04, 05, 07 | Recheck a returned part or repair only what is not ready. | 13 KB / 240 / 4 |
| 2 | [10](issues/10-update-without-losing-data.md) | 01, 02, 03, 04, 05, 07 | Update beside the serving pair; prove copy and preserve rollback. | 17 KB / 310 / 5 |
| 2 | [11](issues/11-remove-owned-environment.md) | 02, 03, 07 | Confirm and finish owned-only removal, even after interruption. | 12 KB / 230 / 4 |
| 2 | [12](issues/12-adapt-environment-tools.md) | 06, 07 | Validate and dispatch the six variants using typed feature ports. | 14 KB / 280 / 5 |
| 2, separately gated | [13](issues/13-persist-profile-environment.md) | 07, **DSL-48 merged on fresh `main`** | Bind the acknowledged profile deciding record and retain ownership proof. | 24 KB / 330 / 7 |
| 3 | [14](issues/14-recover-profile-changes.md) | 08, 09, 10, 11, 12, 13 | Bind the production service and recover at the native profile reopening. | 19 KB / 300 / 6 |
| 4 | [15](issues/15-connect-native-chat.md) | 14 | Expose the assembled behavior in existing native tools and onboarding. | 19 KB / 300 / 7–8 small joins |

Group 1 can proceed in parallel. In Group 2, 08–12 proceed without waiting for 13; if 13 is still gated, integrate the independent batch without it and take 13 as soon as its direct blockers clear. Groups 3 and 4 follow the actual combined behavior. The shared storage generation activation (13) must stay one coherent change so its table, owner classification, schema digest, and generation cannot disagree between commits.

## Ownership and the native-storage gate

- 01–12 do not edit the existing Host entry, course tool registry, installed onboarding source, native schema, history, shared inventory or startup recovery. 06's offer section is authored in its own file; only 15 installs it into current onboarding. DSL-48 also extends onboarding ([DSL-48 Scope](../dsh-learn-roadmap/issues/48-add-materials.md#scope), line 35), so that join too uses post-48 sources. Early feature ports are stable documented shapes, not promises that other tickets already exist. 04 and 05 check their own launch descriptions and protocol against controlled runners; 03 owns the common runner. 08–11 compose the real adapter contracts, not parallel copies of launch or transfer policy.
- 13 starts only after verifying the merge of DSL-48's `gap_decisions`, native inventory and recovery on fresh `origin/main`, and integrating that exact baseline without rewriting history. Re-read the merged table inventory, generation digests, confirmation variants and recovery owners. Allocate the next generation only then and append; never alter a published generation. 13 owns native schema, profile classification and digest integration. 14 alone owns Host entry and shared startup/reopen integration. 15 alone owns the existing registry/request/operation and onboarding joins. None of these modifies DSL-48's feature behavior or moves its card.
- Each existing code file has at most one DSL-46 ticket owner. Confirm the pre-gate allowlist in every implementation diff; if fresh `main` reveals another overlap or a planned seam cannot be used, report it before editing, do not move the edit into an independent ticket or invent a second boundary. No production edits were made during Cut.

## Evidence and boundaries

- Reuse [What to test](../../AGENTS.md#what-to-test): name the owned file and obligation, independently assert outputs and literals, and substitute external edges for failures. Cover native composition through `apply(ctx)`, existing temporary-store reopen, and owned adapter/skill checks. The ordinary real adapter paths belong to 04 and 05 and the existing disposable chat product check to 15. Record blocked if the required eligible pair or authorized compatible off-Worker environment is still unavailable. No installation on the Worker, live model calls during ticket work, repeated live verification beyond the existing product gate, or separate vendor/ISA/matrix checks. Controlled positive cases prove Learn's behavior, never current platform eligibility or real readiness.
- The current DSL-90 inventory establishes neither a complete eligible pair nor an approved fallback. Production therefore returns no offer when the required facts are not established; ready text and word search remain. No downloaded, emulated, smaller or cloud substitute. Do not treat Docker availability as approval. No installed owner profile is touched; the permanent stand on 43181 is deferred to acceptance.
- Coverage: 01/06/07/12/15 cover stories 1–8 and 22; 02–05/08/09 cover 9–15; 10/14 cover 16–17; 11/14 cover 18–19; 02–05/11/13/14 cover 20–21. 13/14 carry D6; the remaining tickets trace D1–D5 in their rule tables. [PRD and screen mapping](https://github.com/swimmwatch/dsh-learn/blob/fbd8560bcce3d3606d624384a4e02f2f92060267/.scratch/dsh-learn-roadmap-46/spec.md#prd-scenario-and-screen-mapping) is unchanged: contributions to 1, 11 and 13, privacy boundary of 22, no board or SDK component.

## Group 1 result

- Dot read and approved the map and all 15 tickets at `8c47c57022f372d2be0994c0e0792cbc02778efe`.
  Cut (complex) used confirmed `openai-codex/gpt-6.2-sol` xhigh; Group 1 used confirmed Sol high.
  Requested `openai-codex/gpt-6.2-sol` high for seven implementers and one correction implementer,
  and xhigh for two reviewers. Targeted checks reused those reviewers. No researcher or simple role.
- Tickets 01–07 resolved, **7/15**. Both review axes finished with no open major or critical finding:
  Standards 4 major findings and one targeted ownership regression closed; 3 minors recorded
  with rationale (ST02-OWNDRY, ST03–05-ENDPOINT, ST07-WIRE). Spec S01–S05 closed, including the
  residual S02 replay boundary. Reviews were not rerun in full.
- Checked integrated code at `692edbafe1a2c3943bd05b976823049042e8f038`: `pnpm run check` and
  `pnpm run check:package` passed; 2,916 tests passed, 3 skipped, 100% branch coverage, and 135
  offline stand tests passed. Earlier failures and corrected checks are recorded by ticket.
  CI off; macOS and Windows not run. No live stand, vendor runtime or real model checks. No change
  is visible to a learner yet; the native chat and profile-store joins are later tickets.
- Real adapter and positive live evidence remain blocked: no documented eligible pair and no
  authorized compatible disposable environment off the Worker. No owner installation or lasting
  stand migration. Shared storage and generation remain gated on the verified DSL-48 merge.

## Group 2 independent result

- Tickets 08–12 resolved, **12/15** overall. Group base `a05eefdc1653d239179baf5066b8cc5b1892bb9a`;
  integrated and published for review at `efebefbcbdbb77b15d210f147f247e00c001962d`.
  Five independent implementers and one correction implementer requested `openai-codex/gpt-6.2-sol`
  high. Two reviewers requested Sol xhigh and returned only to their own findings. No other roles.
- Standards: 4 major findings closed, 1 minor removed, and ST08/10-ASSET-PIN deferred with rationale
  to the existing staging owner. Spec: 3 major findings closed, including the last staged-file,
  successor-reason and terminal-retry follow-ups across the two axes. No open major or critical.
- Final checked code `e16a3539bc20f804d3ed3884ffe556b70f14438f`: `pnpm run check`,
  `pnpm run check:package`, commit message lint and `git diff --check` passed. 3,112 tests passed,
  3 skipped, 100% branch coverage, and 135 offline stand tests passed. No duplicate full run on the
  final code; earlier failed outputs are retained. CI off; macOS and Windows not run.
- No shared storage/registry/Host changes, verified eligible production pair, real installer,
  vendor/model test or live stand. Nothing new is exposed to learners yet. Ticket 13 was not started:
  fresh `origin/main` `875b1b728dcb92386e55bde172f01af168e37daa` did not contain DSL-48 as resolved
  or its shared `gap_decisions` inventory. No new generation allocated; 43181 remains deferred.

## Group 2 storage result

- [Ticket 13](issues/13-persist-profile-environment.md) resolved, **13/15** overall. The confirmed
  DSL-48 merge (PR #176, `f780607470eee09be8a9b3cec28adc4ddb4202a6`) preceded generation 11.
  Earlier generations and DSL-48 behavior are unchanged. Both review axes closed their findings;
  the corrected Linux integrated aggregate and package check passed. The earlier group results
  remain historical and were not rerun as independent groups.
- Ticket 14 is the next frontier: native Host integration, reopen and owned effects. Ticket 15
  still depends on 14. No live verification, PR, lasting stand update or owner deployment in 13.
  Final PR verification uses the five hosted jobs on the exact resolved head, not a local substitute.

## Not in this Task

- DSL-47: production search port, course knowledge-base collections and rebuilding, affected-course population and course-operation effects. 10 migrates already-owned Qdrant points, not course content or embeddings.
- DSL-48: material reading/publication, unread-part decisions, and `gap_decisions`. DSL-49 and DSL-53: MinerU and speech/FFmpeg. DSL-55: cloud selections and consent management. DSL-31: executable practice.
- No panel, Penpot, design exports or UI components; no third-party installation, speed or compatibility audit, new live gate, or test-only product interface. No lasting-stand migration, owner Worker deployment, or unapproved purchases.
