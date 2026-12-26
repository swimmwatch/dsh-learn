# 20: Compose authored publication inside the existing Learn service

**What to build:** Wire [22](22-commit-authored-course-authority.md)'s complete scoped publication into the existing internal Learn service at native Host composition. Thread the verified profile-owned directory proof and store lifetime from the existing acquired lock; inject the same native store, queue, recovery eligibility and guarded adapters. No extra runner, lock, backend, dummy service, public or fixture endpoint, UI or stand.

**Blocked by:** [22](22-commit-authored-course-authority.md)'s verified passing deciding-publication commit, with passing [21](21-acknowledge-authoritative-course.md) and exact [19](19-publish-authoritative-course-content.md)/[09](09-publish-course-content.md) preparation in ancestry; [06](06-order-startup-recovery.md) (`resolved`); and Dot's direct approval of the published split. Admission or preparation alone does not meet the dependency. Do not require tracker resolution before the shared group review. No Group 6 work.

**Status:** resolved

**Kind:** Internal composition completion, D1/D3/D4/T1 (adaptation 22); no new product operation.

**Inputs:** [Spec D1/D3/D4](../spec.md#implementation-decisions), lines 34, 36–37; [feature and composition ownership](../../../docs/ARCHITECTURE.md#folder-map-and-imports), lines 9–24 and [native scopes](../../../docs/ARCHITECTURE.md#native-write-scopes), lines 64–68; [06 acceptance](06-order-startup-recovery.md), the three acceptance items only. Code: [current profile startup](../../../packages/learn/src/host/storage/profile-store-startup.ts), lines 14–44; [current store lifetime](../../../packages/learn/src/host/storage/private-store.ts), lines 12–18, 30–67; [current Learn composition](../../../packages/learn/src/host/index.ts), lines 13–45, 47–62; [existing lock proof](../../../packages/learn/src/host/storage/profile-store-lock.ts), lines 33–69; 22's internal feature entry and native test seam only. Measure before any extra read.

**Design:** N/A — no screen, state ID or snapshot.

**Expected files (forecast):** `H/storage/profile-store-startup.ts` (pass existing proof, up to 20 changed lines), `H/storage/private-store.ts` (lifetime handoff, up to 35), `H/index.ts` (delegate assembly, up to 35), `H/assemble-learn-store.ts` (keep entry-point cap; up to 60), `I/host-service.test.ts` (extend actual composition fixture, up to 108). Five code/test paths, up to 258 changed lines, max 69 physical lines per production file. The three existing composition points already exist; extra files and delta are forecasts, not measured code. Use the hard 40 KB unique substantive document, ten full code reads, 300-line and six-file gates.

- [x] The actual injected internal Learn service uses 22 via native Host composition under the verified directory proof acquired with the same profile lock. It is unavailable before the existing readiness gate and uses the existing per-course queue/eligibility; no reconstruction of ownership from an arbitrary path, no second lock or domain.
- [x] Prove one real call through that composition with temporary native SQLite and read the complete persisted result after reopen; no duplicate 22 publication matrix. Keep the existing reading service and startup recovery order. Refuse or drain scoped queued/active work before closing the domain and releasing the lock; do not change lock retry behavior.
- [x] No Remote registration, product operation, UI, stream, confirmation, sample endpoint or actual stand invocation. Keep new composition purely for the real internal consumer. Full offline checks, then one Group 5 integration/review for 09/19/21/22/20.

## Comments

- 2026-12-26 (UTC) — `be2d961f181fa454feaa91cbe01e5a39c06198b6` landed with 285 changed lines in six files: 1/1 focused, 572 node/client + 31 offline and 709/709 branches, exit 0. On the exact final tip, both built composition cases passed: draining a deciding write before lock release and observing the confirmed event after scope release. The service stays internal. See [Group 5 outcome](../map.md#group-5-outcome).
