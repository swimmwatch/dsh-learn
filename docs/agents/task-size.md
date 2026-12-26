# Task and ticket size, evidence and context

Rules that keep each model's working set small enough to stay correct. [WORKFLOW.md](../../WORKFLOW.md) applies them; [the larger-Task texts](larger-task-texts.md) put them into the skill messages.

## Size

- **Task:** one capability the learner can see, about 3–6 tickets, one pull request, one Session. The [roadmap](../../.scratch/dsh-learn-roadmap/map.md) is split this way.
- **Task description:** complete in its rules, data and contract, and still readable in one pass: 10–20 KB as the aim, at most 32 KB. It states a rule in one line and an operation in one table row, and links the document for the full text. A description that does not fit covers more than one capability: propose a split instead of leaving a contract out. Existing Task numbers stay; a new Task takes the next free number.
- **Ticket:** one behaviour or one screen state group. It names its inputs as sections and files with line ranges, not whole documents; its screen and state IDs; the files it expects to change; at most 5 acceptance criteria.
- **Planned size of a ticket:** about 40 KB of documents and 10 code files as inputs; a change of about 300 lines in 6 files, tests included. A mechanical move without a change of behaviour does not count.
- A ticket cites the rules and operations of its Task that it implements and reads their descriptions in `docs/`, not the whole documents: a contract area is up to 220 KB, one operation is 3–12 KB.
- The numbers serve `/to-tickets`: a ticket planned well above them is split before work starts. During work nobody counts bytes or lines. The implementer finishes the behaviour of its ticket and reports a larger change in one line. Only a second behaviour with criteria of its own becomes a new ticket.
- A ticket describes work built in this Task. Work of another Task, a mechanism that does not apply and a list of evidence are lines in the map, under `Not in this Task`.

## Why these numbers

Measured on homelab-worker on 2026-12-26, in Tasks 54, 56 and 60: a Task Session on `openai-codex/gpt-6.2-sol` reports a context window of 750,305 tokens. The peak of 295 subagents was 90K tokens in the median and 136K at the 90th percentile. Twelve of them stopped at a limit with their work unfinished, one for 179 bytes, and about a third of all shell commands counted bytes or lines. The limits therefore became planning numbers.

Measured on 2026-12-23:

- The stand reported `~11.9K / 204K` for one short request to `dt-gateway/gpt-6.2-sol`. This is a measurement of that stand and provider, not a confirmed window for Task Sessions on `openai-codex`.
- Fixed load on the stand: system prompt about 1.7K, tool definitions about 8K tokens. Sessions of the worker's DSH load more plugins; their load is not measured.
- Text density: 11,302 characters of Russian PRD text (20,385 bytes) took about 2.7K tokens, 12,000 characters of English README text about 3.0K: about 4 characters, or 7.5 bytes of Russian and 4 bytes of English, per token.
- DSH compacts a Session at `floor(min(0.8 × W, W − O − 65,536))` tokens (`dsh-compaction-basic` README, 0.3.0-rc.4), at most about 138K minus the output cap `O`, which is not verified. Compaction drops detail.
- Documents: PRD 125 KB (about 17K tokens), technical design 95 KB (13K), DESIGN.md 41 KB (10K), the component catalogue 136 KB (34K), the state index 4 MB. The largest PRD section (§14) is 9.9 KB, §8.1 5.8 KB; the largest technical design section 4.8 KB. 40 KB of inputs is about eight sections, 5–10K tokens.
- The last merged pull requests changed 288–456 lines in 7–9 files and passed review cleanly.

A ticket within the limits is estimated to need about 50K tokens: 10K fixed load, up to 10K of inputs, about 15K of code read, a 300-line change (about 12 KB, 3K tokens) written and re-read three times, and check summaries. Use the context reported by the selected Session; if it is insufficient, split the ticket.

## Evidence

- A fact in a ticket, spec, report or review comes with its source: file and line, or the command and its output. Without one it is a question, not a fact.
- DSH, Better Sidebar and library APIs are checked in the installed version (`node_modules`, `/opt/dsh-worker/current/app/node_modules`), not recalled.
- A missing design or a contradiction between a design and the PRD is a question for the owner.
- A fresh reviewer checks each implementer's report against the ticket's sources and the diff, not against the report.

## Context of coordinating Sessions

- Long output (test runs, logs, listings) goes to files under `.local/task-runs/<id>/`; reports name the file and quote only the relevant lines.
- Subagents return a summary of at most 15 lines: result, commits, checks with their exit codes, open points.
- State lives in the tracker and Git, not in a Session: every step ends with its commit and tracker entry.
- One Session runs all steps of a Task. Every step reads the whole history again, so long reading, implementation, tests and reviews belong in subagents.
- After a compaction the next prompt names the Task file, the spec and the current ticket, and the Session reads them again before it goes on.
