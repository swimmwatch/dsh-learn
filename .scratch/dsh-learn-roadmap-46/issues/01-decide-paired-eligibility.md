# 01: Decide whether to offer the pinned search pair

**What to build:** Return both exact eligible routes or a reason to continue with ready text and word search. An install preflight can use this result without mistaking eligibility for readiness.

**Blocked by:** None (can start immediately).

**Status:** superseded

**Inputs:** [Spec D2](https://github.com/swimmwatch/dsh-learn/blob/fbd8560bcce3d3606d624384a4e02f2f92060267/.scratch/dsh-learn-roadmap-46/spec.md#L48-L53); [DSL-90 pins and route decisions](../../../docs/contracts/local-search-installation-plan.md#L3-L110), especially T2–T5; [install preflight](../../../docs/contracts/creation-materials.md#L2337-L2360); [Host build](../../../scripts/build.ts#L17-L49).

**Screen and states:** No screen, board or `DESIGN.md` component. `not-installed`, `installation: null`, `missingRequirements`; an eligible plan is never `ready`.

**Expected files:** `scripts/build.ts`, `scripts/local-search-pins.ts`, `packages/learn/src/host/materials/model/processing-eligibility.ts`, `packages/learn/src/host/materials/service/processing-machine-facts.ts`, `tests/tooling/local-search-pins.test.ts`, `tests/host/materials/processing-eligibility.test.ts`. Read only the pinned release metadata/source necessary to establish exact owned requirements. Generated build input is not a second authored manifest.

| Rules | Owned obligation and seam |
| --- | --- |
| MENV-05/18/22–24; MAT-46/148/151; `install-processing` preflight | Compare known OS/ABI/ISA, total memory and disk facts to exact requirements; distinguish unknown required facts from unknown display values. Use the planner and controlled machine facts. |

## Acceptance criteria

- [ ] The build's pin input comes from DSL-90's canonical artifacts, preserving exact versions, addresses and hashes/digests; an installed package does not need the checkout or a second maintained pin list.
- [ ] The planner distinguishes no artifact, unsupported route, unmet requirement and unknown required fact. Without a complete eligible pair it provides both parts' reasons with no offer; no unrelated fallback.
- [ ] Native precedence ignores Docker. A container or mixed plan requires a documented approved exact pair, compatible engine/target and all requirements; controlled fixtures cover the hypothetical path, but current production pins do not approve it.
- [ ] Controlled facts cover memory at and below the recorded nominal-16-GB allowance, free disk, incomplete facts, and required instruction failures (including AVX/AVX2/FMA/F16C cases). No archive name, historical speed result or current free RAM substitutes for the required fact.
- [ ] Tests check independent T2–T5 outcomes including Windows ARM64 and Intel macOS; missing evidence is never reported as support or readiness.

## Comments

- 2026-12-28 — Group 1: Standards ST01-PINS and Spec S01 closed on targeted recheck. The pin
  parser preserves unknown descriptive size; S02's transfer follow-through closed in ticket 02.
  The current DSL-90 inventory still does not establish an eligible production pair.

### Group 1 review corrections

| Rule / finding | Code | Controlled regression |
| --- | --- | --- |
| DSL-90 exact pin membership and T2–T4; ST01-PINS/S01 | `checkPair` and `hasRoutePin` verify the exact native pins, weights and part-specific image reference, including known metadata, against the inventory before applying a pair's requirements. The positive T3 inventory supplies a hypothetical exact image; the canonical build supplies none for the model. | `rejects a … association with a non-inventory … pin`; T2/native priority, T3/mixed, T4 and `production preflight has neither proven requirements nor a Docker substitute`. |
| DSL-90 T5 descriptive values; S02 parser and planning | `descriptiveBytes` preserves an explicit `unknown` as null, not zero; missing or malformed known values fail parsing. An exact approval with the same unknown field remains eligible when the requirements are satisfied. | `preserves an explicitly unknown descriptive length without changing the exact pin`; `rejects malformed or missing byte evidence instead of dropping a candidate`; `T5: accepts exact release and resource boundaries without a descriptive download size`. |

Canonical DSL-90 pins, disclosure requirements and production routes remain unchanged; no archive, weight or image was fetched.
