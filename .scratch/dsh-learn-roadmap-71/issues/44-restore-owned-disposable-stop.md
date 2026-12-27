# 44: Diagnose refusal to stop the freshly started disposable stand

**Status:** needs-triage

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
