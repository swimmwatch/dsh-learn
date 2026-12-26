# 03: Seed the opt-in sample set

**What to build:** A later disposable product check can start with two distinct, repeatable personal course instances and can make the existing controlled sample update while the library is open. The ordinary install still has no sample data.

**Blocked by:** None (can start immediately after plan approval; uses the existing Task 60 service).

**Group:** 1

**Status:** ready-for-agent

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
