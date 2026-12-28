# 90: Pin local processing parts and decide eligible installation routes

**Stage:** Stage 2: milestone 2 processing foundation

**Blocked by:** 04, 64, 71

**Issue:** #157

**Status:** claimed

**Route:** larger Task ([steps](../../../WORKFLOW.md#route-larger-task)); deterministic, document-led processing input contract with no installer or runtime surface.

**Sources:** [Task 04 processing decision](04-material-processing-design.md), [technical design §12](../../dsh-learn/technical-design.md#12-обработка-учебных-материалов), [processing release evidence](../../../docs/research/task-04-processing-releases.md), [processing rules](../../../docs/business-logic/materials.md#среда-обработки-материалов), [processing change contract](../../../docs/contracts/creation-materials.md#изменения-среды-обработки), [Task 46](46-processing-environment.md) and [rollout](../../../docs/agents/milestone-2-parallel-plan.md).

**Designs:** none: this Task has no panel screen.

**Owns:**

**Shares:** rules MENV, MAT

**Tickets:** about 3: pin the two parts from public evidence, define route decisions and fail-closed cases, verify the artifact and hand it to Task 46.

## Context

Task 04 records the Qdrant and Qwen/llama.cpp decision and qualifications. Task 46 needs exact release artifacts and a decision rule before it can ask for consent or install anything. Those inputs depend on platform facts and source evidence, not on Task 14's draft or onboarding skill.

## Goal

Task 46 can consume one verified local-part pin and route contract instead of guessing downloads, supported platforms or fallback eligibility.

## Scope

- Deliver a canonical pin and decision artifact for `vector-store` (Qdrant) and `search-model` (`llama-server` with Qwen3-Embedding 4B). Record source, version, exact address, checksum or image digest, license evidence, relevant system/architecture/ISA requirements, size when known and supported route. Use primary release or licence evidence; distinguish unavailable, unknown and unsupported. Download and runtime evidence do not belong to this Task.
- Specify a deterministic paired decision before consent: native first, approved container as fallback where available, and no offer when either required part cannot safely be planned. Keep no readiness claim, no smaller model or implicit cloud fallback. Label unknown memory/disk/platform facts rather than inventing support.
- Deliver the artifact where the actual Task 46 contract can read it; the ordinary documented parser or tooling check may validate its own fields and decision fixtures. Do not add a product export, empty install path, second manifest, new dependency or standalone program with no real consumer.

## Business logic

The relevant MENV and MAT rules distinguish preflight eligibility from readiness after real work. The paired plan carries only choices supported by the recorded metadata and leaves runtime facts to Task 46. No new product rule, consent or course decision is introduced.

## Data

Only authored pin metadata, a route decision table and sanitized fixture inputs. No profile record, environment state, installation file, model weights, learner data, keys or durable generation change.

## Contract

An internal input artifact for Task 46. Each recorded part has an exact pinned release and supported routes with requirements and evidence. The decision consumes explicit OS, architecture, processor/memory facts and container availability, and yields two compatible plans or a reason not to offer. It has no side effects and never reports `ready`. Task 46 continues to own all profile and agent operations.

## Dependencies

- [Decide how books and large materials are processed](04-material-processing-design.md) supplies the chosen parts and installation and licence policy. [Acceptance 64](64-accept-reading.md) and [refactoring 71](71-refactor-milestone-1.md) are the milestone boundary.
- [Task 46](46-processing-environment.md) consumes the artifact and retains the actual offer, consent, profile state, installation, lifecycle and readiness. Neither Task 14's draft nor a running vendor process is needed here.

## Acceptance Criteria

- [ ] Both required parts have one canonical, source-linked set of precise pins for the routes that are offered. The artifact distinguishes insufficient evidence and unsupported routes instead of treating them as compatibility.
- [ ] Fixed documented input cases determine the same native-first, permitted fallback or no-offer result, including one unavailable part, unknown requirements and no supported container. No one-part-ready or implicit cloud result is possible.
- [ ] The existing Task 46 contract identifies the artifact as its sole pin and route input; no duplicate manifest or unused production export is introduced.
- [ ] A bounded owned validation checks the documented fields and decision cases without installing, launching or claiming to have verified a vendor runtime. No profile, process, network download, public tool or persistence code is added.

## Testing

Use controlled platform facts and independently specified expected route decisions, and compare exact pin metadata with the identified primary sources. If no executable checker is needed, validate the artifact and decision table directly. Task 46 later verifies its ordinary real adapter paths; do not repeat or simulate those as passes here.

## Out of Scope

Installer, runtime downloads, process launch, learner consent, profile state, vendor benchmarks, minimum-memory experiments, onboarding, a course knowledge base, and production readiness claims.

## Comments

- 2026-12-28 — Claimed DSL-90 on `task-dsh-learn-roadmap-90` from approved `main`
  `c7bb32d6ee868fa0a8e5c42c1cdc98ad8627af8b` (PR #155). Blockers 04, 64 and 71 are resolved;
  the native issue was fifth in the queue, with all three blockers closed and the handoff linked.
  Confirmed access to project and upstream sources, locked workspace dependencies, and GitHub issue
  and board. Scope: one source-verified pin and paired route plan for Task 46. No model or runtime
  download, installer, profile change, new dependency, or live stand is needed for this slice.
  `pnpm install --frozen-lockfile` passed.
- 2026-12-28 — Confirmed run model/effort pairs (owner confirmation and catalogue):
  ordinary `openai-codex/gpt-6.2-sol` high; complex `openai-codex/gpt-6.2-sol` xhigh;
  implementer `openai-codex/gpt-6.2-sol` high; reviewer `openai-codex/gpt-6.2-sol` xhigh;
  researcher `openai-codex/gpt-6.1-terra` medium; simple `openai-codex/gpt-6-luna` low.
  Next Session model confirmed by the owner: `openai-codex/gpt-6.2-sol` high.
