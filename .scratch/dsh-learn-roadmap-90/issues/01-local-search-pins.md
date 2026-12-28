# 01: Pin the two local search parts

**What to build:** Task 46 has one independently verifiable inventory for selecting the pinned local search parts. It can identify an exact release asset without mistaking asset availability for route eligibility.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

**Screens, state IDs, boards:** None. No UI, board details or SDK work; see [spec traceability](../spec.md#prd-screen-and-contract-traceability), lines 54–64.

## Inputs and edit boundary

- [Specification](../spec.md#implementation-decisions), D1 and D3–D4, lines 29–32, and [T1](../spec.md#testing-decisions), lines 34–40. [Task preparation](../../dsh-learn-roadmap/issues/90-local-processing-plan.md#facts-from-the-project), lines 85–118, links the exact publisher release APIs, recipes, model revision metadata and licenses.
- [Task 04 release evidence](../../../docs/research/task-04-processing-releases.md#search-qwen-weights-llamacpp-and-qdrant), lines 29–37; [technical design §12](../../dsh-learn/technical-design.md#установка-по-системам), lines 476–489 and 493–509, for platform limits, rights and measurements owned later. Read the primary metadata for the selected assets only; do not request binaries, weights or image layers.
- Expected changes: create the pin section of `docs/contracts/local-search-installation-plan.md` and record results in this ticket. Do not edit the decision section, the install contract or ticket 02. Planning budget: under 15 KB of local document excerpts plus the relevant publisher metadata, no code inputs, about 80–140 added lines across two Markdown files.

## Acceptance criteria

- [ ] Record Qdrant `v1.21.0` as `vector-store`, llama.cpp `b13683` with `llama-server` and the official Qwen3-Embedding 4B `Q4_K_M` weight at the exact specified revision as `search-model`. CPU is the baseline; no substitute pins.
- [ ] For each recorded asset, cite primary evidence for the exact version or revision, asset name, acquisition address, published SHA-256 or image digest, byte size when known and license. Record target platform, ABI and processor requirements where established; distinguish unknown values from zero or support. Download sizes do not state a disk or memory requirement.
- [ ] The actual pin inventory distinguishes candidates, unsupported routes and gaps in evidence without promoting a published archive or image to a confirmed route. It retains the two native gaps and the absence of an evidenced compatible container pairing for these pins.
- [ ] Verify T1 metadata directly in the authored pin section against independent published values; a mismatch is fixed there or recorded as unresolved evidence that cannot support an offer. Record what was checked, without asset downloads, vendor execution, or a claim of runtime or redistribution validation.
