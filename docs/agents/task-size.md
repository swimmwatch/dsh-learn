# Task and ticket size, evidence and context

Rules that keep each model's working set small enough to stay correct. [WORKFLOW.md](../../WORKFLOW.md) applies them; [the larger-Task texts](larger-task-texts.md) put them into the skill messages.

## Size

- **Task:** one capability the learner can see, about 3–6 tickets, one pull request, its own Sessions. The [roadmap](../../.scratch/dsh-learn-roadmap/map.md) is split this way.
- **Task description:** complete in its rules, data and contract, and still readable in one pass: 10–20 KB as the aim, at most 32 KB. It states a rule in one line and an operation in one table row, and links the document for the full text. A description that does not fit covers more than one capability: propose a split instead of leaving a contract out. Existing Task numbers stay; a new Task takes the next free number.
- **Ticket:** one behaviour or one screen state group. It names its inputs as sections and files with line ranges, not whole documents; its screen and state IDs; the files it expects to change; at most 5 acceptance criteria.
- **Limits per ticket:** inputs at most 40 KB of documents and 10 code files read in full; a change of at most 300 lines in at most 6 files, tests included; a mechanical move without a change of behaviour is exempt.
- A ticket cites the rules and operations of its Task that it implements and reads their descriptions in `docs/`, not the whole documents: a contract area is up to 220 KB, one operation is 3–12 KB.
- A ticket over a limit is split before work starts. When work shows it is larger, the implementer stops, commits what passes, and reports; the Session splits the rest into new tickets before going on.

## Why these numbers

Measured on homelab-worker on 2026-12-23:

- The stand reported `~11.9K / 204K` for one short request to `dt-gateway/gpt-6.2-sol`. This is a measurement of that stand and provider, not a confirmed window for Task Sessions on `openai-codex`.
- Fixed load on the stand: system prompt about 1.7K, tool definitions about 8K tokens. Sessions of the worker's DSH load more plugins; their load is not measured.
- Text density: 11,302 characters of Russian PRD text (20,385 bytes) took about 2.7K tokens, 12,000 characters of English README text about 3.0K: about 4 characters, or 7.5 bytes of Russian and 4 bytes of English, per token.
- DSH compacts a Session at `floor(min(0.8 × W, W − O − 65,536))` tokens (`dsh-compaction-basic` README, 0.3.0-rc.4), at most about 138K minus the output cap `O`, which is not verified. Compaction drops detail.
- Documents: PRD 125 KB (about 17K tokens), technical design 95 KB (13K), DESIGN.md 41 KB (10K), the component catalogue 136 KB (34K), the state index 4 MB. The largest PRD section (§14) is 9.9 KB, §8.1 5.8 KB; the largest technical design section 4.8 KB. 40 KB of inputs is about eight sections, 5–10K tokens.
- The last merged pull requests changed 288–456 lines in 7–9 files and passed review cleanly.

A ticket within the limits is estimated to need about 50K tokens: 10K fixed load, up to 10K of inputs, about 15K of code read, a 300-line change (about 12 KB, 3K tokens) written and re-read three times, and check summaries. Keep the existing size limits. Use the context reported by the selected Session; if it is insufficient, split the ticket instead of relying on the stand measurement.

## Evidence

- A fact in a ticket, spec, report or review comes with its source: file and line, or the command and its output. Without one it is a question, not a fact.
- DSH, Better Sidebar and library APIs are checked in the installed version (`node_modules`, `/opt/dsh-worker/current/app/node_modules`), not recalled.
- A missing design or a contradiction between a design and the PRD is a question for the owner.
- A fresh reviewer checks each implementer's report against the ticket's sources and the diff, not against the report.

## Context of coordinating Sessions

- Long output (test runs, logs, listings) goes to files under `.local/task-runs/<id>/`; reports name the file and quote only the relevant lines.
- Subagents return a summary of at most 15 lines: result, commits, checks with their exit codes, open points.
- State lives in the tracker and Git, not in a Session: every step ends with its commit and tracker entry.
- `/implement-spec` runs one ticket group per Session ([WORKFLOW.md](../../WORKFLOW.md#route-larger-task), step 5). Dot also starts the next step in a new Session when `get_session_status` reports high context pressure or the Session was compacted. The skill `conduct-task-run` 0.4.0 runs each step in the Session and with the model the route names, and continues a Task run from the tracker in a new conversation; it has no rule of its own for a full Session.
