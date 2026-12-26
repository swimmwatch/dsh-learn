# 41: Permit compiled Go execution only in its bounded temporary workspace

**Status:** resolved

**Blocked by:** Dot's direct reading and approval of this plan. The owner has answered the permissions question; this publication does not start implementation or a native run.

## Decision and evidence

- [Owner answer, 2026-12-26 07:45 UTC](../../dsh-learn-roadmap/issues/56-closed-container.md#open-go-qualification-evidence), [container contract](../../../docs/contracts/exercises.md#контейнер-одной-проверки), and [spec D5](../spec.md#implementation-decisions): only existing Go `/tmp` may explicitly allow execution. Go `/solution` and `/output` remain `noexec`; other languages, mounts, permissions and limits are unchanged. No work on ordinary D6 belongs here; [39](39-ordinary-deadline-evidence.md) holds its separate answer.
- Exact linux/amd64 image: `exercism/go-test-runner@sha256:48300a2a3e67faff11b204a21eacafc0910fdeb38e76135e287880dc0a4cd565`, selected by `packages/learn/src/host/practice/service/runner/runner-profiles.ts:45–54`. On the recorded Engine 29.1.3 Linux x86_64 environment, `mountinfo` showed `noexec` on all three mounts; a clean-cache Go 1.27.3 compile reached native launch and got `permission denied` in `/tmp` (exit 1, total 9.087 s). This was not the shipped control or qualification. Keep `31f2259f590f9135cfafadef6406cd49a353a7b6` and the exact Python/TypeScript receipts.

## Bounded work and acceptance

1. Change only the existing Go temporary mount in `packages/learn/src/host/practice/service/runner/container-settings.ts:13–14,30–55`. Keep `rw,size=536870912,nr_inodes=20000,mode=1777` and make execution explicit only there. Do not add a new mount, change read-only root, user, capabilities, network, IPC, other protections, time, CPU, memory, PIDs, ownership, or cleanup. Treat the observed `noexec` state for `/solution` and `/output` as a required invariant, not permission to modify either mount. Preserve exact existing Python and TypeScript arguments and limits.
2. Before editing, premeasure production and directly paired offline settings/lifecycle test paths (start at `tests/host/practice/container-run.test.ts`); hard caps 300 changed lines, six paths, 69 production lines/file, 40,000 implementation document bytes and ten full source reads. Assert the exact Go argument delta: only `/tmp` gains explicit `exec`; all other Go arguments and every Python and TypeScript argument and limit match the retained baseline. Run full `pnpm run check` with native opt-ins unset. Do not change the default test route or production runner.
3. Only at the authorized native stage, verify effective flags for the three exact Go mounts and run one fixed finite harmless Go stdlib compile/run using its own fresh cache/build files entirely inside existing `/tmp`. No downloads, host cache, model, arbitrary learner input, alternate loader, extra runtime or isolation. Keep the 20-second whole-phase budget and exact owned cleanup; record actual elapsed time, stdout/stderr/exit, mount metadata and unchanged pre/post inventory. A successful isolated compile/run is not a passed restriction proof, control, or Go readiness.
4. Then, only on the verified candidate and when the existing fixed IPC proof has a supported, bounded equivalent under unchanged checks (or on a separately scoped and approved residual if needed), run the exact native Go-first product check through the existing typed route. Require 13/13 restrictions with the measured Go-only exception, six fixed finite harmless control results, `ready`, successful typed `remove-all`, exact own objects gone and unchanged pre/post baseline. Stop on failure; do not weaken a check, infer IPC success, or count substituted or archival results. Keep earlier Python/TypeScript receipts separate by SHA. Record exact Engine/OS/architecture/pin and actual outcomes; no broader platform or ordinary D6 claim.

This publication contains zero code. No native run, candidate merge, PR or lasting-stand update is authorized at the plan gate.

## Comments

- Resolved at `72d1f101628da16791651cfe495f59c6966c2780`: the reviewed settings diff permits execution only in Go `/tmp`. Effective flags and the hard budget were confirmed by the feasibility run below; the combined Go-first qualification is recorded in [42](42-go-fixed-ipc-compatibility.md).

- Feasibility verified at `72d1f101628da16791651cfe495f59c6966c2780`: one fixed compile/run, exit 0, 9.623 of 20 seconds, effective execution only on Go `/tmp`, exact owned cleanup and unchanged baseline. No IPC proof or Go-first result. [42](42-go-fixed-ipc-compatibility.md) scopes the remaining compatibility step for direct approval; do not repeat the feasibility diagnostic.
