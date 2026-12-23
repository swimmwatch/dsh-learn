# DSH Learn roadmap

The roadmap delivers everything the [PRD](../dsh-learn/prd.md) and the [technical design](../dsh-learn/technical-design.md) describe, as small Tasks grouped in seven stages. Each Task is one capability the learner can see, about 3–6 tickets and one pull request, taken by the larger-Task route of [WORKFLOW.md](../../WORKFLOW.md); stage 0 and Task 44 are document Tasks. A Task is ready when every Task in its `Blocked by:` line is resolved, so independent Tasks of different stages may run side by side.

Each Task has one file under `issues/`, written with the [task description template](../../docs/agents/task-description-template.md). The tracker header names exact sources, [screen groups](screens.md), and coverage ownership. [The roadmap test](../../tests/tooling/roadmap.test.ts) checks that every PRD section, technical design section, PRD §11 scenario, design component and design state has exactly one owning Task, that blockers exist and form no cycle, and that no Task has more than five criteria.

Stages: 0 design decisions; 1 reading a course with saved progress; 2 course creation by the agent; 3 exercises, scores and attempts; 4 practice with code execution; 5 books and large materials; 6 export, import, quoting and the rest.

| Task | Stage | Result | Blocked by | Screens | Tickets |
| --- | --- | --- | --- | --- | --- |
| 01 | 0 | Verify the DSH 0.3.0-rc.4 interfaces the plugin builds on | — | — | 3 |
| 02 | 0 | Decide how course content and learning state are stored | — | — | 3 |
| 03 | 0 | Close the open questions of the execution server | — | — | 4 |
| 04 | 0 | Decide how books and large materials are processed | — | — | 3 |
| 05 | 1 | See the course library in the panel | 01, 02 | LIB-LIST, LIB-LOAD, LIB-ERROR, REQ-STATUS, C-01, C-02, C-05, C-08, C-10 | 5–6 |
| 06 | 1 | Open a course's About page | 05 | LIB-ABOUT | 3 |
| 07 | 1 | Navigate a course's program in any order | 05 | NAV-PROGRAM, NAV-LOAD, NAV-ERROR, C-11 | 4 |
| 08 | 1 | Read a text step | 07 | TEXT-STEP, C-04, C-07, C-14 | 4 |
| 09 | 1 | See Mermaid diagrams in lessons | 08 | MERMAID | 3 |
| 10 | 1 | Watch a video step and read formulas | 07 | VIDEO-STEP, C-15 | 3–4 |
| 11 | 1 | Mark theory as studied and see progress | 08 | STUDIED, C-13 | 4 |
| 12 | 1 | Continue where the learner left off | 07, 11 | NAV-RESTORE | 4 |
| 13 | 2 | Give the agent tools to read and change courses | 01, 02, 05 | — | 4–5 |
| 14 | 2 | Onboard a new course in the chat | 13 | — | 4–5 |
| 15 | 2 | Run the short diagnostic without scores | 14 | — | 3 |
| 16 | 2 | Build a personal plan from the learner's sources | 15 | — | 5–6 |
| 17 | 2 | Prepare a module when the learner starts it | 16 | — | 4–5 |
| 18 | 2 | Follow long preparation and its errors | 17 | — | 3 |
| 19 | 2 | Change the plan and adapt the course | 17 | — | 3–4 |
| 20 | 2 | Get help from the AI teacher in the chat | 13 | — | 3 |
| 21 | 3 | Answer single and multiple choice exercises | 11 | CHOICE, C-03 | 5 |
| 22 | 3 | Answer numeric and matching exercises | 21 | NUMERIC-MATCHING, C-06, C-09 | 4–5 |
| 23 | 3 | Answer the other Stepik task types | 22 | C-16 | 4–6 |
| 24 | 3 | Limit and count attempts | 21 | — | 3 |
| 25 | 3 | Pass a course by its score threshold | 24, 16 | — | 3–4 |
| 26 | 3 | Count the best or the last result and continue | 25 | CONTINUE | 4 |
| 27 | 3 | Submit open text work checked by the agent | 24, 20 | GRADE-TEXT | 5 |
| 28 | 3 | Answer open work with files | 27 | GRADE-FILE | 3–4 |
| 29 | 3 | Revise open work and keep the best result | 28, 26 | GRADE-REVISION | 5–6 |
| 30 | 3 | Ask for the full solution and correct a wrong check | 27 | — | 4 |
| 31 | 4 | Choose and install the optional execution build | 03, 14 | — | 5–6 |
| 32 | 4 | Run and submit code in the panel | 31, 24, 26 | CODE, C-12 | 5–6 |
| 33 | 4 | Handle an unavailable runner and resource limits | 32 | CODE-UNAVAILABLE | 4–5 |
| 34 | 4 | Generate executable exercises with checked tests | 32, 17 | — | 4 |
| 35 | 4 | Add and remove languages through the agent | 31 | — | 4 |
| 36 | 4 | Solve SQL, data and HTML/CSS exercises | 32 | C-12 | 4–5 |
| 37 | 4 | Run the execution build on macOS, Linux and Windows | 33, 35 | — | 5–6 |
| 38 | 5 | Build a course from books and large files | 04, 16 | — | 5–6 |
| 39 | 5 | See unread parts of materials and choose what to do | 38 | — | 3 |
| 40 | 5 | Keep prepared modules when a source changes | 38, 19 | — | 3–4 |
| 41 | 6 | Quote a course step into the current chat | 08 | — | 3 |
| 42 | 6 | Export a prepared course | 17 | — | 4 |
| 43 | 6 | Import a course and onboard its recipient | 42, 15, 31 | — | 4 |
| 44 | 6 | Review the coverage of the PRD and the technical design | 05–43 | — | 3 |
