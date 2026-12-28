# DSL-90: Pin the local search pair and specify eligible installation routes

**Status:** ready-for-agent

**Scope:** [DSL-90 and its preparation](../dsh-learn-roadmap/issues/90-local-processing-plan.md#preparation) at `42dfafc66a2f9aa2ec1dc5030456aaddc9da34d9`. This status applies to the specification; the Task remains `claimed`.

## Problem Statement

A learner creating a course should not be offered a local material processing environment that cannot provide semantic search on their computer. Seeing a published archive for one part, or having Docker, does not show that both parts can be planned together. Without a single source for the releases and rules, Task 46 would have to infer which artifacts and routes to offer before asking for consent.

## Solution

Give Task 46 one canonical, source-linked artifact with the pins and decision table for the two local search parts: `vector-store` (Qdrant) and `search-model` (`llama-server` with Qwen3-Embedding 4B). With explicit platform facts, the table yields one eligible pair, preferring native routes, or a reason not to offer installation. No eligible pair means keyword search in readable material, not a smaller model, an automatic cloud service, or an offer for one part. Eligibility is not installation, consent or readiness.

## User Stories

1. As a learner creating a course from my materials, I want the local search installation offer to describe a plan for both parts, so that agreeing to it would not knowingly leave me with half a search setup.
2. As a learner with a suitable native route for both parts, I want the plan to use native programs first, so that a container engine is not an unnecessary requirement.
3. As a learner whose computer needs a fallback, I want a container route considered only if the existing engine can use an approved, pinned pairing, so that Docker availability alone is not mistaken for compatibility.
4. As a learner whose platform lacks one part or whose relevant capabilities cannot be established, I want the reason not to offer installation to be specific, so that missing evidence is not presented as either support or a confirmed incompatibility.
5. As a learner without an eligible pair, I want course creation to retain keyword search in readable content, so that an unavailable local setup does not block the course or silently switch model or send my data elsewhere.
6. As a learner deciding about installation later, I want published download sizes distinguished from disk and memory requirements and from readiness, so that unknowns and past observations do not become promises about my computer.
7. As the Task 46 implementer, I want to find the exact route-specific addresses, versions, published checksums or image digests, and license evidence in one place, so that I do not have to choose versions, resolve moving tags, or maintain a second manifest.
8. As the Task 46 implementer, I want the input facts and the pair-or-no-offer result specified independently of the installer, so that I can honor the same decision before consent and keep permissions, downloads and readiness in Task 46.
9. As a reviewer, I want published candidate assets distinguished from eligible routes and independently stated expected outcomes for the decision table, so that I can verify the artifact without running the vendor software or treating a hypothetical fallback as supported.

## Implementation Decisions

- **D1 — One canonical artifact (stories 6–9).** Put source-verified metadata and the deterministic route table together in one internal input for Task 46. Pin Qdrant `v1.21.0`, llama.cpp `b13683`, and Qwen's `Qwen3-Embedding-4B-Q4_K_M.gguf` at revision `f4602530db1d980e16da9d7d3a70294cf5c190be`. CPU is the baseline. For each recorded asset identify its part, version or revision, exact acquisition address, published SHA-256 (digest for an image), byte size when known, license evidence, and applicable OS, architecture, ABI and processor instruction requirements where established. Tie eligibility to the exact asset, not a version family, architecture name, runner OS or moving tag. Publisher metadata is not a fresh checksum of downloaded bytes, a blanket redistribution approval, or a runtime test.
- **D2 — Explicit facts and deterministic pair selection (stories 1–4, 8).** The table uses supplied OS, architecture, CPU instruction, memory and disk facts and, only for fallback, the availability and target platform of an already compatible container engine. Match requirements for the pair; evaluate the complete eligible native pair first. Only if it does not qualify, select a documented eligible pairing with the necessary approved container route or routes. A mixed pair is never inferred from two independently published assets. The table must specify a single result for the same facts, without a caller guessing among candidates. A positive result identifies both planned routes and their pins; a negative result gives the reason and does not return a one-part install plan. These are planning outcomes, not new public state names.
- **D3 — Fail closed without overstating the evidence (stories 3–6, 9).** Distinguish an unavailable pinned asset, a known unsupported route or unmet requirement, and an unknown fact needed for eligibility. None makes an affected route eligible. Label an unknown descriptive value rather than treating it as zero; the size of an archive or weight file is not an installation footprint or a memory minimum. The observed 5.3 GB peak and the 16 GB proposal do not set a minimum. Windows ARM64 has no native Qdrant in this pin; Intel macOS has no native llama.cpp in this pin. Neither gets a native pair. A published Qdrant image alone does not establish a supported container pairing, and none is evidenced here. Neither gap gets an offer on current evidence, even with Docker present. Do not select an unapproved image, emulation, older release, alternate model, or cloud service to fill the gap.
- **D4 — Handoff before consent, readiness after real work (stories 1, 5–8).** Update the existing Task 46 installation contract to point to the artifact as its **sole** pin and route input for these two parts, reconciling the old attribution of pin collection without changing ownership of other parts. Task 46 owns host facts and exact resource thresholds, the offer and explanation, the consent and permission flow, integrity verification, acquisition, lifecycle and the real readiness checks for both parts. Preserve the existing install contract's no-offer behavior for the pair and keyword-search fallback. The decision table never emits `ready` or replaces that contract's state or errors. There is no new runtime reader, public export, storage, second manifest, or unused parser to demonstrate the handoff.

## Testing Decisions

The agreed seam is the authored artifact and its link from the existing Task 46 contract. Review the real artifact against independent source values and expected table results; do not generate expectations from the table itself. Reuse documentation review and the [existing roadmap tooling checks](../../tests/tooling/roadmap.test.ts#L249-L275) for project structure and references. The roadmap checks are not a vendor compatibility check or a substitute for reading the artifact. No new parser, standalone program or runtime seam is needed.

| Check | Independently expected result |
| --- | --- |
| **T1 — Metadata and handoff** | Each artifact named by an offered route matches the published asset name, exact address, release or revision, checksum or digest, and size where published; license and requirements are source-linked. Candidate evidence is labelled separately. The install contract points to this one artifact, not a second list of pins. |
| **T2 — Native priority** | With controlled facts satisfying both native routes and an otherwise eligible fallback, the result is the two native routes. It does not depend on container availability and is not `ready`. |
| **T3 — Eligible fallback, hypothetical** | With controlled facts ruling out a complete native pair and admitting one documented, compatible pinned container pairing on an already available engine, the result is both routes of that pair. This fixture proves the selection rule only; no supported container pin or real offer is inferred. |
| **T4 — Incomplete pair and unavailable container** | Windows ARM64 lacks native Qdrant; Intel macOS lacks native llama.cpp. With current pins both yield no offer, including with Docker present. Also check a fallback-only controlled case with the compatible engine absent: no offer, no one-part plan. |
| **T5 — Required facts versus descriptive unknowns** | An unknown required OS, CPU, memory or disk fact does not satisfy the pair's requirements; name the missing fact if no approved pair remains. A documented unsupported route or known unmet requirement has a different reason. A descriptive size unknown alone does not change an otherwise eligible result. No negative case selects cloud or another model. |

## Out of Scope

- Implementation in this specification step, tickets, new UI, changes to Penpot, or new public tools or routes.
- The installer, model or runtime downloads, process launch, live or vendor testing, stand use, profile records, persistence, generation changes, onboarding, and consent or lifecycle implementation.
- Measuring minimum requirements, guaranteeing platform support, mirroring or bundling artifacts, adding a new dependency, choosing other models or releases, and implementing keyword or semantic search. Task 46 keeps the live checks; course knowledge base behavior remains with Task 47.

## Further Notes

### PRD, screen and contract traceability

No [PRD §11](../dsh-learn/prd.md#11-ключевые-сценарии-приёмки-согласованной-части) product scenario is assigned to DSL-90. This specification supplies an input to a later task, not a completed learner flow. The relevant boundaries are mapped below; §11 scenarios 2–10, 12, 14–21 and 23–30 are outside this Task, including the programming practice environment and its platform checks. The names below are internal planning outcomes or references to existing contract states, not screen IDs.

| Source or scenario | States or ownership boundary | Stories, decisions and verification |
| --- | --- | --- |
| §11 scenario 1 and [PRD §13](../dsh-learn/prd.md#13-отложено-в-technical-design): course from materials; §13 delegates processing and search design | **Eligible pair — native first or approved fallback** / **No offer — keyword search remains**. Course generation and search behavior are not delivered here. | 1–5, 7–8; D1–D4; T1–T5 |
| §11 scenario 11: explicit unread parts and learner choice | **No offer** does not imply unread content was read. Display, replacement and pause are outside DSL-90. | 5; D3–D4; T4–T5 |
| §11 scenario 13 and [roadmap screen groups](../dsh-learn-roadmap/screens.md#screen-groups): no panel flow for this Task | **No screen states**: no board, deferred board part or SDK gap. The later environment offer and consent are Task 46 chat interaction. | 1, 8; D4; T1 |
| §11 scenario 22: no arbitrary external disclosure | **No offer — no implicit cloud fallback**. Link reading and external fact checking remain unchanged. | 5; D3; T4–T5 |
| [Task 46 contract](../dsh-learn-roadmap/issues/46-processing-environment.md#contract) and [`learn_environment_change:install-processing`](../../docs/contracts/creation-materials.md#learn_environment_changeinstall-processing), especially **Каким способом** and **Откуда загрузка** | **Plan before consent** versus existing `environment-not-ready` / `missingRequirements` and post-install `ready`. Link the canonical artifact from the install contract; Task 46 maps the decision to its existing flow and verifies readiness separately. | 1–9; D1–D4; T1–T5 |

The release baseline and publisher checksum evidence are in [Task 04 release evidence](../../docs/research/task-04-processing-releases.md#search-qwen-weights-llamacpp-and-qdrant) and the [verified preparation](../dsh-learn-roadmap/issues/90-local-processing-plan.md#facts-from-the-project). The [technical design](../dsh-learn/technical-design.md#установка-по-системам), [MENV rules](../../docs/business-logic/materials.md#среда-обработки-материалов) and [ADR 0002](../../docs/adr/0002-local-material-processing-and-rebuildable-search.md) govern local processing, the paired eligibility decision and the separation from real readiness. No additional owner decision or testing seam is required for this specification.
