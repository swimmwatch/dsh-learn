# 00: Bring the technical design up to DSH 0.3.0-rc.4 and close its open questions

**What to build:** The [technical design](../../dsh-learn/technical-design.md) describes the plugin on DSH 0.3.0-rc.4 and Better Sidebar 0.36.0 as the skeleton verified them, and leaves no open question that a later larger Task needs answered before its spec.

**Blocked by:** None (can start immediately).

**Status:** needs-triage

**Route:** document Task ([WORKFLOW.md](../../../WORKFLOW.md)).

**Covers:** technical design §1–§11, in particular §3 (installed build, host OS, portability), §4.1–§4.3 (interfaces, Harness contracts, agent capabilities), §8.2 (Markdown and database split, not yet approved) and §11 (open before implementation); PRD §13 (deferred to the technical design). PRD §11 scenarios: none directly.

- [ ] Every statement about DSH, Better Sidebar and their interfaces matches 0.3.0-rc.4 and 0.36.0, with the source of each.
- [ ] Each open question of technical design §11, §8.2 and PRD §13 has a decision with its reason, or is assigned to the later larger Task that needs it, with the reason it can wait.
- [ ] The design names, for each of Tasks 01–06, the parts of the design it implements.
