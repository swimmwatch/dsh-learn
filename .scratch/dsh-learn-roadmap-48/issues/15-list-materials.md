# 15: List course materials without revealing stored text

**What to build:** The learner can see stable filtered pages of the course's material metadata, unread places, copy and decision states, without requesting disclosure of stored content.

**Blocked by:** [07](07-ask-about-gaps.md), [10](10-publish-material.md).

**Status:** ready-for-agent

**States/boards:** `candidate`, `recorded`, `excluded`, `approved`; `full`/`partial`/`none`, `gapsDecided`, `knowledgeBase.state: none`. No screen/state ID or board.

**Inputs:** [Spec D3](../spec.md#L55), [list contract](../../../docs/contracts/creation-materials.md#L179-L218), [material views](../../../docs/contracts/entities/materials.md#L1076-L1144), [stored states](../../../docs/contracts/entities/materials.md#L37-L66) and [choice applicability](../../../docs/contracts/entities/materials.md#L397-L433).

**Expected changes:** New `packages/learn/src/host/materials/service/list-materials.ts`, new `packages/learn/src/host/materials/storage/material-list-snapshot.ts`, new `tests/host/materials/list-materials.test.ts`. Plan: about 14 KB, 6 code inputs, 190–255 changed lines / 3–4 files. Reuse 10's view and 07's applicability; consume a typed decision reader instead of editing 13's storage or 16's update owner.

## Acceptance criteria

- [ ] Apply allowlisted equality filters together. Order decision-needed then `addedAt` and `materialId`; honor contracted limits and return empty items with the correct filtered total beyond the end.
- [ ] Show latest ordered gaps and copy/current version information. `gapsDecided` means no gaps or all applicable `continue`; archived replacement/postpone choices do not clear readiness. Return state `none` for knowledge base until DSL-47.
- [ ] Return no excerpt or body, checksum, full stored URL/path or secret; do not turn an unavailable/wrong-course snapshot into a successful empty course. The operation has no writes or events.

**Verification:** Existing typed snapshot seam with normal and unreadable rows, a stable tie case and literal independent result order. Do not run network reads to list materials.
