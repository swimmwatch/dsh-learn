# 03: Seed the opt-in sample set

**What to build:** A later disposable product check can start with two distinct, repeatable personal course instances and can make the existing controlled sample update while the library is open. The ordinary install still has no sample data.

**Blocked by:** None (can start immediately after plan approval; uses the existing Task 60 service).

**Group:** 1

**Status:** resolved

## Inputs

- [Spec D5–D6 and T4](../spec.md#implementation-decisions) (56–58, 83), [Task 05 scope and tests](../../dsh-learn-roadmap/issues/05-course-library.md#scope) (38–40, 154–159), [Task 60 map](../../dsh-learn-roadmap-60/map.md#group-7-outcome) (124–141, 144–148), [task-run disposable rules](../../../docs/agents/task-runs.md#disposable-stand) (55–67), [guide](../../../docs/TEST-STAND.md#offline-verification) (20–33).
- [Opt-in arguments](../../../scripts/stand/sample-course.ts) (17–39), [fixture entry](../../../tests/fixtures/sample-course/index.ts) (16–42), [publication/readback and change](../../../tests/fixtures/sample-course/publication.ts) (65–125), [offline fixture regression](../../../tests/stand/sample-course-startup.test.ts) (39–139, 140–182, 183–end).

**Design:** None. Fixture data is not a visual design or a product empty-state override; 11 uses it to exercise the `LIB-LIST` view.

**Expected changes:** `tests/fixtures/sample-course/{sample.ts,publication.ts}` and the existing fixture entry only if needed, `tests/stand/sample-course-startup.test.ts`; a narrowly relevant [README](../../../README.md#test-stand) update only if the existing fixture description becomes inaccurate. Keep opt-in and update scripts otherwise unchanged. Forecast: about 15 KB docs, 5 code inputs, 190–250 changed lines in about 4–5 files.

**Test seam:** Offline existing sample startup and typed service doubles, retain actual authored publication integration evidence from Task 60. The ordinary product route later uses this fixture once; no stand in planning or separate live trial for this ticket.

## Acceptance criteria

- [ ] An opt-in disposable fixture publishes at least two independently identifiable courses via the existing authored service and verifies exact readback. A repeat activation reuses confirmed state rather than republishing; no raw table access or learner-operation route is introduced.
- [ ] A refusal, unknown/nonmatching readback or disposed lifetime is handled by the existing safety rules. The already supported explicit update changes only its identified sample, preserving other courses and the once-only/refusal behavior.
- [ ] A default start has no sample overlay or fixture activation; the lasting path still rejects the opt-in. Sample data is not in the product package (covered at the archive boundary in 07). No artificial progress or diagnostic writer is introduced to seed demo values.

## Comments

- 2026-12-26 (UTC) — Ticket self-check at the agreed offline seam. Reuse Task 60's composed authored-service and acknowledgement evidence; the later Task 05 product check owns live startup, two chats, panel behavior and the browser run.

| Rule | Code | Test or existing evidence |
| --- | --- | --- |
| D5/T4 and Task 05 scope: seed distinct personal courses through the existing same-process service, with no learner-operation route, raw storage, diagnostic or progress writer | [Sample data](../../../tests/fixtures/sample-course/sample.ts), [fixture injection](../../../tests/fixtures/sample-course/index.ts), `Learn` and `initializeSample` in [publication](../../../tests/fixtures/sample-course/publication.ts) | `startup publishes each text-only course once and verifies both after the targeted change`; native boundary already verified in [Task 60 ticket 25](../../dsh-learn-roadmap-60/issues/25-wire-internal-course-bootstrap.md#comments) |
| Read exact identities, plan/module pointers, prepared revisions and full text; seed only `missing` and reuse matching courses across activations | `initialReadback`, `initializeSample` and `isChanged` in [publication](../../../tests/fixtures/sample-course/publication.ts) | `startup publishes each text-only course once and verifies both after the targeted change`; `the second course must match exact readback both after acknowledgement and on restart` |
| D6 and Task 60: await acknowledgement and exact readback; refuse foreign, damaged or otherwise nonmatching state and never retry a refusal or unknown outcome during activation | `initializeSample` in [publication](../../../tests/fixtures/sample-course/publication.ts) | `a refused second publication stops startup and is not retried`; `an unknown second publication is not retried and a later start reuses exact readback`; startup regression covers damaged and mismatching first-course readback. The service's deciding write and post-acknowledgement ordering remain owned and verified by [Task 60 ticket 22](../../dsh-learn-roadmap-60/issues/22-commit-authored-course-authority.md#comments) |
| Disposal stops startup before an undispatched write and prevents the command listener from opening afterward | `apply` in [fixture entry](../../../tests/fixtures/sample-course/index.ts) and `initializeSample` in [publication](../../../tests/fixtures/sample-course/publication.ts) | `disposing during startup readback cannot publish the missing course`; `the private handoff reaches the fixture service and closes on fixture disposal` covers the existing command listener with both course readbacks |
| The explicit update targets only the first sample, requires its known basis and confirmed readback, and is attempted at most once per activation, including refusal or disposal | Unchanged `createSampleChange` and `isChanged` in [publication](../../../tests/fixtures/sample-course/publication.ts) | `startup publishes each text-only course once and verifies both after the targeted change`; `a publication acknowledgement without exact changed readback does not confirm or retry`; `a change request cannot seed a missing sample or write after disposal` |
| Disposable rules: no opt-in overlay at default start, disabled fixture after install by default, reject lasting and non-start opt-ins | [Stand arguments](../../../scripts/stand/sample-course.ts) and [fixture default](../../../tests/fixtures/sample-course/cordis.patch.yml) are unchanged | `only an opted-in disposable start installs the fixture and sets a launcher overlay before Web arguments`; [Task 60 fixture wiring evidence](../../dsh-learn-roadmap-60/issues/14-seed-disposable-course.md#comments) |
| T4 and offline guide: use typed substitutes; leave sample data out of the product archive and no native retest, live stand, browser or model for this ticket | Changes are confined to [the fixture](../../../tests/fixtures/sample-course/index.ts), its [offline test](../../../tests/stand/sample-course-startup.test.ts) and documentation | Eight focused offline cases; [ticket 07](07-expose-native-library-operations.md) owns the Task 05 archive check; [Task 60 Groups 7–8](../../dsh-learn-roadmap-60/map.md#group-7-outcome) retain native and archive evidence |

- 2026-12-26 — Resolved at `4ba6d64545efd2cc3e14ce620723427c611eaa07`. Focused offline 15/15; full `check` passed with 1,164 Node/Client tests, two skipped and 46 offline stand tests. Kept evidence of the original long temporary-path failure and the stale command-handoff double; the rerun used normal isolated OS temp and the double now serves both course IDs. Both review axes reported no finding for 03. No stand run with fixture data in this group; [Group 1 outcome](../map.md#group-1-outcome) contains integrated checks.
