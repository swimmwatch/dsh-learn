# 14: Recover deciding changes in the locked profile opening

**What to build:** Compose the profile's actual processing service and resume or roll back only the effects authorized by its confirmed deciding state, through the existing native reopen flow rather than a second store or recovery worker.

**Blocked by:** 08 (stop/resume), 09 (restore), 10 (update rollback/switch), 11 (removal), 12 (typed operations boundary), 13 (native persisted shape and fresh-generation gate).

**Status:** superseded

**Inputs:** [Spec D5/D6](https://github.com/swimmwatch/dsh-learn/blob/fbd8560bcce3d3606d624384a4e02f2f92060267/.scratch/dsh-learn-roadmap-46/spec.md#L76-L92); [write order and restart](../../../docs/contracts/entities/persistence.md#L198-L208), [startup](../../../docs/contracts/entities/persistence.md#L279-L288); [native write scopes](../../../docs/ARCHITECTURE.md#L178-L182); [existing startup flow](../../../packages/learn/src/host/storage/startup-recovery.ts#L16-L28), [recovery admission](../../../packages/learn/src/host/storage/startup-recovery.ts#L46-L87) and [Host assembly](../../../packages/learn/src/host/index.ts#L407-L461).

**Screen and states:** No screen or board. Reopen reconciles `installing` → `stopped`, failed/unfinished `updating` → prior version, repair → prior state with completed checks, and retains `removing` for completion/retry. Unknown outcome or generation grants no cleanup.

**Expected files:** `packages/learn/src/host/index.ts`, `packages/learn/src/host/storage/startup-recovery.ts` (only if the existing recovery ports need a bounded common join), `packages/learn/src/host/materials/index.ts`, `packages/learn/src/host/materials/service/processing-environment.ts`, `packages/learn/src/host/materials/storage/processing-recovery.ts`, `tests/integration/processing-profile-reopen.test.ts`. Sole owner of the Host entry and ready-service assembly; 15 consumes its facade without editing this set.

| Rules | Owned obligation and seam |
| --- | --- |
| MENV-01/07/10–12; COURSE-103; ordered native recovery and stop | Temporary native profile with an actual reopen and controlled adapter effects; inspect state and ownership before/after deciding writes. |

## Acceptance criteria

- [ ] Compose the exact pin planner, owned runtime adapters, profile read/change services and recovery only in the locked native profile flow, reusing current ownership, write scopes and readiness. No separate database connection, unguarded background cleanup or course-level write for the profile record.
- [ ] Reopen consults the deciding record before any effect: a confirmation alone cannot dispatch work. A lost acknowledgement neither implies rollback nor permits blind retry or cleanup; a confirmed decision is not applied twice.
- [ ] Exercise reopen for each interrupted change, preserving checked parts and partials, old data before switch, and confirmed `removing` continuation. Refuse all ambiguous/foreign/unknown-generation destructive work, and do not stop or change other profile data.
- [ ] Native temporary store evidence proves unchanged earlier-generation/DSL-48 invariants without real Worker installation, a vendor run, or adding a second runtime gate. Expose only the ready facade needed by 15.
