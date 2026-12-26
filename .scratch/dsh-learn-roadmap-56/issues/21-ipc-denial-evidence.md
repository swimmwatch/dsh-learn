# 21: Collect the two missing IPC denial observations

**What to build:** Supply the missing shared-memory and message-queue evidence to the fixed, bounded resource fixture from 09. Keep the same owned lifecycle, evidence frame and named `disk`/`files` verdicts. No new proof layer, runtime dependency, privilege, arbitrary caller command or host diagnostic.

**Blocked by:** Dot's direct approval of this revision. Start from the exact local [09](09-resource-proof.md) candidate `2e56e2fcf1bd633954482b294f743a4572f7982a`, whose parent is exact [08](08-boundary-proof.md) `5c731452cb5b6097395cc1068284571566240417`. Preserve both and do not merge partial work.

**Status:** resolved

**Design:** N/A — no screens or snapshots.

## Inputs

- `docs/contracts/exercises.md:2856–2865`, `.scratch/dsh-learn-roadmap-56/spec.md:38–40,48,55`, `.scratch/dsh-learn-roadmap/issues/03-execution-server-design.md:250–268` — IPC restriction, exact ownership and later physical proof.
- `.scratch/experiments/exercism/docker-facts.txt:63–78,113–139` and `docs/research/exercism-test-runners.md:12–21,42` — historical mount and queue observations, not proof for current exact pins. At the candidate, `runner-profiles.ts:12–53`, `container-settings.ts:29–55` — pinned profiles, configured settings and actual toolchain assumptions to verify. Here short source names refer to `packages/learn/src/host/practice/service/runner/`.
- At the candidate, `resource-fixture.ts:33–65`, `proof-evidence.ts:20–53` and only the relevant resource-case excerpts in `check-output.ts` and `tests/host/practice/resource-proof.test.ts` — the existing producer and bounded consumer. Keep configured limits and observed evidence distinct.
- [Linux mqueue source](https://github.com/torvalds/linux/blob/master/ipc/mqueue.c), only `mqueue_create`, `prepare_open`, `mqueue_create_attr` and `mqueue_get_inode`; [exclusive creation](https://man7.org/linux/man-pages/man2/open.2.html), [mount identity](https://man7.org/linux/man-pages/man5/proc_pid_mountinfo.5.html), [mqueue](https://man7.org/linux/man-pages/man7/mq_overview.7.html), [POSIX shared memory](https://man7.org/linux/man-pages/man7/shm_overview.7.html). Read only relevant sections. Upstream kernel source supports a candidate, not an exact target-kernel result.

## Expected changes

- `resource-fixture.ts` and `tests/host/practice/resource-proof.test.ts`; only if needed, `ipc-fixture.ts` next to the resource fixture for the built-in collection and `proof-evidence.ts` and `check-output.ts` to carry its verdict in the same bounded frame. No driver change. Forecast 180 changed lines; hard caps 300 lines, five listed files, ten full code reads, 40,000 bytes of actual implementation documents and 69 lines per production file. Measure extra excerpts before reading; stop at the cap with a specific remainder.

## Acceptance criteria

- [ ] Implement a source-backed candidate for one fixed harmless operation per restriction, only in the owned, isolated fixture. Verified local mqueue VFS exclusive creation may exercise the same queue creation/accounting path as `mq_open`; it is not a direct `mq_open` observation. Respect effective `RLIMIT_MSGQUEUE` and require attribution to the intended restriction, not a generic shell failure or ambiguous `EMFILE`. For shared memory distinguish effective `/dev/shm` mount/path evidence from actual operation denial. Use existing shell or pinned-runtime capabilities only; do not assume an unverified tool exists or broaden IPC claims.
- [ ] On unexpected creation, report contrary evidence and clean only the newly and exclusively owned object. No deletion after a collision. Unverified target or namespace, unsupported tool, absent mount, ambiguous error, incomplete record or failure to confirm ownership cannot pass. Substituted tests cover both attributable denials, either missing/contrary observation, ambiguous error, successful exclusive creation with exact cleanup, collision and cleanup failure. `disk`/`files` still need their own capacity evidence.
- [ ] Full `pnpm run check` on the combined local candidate, preserving 08/09/20 regressions and coverage settings, with logged exact SHA and exit. Physical validation of the fixed operations, attribution and tool availability for each exact image and target kernel is reserved for authorized product check. Do not start Docker or a stand now. Do not merge an implementation with no viable positive evidence path.

## Comments

- 2026-12-25 UTC — Resolved with `fa7dfbf` and the reviewed corrections. Substituted tests verify the exact owned IPC namespace gate before operations and before crediting their evidence, including ambiguous errors and collision cleanup. GNU tool availability and both exact-image denial observations remain for authorized product check. See [final check and review](../map.md#group-5-verification-and-review).

- 2026-12-25 UTC — Stopped without an implementation commit; worktree still at `2e56e2fcf1bd633954482b294f743a4572f7982a`. The archive's `EMFILE` does not attribute the queue denial, and no permitted structured-error producer for the exact Go pin was confirmed. A missing shared-memory mount is not operation-denial evidence. The implementer also reported 40,179 bytes of local implementation documents against the 40,000-byte cap (excluding external excerpts). No new check or physical run at that point.
- 2026-12-25 UTC — The narrowed attempt produced `fa7dfbfa27935d01ff00044971a0e12c11b01638` directly over the preserved 09 candidate. Four approved files, +142/−14. Full check passed: 538 main tests, 31 offline helpers, 692/692 branches. GNU tool availability and both exact-target observations still require authorized product validation; the VFS observation is not `mq_open`. Final resolution awaits the combined Group 5 review.
