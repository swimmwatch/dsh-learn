# 18: Link supplied subtitle cues and recover interrupted video updates

**What to build:** An already supplied subtitle becomes the transcript of a named video version and can be excluded or relinked without losing older published results or inventing a consent or audio-processing step.

**Blocked by:** [05](05-text-and-subtitles.md), [16](16-update-material.md).

**Status:** ready-for-agent

**States/boards:** Standalone vs linked `transcriptOf`, new video result with `operationId: null`, speech gap closed or restored, frames still unread. No screen/state ID or board.

**Inputs:** [Spec D2, D6](../spec.md#L53-L61), [subtitle rules](../../../docs/contracts/creation-materials.md#L2983-L2994), [add/update ordering](../../../docs/contracts/creation-materials.md#L699-L709) (also 818–834), [deciding order/restart](../../../docs/contracts/entities/persistence.md#L198-L218) (also 279–301 and 321–340), [existing pre-ready callback](../../../packages/learn/src/host/storage/startup-recovery.ts#L16-L23).

**Expected changes:** `packages/learn/src/host/materials/service/{add-material,update-material}.ts`, new `packages/learn/src/host/materials/storage/{video-transcript-results,recover-material-transcripts}.ts`, new `tests/integration/material-transcript-recovery.test.ts`. Plan: about 21 KB, 8 code inputs, 275–325 changed lines / 5–6 files. Existing compatibility and queue; 19 binds the recovery callback.

## Acceptance criteria

- [ ] Bind only SRT/WebVTT and a video in the same course; reject an invalid transcript kind or missing/foreign target as contracted. Subtitle data stays ordinarily readable before any video linkage.
- [ ] After ordinary subtitle publication, append the next video result then set its linkage. Cues close covered speech gaps, not frames. Exclusion or relink restores prior video speech or its gap in the specified order; keep previously referenced results immutable.
- [ ] A failure between the video result and material row is recovered on authoritative startup and repeat does not add another result. Recovery stops without proven authority/generation, never destroys referenced content or hides an unknown commit.

**Verification:** Extend the existing temporary-store restart seam with synthetic subtitle, invalid target and relink/exclusion cases. No media vendor, engine, installer or extra stand.
