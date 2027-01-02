# 02: Qualify the local search pair in the course skill

**What to build:** The course agent can determine whether its local search pair is usable, reuse a working pair or prepare just what's missing, and explain what can proceed when setup is declined or not possible.

**Blocked by:** None (can start immediately).

**Status:** resolved

**Scope:** D1 notice, D2 setup, US-02/03/15, T3; MENV-07/09, MAT-37/142/151. Invocation for actual portions and queries is added in 09/10, not executed or wrapped here.

**Screen/state IDs and boards:** None. Chat-only reused, preparing, usable, declined or unsuitable pair; no installer panel or boards.

## Inputs

- [Spec D1/D2](../spec.md#d2-agent-owned-local-execution) 58–71, 81–99, 142–150, 231–232; [owner decisions](../../dsh-learn-roadmap/issues/47-course-knowledge-base.md#owner-answers) 265–287; [agent-owned rule](../../../docs/agents/task-description-template.md#course-material-tools) 9–15.
- [Official pinned candidates](../../../docs/contracts/local-search-installation-plan.md#закреплённые-артефакты) 3–50, 63–94; [model command](../../../docs/contracts/creation-materials.md#процесс-модели-поиска) 3229–3255; [owned Qdrant access and readiness](../../../docs/contracts/creation-materials.md#хранилище-базы-знаний) 3393–3405, 3451–3464. Keep these operational details; older plugin lifecycle ownership is not authority.
- [Packaged onboarding](../../../packages/learn/src/host/authoring/agent/course-onboarding.md#prepare-only-the-dependencies-this-new-course-needs) 107–139; [existing integration](../../../tests/integration/course-onboarding-skill.test.ts#L70-L115) 70–115, 140–142: the native provider's shipped instructions, not browser or vendor behavior.

## Expected files

- [Existing course onboarding Markdown](../../../packages/learn/src/host/authoring/agent/course-onboarding.md), [native onboarding skill test](../../../tests/integration/course-onboarding-skill.test.ts) for the exposed instruction, only as needed. Estimate: 2 files, about 100–180 lines. No script, runtime installer, helper service, manifest or lockfile change.

## Acceptance criteria

- [ ] The shipped skill instructs the agent to check and reuse a usable pair, explain needed setup, and prepare only missing essentials using existing native permissions and checked pinned candidates. Availability of a download or a binary alone is not readiness, and no unverified fallback pair is offered.
- [ ] Describe direct local commands and the owned-loopback prerequisites, including `llama-server` with official Qwen3-Embedding-4B, `last` pooling and the paired Qdrant readiness check (control embedding and owned scoped store/read of a point). No secrets or service details enter course results, and no plugin runs or supervises either tool.
- [ ] Pending setup reports known volume without a made-up time; declining setup, an unsuitable machine or a missing prerequisite leaves the draft and word fallback available. No smaller or cloud model is substituted.
- [ ] The same onboarding text no longer says the learner or provider must furnish a separate proof/consent for ordinary native text or search. Existing setup permissions stay independent; no new question for returning text.

**Smallest check:** native onboarding skill exposure already used by DSL-46; assert the relevant shipped text/behavior against the rule on the existing fixture, not installation or vendor behavior. The one live adapter witness belongs to the combined product path in 10/the product check.

## Comments

- 2026-12-29 — Ticket self-check at approved base `77e920ee9fef4a8855f973e4b1808001f8b90eb6`.
  The owned behavior is the shipped [onboarding instruction](../../../packages/learn/src/host/authoring/agent/course-onboarding.md),
  observed through the existing [skill exposure fixture](../../../tests/integration/course-onboarding-skill.test.ts).
  Its literal controls and inspection of the changed sections suffice for T3's instruction boundary, not for vendor behavior.

| Rule | Instruction region | Existing exposure cases and inspection |
| --- | --- | --- |
| D1, US-15, owner 16:16, criterion 4: already-authorized text, material `more`, search and continuation use the configured chat, including an absent provider label | [Materials in the same draft](../../../packages/learn/src/host/authoring/agent/course-onboarding.md#materials-in-the-same-draft) | `ordinary material reads and searches even without a chat provider label`: informational notice, no question, separate transfer consent or proof, no endpoint switch. Diff removes the contradictory notice gate; native checks and setup/paid approvals remain separate. |
| D2, US-02/03, owner 13:41–13:43, agent-owned rule, criterion 1: check only as needed and reuse first; save drafts without bootstrapping | [Qualify local semantic search](../../../packages/learn/src/host/authoring/agent/course-onboarding.md#qualify-local-semantic-search) | `reusing the local search pair or preparing only missing essentials`: direct native scope, reuse without reinstallation, no setup gate for drafts. Existing draft/unread controls are unchanged. |
| Pinned candidates, MAT-142/151, criterion 1: exact official CPU pair, not mere binary or release availability | Qualify → Select the pair | Same case asserts versions, weight pin and target facts. Inspection distinguishes no artifact (Windows ARM64 Qdrant or macOS Intel llama.cpp), unsupported, unmet and unknown. Published metadata and the historical trial do not qualify a target; no other release, smaller/cloud model or unapproved route. |
| Agent-owned rule, pinned plan, D2, criterion 1: explain before consent; download only checked missing essentials under native approval | Qualify → Prepare only what is missing | Same case covers consent and SHA-256; inspection verifies native file access disclosure, exact source, dedicated permitted directories and no unrelated installs. |
| Spec 142–150, MENV-09, MAT-37, criterion 3: known pending bytes, no guessed time, optional wait and fallback | Qualify → Prepare / Continue | Same case covers known/unknown size and refusal, missing and unsuitable branches; inspection confirms no plan hold for unavailable tools, readable word search and unread gaps preserved. |
| Model command and D2, criterion 2: direct pinned local command, same model and preparation rule, full vector and query-only instruction | [Verify the owned pair](../../../packages/learn/src/host/authoring/agent/course-onboarding.md#verify-the-owned-pair) → launch and embed | `qualifying owned loopback services with one synthetic embedding and a scoped point`: command and `last`, environment and auth boundary by inspection, synthetic float control and exact index/dimension; no alternate runner or course-text invocation. |
| Qdrant access and readiness, MENV-07, criterion 2: prove live ownership and scoped write/find/remove before ready | Verify → ownership and point probe | Same case checks the two authenticated controls, health-only rejection, unique probe scope and readiness after cleanup. Inspection covers clean environment, exclusive storage, private keys, free loopback ports, safe auth/collision/timeout handling and result redaction. |
| T3/T4 and ticket scope: no standalone adapter or live vendor check | Changed regions and fixture only | Diff contains no runtime bootstrap, vendor wrapper, lifecycle, tool infrastructure or 09/10 operation/query flow. Combined live path remains out of ticket scope. |

- 2026-12-29 — Checked CLI and HTTP semantics against the cited project contracts and primary sources
  ([llama.cpp b13683](https://github.com/ggml-org/llama.cpp/blob/b13683/tools/server/README.md),
  [Qwen pinned card](https://huggingface.co/Qwen/Qwen3-Embedding-4B-GGUF/blob/f4602530db1d980e16da9d7d3a70294cf5c190be/README.md),
  [Qdrant v1.21.0 command](https://github.com/qdrant/qdrant/blob/v1.21.0/src/main.rs),
  [config](https://github.com/qdrant/qdrant/blob/v1.21.0/config/config.yaml),
  and [point query](https://api.qdrant.tech/api-reference/search/query-points)). Context7 reported a quota error.
  No vendor binary, model, credential, service or stand was used. Aggregate and live checks were not run in this ticket.
- 2026-12-29 — Focused receipts below are under `.local/task-runs/dsh-learn-roadmap-47/` in the ticket
  worktree (`.stdout`, `.stderr`, `.exit` separately). Commands use
  `PATH=/home/harness/.local/bin:/opt/dsh-worker/current/app/node_modules/.bin:$PATH`.
  `pnpm install --frozen-lockfile` at approved HEAD: exit 0 (`02-install`). Each red/green pair checked
  the same approved HEAD with that test-only change, then its corresponding instruction change plus
  any previous passing slices. The full fixture checked skill blob `98707a9f08f547a5de9ae914b8d37e09e02f15b6`
  and test blob `5547a8562051a7c6a3fc6fcedea3e9c06a0d9e9d`.

| Command | Result | Receipt stems |
| --- | --- | --- |
| `pnpm exec vitest run --project node tests/integration/course-onboarding-skill.test.ts -t 'ordinary material reads and searches'` | Red: missing corrected route (1); green: 1 passed (0). | `02-red-notice`, `02-green-notice` |
| `pnpm exec vitest run --project node tests/integration/course-onboarding-skill.test.ts -t 'reusing the local search pair'` | Red: missing reuse-first instruction (1); green: 1 passed (0). | `02-red-eligibility`, `02-green-eligibility` |
| `pnpm exec vitest run --project node tests/integration/course-onboarding-skill.test.ts -t 'qualifying owned loopback services'` | Red: missing direct native recipe (1); green: 1 passed (0). | `02-red-readiness`, `02-green-readiness` |
| `pnpm exec vitest run --project node tests/integration/course-onboarding-skill.test.ts` | 13 passed (0); rerun at committed handoff, independently recorded. | `02-focused`, `02-handoff` |

- 2026-12-29 — Group 1 review corrections; status remains `ready-for-agent`. Only the local semantic search instructions and their existing exposure assertions changed.

| Finding / rule | Shipped instruction | Focused evidence |
| --- | --- | --- |
| Spec, D2/T3 and pinned inventory: verify exact native archive filenames and expected digests before use; mismatch or no confirmed pair does not qualify. | [Select and prepare the pair](../../../packages/learn/src/host/authoring/agent/course-onboarding.md#qualify-local-semantic-search) contains the native CPU entries and exact publisher URL prefixes, not a support matrix. | Existing `reusing the local search pair or preparing only missing essentials` case asserts literal representative rows, sources and refusal. Offline comparison checked every archive against [DSL-46's pinned inventory and decision](../../../docs/contracts/local-search-installation-plan.md#закреплённые-артефакты), lines 9–50 and 67–94. |
| Standards, pinned weight: point to the exact downloadable GGUF. | Same section uses the pinned `/resolve/` URL and expected digest. | Existing reuse case asserts the complete link; the offline comparison independently matches the URL and digest. |
| Standards, model identity, MENV-07: bound only the known anonymous startup reply on the still-owned listener; no key before `401`, no general retries. | [Verify the owned pair](../../../packages/learn/src/host/authoring/agent/course-onboarding.md#verify-the-owned-pair) names the exact HTTP `503` JSON, bounded anonymous polling and failure/fallback. | `qualifying owned loopback services with one synthetic embedding and a scoped point` asserts the literal envelope, ownership and retry rules. Read-only confirmation: [DSL-46 correction](../../dsh-learn-roadmap-46/issues/04-check-search-model.md#group-1-review-corrections), lines 55–57, and [the exact b13683 middleware source](https://raw.githubusercontent.com/ggml-org/llama.cpp/b13683/tools/server/server-http.cpp), where readiness precedes authentication. |
| Spec, Qdrant access and MENV-07: reuse requires an effective enabled quota with the checked limit; unverified quota leaves the instance unqualified. | Same section distinguishes the initial YAML from persisted `quota.json`. | Existing readiness case asserts this distinction and refusal. [Qdrant v1.21.0 config source](https://raw.githubusercontent.com/qdrant/qdrant/v1.21.0/config/config.yaml) confirms first-start seeding only. No store was touched. |

Checked HEAD/base `9e603b9c02c33b5563d7a1dcf5195a9a4e78153c` plus the test-only or corrected patch. Receipts in this worktree under `.local/task-runs/dsh-learn-roadmap-47/g1-corrections/` retain separate stdout, stderr and exit; `checked-blobs` records the final checked inputs. Commands use `PATH=/home/harness/.local/bin:/opt/dsh-worker/current/app/node_modules/.bin:$PATH`.

| Exact command | Receipt and result |
| --- | --- |
| `pnpm exec vitest run --project node tests/integration/course-onboarding-skill.test.ts -t 'reusing the local search pair\|qualifying owned loopback services'` | `02-red` exit 1, two exposure cases failed against unrevised text. |
| `pnpm exec vitest run --project node tests/integration/course-onboarding-skill.test.ts` | `02-focused-final` exit 0, 13 passed. |
| `pnpm exec markdownlint-cli2 packages/learn/src/host/authoring/agent/course-onboarding.md` | `02-markdown-final` exit 0, 64 Markdown files under the existing config, zero issues. |
| `python3 .local/task-runs/dsh-learn-roadmap-47/g1-corrections/02-inventory.py` | `02-inventory-final` exit 0, all 11 native entries and the pinned GGUF match the checked contract. The comparison script is kept with the receipts, not shipped. |

Shared focused TypeScript, ESLint and formatting checks and earlier lint failures are recorded in [01's correction Comments](01-read-stored-material-natively.md#comments); final checks passed. No vendor binary, downloads, actual store, credentials, stand, real provider or live readiness check. The inventory and these controls do not establish an eligible pair or runtime readiness; the combined live witness remains out of scope.

- 2026-12-29 — Group 1 review fixed point `77e920ee`, reviewed head `9e603b9c`. Standards found
  premature failure on the pinned model's anonymous startup response (major) and the weights URL
  (minor); Spec found the missing exact archive pins (major) and effective reused quota (minor).
  Correction `0c188444` addressed all four; the same reviewers closed their respective findings in
  the targeted recheck of `af593a92`. The focused skill test was 13 passed, exit 0. No claim of live
  readiness. Original and correction receipts are retained in the Task worktree under
  `.local/task-runs/dsh-learn-roadmap-47/group-1/{02,corrections}/`.

- 2026-12-29 — Resolved with G1 after the targeted recheck and passing
  [group check](../map.md#group-1-check-receipts). The shipped recipe and controlled skill witness
  are complete; the actual local pair and configured real-model path still require the combined
  product check. No change to a diagnostic section, stand, runtime installer or vendor wrapper.
