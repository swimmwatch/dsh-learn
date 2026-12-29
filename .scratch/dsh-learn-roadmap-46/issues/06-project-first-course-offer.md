# 06: Explain the processing choice before course materials

**What to build:** Project a safe profile-wide processors view and author the chat instructions that use it before materials; an ineligible or refused pair does not stop the course.

**Blocked by:** None (can start immediately).

**Status:** superseded

**Seam:** The projection accepts classified profile and eligibility observations using D1/D2; use controlled values independent of 01 and 13. Only 15 joins the instructions into the shipped onboarding after DSL-48.

**Inputs:** [Spec D1](https://github.com/swimmwatch/dsh-learn/blob/fbd8560bcce3d3606d624384a4e02f2f92060267/.scratch/dsh-learn-roadmap-46/spec.md#L42-L46), [scenario mapping](https://github.com/swimmwatch/dsh-learn/blob/fbd8560bcce3d3606d624384a4e02f2f92060267/.scratch/dsh-learn-roadmap-46/spec.md#L108-L121); [creation order](../../../docs/contracts/creation-course.md#L25-L39); [processors contract](../../../docs/contracts/creation-materials.md#L20-L49); [environment and view shapes](../../../docs/contracts/entities/materials.md#L960-L1071), [processor view](../../../docs/contracts/entities/materials.md#L1263-L1319); [onboarding](../../../packages/learn/src/host/authoring/agent/course-onboarding.ts#L5-L52).

**Screen and states:** No screen, board or component. `undecided`, `accepted`, `declined` are independent of `not-installed`, `ready`, `partially-ready`, `unavailable`; `documents`/`speech` are `not-supplied`.

**Expected files:** `packages/learn/src/host/materials/model/processors-view.ts`, `packages/learn/src/host/authoring/agent/processing-offer.ts`, `tests/host/materials/processors-view.test.ts`, `tests/integration/processing-offer-skill.test.ts`. No edit to the current onboarding source during this ticket.

| Rules | Owned obligation and seam |
| --- | --- |
| MENV-02–08/16/19/22; DIAG-36; MAT-27/29/51–53/57/130/131 | Profile view and exact first-course instruction behavior with controlled eligibility and saved choices. |

## Acceptance criteria

- [ ] Read-only projection reports the last check, choice, part state/route/version/progress/speed and reasons, sorted processors and newest-first consents. No record gives `not-installed`; absent selection rows preserve the local default, and neither endpoints nor keys are exposed.
- [ ] Unsupplied document and speech processing is explicit, does not block `ready` for a checked pair, and a later supplied-but-missing part is distinguishable. No course input or cloud management action is added.
- [ ] The instruction puts the processors read before materials in a new course, not first profile setup: offer once eligible and `undecided`, remember `declined`, do not infer refusal on silence/text, and explain an ineligible pair once with ready-text and word-search behavior.
- [ ] Focused projection and instruction assertions use the same style as existing onboarding checks; the live chat check is at 15's existing product gate, not a new stand run here.

## Comments

- 2026-12-28 — Group 1: No finding in either review axis. The instruction is not installed into
  the shipped onboarding in this group; native wiring and live chat evidence remain with 15.

### Ticket self-check

| Rule | Code | Test |
| --- | --- | --- |
| MENV-02, MAT-53, DIAG-36; preparation and D1: independent of executable practice; this is not first profile setup | `processingOfferInstructions` excludes setup and practice; no practice input in `projectProcessorsView` | Instruction control: a new course from materials, not first profile setup or executable practice |
| MENV-03–04, creation order 5–6, D1: profile read after goal and scope, before materials; offer once in that new-course dialogue, only for an eligible undecided first install | `processingOfferInstructions` names the read, its only input, its order, and the offer gate | Instruction controls: a new course from materials, not first profile setup or executable practice; one eligible offer before the first course materials |
| MENV-05 and install disclosure: purpose, route, version, downloads, disk, memory, CPU instructions, residual native access, effects, and known limits before consent; unknown is not zero | `processingOfferInstructions` leaves the pins, consequences and native question with the server | Instruction control: one eligible offer before the first course materials; projection: reports an eligible pair as missing, not ready, in an unconfigured profile |
| MENV-06, MAT-51: exact button without free text; no consent or refusal inferred; remember a decline; separate DSH permission; no repeated offer after decline | `projectEnvironment` projects `choice` separately; `processingOfferInstructions` describes native question, no-answer, refusal and permission | Instruction control: a remembered refusal, no answer, free text or denied permission; projection: preserves refusal without retaining stale planned routes for an ineligible pair |
| MENV-07 and environment entities: a planned or started part is not checked; only both checked search parts enable semantic search | `searchPart` prefers checked installed observations; `localReason` and search blocker expose unavailable search; `processingOfferInstructions` rereads status after start | Projections: reports an eligible pair as missing, not ready, in an unconfigured profile; preserves the last checked pair, without exposing details of the record; reports progress and the failing part without treating one ready part as usable search; instruction control: the difference between a planned, started, checked or broken pair |
| MENV-07 and entities 1021: documents and speech are `not-supplied`; a newly supplied missing part does not erase the other checks but makes the environment `partially-ready` | `supplementalPart`, `environmentState` | Projections: preserves the last checked pair, without exposing details of the record; distinguishes a newly supplied missing part from an unsupplied part |
| MENV-08, MAT-52, MAT-57, scenarios 1 and 11: keep ready text and word search; name what is unread and the limit in search; no waiting to add materials | `processingOfferInstructions` continues the course and separates status from material addition; `localReason` reports removal without claiming search readiness | Instruction controls: a missing or unknown requirement; a remembered refusal, no answer, free text or denied permission; the difference between a planned, started, checked or broken pair; projection: reports removal without offering semantic search from retained checks |
| MENV-16 and scenario 13: existing chat tools only, no panel, new prompt engine, or change stream | `processingOfferInstructions` uses existing read and change names and the server's own question; neither module is registered here | Instruction controls: a new course from materials, not first profile setup or executable practice; one eligible offer before the first course materials |
| MENV-19, processors read 49 and scenario 22: no implicit cloud or transfer; name an installed failure and offer only viable local repair | `processingOfferInstructions` forbids cloud substitution and limits repair to a viable local case | Instruction controls: a missing or unknown requirement; the difference between a planned, started, checked or broken pair |
| MENV-22 and D2: failure or unknown required fact on either part means no paired offer; the same reason is shown on both missing parts, the course proceeds | `missingSearchPart` emits null routes and copies the shared reasons without erasing the other part's installed check; `processingOfferInstructions` explains incompatibility once and makes no repair, cloud or smaller-model offer | Projections: preserves refusal without retaining stale planned routes for an ineligible pair; preserves an unavailable part and clears the stale plan of its missing partner; instruction control: a missing or unknown requirement |
| MAT-27/29/130/131 and processors read 26, 35, 37, 43–47: profile-wide, no course, no writes or confirmation; absent selection preserves defaults, explicit none or unsupported choices remain distinct, active and revoked consents newest first | `projectProcessorsView`, `projectSelection`, `projectConsent` | Projections: reports an eligible pair as missing, not ready, in an unconfigured profile; exposes saved choices and newest consents without changing the catalog or profile |
| Processors read 32–39 and environment/view entities: supported options sorted by kind/ID with not-ready reasons; allowlisted software state, routes, versions, progress, speed, and pending change; no keys, endpoints, or stored-only fields | `compareProcessors`, `checkedPart`, `cloudOption`, `projectEnvironment`; `checkedAt` stays in the record since the view has no such field, and `affectedCourses` stays empty until DSL-47 | Projections: preserves the last checked pair, without exposing details of the record; exposes saved choices and newest consents without changing the catalog or profile; reports progress and the failing part without treating one ready part as usable search |
| Ticket seam and acceptance 4: controlled profile/eligibility facts; published onboarding unchanged until 15; no live gate added | Only the pure projection and standalone `processingOfferInstructions` are added | Focused `processors-view.test.ts` and `processing-offer-skill.test.ts` at the agreed seams; live first-course acceptance remains with 15 |
