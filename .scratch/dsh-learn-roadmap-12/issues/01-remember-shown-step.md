# 01: Remember the step actually shown

**What to build:** When the learner actually sees a current step, Learn records its place for that personal course. A failed transition, historical edition, background refresh or About read cannot move the saved place. If recording fails, the step stays readable. This is the ordinary displayed-step → owner RPC → durable readback path, before adding the Continue action.

**Blocked by:** None within DSL-12 (roadmap Tasks 07 and 11 are resolved).

**Status:** ready-for-agent

## Inputs and states

- [Spec D2/D4](../spec.md#L63-L79), [Task state and edges](../../dsh-learn-roadmap/issues/12-continue-where-left.md#L49-L72) and [saveLastPlace](../../../docs/contracts/reading.md#L1006-L1037); [native scope](../../../docs/ARCHITECTURE.md#L185-L189) and [preservation](../../../docs/contracts/entities/persistence.md#L90-L108). Use the existing [last-place service](../../../packages/learn/src/host/reading/service/last-place.ts#L1-L37), [guarded writer](../../../packages/learn/src/host/reading/storage/last-place-write.ts#L18-L74) and [ready binding](../../../packages/learn/src/host/index.ts#L519-L576).
- **`TEXT-READY`, `TEXT-READY-HIDDEN`, `TEXT-PENDING`, `TEXT-REFUSAL`**: use the exact [READING IDs and original paths](../map.md#existing-state-ids-and-original-paths). The ordinary shown material is the write trigger; the pending/error regions are not. No new UI or `NAV-RESTORE` board. Reuse the existing visible-copy/window acknowledgement path, not one write per mounted copy or per RPC response.

## Expected file writes

- Host: `packages/learn/src/host/reading/service/last-place.ts`, `packages/learn/src/host/reading/index.ts`, `packages/learn/src/host/index.ts`, `packages/learn/src/host/rpc.ts`, `packages/learn/src/host/types.ts` (only save-place contract and binding). Keep `last-place-write.ts`, key layout and shared scope behavior unless the existing owned adapter needs a narrow fix. No generation change.
- Client: `packages/learn/src/client/library/window.ts` (shown edition and coalescing), `packages/learn/src/client/panel.tsx` (visible display acknowledgement), `packages/learn/src/client/host-types.ts` and `packages/learn/src/client/reading/api.ts` (thin call binding only). Existing UI owners remain unchanged.
- Focused witnesses: `tests/host/reading/last-place-service.test.ts`, `tests/client/step-window.test.tsx`, `tests/integration/library/native-rpc.test.ts`. Reuse `tests/integration/storage-last-place.test.ts` for already proven low-level writer cases; no repeat of the storage/vendor matrix. Target ≈270–330 changed lines including tests and registration glue.

## Acceptance criteria

- [ ] A real owner `saveLastPlace` stores the confirmed current step, one `last_places` slot per course with server `openedAt`. A real repeat advances the opening time without changing course version, marks, points or events. The address and slot survive native reopen.
- [ ] Invalid, missing/deleting, unprepared and diagnostic-blocked courses and steps removed from the addressed course use their documented refusals/details. Check admission inside the existing course scope. Known damaged replacement preserves the previous raw record first; newer or unknown state neither overwrites nor publishes success.
- [ ] Showing a current step writes once per actual opening across copies. Failed load, old selection, historic view, About and background read do not write. An accepted visible opening in a second window does not switch the first.
- [ ] During a slow write, later openings coalesce to the last shown target. A known `write-failed` retries once only while that same target remains open; a `record-newer` or unknown acknowledgement does not authorize a retry. The reading surface remains usable on refusal.

| Rule / owner if it fails | Smallest focused evidence |
| --- | --- |
| D2, POS-21/23/24; `host/reading/service/last-place.ts` | Existing service seam with ordered read/write ports: refusal literals, server time, exactly one deciding write, no pre-confirmation result. Reuse existing native preservation cases; add only any new behavior at this admission boundary. |
| D4 / T2–T3; `host/rpc.ts` and ready binding | Extend the ordinary generated RPC path to write and reread the exact slot across the existing native reopen seam. Check no invalidation/metric change; no alternative writer or duplicate native path. |
| D2 / T4; `client/library/window.ts`, display binding | Mounted one/two-copy held-response cases with independent ordered request counts, invalidation/reread, no write on failure/history, and retry versus newer selection. |

## Comments

- Planned only. Start only after the published split is read and G1 is explicitly initiated.
