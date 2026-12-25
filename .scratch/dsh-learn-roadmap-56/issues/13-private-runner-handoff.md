# 13: Prepare a private socket and hand off its credential (01B)

**What to build:** Complete the private start boundary for the existing status listener when the normal Unix path is too long. Give only the intended child a fresh credential, and clean up only the fallback objects owned by this start. This is not DSH admission or server installation.

**Blocked by:** Integration of 01A (`7478a57`), the status listener, address validation and private receiver from [01](01-local-status.md). Does not wait for original 01 to close or for 14.

**Status:** resolved

**Design:** N/A — no screen group, state IDs or snapshots.

## Inputs

- `.scratch/dsh-learn-roadmap-56/spec.md:34–35,44–47,57` — D1–D2, T2 and access criterion; `.scratch/dsh-learn-roadmap/issues/56-closed-container.md:150–152` — installed credential API source references.
- `docs/contracts/exercises.md:2515–2522` — fallback, transport, fresh credential and private child handoff. `docs/INTEGRATIONS.md:31–36` — native owned record and diagnostic boundary.
- At 01A, `packages/learn/src/host/practice/service/runner/socket-address.ts:1–22`, `packages/learn/src/host/practice/service/runner/private-handoff.ts:1–35` and `tests/integration/practice/runner-ipc.test.ts:1–90` — existing address/receiver and fake IPC pattern. Verify the installed public DSH API without opening any real record.

## Expected changes

- `packages/learn/src/host/practice/service/runner/socket-address.ts`, `private-handoff.ts`, `runner-credentials.ts` (same `runner/` directory).
- `tests/integration/practice/runner-private-handoff.test.ts`.
- Budget: 4 files, up to 285 changed lines, at most 8 code files read in full.

## Acceptance criteria

- [ ] An overlong default Unix address falls back to a newly owned private temporary directory with a valid socket path; assert cleanup on stop and failure without touching unrelated paths. Retain the named-pipe contract without claiming Windows runtime acceptance.
- [ ] A fresh 32-byte value per start uses only the project-owned native credential seam and the specified inherited channel, which closes after handoff. No credential in argv, environment, response, container or logs; fail closed on handoff errors.
- [ ] Exercise the sender and existing receiver with a real disposable Node child, a fake credential provider and fake values. No real DSH, user credential access, Docker, extra listener or public route.

## Measured continuation

The passing local slice `be3c147` is 282 changed lines in the four planned files. The reported full check passed with 265 main tests (seven new), 31 offline stand-helper tests and 100% branch coverage. The tests exercise the owned fallback/disposal helper and the inherited channel with a fake provider and disposable child. They do not prove that the real listener uses the helper. [17](17-owned-listener-lifecycle.md) attaches it and checks stop and bind failure on the real native listener after 14. The original criteria above remain unchanged and open until the connection is verified.

## Comments

- 2026-12-25 UTC — Decided by Dot: retain the tested slice; split only its remaining listener wiring and lifecycle tests to 17. Do not expand 13's file or line budget or overwrite 14's listener work.
- 2026-12-25 UTC — Resolved after [17](17-owned-listener-lifecycle.md) used the same owned fallback in the real local listener and verified cleanup on stop and bind failure. The inherited channel was tested with a fake credential and disposable Node child. See [final check and reviews](../map.md#group-1-verification-and-review).
