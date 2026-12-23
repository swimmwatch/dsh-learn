# DSH Learn screens and their roadmap Tasks

Every design state of the latest revision belongs to exactly one roadmap Task; [roadmap test](../../tests/tooling/roadmap.test.ts) checks it. A Task's `**Designs:**` line names its groups; its tickets name the exact states.

## Where the designs are

- Entry point: [design package](../design-remaining-2084/coding-agent-current/README.md), revision 2295, Light. It orders the reading: PRD and Glossary, [DESIGN.md](../../DESIGN.md) with the [colour delta](../design-remaining-2084/coding-agent-checkpoint-2246/DESIGN.md), the [handoff](../design-remaining-2084/handoff-current-2246.md) and the scenario [handoff 2084](../design-workflow-2026-11-12/final-handoff.md#handoff-2084).
- States: [handoff-state-index.json](../design-preparation-2026-11-17/handoff-state-index.json), 497 product boards on four pages (300, 480, 640, 1440 px); a state's `name` is matched by the rules below, its `rootId` is the board ID. Transitions between states: [handoff-transition-index.json](../design-preparation-2026-11-17/handoff-transition-index.json). Both files are large: read single entries with `jq`, never whole.
- Light snapshots of revision 2295, on homelab-worker only: `/home/harness/workspaces/dsh-learn/.scratch/design-screen-defects/gate-20261220/light-2295/<folder>/<board ID>.png`. Folders C-01…C-16 hold one component sheet each; folders V300-01…15, V480-01…08, V640-01…18 and V1440-01…06 are capture batches that mix screens, so find a state by its board ID. 361 of the 497 states have a snapshot; the others are known only from the index.
- Dark: no full-screen Dark captures exist. 24 region crops of the Penpot Dark copy (revisions 2250 and 2253), which the Dark records cite, are on the laptop only (`.scratch/design-remaining-2084/visual-light/*dark*`, 48 files with their JSON, 1.8 MB). Dark is checked against the `modes/dark` definitions in DESIGN.md and those records; rendering parity is not confirmed ([package](../design-remaining-2084/coding-agent-current/README.md)).

## Screen groups

| Group | Rule over the state name | States | With snapshot | Widths | Snapshot folders | Owner | Description |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `LIB-LIST` | `^01 Normal / (Courses \d+\|S1 — Моё обучение) / \|^01 Normal / Sidebar \d+ / 01 library / ` | 28 | 28 | 300, 480, 640, 1440 | V1440-01 V300-01 V480-01 V640-01 | 05 | Course lists All, In progress, Completed; S1 My learning; sidebar library |
| `LIB-LOAD` | `^Loading / (library\|all\|inProgress\|completed) / ` | 28 | 21 | 300, 480, 640, 1440 | V300-11 V300-12 V480-05 V480-06 V640-14 V640-15 | 05 | Library loading |
| `LIB-ERROR` | `^02 Errors / Error / (library\|all\|inProgress\|completed) / load / \|^Error / (library\|all\|inProgress) / requested page2 / ` | 28 | 25 | 300, 480, 640, 1440 | V1440-04 V300-03 V300-04 V300-11 V480-03 V480-05 V640-03 V640-04 V640-14 | 05 | Library load errors and next-page errors |
| `REQ-STATUS` | `^Overlay / Request status unavailable / ` | 4 | 3 | 268, 440 | V300-13 V480-07 V640-15 | 05 | Request status unavailable overlay |
| `LIB-ABOUT` | `^01 Normal / Course \d+ / About / \|^Loading / about / \|^02 Errors / Error / about / description / ` | 12 | 11 | 300, 480, 640, 1440 | V1440-01 V1440-03 V300-01 V300-03 V300-11 V480-01 V480-03 V480-05 V640-01 V640-03 V640-14 | 06 | Course About page, its loading and description error |
| `NAV-PROGRAM` | `^01 Normal / (Sidebar \d+ / (02 syllabus\|Program 2\.[12])\|S2 — Программа курса) / ` | 10 | 10 | 300, 480, 640, 1440 | V1440-02 V300-02 V300-03 V480-02 V480-03 V640-02 V640-03 | 07 | Program (syllabus), Program 2.1 and 2.2, S2 |
| `NAV-LOAD` | `^Loading / syllabus / ` | 4 | 3 | 300, 480, 640, 1440 | V300-12 V480-06 V640-15 | 07 | Program loading |
| `NAV-ERROR` | `^02 Errors / Error / (syllabus / load\|program2[12] / navigation) / ` | 10 | 10 | 300, 480, 640, 1440 | V1440-05 V300-04 V300-05 V480-04 V640-05 V640-06 | 07 | Program load and navigation errors |
| `TEXT-STEP` | `^01 Normal / (Sidebar \d+ / 03 text\|S3 — Текстовый шаг( — Программа скрыта)?) / \|^Loading / text / \|^02 Errors / Error / text / (load\|navigation-only) / ` | 16 | 14 | 300, 480, 640, 1440 | V1440-02 V1440-05 V1440-06 V300-02 V300-05 V300-12 V480-02 V480-04 V480-06 V640-02 V640-06 V640-15 | 08 | Text step, S3, its loading and load errors |
| `MERMAID` | `^06 Mermaid / ` | 19 | 12 | 300, 640, 1440 | V300-11 V640-12 V640-13 | 09 | Mermaid diagrams |
| `VIDEO-STEP` | `^01 Normal / (Sidebar \d+ / 04 video\|S4 — Видеошаг( — Программа скрыта)?) / \|^Loading / video / \|^02 Errors / Error / video / ` | 15 | 13 | 300, 480, 640, 1440 | V1440-02 V1440-06 V300-02 V300-05 V300-13 V480-02 V480-05 V480-07 V640-02 V640-06 V640-15 | 10 | Video step, S4, its loading and media errors |
| `STUDIED` | `^Saved / material studied / \|^Pending / mark-studied / \|^02 Errors / Error / text / mark-failed / ` | 11 | 7 | 300, 480, 640, 1440 | V300-13 V300-15 V480-07 V480-08 V640-06 V640-16 V640-18 | 11 | Mark as studied: pending, saved, failed |
| `NAV-RESTORE` | `^03 Recovery / Recovery / program2[12] / ` | 6 | 6 | 300, 480, 640 | V300-05 V300-06 V480-05 V640-07 | 12 | Restored navigation after recovery |
| `CHOICE` | `^01 Normal / (Sidebar \d+ / 0[56] (single\|multiple)\|S[56] — [^/]+) / \|^Pending / task-fetch / .*/ (0[56] (single\|multiple)\|S[56] — [^/]+) / \|^02 Errors / Error / (single\|multiple) / \|^03 Recovery / Recovery / (single\|multiple) / \|^Pending / grade-answer / .*/ (single\|multiple) / ` | 38 | 34 | 300, 480, 640, 1440 | V1440-02 V1440-03 V1440-05 V300-02 V300-04 V300-05 V300-14 V300-15 V480-02 V480-04 V480-07 V640-02 V640-05 V640-06 V640-07 V640-15 V640-16 V640-18 | 21 | Single and multiple choice, S5, S6, with pending, errors and recovery |
| `NUMERIC-MATCHING` | `^01 Normal / (Sidebar \d+ / 0[78] (numeric\|matching)\|S[78] — [^/]+) / \|^Pending / task-fetch / .*/ (07 numeric\|S7 — [^/]+) / \|^Pending / grade-answer / .*/ (08 matching\|S8 — [^/]+\|numeric) / \|^02 Errors / Error / (numeric\|matching) / \|^03 Recovery / Recovery / numeric / ` | 39 | 35 | 300, 480, 640, 1440 | V1440-03 V1440-04 V1440-05 V300-02 V300-04 V300-05 V300-13 V300-15 V480-02 V480-04 V480-07 V480-08 V640-02 V640-04 V640-05 V640-07 V640-16 V640-18 | 22 | Numeric and matching, S7, S8, with pending, errors and recovery |
| `CONTINUE` | `^05 Continuations / \|^Pending / next-fetch / ` | 40 | 16 | 300, 640, 1440 | V300-10 V300-13 V300-14 V640-12 V640-16 V640-17 | 26 | Next-step continuation with retained best or partial result |
| `GRADE-TEXT` | `^04 Grading / Agent assignment / (A01\|A02\|A05\|A05-text\|A06\|A07-text\|A10\|A11\|A12) / \|^Pending / history-fetch / .*/ (A06\|A07-text) / ` | 44 | 26 | 300, 640, 1440 | V1440-06 V300-06 V300-07 V300-08 V300-09 V300-10 V300-13 V640-08 V640-09 V640-10 V640-12 V640-16 | 27 | Agent-graded open work A01, A02, A05, A05-text, A06, A07-text, A10–A12 |
| `GRADE-FILE` | `^04 Grading / Agent assignment / (A03\|A04\|A07\|A09) / \|^Pending / history-fetch / .*/ A07 / ` | 20 | 10 | 300, 640, 1440 | V300-06 V300-07 V300-08 V300-09 V300-13 V640-08 V640-10 V640-11 V640-16 | 28 | File answers A03, A04, A07, A09 |
| `GRADE-REVISION` | `^04 Grading / Agent assignment / (A08\|A\d\d-(?!text / )[^ /]+) / ` | 88 | 44 | 300, 640, 1440 | V300-06 V300-07 V300-08 V300-09 V300-10 V640-08 V640-09 V640-10 V640-11 | 29 | Revisions, retries and best results of open work (A08 and combined IDs) |
| `CODE` | `^01 Normal / (Sidebar \d+ / 09 code\|S9 — [^/]+) / \|^Pending / (run-code\|submit-program\|poll-code) / \|^02 Errors / Error / code / (?!runner-unavailable / )\|^03 Recovery / Recovery / code / ` | 32 | 28 | 300, 480, 640, 1440 | V1440-03 V300-02 V300-03 V300-05 V300-14 V480-02 V480-07 V640-02 V640-03 V640-04 V640-07 V640-17 | 32 | Programming step, S9, run, submit, poll, errors and recovery |
| `CODE-UNAVAILABLE` | `^02 Errors / Error / code / runner-unavailable / ` | 5 | 5 | 300, 480, 640, 1440 | V1440-04 V300-03 V480-03 V640-03 | 33 | Runner unavailable |

Total: 497 states.

## Components

| Sheet | Contents | Owner | Also used by |
| --- | --- | --- | --- |
| C-01 | Button — Base | 05 | all panel Tasks |
| C-02 | Button — State matrix | 05 | all panel Tasks |
| C-03 | Checkbox, Radio, Switch | 21 | — |
| C-04 | CodeBlock и inline code | 08 | — |
| C-05 | Dialog, Tooltip, Popover и общие состояния | 05 | all panel Tasks |
| C-06 | Input, Textarea, поиск, числовой ввод | 22 | 27 |
| C-07 | ReferenceChip, вложения и источники | 08 | 28, 41 |
| C-08 | SDK — Pilot blocks | 05 | — |
| C-09 | Select и Combobox | 22 | — |
| C-10 | Tabs и переключатели разделов | 05 | — |
| C-11 | Навигация курса, Tree и breadcrumbs | 07 | — |
| C-12 | Программирование, SQL, данные, HTML / CSS, Парсонс | 32 | 36 |
| C-13 | Прогресс, баллы, попытки и feedback | 11 | 21–29 |
| C-14 | Текст и Markdown урока | 08 | — |
| C-15 | Формулы и медиа урока | 10 | — |
| C-16 | Формы базовых практик | 23 | — |

## Screens without a PRD requirement

Ask the owner in the Task's `/grill-with-docs` before building them:

- `MERMAID` (Task 09): the PRD names no diagrams.
- The 1440 px page (`06 Desktop — 1440`, states S1–S9 and their errors): the PRD places learning in the Better Sidebar panel; whether 1440 means a maximised panel is not stated.
- Next-page errors (`requested page2` in `LIB-ERROR`): the PRD names no paging of the library.
- File answers (`GRADE-FILE`, Task 28): the PRD's open work names text, explanations and case analysis, not files.

## Requirements with an interface and no screen

Each is a question for the owner in its Task, not a layout to invent:

- Unread parts of materials and the choice to continue, replace or pause (scenario 11, Task 39).
- A new source version waiting for the learner's decision (scenario 12, Task 40).
- Quoting a step into the current chat (scenario 20, Task 41).
- Missing modules before export and missing sources after import (scenarios 16 and 19, Tasks 42 and 43).
- Formal pass mark beside material progress (scenario 17, Task 25), beyond component C-13.
- Sorting, table, fill-in-the-gaps, formula, generated-condition and Parsons exercises (Task 23) and SQL, data and HTML/CSS (Task 36): component sheets C-16 and C-12 only.
- Language availability reflected in the panel (technical design §10 item 2, Task 35).
- Long preparation progress (PRD §7.4, Task 18), if the panel shows it.
