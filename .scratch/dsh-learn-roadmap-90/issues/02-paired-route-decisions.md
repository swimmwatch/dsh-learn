# 02: Decide when the search pair can be offered

**What to build:** Given explicit platform facts, Task 46 can use one written decision table to plan both local search parts before consent or explain why installation is not offered.

**Blocked by:** None (can start immediately). The approved spec and preparation already identify the part roles, the route inputs and the two native gaps. No output from 01 is needed to specify or check the rule.

**Status:** ready-for-agent

**Screens, state IDs, boards:** None. No UI, board details or SDK work. Eligible pair and no offer are internal outcomes, not new states; see [spec traceability](../spec.md#prd-screen-and-contract-traceability), lines 54–64.

## Inputs and edit boundary

- [Specification](../spec.md#implementation-decisions), D2–D4, lines 30–32, and [T2–T5](../spec.md#testing-decisions), lines 34–44. [Task preparation](../../dsh-learn-roadmap/issues/90-local-processing-plan.md#facts-from-the-project), lines 91–118 and 123–138, supplies the observed gaps and approved evidence policy.
- [Material processing rules](../../../docs/business-logic/materials.md#среда-обработки-материалов), MENV-05/07/08/18–24, lines 285–299, and [MAT-142/151](../../../docs/business-logic/materials.md#правила-обработки), lines 200–201. [Install contract](../../../docs/contracts/creation-materials.md#learn_environment_changeinstall-processing), lines 2337–2354, defines preconditions, fallback and what remains with Task 46. [ADR 0002](../../../docs/adr/0002-local-material-processing-and-rebuildable-search.md), lines 5–9, separates planning, consent and readiness.
- Expected change: add a `Route section for integration` with rule table and controlled cases to this ticket only. Use the existing part names `vector-store` and `search-model` and documented route roles, not duplicated checksums, asset identifiers assigned by 01, or assumed compatibility; the coordinator binds actual references and moves this section into the canonical artifact as [the map](../map.md#group-integration-and-handoff) describes. Planning budget: under 20 KB of document excerpts, no code inputs, about 50–100 added lines in one Markdown file.

## Acceptance criteria

- [ ] A deterministic table consumes explicit OS, architecture, processor instruction, memory, disk and relevant container-engine facts. It returns a complete eligible native pair first, otherwise only a documented compatible pinned pair using an approved fallback, otherwise no offer with a reason. No caller has to guess a pairing.
- [ ] Unavailable pinned asset, unsupported route or unmet requirement, and unknown required fact are distinguishable; none counts as satisfied. Descriptive unknowns remain labelled without acting as invented thresholds. No one-part plan, `ready`, implicit cloud or substitute model, GPU, older release or emulated fallback.
- [ ] Independently expected cases T2 and T3 show native priority and an eligible paired fallback on controlled facts. The fallback success case is explicitly hypothetical; neither Docker nor a Qdrant image creates an actual supported fallback for the pinned pair.
- [ ] Cases T4 and T5 show no offer for both observed native gaps even with Docker, no offer for an absent compatible engine when needed, and distinct outcomes for missing required facts, a known unmet requirement and an unknown descriptive size. Record the direct check against the written table; fix a mismatch in the route section, not in the expected result merely to match the table. No new checker, runtime or vendor test.
