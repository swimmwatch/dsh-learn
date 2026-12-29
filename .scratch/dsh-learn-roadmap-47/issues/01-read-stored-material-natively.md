# 01: Read stored material natively

**What to build:** Ask for a saved material in the addressed course and receive a normal `learn_material_read:text` page with its version, result and place through the configured DSH provider, without the DSL-48 recipient gate.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

**Scope:** D1, US-07/09, T1; MAT-96/102/133/138. This slice restores pages; 03 restores `more` and removes the last consumers of the retired policy. Intermediate groups are not a product release.

**Screen/state IDs and boards:** None. Native chat `text` success, refused address/content and cancellation; no panel details or Penpot boards.

## Inputs

- [Spec D1, T1](../spec.md#d1-native-read-and-search-without-a-second-provider-gate) 56–79, 218–229; [owner correction](../../dsh-learn-roadmap/issues/47-course-knowledge-base.md#owner-answers) 277–287; [text contract](../../../docs/contracts/creation-materials.md#learn_material_readtext) 319–352.
- [Material binding](../../../packages/learn/src/host/materials/index.ts#L77-L127) 77–83, 117–127; [page framing and gate](../../../packages/learn/src/host/materials/tools/material-recipient.ts#L30-L142) 30–68, 94–142; [version and result validation](../../../packages/learn/src/host/materials/service/read-material-page.ts#L70-L130) 70–95, 103–130; [stored result and transcript fence](../../../packages/learn/src/host/materials/storage/material-chat-snapshot.ts#L83-L139) 83–139.
- [Page tests](../../../tests/host/materials/read-material-page.test.ts#L219-L456) 219–456; [native workflow](../../../tests/integration/material-chat-workflow.test.ts#L742-L750) 742–750, 943–954, 1118–1183; [continuation setup](../../../tests/host/materials/material-continuation.test.ts#L118-L127) 118–127, 162–170, 194–201 solely for removing the text fixture argument coherently.

## Expected files

- [Material composition](../../../packages/learn/src/host/materials/index.ts), [material text handler](../../../packages/learn/src/host/materials/tools/material-recipient.ts), [page tests](../../../tests/host/materials/read-material-page.test.ts), [native material chat tests](../../../tests/integration/material-chat-workflow.test.ts). Mechanical adjustment to text-call setup only in the [continuation tests](../../../tests/host/materials/material-continuation.test.ts).
- Estimate: 5 changed files, about 180–260 behavior/test lines plus deletion of proof-only cases. Leave the existing overflow snapshot binding in place only until 03; do not extend or reintroduce a proof requirement for text.

## Acceptance criteria

- [ ] Native `text` succeeds without injected evidence, including absent provider-display metadata; no added question, proof, record, fingerprint check or alternative endpoint is involved in returning pages.
- [ ] The actual addressed read still validates material placement, exact version/result, integrity, bounds and cancellation. Foreign, erased, altered, unavailable or unsettled data cannot produce material text; explicit historical text access stays distinct from searchable versions.
- [ ] Preserve fragment places, gap projection, framing and offset pagination, including a changed result number and independent negative outcomes. Remove obsolete consent cases for text, not the existing access/placement witnesses or the `more` cases assigned to 03.

**Smallest check:** existing native material-chat workflow for unmocked handler composition; existing page tests for readback, typed failure and bounds. Do not start a stand or call a real provider in this ticket.
