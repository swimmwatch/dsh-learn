# 09: Recheck or repair only unavailable processing parts

**What to build:** Give a reason when an installed part is unavailable and restore service without reinstalling working parts or offering cloud processing.

**Blocked by:** 02 (staging for a missing asset), 03 (owned restart and inspection), 04 and 05 (normal checks), 07 (admission of a repair).

**Status:** ready-for-agent

**Seam:** Does not require 08's initial-install coordinator; use these same narrower ports.

**Inputs:** [Spec D3](../spec.md#L59-L67) and [D5](../spec.md#L81-L84); [restore contract](../../../docs/contracts/creation-materials.md#L2476-L2488); [damaged Qdrant and disk outcomes](../../../docs/contracts/creation-materials.md#L3465-L3474); [Task rollback and edge cases](../../dsh-learn-roadmap/issues/46-processing-environment.md#L78-L100).

**Screen and states:** No screen or board. `unavailable`/`partially-ready` → `ready`/`partially-ready` by recheck or confirmed repair; stop, failure or reopen leaves prior state and completed repairs intact.

**Expected files:** `packages/learn/src/host/materials/service/restore-processing.ts`, `packages/learn/src/host/materials/service/processing-recheck.ts`, `tests/host/materials/restore-processing.test.ts`, `tests/host/materials/processing-recheck.test.ts`.

| Rules | Owned obligation and seam |
| --- | --- |
| MENV-07/10/14/19/22–23; `restore-processing` | Verify repair/recheck externally visible state and exact owned process/storage effects with fake parts and temporary owned data. Rebuilding the course base is not included. |

## Acceptance criteria

- [ ] Name the unavailable part and reason. A responding owned part can return after authenticated recheck without a repair or new consent. Missing mandatory ISA or insufficient temporary free memory is not an implicit reinstallation.
- [ ] New actual repair needs confirmation and permission. `not-installed` is a precondition failure and all delivered parts ready is `already-applied`.
- [ ] Repair only the missing or unready parts. Check Qdrant data in place first; set aside only a confirmed damaged owned directory, preserving learner materials and not building a course base or calling cloud services.
- [ ] An interruption, error, or stop preserves the prior state and acknowledged repairs. A repeat continues with the remaining part, not a second repair of a completed part.
