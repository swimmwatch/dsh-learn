# 01: Verify the DSH 0.3.0-rc.4 interfaces the plugin builds on

**Stage:** Stage 0: design decisions

**What to build:** The technical design states, with the installed source of each, how DSH 0.3.0-rc.4 and Better Sidebar 0.36.0 let the plugin register its panel, expose agent tools and skills, reach the current chat, and keep Host and browser halves apart.

**Blocked by:** None (can start immediately).

**Status:** needs-triage

**Route:** document Task ([WORKFLOW.md](../../../WORKFLOW.md#route-larger-task)).

**Sources:** [PRD](../../dsh-learn/prd.md) §13 (lines 469–482); [technical design](../../dsh-learn/technical-design.md) §1 (lines 8–19), §2 (lines 20–42), §4 (lines 86–113), §4.1 (lines 114–130), §4.2 (lines 131–141), §4.3 (lines 142–168), §11 (lines 379–387); `README.md` "Verified host interfaces"; `src/client/host-types.ts`; installed packages under `/opt/dsh-worker/current/app/node_modules/@deepseek-ai/`

**Designs:** none: this Task has no panel screen.

**Owns:** PRD —; TD §1, §2, §4, §4.1, §4.2

**Shares:** PRD §13; TD §4.3, §11

**Depends on:** —

**Out of scope:** Code changes; the execution server (Task 03); content storage (Task 02).

**Tickets:** about 3.

- [ ] Every interface statement in TD §2 and §4–§4.2 names the installed file and line it was checked against, or is marked unverified.
- [ ] TD §11 bullet 2 (SDK version, REST/HTTP and RPC contracts, transport) has a decision or a named later Task that needs it.
- [ ] The panel, agent tool and chat-draft interfaces Tasks 05, 13 and 41 need are named with their source.
