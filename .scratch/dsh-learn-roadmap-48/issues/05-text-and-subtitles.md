# 05: Read text files and standalone subtitle cues

**What to build:** Show ready text from an authorized text or subtitle file with real locations, while invalid encoding or an unread payload yields a reason rather than invented text.

**Blocked by:** [01](01-ready-text-handoff.md).

**Status:** ready-for-agent

**States/boards:** `full`/`none`, `unknown`/`section`/`time`, `format-unsupported`; standalone subtitles have no `transcriptOf`. No screen/state ID or board.

**Inputs:** [Spec D2](../spec.md#L53), [Task format fixtures](../../dsh-learn-roadmap/issues/48-add-materials.md#L169-L173), [format and encoding rules](../../../docs/contracts/creation-materials.md#L2933-L2946), [subtitle cues](../../../docs/contracts/creation-materials.md#L2983-L2991) and [Task 04 evidence](../../dsh-learn-roadmap/issues/04-material-processing-design.md#L162-L165).

**Expected changes:** New `packages/learn/src/host/materials/model/{read-material-text,read-subtitle-cues}.ts`, new `tests/host/materials/{read-material-text,read-subtitle-cues}.test.ts`. Plan: about 11 KB, 4 code inputs, 240–290 changed lines / 4 files. No dependency or lock edit.

## Acceptance criteria

- [ ] Honor BOM, strict UTF-8 and the contracted Windows-1251 fallback; empty or undecodable input is not reported as successfully read. An unknown encoding yields `format-unsupported` and the UTF-8 remedy.
- [ ] SRT/WebVTT omit timing syntax and service blocks from prose, remove repeated rolling-caption lines as specified, and preserve the true start/end time, `recognised: false` and ordered fragments.
- [ ] Supply typed prepared results for both formats under 01's contract; no linking, media analysis or guessing a video's identity here.

**Verification:** Owned synthetic byte/cue fixtures through the existing model seam. The bound-video lifecycle is verified only by 18.
