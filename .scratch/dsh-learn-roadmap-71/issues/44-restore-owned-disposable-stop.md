# 44: Diagnose refusal to stop the freshly started disposable stand

**Status:** needs-info

**Blocked by:** [11](11-prove-disposable-stop-ownership.md), [20](20-sanitize-stand-operator-errors.md), [39](39-name-stand-test-collaborators.md)

**Product-check finding:** the normal `pnpm run stand stop` refused the Task's already running, freshly started model/sample stand on port 43180. Source `ef37c15b911a47d90d19bb9f17c6bd8657564969`, product archive SHA-256 `01292cd605f0a8f791936b655be01020a4ece86b875b8611576a92b600312e2e`. Start, native HTTP 401 and the ordinary Playwright panel check succeeded. The later stop exited 1 with `stand process ownership could not be verified; refusing to stop`. A read-only probe still returned 401. The recorded launch, expected launcher arguments, group leadership and private endpoint matched the observed own stand; the failed predicate and whether its stop request was reached have not been established.

## Proposed ownership

- `scripts/stand.ts` owns stop admission, process inventory, request acknowledgement and cleanup conditions. `scripts/stand/serve.ts` owns the launcher lifetime and stop acknowledgement, if evidence points there.
- Use only the corresponding owned inert tests in `tests/stand/stop-ownership.test.ts` or `tests/stand/serve.test.ts` after the cause and exact write set are agreed. Do not change the plugin or the owner/acceptance/lasting stand.

## Acceptance criteria

- [ ] Diagnose the precise failing own boundary with bounded sanitized evidence. Keep the first failure and do not replay the same live command to guess at its cause.
- [ ] Prove the cause and ordinary success at the narrowest inert first-party seam. Keep refusal for stale, unproved, reused or unclear ownership, no numeric fallback, no effects without proof and no cleanup before confirmed completion. Do not bypass the guard or use a direct signal as a cleanup substitute.
- [ ] After review and Dot's approval, verify ordinary shutdown on the exact owned disposable stand through the supported route; reset with `--discard-credentials` only after a verified stop and confirm only key-file absence. Resume the remaining product script separately with an approved synthetic fixture. No PR before product evidence is read.

## Comments

- 2026-12-27 — Initial product-check attempt blocked; no fix, retry, direct signal, state deletion or reset after refusal. The stand and its disposable key file remained present at the last observation; the key value was not read. See the [product-check record](../checklist.md#initial-product-check-attempt).
- 2026-12-27 — Bounded read-only diagnosis at `54ad413a75d02d0094bb758aba5b258ae59f2f84`: the retained command reported the refusal about 0.65 seconds after capture began. Current canonical path/ownership metadata, exact record, launch arguments and both own launcher environment markers match. The unique listener is a direct child in the same detached group/session; the two visible own process entries had no unreadable or out-of-group descendants. The app still answered 401 after the initial refusal. These checks do not establish which historical predicate failed or whether the client attempted the private request; they are not a replay of the stop. No demonstrated code defect or environment-permission cause, no exact correction write set, and no implementation or reviewer round was justified.
- 2026-12-27 — Waiting for a phase-specific sanitized receipt or approval of a bounded read-only diagnostic that separates process inventory, pre-delivery identity and request-attempt status without connecting to the launcher. Ordinary live stop/reset still require separate approval. Prepared a temporary eight-course fixture plan and three typed data entries only; the existing fixture has no external opt-in input for these extra publications, and the historical model tests remain fixed to another port. No stand data was changed or tested.
- 2026-12-27 — Dot authorized a single phase observation with no effects. On source `5621205fae1311e0988a762e3ce8a1f068ad72c0`, the original admission and launcher-session inventory passed. The same disposable-home scan refused on `environ` read `EACCES` (`scripts/stand.ts:800–843`, before `:865–866`), before final identity recheck or the launcher request boundary. No launcher connection, request, signal or cleanup occurred. The sanitized observation is in `.local/task-runs/dsh-learn-roadmap-71/ticket-44/observe-final.stdout`; no foreign process identity, environment value or key was recorded. This demonstrates a current read-permission blocker and correct fail-closed behavior, not the exact historical failure or a code defect. No code change, reviewer round or live stop/reset. Next: Dot coordinates a supported execution context that can supply conclusive ownership inventory; only after proof and separate approval run one ordinary instrumented stop. Do not retry under the same known blocked conditions.
