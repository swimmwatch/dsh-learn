# 04: Read the diagnostic through the existing native tool

**What to build:** In an eligible chat, `learn_course_read:diagnostic` returns the addressed course's history and exact saved questions. A long result continues through `learn_course_read:more` in the same chat, with no second tool or cursor store.

**Blocked by:** 01 (diagnostic history and view).

**Status:** resolved

**Screens and states:** No screen, component, board or asset. No record, `in-progress`, `finished` and the existing classified refusals; an oversized result uses ordinary continuation.

**Plan:** ~12 KB of documents; 8 existing code/test inputs; ~180–250 changed lines in 6 files.

## Inputs

- [Spec D6/D8](../spec.md#L59-L67), [read contract](../../../docs/contracts/creation-course.md#L852-L876), [ordinary continuation and framing](../../../docs/contracts/tools.md#L121-L156).
- [Read branches and request boundaries](../../../packages/learn/src/host/library/tools/course-requests.ts#L49-L63), [branch/field assembly](../../../packages/learn/src/host/library/tools/course-requests.ts#L110-L155), [native read registration](../../../packages/learn/src/host/library/tools/register-course-tools.ts#L234-L277), [read operations and caller scope](../../../packages/learn/src/host/library/tools/course-tool-operations.ts#L84-L123), [answer framing and existing continuation](../../../packages/learn/src/host/library/tools/course-tool-answer.ts#L292-L297) and [canonical path](../../../packages/learn/src/host/library/tools/course-tool-answer.ts#L343-L354), [Host read composition](../../../packages/learn/src/host/index.ts#L421-L455), [native call fixture](../../../tests/integration/course-agent-host.test.ts#L77-L94).

## Expected changes

- Add only the diagnostic **read** slots to [course requests](../../../packages/learn/src/host/library/tools/course-requests.ts#L49-L63), [registration](../../../packages/learn/src/host/library/tools/register-course-tools.ts#L250-L277), [operation binding](../../../packages/learn/src/host/library/tools/course-tool-operations.ts#L106-L123) and [Host composition](../../../packages/learn/src/host/index.ts#L421-L455). Use admitted course scope, not access inferred from tool visibility; leave the material/provider variants and write siblings alone. The read provider already built in 01 supplies the data.
- [Course answer adapter](../../../packages/learn/src/host/library/tools/course-tool-answer.ts#L292-L297): reuse the canonical diagnostic framing/ordinary cursor owner for the read and reserve its same usable boundary for 07. [Existing native Host integration test](../../../tests/integration/course-agent-host.test.ts#L77-L94): add scoped read and continuation cases; no repeat of 01's history math.

## Acceptance Criteria

- [ ] One ordinary `ctx.tools.execute` with `view: 'diagnostic'` reaches the ready course read, returns `DiagnosticHistory` and the exact operation framing, and does not change course data. `list`, `course` and unrelated native tools retain their behavior.
- [ ] Invalid requests and unavailable or unauthorized courses use the existing typed boundary; no material release fallback, broader lookups, panel state or alternate tool.
- [ ] A long diagnostic answer continues from the same snapshot with existing `more`; reject reuse of the cursor outside its allowed chat. The continued part contains saved text as data only, not a new read of a changed record or another write.

## Focused check

The request, registration and answer wiring own failures. Use `pnpm exec vitest run --project node tests/integration/course-agent-host.test.ts` narrowed to the new diagnostic read cases. Assert independent wire text, payload and invalid continuation; keep one real native path and use the smallest seam for other cases. 07 reuses this owner and does not repeat the continuation test.

## Comments

- 2026-12-29 — Group 2 review fixed point `e4f2b7441b139263bfb9619ae12521958b1bdb3b`, reviewed candidate `6c99add67299d73d531851879908b2f492e1fc19`. On its limited recheck at `8aed10b95b1ef1c2551c7062cc43788eb0bc9811`, Spec closed the major diagnostic-continuation admission finding. Standards confirmed the exact focused commands and retained calculation inputs. The change to Host composition after activation is in the diagnostic continuation callback; no mounting configuration, material branches, imports or dependency changes. Publish this resolution only after the integrated aggregate; exact result in `.local/task-runs/dsh-learn-roadmap-15/group-2-check.*`.

- 2026-12-29 — Implemented on `ticket-dsh-learn-roadmap-15-04`; code `d9be4e38fb43e2f426791f454cc6e1cd02fabfd4`, base `e4f2b7441b139263bfb9619ae12521958b1bdb3b`. The diagnostic slot does not change any shared material branch, import, provider check, or store/write owner.

| Rule | Owner on failure | Smallest observable evidence |
| --- | --- | --- |
| D6 and read contract: discover `diagnostic`; accept only the canonical addressed course ID; reject a missing or malformed ID and fields intended for another view without dispatch | [Read request variants](../../../packages/learn/src/host/library/tools/course-requests.ts#L63) | [Request boundary](../../../tests/host/library/course-tool-requests.test.ts#L58): three typed refusal cases and `advertises only the closed course read and write branches` verify the model schema, its exact discriminator and required fields. |
| D6/D8: a live same-profile chat reads the addressed course in a ready opening; no access inferred from tool visibility, broader lookup or material fallback | [Ready operation](../../../packages/learn/src/host/library/tools/course-tool-operations.ts#L126), [Host composition](../../../packages/learn/src/host/index.ts#L443) | [Native diagnostic read](../../../tests/integration/course-agent-host.test.ts#L815): the same missing course address gets `course-not-found` from an admitted chat and `entity-not-found` for `conversation` before course lookup from an unlisted live Agent. |
| D6/D8: no records return empty history; saved questions and answers are verbatim in `DiagnosticHistory`, with no changed course number or record | [Native registration](../../../packages/learn/src/host/library/tools/register-course-tools.ts#L275), [Ticket 01 history owner](../../../packages/learn/src/host/library/service/read-diagnostic-history.ts#L126) | [Native diagnostic read](../../../tests/integration/course-agent-host.test.ts#L815): exact DTO and emitted text; unchanged record and change number. Ticket 01 retains the separate ordered-history, cap and prior-course exclusion tests. |
| Tools framing/continuation: at most 40,000 characters, explicit data and truncation markers, `more` only for the originating chat and same immutable snapshot | [Diagnostic framing](../../../packages/learn/src/host/library/tools/course-tool-answer.ts#L256), [Ordinary replay](../../../packages/learn/src/host/library/tools/course-tool-answer.ts#L296) | [Native continuation](../../../tests/integration/course-agent-host.test.ts#L765): replaces the stored questions between calls, rejects the other admitted chat with typed `answer-page` refusal, and reassembles the original questions verbatim from bounded data frames. [Ordinary cursor tests](../../../tests/host/library/course-tool-answer.test.ts#L302) retain expiry, unknown cursor and disposal checks. |
| D8: `list`, `course` and unrelated native tools retain their behavior; no new API, cursor store, write, screen, consent, search or scoring | [Native registration](../../../packages/learn/src/host/library/tools/register-course-tools.ts#L253), [Host slot](../../../packages/learn/src/host/index.ts#L679) | Existing [native Host scenarios](../../../tests/integration/course-agent-host.test.ts), request, answer, Agent-wiring, visibility and practice-choice tests; source diff confirms no new owner. |

- 2026-12-29 — Focused receipts: ignored `.local/task-runs/dsh-learn-roadmap-15/ticket-04/` contains separate stdout, stderr and exit files. `native-red-boundary`: pre-change native diagnostic request rejected `request.view` (`1`); `native-focus`: native and request cases (`4` passed, `0`). `final-typecheck`, `final-lint`, `final-format`: Host `tsc`, ESLint and Prettier on the changed files (`0`). The coverage run `v8-final` covers the five changed source files with the six Host/request/answer/visibility/practice test suites (`211` passed, built-only list test deliberately excluded). Its whole-file thresholds returned `1` on unchanged uncovered paths (86.77% branches, 87.27% statements); no thresholds changed. `changed-only` uses the preserved V8 JSON and the base diff: 2/2 changed branches, 16/16 changed statements and 5/5 changed functions (`0`). Aggregate, stand and paid checks were not run in the ticket. Earlier fixture failures and the stale closed-schema test expectation are retained separately; the focused rerun includes their corrections.

- 2026-12-29 — Exact commands for the original `native-focus`, `v8-final`, and `changed-only` receipts above. Historical evidence was recorded, not rerun or reused as the correction gate.

```bash
pnpm exec vitest run --project node tests/integration/course-agent-host.test.ts tests/host/library/course-tool-requests.test.ts -t diagnostic
d=.local/task-runs/dsh-learn-roadmap-15/ticket-04
p=$d/v8-final
pnpm exec vitest run --project node --coverage \
  --coverage.include 'packages/learn/src/host/index.ts' \
  --coverage.include 'packages/learn/src/host/library/tools/{course-requests,course-tool-answer,course-tool-operations,register-course-tools}.ts' \
  --coverage.reporter json --coverage.reporter text --coverage.reportsDirectory "$p" \
  tests/host/library/{course-agent-wiring,course-tool-requests,course-tool-answer,course-tool-visibility}.test.ts \
  tests/integration/{course-agent-host,course-practice-choice}.test.ts -t '^(?!native composed built).*'
node "$d/changed-branches.mjs" e4f2b7441b139263bfb9619ae12521958b1bdb3b "$d/v8-final/coverage-final.json"
```

- 2026-12-29 — Group 2 review correction. The existing ordinary cursor store retains diagnostic provenance, not admission. A diagnostic `more` uses the same live/in-profile check as the first diagnostic read, and only then releases the still-valid cached part. There is no course reread, material authorization, or change to other ordinary or material continuations.

| Review rule | Owner on failure | Smallest observable witness |
| --- | --- | --- |
| D6 / D8 / [live Agent convention](../../../docs/contracts/conventions.md#L183): same chat ID is not live or in-profile authority. `more` refuses a stale same-ID Agent and a live Agent whose conversation is no longer admitted. | [Shared diagnostic admission](../../../packages/learn/src/host/library/tools/course-tool-operations.ts#L108), [registry dispatch](../../../packages/learn/src/host/library/tools/register-course-tools.ts#L280) and [Host slot](../../../packages/learn/src/host/index.ts#L680) | [Native continuation](../../../tests/integration/course-agent-host.test.ts#L818) swaps the live Agent for the same ID, then removes the original live Agent's profile record. It sees typed refusals before any remainder; restoring admission still returns the exact old snapshot despite changed questions. |
| Ordinary framing: immutable same-chat data, unchanged expiry and no authority on the cursor; other course and material continuations retain their route and framing. | [Provenance](../../../packages/learn/src/host/library/tools/course-answer-cursor.ts#L8) and [ordinary replay](../../../packages/learn/src/host/library/tools/course-tool-answer.ts#L301) | [Answer boundary](../../../tests/host/library/course-tool-answer.test.ts#L341) refuses a diagnostic page without admission and a cursor expiring during admission. The native regression retains the other-chat refusal and independent exact-fragment witness. Existing course visibility, ordinary answer and material continuation tests run without changing the material proof path. |

- 2026-12-29 — `native-red` (`1`) showed the same-ID stale Agent receiving data; `native-green` (`0`) passed the one selected native case, with three unrelated cases filtered out. Both used `pnpm exec vitest run --project node tests/integration/course-agent-host.test.ts -t 'native diagnostic read'`. Checked correction tree, base, retained stdout/stderr/exit, exact final coverage command, 343 passing cases and 100% scoped branch floor, and build/type/lint receipts are in the [shared review correction receipts](03-start-diagnostic-once.md#review-correction-receipts). No previous whole-file failure is claimed as a pass.
