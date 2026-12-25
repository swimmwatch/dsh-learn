# 32: Complete bounded profile qualification and its coverage

**Blocked by:** Dot's direct approval. Start from the exact unmerged [30](30-fixed-profile-controls.md) candidate `86ae2d76eca0ca5de60676204ff70a5336362d38`, preserving [29](29-first-profile-proof.md) and [10](10-profile-readiness.md). [31](31-late-download-failure.md) must not edit the shared IPC test before this slice hands it back.

**Status:** resolved

**Design:** N/A — no screens or snapshots.

## Inputs and scope

- `docs/contracts/exercises.md:2557–2564,2815,2903–2916` and `.scratch/dsh-learn-roadmap-56/spec.md:37–39,48,54–56`. At the candidate, read only the affected cases in `profile-controls.ts:12–15,49–69`, `profile-state.ts:43–69`, and the three fixed language input modules, under `packages/learn/src/host/practice/service/runner/`. Use the retained `30-check-final-2.log` and the candidate's existing coverage artifacts to locate the 18 measured gaps. Read only paired test cases and narrow, version-applicable runtime source needed to validate a finite control. No broad archive reread or investigation.
- Write only `profile-state.ts`, `profile-controls.ts`, `profile-controls-python.ts`, `profile-controls-go.ts`, `profile-controls-typescript.ts` and `tests/integration/practice/runner-install-profile.test.ts`. Hard caps: 300 changed lines, these six files, ten full code reads including aggregate excerpts, 40,000 implementation document bytes and 69 lines per production file. Measure before editing. If an evidenced case or status change cannot fit, report exact path, size and missing capability rather than weakening a check.

## Acceptance criteria

- [ ] Preserve the five fixed controls per language. Add only a source-supported, strictly finite, fixed benign memory control per exact pin, within the already owned disposable container and with unchanged shipped settings. No archived uncapped allocation, configurable stress generator, new runtime or external target. An ordinary language allocation error, unknown exit or absent OOM observation cannot pass. Safe feasibility is a prerequisite; never invent input or assume physical success.
- [ ] Through native IPC with substituted outcomes, verify all six checked controls before publishing `ready` for only the selected profile. Assert named mismatch, cancellation, stale proof, and another profile remaining unchanged. Restore the unchanged 100% branch gate without coverage exclusions; cover only observable behavior, retaining all existing tests. The full check must also pass the offline helper stage.
- [ ] No Docker, live stand or fixture execution during implementation. At the single authorized product check, verify the fixed cases on the exact three pins and ordinary limits: 18 new physical controls, each first-language permutation, actual OS/architecture/Engine. Keep local work unmerged until the combined criteria and tests are satisfied. No new transport, proof layer, readiness shortcut or Group 7 work.

## Comments

- 2026-12-25 UTC — Resolved with `a4fd7be` and the [reviewed Group 6 corrections](../map.md#group-6-verification-and-review). Substituted tests cover six outcomes, profile independence, cancellation and stale proof. No physical OOM claim.
- Historical read-budget deviation: the CPython source fetch spilled 100,251 bytes and marked 50,523 bytes omitted. Compliance with the 40,000-byte implementation input cap cannot be established. Independent bounded verification confirmed the allowed six files and 292 changed lines, 714 main tests, 31 offline helpers and 1019/1019 branches. This verifies the candidate without rewriting or excusing the original deviation.
