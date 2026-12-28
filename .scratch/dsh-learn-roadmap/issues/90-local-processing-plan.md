# 90: Pin local processing parts and decide eligible installation routes

**Stage:** Stage 2: milestone 2 processing foundation

**Blocked by:** 04, 64, 71

**Issue:** #157

**Status:** resolved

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

## Preparation

### Facts from the project

- [Task 04](04-material-processing-design.md#scope), lines 34–63 and 188–192, and
  [technical design §12](../../dsh-learn/technical-design.md#12-обработка-учебных-материалов),
  lines 470–509, choose separate local Qdrant and Qwen3-Embedding 4B (`Q4_K_M`) via `llama-server`.
  CPU is the baseline; Linux x64 observations, 5.3 GB peak and the 16 GB proposal do not establish
  resource minima or support on another platform. [PRD §13](../../dsh-learn/prd.md#13-отложено-в-technical-design),
  lines 476–486, points to this decision rather than requiring another product choice.
- [MENV](../../../docs/business-logic/materials.md#среда-обработки-материалов), lines 283–299,
  and [install contract](../../../docs/contracts/creation-materials.md#learn_environment_changeinstall-processing),
  lines 2337–2360: plan both parts before consent; native first, compatible container as fallback;
  name unknown facts; no offer of one part. MAT-142 and MAT-151, lines 200–201 of
  [material rules](../../../docs/business-logic/materials.md#правила-обработки), retain keyword search
  without 0.6B or an implicit cloud fallback. Readiness requires real work after installation.
- [Task 46](46-processing-environment.md#contract), lines 123–138 and 144–148, consumes Task 90's
  pins and paired route decisions; it owns the offer, consent, verification, installation and live
  readiness. The older attribution of pin collection in the install contract (line 2360) and
  [Task 04 release handoff](../../../docs/research/task-04-processing-releases.md#handoff), line 37,
  predates the [parallel rollout](../../../docs/agents/milestone-2-parallel-plan.md#the-two-starts),
  lines 11–16 and 40–44. The later Task 90 deliverable reconciles the contract for these two parts only.
- [Qdrant v1.21.0 assets](https://github.com/qdrant/qdrant/releases/expanded_assets/v1.21.0) and
  [llama.cpp b13683 assets](https://github.com/ggml-org/llama.cpp/releases/expanded_assets/b13683)
  agree on asset names, download addresses and SHA-256 with the
  [Qdrant release API](https://api.github.com/repos/qdrant/qdrant/releases/tags/v1.21.0) and
  [llama.cpp release API](https://api.github.com/repos/ggml-org/llama.cpp/releases/tags/b13683),
  which also give exact byte counts. Qdrant lists only
  `qdrant-x86_64-pc-windows-msvc.zip` for Windows; llama.cpp lists `llama-b13683-bin-win-cpu-arm64.zip`
  (15,593,176 bytes). Conversely, `qdrant-x86_64-apple-darwin.tar.gz` (34,057,266 bytes) exists,
  but llama.cpp has only `llama-b13683-bin-macos-arm64.tar.gz` for macOS. Neither gap has a native
  pair. Tagged licences: [Qdrant Apache-2.0](https://github.com/qdrant/qdrant/blob/v1.21.0/LICENSE)
  and [llama.cpp MIT](https://github.com/ggml-org/llama.cpp/blob/b13683/LICENSE).
- The [Qdrant release recipe](https://github.com/qdrant/qdrant/blob/v1.21.0/.github/workflows/release-artifacts.yml#L9-L108)
  gives target triples; the [llama.cpp release recipe](https://github.com/ggml-org/llama.cpp/blob/b13683/.github/workflows/release.yml)
  gives macOS ARM64 deployment target 13.3 (lines 98–106), Ubuntu CPU runner targets and variant flags
  (lines 168–225), and Windows CPU variant flags (lines 875–927). A runner OS or `cpu` name is not an
  exact runtime OS, library or instruction-set (ISA) minimum. No binary was fetched or inspected.
- [Qwen model metadata](https://huggingface.co/api/models/Qwen/Qwen3-Embedding-4B-GGUF/revision/f4602530db1d980e16da9d7d3a70294cf5c190be?blobs=true)
  and its [LFS pointer](https://huggingface.co/Qwen/Qwen3-Embedding-4B-GGUF/raw/f4602530db1d980e16da9d7d3a70294cf5c190be/Qwen3-Embedding-4B-Q4_K_M.gguf)
  confirm the revision, name, 2,496,703,776 bytes and SHA-256 reported in
  [Task 04 evidence](../../../docs/research/task-04-processing-releases.md#search-qwen-weights-llamacpp-and-qdrant),
  line 31. The [pinned card](https://huggingface.co/Qwen/Qwen3-Embedding-4B-GGUF/blob/f4602530db1d980e16da9d7d3a70294cf5c190be/README.md)
  declares Apache-2.0. These are publisher metadata, not verification of the weight bytes.
- [Qdrant registry metadata](https://hub.docker.com/v2/repositories/qdrant/qdrant/tags/v1.21.0)
  publishes an index and Linux amd64/arm64 manifest digests. The
  [llama.cpp Docker recipe](https://github.com/ggml-org/llama.cpp/blob/b13683/.github/workflows/docker.yml)
  describes publication but does not prove that `b13683` was pushed: GHCR manifest queries for
  `server-b13683` and `full-b13683` returned HTTP 404 `MANIFEST_UNKNOWN`. No matching llama.cpp
  container pin or approved pairing was established. This does not prove that no image exists elsewhere.
- The [design index](../screens.md#screen-groups), line 98, assigns the later environment interaction
  to Task 46 in chat. The [design package](../../design-remaining-2084/coding-agent-current/README.md#что-читать),
  lines 7–13, adds no requirement to Task 90: zero boards, later board pieces or SDK gaps for this slice.

### Decided by Dot

- Use one canonical source-linked pin and decision artifact for the two parts, on the releases above.
  Prefer the complete eligible native pair. A container can replace a missing native route only if
  that exact pinned route and its pairing are supported for an already compatible container engine;
  manifest publication or Docker presence alone is not enough. Do not select GPU, emulation, older
  releases or a substitute model to fill either native gap. With current evidence, both gap examples
  yield no offer, not an offer for a single part.
- Distinguish an unavailable pinned asset, an unsupported route and unknown requirements. A missing
  fact needed to establish an eligible pair does not count as satisfied; descriptive unknowns stay
  labelled, not zero. Keep 16 GB as a proposal and leave exact resource thresholds and live checks
  to Task 46. Planning returns two compatible choices or a reason not to offer, never `ready`.
- Validate metadata and a fixed decision table with independent expected outcomes: native pair,
  eligible paired fallback (controlled facts), incomplete pair, unknown required fact and unavailable
  container. Reuse documentation review and the [roadmap checks](../../../tests/tooling/roadmap.test.ts#L249-L275);
  add no standalone checker, product export, new dependency or vendor test for this preparation.

### Owner answers

- 2026-12-28 — Keep DSL-90 independent, with no screens or product changes. Task 46 owns live checks;
  DSL-90 checks only published metadata, without downloads, installation or vendor testing. No new
  owner decision was needed.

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
- 2026-12-28 — Step 2 preparation only. Dot confirmed parent selection `openai-codex/gpt-6.2-sol`
  xhigh (complex) and `lastUsed` `openai-codex/gpt-6.2-sol` high (ordinary). Researcher requested:
  `openai-codex/gpt-6.1-terra` medium ×1; simple `openai-codex/gpt-6-luna` low ×0.
- 2026-12-28 — Dot read and accepted the [specification](../../dsh-learn-roadmap-90/spec.md)
  at `753bce5a3798870d39b180a545d578406292f033` under automatic specification approval.
  Complex model `openai-codex/gpt-6.2-sol` xhigh confirmed. The
  [ticket map](../../dsh-learn-roadmap-90/map.md) has two unblocked tickets in one parallel group;
  integration and the Task 46 handoff follow both. Implementation waits for Dot's ticket-plan readback.
- 2026-12-28 — Dot read and approved group 1 at `56e77912822f62b0c807fdd69d4e35735eeb584f`.
  Ordinary model `openai-codex/gpt-6.2-sol` high confirmed. Two independent implementers requested
  `openai-codex/gpt-6.2-sol` high; their commits were integrated and both tickets are resolved.
  The [canonical plan](../../../docs/contracts/local-search-installation-plan.md) contains the pins
  and decision table and is linked from the existing Task 46 install contract. No visible change;
  product check is not applicable to this documentation-only group. No stand or vendor run.
- 2026-12-28 — [Group 1 outcome](../../dsh-learn-roadmap-90/map.md#group-1-result): 2/2 tickets
  resolved. Standards and Spec reviewed `823afb0bdbf656b543a93439f9e2fcf9deb251e0`, then checked
  only their findings on `edd32167fbec7bdfb371b75f8f5ad49d3cd7f42d`; all closed. Final scope at
  `origin/main` `c7bb32d6ee868fa0a8e5c42c1cdc98ad8627af8b` was clean on both axes, including A–C.
  Requested `openai-codex/gpt-6.2-sol` high for three implementers (including one correction),
  xhigh for two reviewers; no researcher or simple-role delegation in this step.
- 2026-12-28 — Resolution for [PR #159](https://github.com/swimmwatch/dsh-learn/pull/159), closing
  #157 on merge. Dot verified both resolved tickets and T1–T5 at `d1b43f897c2040f8145cb0681a1c857154456f20`.
  Merged `origin/main` base `a847c7051fcd299bd8786fa4d493559b2cb87bc9` (PR #158) without conflicts;
  all nine DSL-90 documentation deltas match the approved patch. The issue card is in `Проверка`.
- 2026-12-28 — Local Linux gates on `a094fe33df4bb8af44d43049d8731d3e65d02920`: frozen lockfile install,
  `VITEST_MAX_WORKERS=2 pnpm run check`, `pnpm run check:package`, commit message lint and
  `git diff --check` passed. 2,561 tests passed, including 109 roadmap tests; 3 skipped;
  135 offline helper tests passed. CI is disabled; macOS and Windows: not run. The resolved status
  record is the only subsequent content change. Final exact-head checks remain a pre-merge gate.
- 2026-12-28 — Both review axes closed all four findings; the whole-Task review was clean. Task 46
  uses the canonical two-part input, native first; unknown required facts fail closed, and the
  hypothetical container case is not an approved route. No user-visible or package change.
  Product check and lasting stand update do not apply. Do not merge until Dot verifies DSL-14
  completion and the exact head/base under the serialized merge rule.
