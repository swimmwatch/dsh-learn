# Task 14 implementation map

**Plan:** [Approved specification](spec.md), `03503f6f5a63eb74bb7378a17ec246e262a905af`; [Task and preparation](../dsh-learn-roadmap/issues/14-onboarding-profile.md#preparation). Planning base `bb0b42191fd10191d8ac6c5db49563fc12194e18`. Task 14 stays `claimed`. This plan does not authorize implementation.

## Groups and blocking edges

12 tickets in 9 groups. Each group is the next independent frontier, with no overlapping edit paths inside a group. Listed prerequisites are direct. A shared-file handoff is an ordering edge, not a feature dependency. Read an already completed slice at its original boundary; keep the existing store/tool/skill seams. A store or addressed-read slice must prove its own observable behavior, not install a stub tool to appear complete.

| Group | Ticket | Direct prerequisites | Delivered behavior and edit ownership |
| --- | --- | --- | --- |
| 1 | [01 — Finish prior deletions only under their original inventory](issues/01-guard-generation-promotion.md) | — | Locked readiness honors only exact old proof. Owns promotion flow and old deletion handoff, not generation rows or tooling. |
| 1 | [02 — Publish a course draft once](issues/02-publish-draft-once.md) | — | Typed create workflow and guarded store publication, main-role ordering, bounded recovery of unfinished creation. Owns draft and main-role storage, not Host mounting. |
| 2 | [03 — Explain panel availability once in chat](issues/03-explain-panel-availability.md) | 01 (Host composition handoff) | Applies the existing availability sign to the framed list answer. Owns compatibility notice, not skill directions. |
| 2 | [04 — Open the new learner-record generation safely](issues/04-open-learner-record-generation.md) | 01 | Live typed singleton and preservation contracts, append-only generation entry, compatible pre-open evidence. Owns the sole generation append. |
| 3 | [05 — Preserve unreadable profile data before replacing it](issues/05-preserve-profile-records.md) | 04 | Native guarded profile write with explicit replacement and separate preservation acknowledgement. Owns profile write policy, not assistant tools. |
| 3 | [06 — Read what a draft still needs](issues/06-read-draft-gaps.md) | 03 (Host composition handoff), 04 | Existing course read derives `goal` and `explanation-language` from one admitted draft view. Owns effective draft language/preferences projection reused by later writes. |
| 4 | [07 — Create a draft from the opening message](issues/07-create-draft-from-chat.md) | 02, 06 | Mounts `create` on existing native course tools, using the exact turn opener and existing detail view. Connects 02's recovery to startup. |
| 5 | [08 — Remember the practice choice without installing](issues/08-remember-practice-choice.md) | 05, 07 (native adapter handoff) | Mounts the profile tool family for practice read/write and publishes confirmed `practice` invalidations only. |
| 6 | [09 — Maintain shared learner context](issues/09-maintain-shared-context.md) | 08 | Shared `learner` and `facts` paths, profile-wide correction/erasure and unreadable profile warning without leaking data. |
| 7 | [10 — Save a course's own onboarding answers](issues/10-save-course-onboarding-answers.md) | 09 | Course-scoped fields, exclusion/inclusion and draft overrides, plus guarded mixed writes and canonical readback. |
| 8 | [11 — Change active course preferences separately](issues/11-change-active-preferences.md) | 10 | Active preference publications and one-time fallback, using existing write history and the `course` invalidation. |
| 9 | [12 — Guide the learner through onboarding in chat](issues/12-deliver-onboarding-skill.md) | 11 | Bundled skill and short guidance for first set-up, draft discovery, saving/resuming and directions to the available tab. |

`host/` in ticket paths means `packages/learn/src/host/`; other paths are repository-relative. Paths and line ranges describe the checked planning base and are forecasts, not a requirement to create every listed file. A later ticket may extend contracts and code already merged by its direct or transitive prerequisite. Do not have parallel tickets edit the same barrel, manifest or test. If a necessary file crosses an edit boundary, stop that edit and have Dot serialize or assign it before parallel work continues. Size is a planning guide, not a hard file-length rule: additional splits here isolate independent durable outcomes or risky native adapter changes instead of hiding them in a 5–6-ticket estimate.

## Generation handoff with DSL-87

- 01 owns safe promotion and prior deletion proof. 04 owns the live record contracts, inventory and **one append of the next unclaimed generation** (9 on the checked main), with the corresponding live shape/history evidence. 05 changes use of the preservation contract, not its shipped shape or history. Keep older record translators, the native domain version, historical inventory rows and all published shape/history digests intact. Old authority can only be used with its exact original inventory; new profile rows and their preserved originals are never part of a course deletion.
- [DSL-87](../dsh-learn-roadmap/issues/87-test-suite-efficiency.md) owns the tooling representation of the generation check. Current tooling explicitly names the preservation input shape and current published digest data. Reuse it; do not edit its implementation by default. If the current integrated representation requires a narrow compatibility change for these contracts or an append of the new baseline data, Dot coordinates the exact ownership and timing **before** any shared-file edit. No other worktree or branch is edited and no second check or weaker baseline is introduced.
- Dot serializes the 14/87 merges. The later merge fetches and incorporates fresh main, confirms the exact live shape/inventory and the append-only archive/fence, and reruns the applicable local gates on the integrated head. Preserve both changes; do not reserve a fixed generation number against a moving main or waive an earlier generation's proof. This handoff is not a new task blocker or permission to edit shared tooling now.

## Acceptance trace

| Task criterion or scenario | Tickets and evidence |
| --- | --- |
| [§11 scenario 13](../dsh-learn/prd.md#L445); Task criterion 1 | 02, 06–08, 12: native chosen chat; first set-up; vague-interest draft; short blocks; no second questionnaire confirmation. One controlled public-library read in 02 proves no draft, no panel changes. |
| Task criterion 2 | 09–12: dated shared data and effective values; second-course-only correction, exclusion, own preference and clear; other courses unchanged. |
| [§11 scenario 23](../dsh-learn/prd.md#L455); Task criterion 3 | 04–05, 08, 12: `asked: false` versus `asked: true`, `unanswered`/`enabled`/`disabled`, truthful `not-installed`, no install or environment probe. |
| Task criterion 4 | 09–10, 12: full validation before writes, skipped facts stay unknown, no invented/private facts, impossible/inconvenient formats and scope clarified. |
| Task criterion 5 | 01–02, 06–07, 10, 12: exact main/additional rule, same-turn retry, known and unknown interruption, guarded orphan recovery, restart/change of chat and saved-answer readback. |
| AGENT-32, LIB-58 and no screen group | 03 and 12: absent/untried/supported/unknown availability, first-line text and one-time guidance. [Screen index](../dsh-learn-roadmap/screens.md#screen-groups) (20–68) assigns no board path, state ID or component to any ticket. |
| Generation and no profile data loss | 01, 04–05, 08–11: exact old proofs, profile singleton scope and preservation, prior digests, acknowledged outcomes and active/course deletion leaving shared rows in place. |

## Testing and review handoff

- [AGENTS: What to test](../../AGENTS.md#what-to-test) (68–76) and [spec Testing Decisions](spec.md#testing-decisions) (93–99): each ticket names the owned correction site. One ordinary native case per adapter boundary, with independent expected observable values. Store and service failures, races and reopen cases use existing temporary stores or typed substitutes. Group checks count previously established adapter evidence once; do not test DSH, SQLite, Docker, the OS or model providers themselves. No new test interface, debug route, driver or dependency.
- Record the ticket self-check before review and run the [applicable local gates](../../WORKFLOW.md#required-checks) at their authorized step. A mount change gets the existing single activation smoke only when the workflow calls for it. In product check only, use the existing disposable stand on 43186 and synthetic practical Python concurrency/async data if real-model evidence is required. Verify our conversation decisions, durable resume, actual use of the turn-opening fact and same-turn repetition, not the vendor's event implementation. No stand, model, reservations, application tests or runtime changes in this planning step.

## Not in this Task

- Material intake/processing and `missingForPlan` signals for materials or reading (48/49), knowledge base/search (47), subject diagnostic and answers (15), proposal/plan/summary and invalidation (16), later plan changes (19), module preparation (17), export (42), and installed-course onboarding (43/59). No placeholder tables or fake completion for any of these.
- Engine setup or separate installation permission, Docker/runner/language probes, stop/removal or execution (31 and later execution Tasks). No personal learner or owner data, deployment, release, or lasting-stand operation.
- A new panel screen, control, route, or library draft view; panel frame/library corrections and tab icon (79–83), later motion/theme acceptance (84–86). No boards or deferred components for DSL-14. No new storage channel, cross-row transaction, persistent notice tracker, test seam, tooling simplification (87), app code, PR or merge during this planning step.
