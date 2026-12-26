# 36: Discover exact owned check containers for startup recovery

**Blocked by:** Dot's direct approval. Base `44136d0d14d48c3e99e2f9b67098c8cc75132e51`; [12](12-recover-and-remove.md) consumes this observation in the same Group 7 integration. No dependency on [37](37-await-owned-check-inactivity.md).

**Status:** resolved

**Design:** N/A — no screens or snapshots.

## Inputs and scope

- `docs/contracts/exercises.md:3008–3014` and `.scratch/dsh-learn-roadmap-56/spec.md:34,40,47,58`. Under `packages/learn/src/host/practice/service/runner/`, read `docker-engine.ts:9–37`, `docker-check-create.ts:28–65`, `docker-check-cleanup.ts:8–22,41–67`, `owned-objects.ts:26–37,49–56`, and `owned-cleanup.ts:25–44,55–62`. Confirm only the actual ordinary local Docker list/inspect semantics needed, with narrow version-matched documentation before using a new option. Reuse the existing local command seam and canonical labels.
- Write only `packages/learn/src/host/practice/service/runner/docker-check-discovery.ts` and `tests/host/practice/runner-check-discovery.test.ts`. Forecast ≤150 changed lines, two paths and ≤6 full source reads. Hard caps: 300 changed lines, these paths, 69 lines per production file, 40,000 implementation document bytes and ten full source reads. Measure before expanding any input. No composition changes here.

## Acceptance criteria

- [ ] Discover only candidate containers for the installation, using a bounded ordinary local Docker observation and exact full IDs with installation and run marks. Recheck identity through the existing inspection seam; neither a name, a partial ID nor a label-filter match alone authorizes mutation. A malformed, incomplete or ambiguous observation is `unknown`, not an empty inventory.
- [ ] Substituted command tests cover owned and unrelated entries, a valid empty result, and failed or ambiguous observations and changed identity. Discovery is read-only. An empty inventory does not settle a pending create. In 12, recheck exact identity at mutation time using existing cleanup; unresolved observations must not reopen admission.
- [ ] Full check with no real Docker or stand. Preserve the exact passing commit for 12; no extra cleanup authority, image or volume discovery, directory mutation, launcher changes or duplicate recovery mechanism.

## Comments

- Resolved with `d9a1548` and the [reviewed Group 7 integration](../map.md#group-7-verification-and-review). Read-only discovery distinguishes unknown from known empty and does not settle a pending create. Its 163-line diff exceeded the 150-line forecast, not the hard cap.
