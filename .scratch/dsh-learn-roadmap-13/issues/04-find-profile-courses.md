# 04: Find courses in the current profile

**What to build:** Let the agent find and finish paging personal course instances, including drafts, without reading another profile, guessing a match or treating a damaged row as absent.

**Blocked by:** 03 — Store course links, overrides and answers (classified profile records).

**Status:** resolved

**Screens, state IDs, snapshots:** None. This is the agent's list, not the panel library; [Task](../../dsh-learn-roadmap/issues/13-agent-course-tools.md) line 13.

## Inputs

- [Spec D3 and T1](../spec.md#d3-course-reads-and-shared-projection), lines 55–59, 92; [Task list and acceptance](../../dsh-learn-roadmap/issues/13-agent-course-tools.md#contract), lines 107–119, 143–145.
- [Agent list contract](../../../docs/contracts/creation-course.md#learn_course_readlist), lines 104–134; [agent course page](../../../docs/contracts/entities/course.md#agentcoursepage), lines 1054–1079; [unreadable records](../../../docs/contracts/entities/persistence.md#что-видно-если-запись-не-читается), lines 89–108; [existing library owner](../../../docs/ARCHITECTURE.md#worked-example-listcourses), lines 105–123.
- Code inputs: `host/library/storage/course-list.ts:54–85,102–171`, `host/library/storage/course-record.ts:24–69`, `host/library/model.ts`, `host/library/service.ts`, and `packages/learn/src/shared/course-search.ts` for compatible literal search reuse. Use 03's classified rows, not their raw values.

## Expected changes and tests

- `host/library/service/list-agent-courses.ts`, `host/library/storage/course-list.ts` and `host/library/index.ts` own the agent selector and existing snapshot boundary. Use Task 05 facts only where semantics match and allow the pending-deletion fact from 10 to suppress an owned damaged course without mapping the rest to absent. No edit to 05's reading projection or Host root.
- `tests/host/library/list-agent-courses.test.ts`: typed facts for sort/search/draft/page and unreadable cases; failures change `list-agent-courses.ts`. Extend `tests/integration/library/course-list-snapshot.test.ts` for one ordinary stored snapshot; classification or panel drift changes `course-list.ts`.
- Estimate: 16–22 KB of documents, 5–7 code inputs; 250–320 lines across about 5 files.

## Acceptance criteria

- [x] Agent `list` includes `draft`/`active` by default, optionally filters one state, excludes pending deletion from items and total, and returns draft metrics `null`. Panel selection, RPC defaults and active-only library scope do not change.
- [x] Trimmed case-insensitive title substring, activity/creation and locale-title ordering, final `courseId` tie-break, offset/limit defaults and end-of-list behavior match the agent contract. A shortened page retains truthful continuation and no absence conclusion while `hasMore` is true.
- [x] Damaged and newer rows, including a mixed fixture, appear outside items/total with safe reasons; report unreadable profile entries separately. Store failure stays an error, not an empty result. Reads never mutate records or publish an event.

## Comments

- 2026-12-27 — Group 2 accepted `b427348b304ad0d0e70fa31774732d08b4a93fd6`, with the shared current-program correction in `c986bde745ab9646f60610798752f18ed4835998`. The same reviewers confirmed that the list and detail now agree on mixed damaged/newer current compositions. Panel list behavior remains separate. See [group checks](../map.md#group-2-outcome).

Plan only; no implementation started.

- 2026-12-26 UTC — Implementer self-check. No screens, routes or new storage mechanisms. The same synchronous, read-only snapshot boundary serves both selectors. The lockfile's DSH Storage Domain `0.3.0-rc.4` declaration (`domain.d.ts:1–9,37–49,101–112`) provides synchronous `get` and snapshot `entries` on the single open domain. Context7 had no matching native SDK entry; the installed declarations and the existing native fixture provide the evidence. No vendor-only checks were added.
- 2026-12-26 UTC — Decisions: agent title matching ignores case and trims edges without the panel's `ё`→`е` expansion. An unreadable profile entry's key is a validated storage slot or a placeholder; a link slot never exposes its reversible conversation address. Recipient wait is a panel-only selection concern; the agent projects authority, counts and metrics without requiring recipient readiness. In lieu of persisted activity or operation owners in this slice, the native snapshot supplies `lastActivityAt: null` and the item supplies `activeOperation: null`.

| Rule | Code | Evidence |
| --- | --- | --- |
| D3/T1, Task list, AGENT-05/06 and worked example: read only the open profile, independent of chat or panel selection; use authoritative plan/composition and omit unrelated content | `bindAgentCourseListSnapshot`, shared `capture`/`readModules`, `projectAgentItem` | `reads profile authority and preserves unreadable rows without loading step texts` extends the existing native snapshot with one ordinary agent read; the other profile, staged revisions and step bodies are not projected |
| D3 and COURSE-57/58: both states by default; exact optional state; drafts have null metrics and no panel change | `listAgentCourses`, `projectAgentItem`, existing `bindCourseListSnapshot` output | `finds a profile draft by title without borrowing the panel page defaults`; `uses DSH language collation before the course ID tie-break and filters by exact state`; existing `list-courses` and `diagnostic-projection` cases |
| D3, AGENT-07 and COURSE-08: case-insensitive trimmed substring, preserve all matches; study first, then creation; DSH title collation, final `courseId` tie | `listAgentCourses`, `courseOrder`, `activityRank` | `matches case without switching Cyrillic letters in a course title`; `pages through study activity first, then newest creation, without clamping the offset`; `uses DSH language collation before the course ID tie-break and filters by exact state`. Clarifying in chat belongs to 12, not the selector |
| List input contract: forms enforce the 200-character search, integer offset ≥0 and limit 1–100; list defaults are offset 0 and limit 20 | Existing `courseRequests.read` before `listAgentCourses` | Existing request matrix in `course-tool-requests.test.ts`; draft lookup and paging cases in `list-agent-courses.test.ts` |
| AgentCoursePage and repeat contract: filtered total and requested offset; past end is empty; shortening must not lose the next offset or imply absence | `listAgentCourses`; existing `CourseToolAnswers.list` | `pages through study activity first, then newest creation, without clamping the offset`; existing `shortens a list without losing an item or claiming the search is complete` |
| Persistence 89–108, D3 and D6: keep damaged/newer distinct and outside selection; separate unknown ownership; hide genuinely pending deletion, never infer authority from a confirmation | `capture`, `addUnreadableProfileRecord`, `safeProfileKey`, `pendingDeletionCourseIds`, `listAgentCourses` | `captures only classified course and profile metadata with a substitute domain`; `keeps damaged, newer and unowned rows distinct while excluding confirmed deletion`; native snapshot regression covers unreadable plan and composition authority |
| Persistence and AGENT-10: storage failures are not absence; no writes, confirmations, events or panel behavior change | `bindSnapshot`, read-only store interface and ports, `listAgentCourses` | `reports an unavailable snapshot instead of an empty or partial library`; `passes through a profile store failure without inventing an empty result`; the substituted metadata store has no write or event surface |

- 2026-12-26 UTC — Focused rerun passed 110 tests. The red/green receipts and the final integrated gate are in this ticket worktree under `.local/task-runs/dsh-learn-roadmap-13/04/`. 10 supplies acknowledged pending IDs synchronously; 13 binds the capture to the ready profile, passes the accepted list form and DSH language to the selector and sends `page` through the existing framer. No Host, Gateway, panel, group 1 or 05 reading projection changes.
- 2026-12-26 UTC — First integrated `check` stopped at ESLint: the metadata sink used a shorthand callback returning a void expression. A block body keeps the callback effect-only. Receipts for the failure and rerun are retained separately.

### Group 2 review correction

| Rule | Code | Test |
| --- | --- | --- |
| D3/T1, Task testing and Persistence 89–108: newer addressed program authority takes precedence over damage, stays outside items, and is not reported absent. Preserve the existing list selectors and paging. | `readCurrentCourseProgram` in Library, consumed by `course-list.ts` and the addressed snapshot via the Library public module. | `list and detail prioritize a newer current composition over damage` shares one fixture between both readers, with a damaged plan or an earlier damaged composition. Existing native list and projection tests remain in the focused check. |
