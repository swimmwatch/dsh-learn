# DSH Learn roadmap

The roadmap delivers the [PRD](../dsh-learn/prd.md) and [technical design](../dsh-learn/technical-design.md) in stages 0–6, followed by final documentation in stage 7. Tasks normally take about 3–6 tickets and one pull request, by the larger-Task route of [WORKFLOW.md](../../WORKFLOW.md); stage 0 and Tasks 44 and 61 are document Tasks, and Tasks 45, 54 and 60 lay the foundation that all others build on, in the code structure that Task 61 decides. A Task is ready when every Task in its `Blocked by:` line is resolved.

Each Task has one file under `issues/`, written with the [task description template](../../docs/agents/task-description-template.md). The [business logic](../../docs/business-logic/README.md) and [contracts](../../docs/contracts/README.md) define the product. For who installs and runs material tools, the later [owner's correction](../../docs/agents/task-description-template.md#course-material-tools) applies. The tracker header names exact sources, [screen groups](screens.md) and coverage ownership.

[The roadmap test](../../tests/tooling/roadmap.test.ts) checks that every PRD section, technical design section, PRD §11 scenario, design component, design state, group of business rules and operation has exactly one owning Task, that blockers exist and form no cycle, that no Task has more than five criteria, that every Task belongs to one milestone, and that a milestone waits for both the acceptance and the refactoring of the one before. For every rewritten Task it also checks the required sections, the description of its own operations, and that every rule and name it cites exists. The owner of a rule group implements the group's main part and names the Task that implements any other rule of it.

Stages: 0 design decisions; 1 reading a course with saved progress; 2 course creation by the agent; 3 exercises, scores and attempts; 4 practice with code execution; 5 books and large materials; 6 export, import, quoting and the rest; 7 final documentation.

## Order of work

Numbers are names, not an order: added Tasks take the next free number, and existing numbers stay. Blockers decide what may start. This list is the approved order. The [board](https://github.com/users/swimmwatch/projects/13/views/2) started with it; the owner may move cards there, and then the board counts.

The six product milestones each end with [owner acceptance](../../docs/agents/acceptance.md) and [refactoring](../../docs/agents/refactoring.md). No later milestone starts before both gates of the preceding product milestone. Milestone 7 comes last and changes only documentation; it has [its own owner acceptance](../../docs/agents/acceptance.md#final-documentation-acceptance), not another product refactoring or release.

| Milestone | What the owner can do then | Tasks in order | Refactoring | Acceptance |
| --- | --- | --- | --- | --- |
| 1 | Open a sample course and read it in the panel; find, rename and delete a course from the chat | 01, 02, 03, 04, 45, 61, 54, 60, 56, 63, 05, 77, 07, 13, 08, 06, 78 | 71 | 64 |
| 2 | First try the corrected library and reading panel; mark theory as studied, answer choice exercises and return to the same place; start an own course in the chat up to the diagnostic, with materials that can be searched | 79, 80, 81, 82, 83, 87, 88, 89, 90, 91, 11, 14, 12, 48, 46, 21, 47, 15, 84, 85, 86 | 72 | 65 |
| 3 | Get an own course from own materials: plan, prepared module, study with video, formulas and diagrams, help of the teacher | 16, 49, 17, 18, 10, 20, 09, 94 | 73 | 66 |
| 4 | Practise with every exercise type, attempts, points and open work; pass a course; change the plan | 24, 22, 19, 27, 25, 23, 26, 28, 30, 29, 58, 36, 95 | 74 | 67 |
| 5 | Install the environment, write and run code; use books, recordings, slides and new source versions | 31, 38, 53, 32, 57, 33, 40, 55, 39, 50, 96 | 75 | 68 |
| 6 | Use the remaining languages, pass a course on and install one; read the final account and decide about the release | 35, 34, 42, 52, 41, 51, 62, 43, 59, 70, 37, 44, 97 | 76 | 69 |
| 7 | Find and follow current user and developer instructions on the final documentation site | 92 | — | 93 |

- The sample course of milestones 1 and 2 is written by a small plugin of the disposable stand from Task 60, inside the running DSH. It is not shipped, so the library of the owner's lasting stand stays empty until milestone 3. For an acceptance Dot starts the [acceptance stand](../../docs/agents/acceptance.md#acceptance-stand). At any other time the owner starts a disposable stand himself in the main copy with `pnpm run stand start --port 43183` and opens the address in `.local/stand/run/launch-url`. The stand listens on 127.0.0.1 only; from another computer he opens an SSH tunnel for this port, the way the [README](../../README.md#lasting-stand) describes for the lasting stand. Task 60 writes this into the README, and the report of every Task of milestones 1 and 2 repeats it.
- [The confirmed milestone 1 corrections](issues/64-accept-reading.md#owner-answers) start milestone 2. Tasks 11, 14, 79 and 83 explicitly wait for both acceptance 64 and refactoring 71. Tasks 80–82 use the frame and common fixture of Task 79 before Task 11 extends those surfaces. Tasks 12 and 21 inherit that order. The icon in Task 83 and the chat/materials Tasks 14, 48, 46, 47 and 15 do not wait for the other panel corrections.
- The separately confirmed motion Tasks [84](issues/84-native-panel-motion.md) and [85](issues/85-panel-transitions.md) follow the three corrected surfaces without blocking Task 11. [Task 86](issues/86-panel-theme-acceptance.md) reviews the UI added or changed by Tasks 79–85, 11, 12 and 21. Acceptance and refactoring for milestone 2 wait for all three additions.
- At the end of each later product milestone, [94](issues/94-milestone-3-theme-acceptance.md), [95](issues/95-milestone-4-theme-acceptance.md), [96](issues/96-milestone-5-theme-acceptance.md) and [97](issues/97-milestone-6-theme-acceptance.md) review only its UI delta under the [milestone theme review](../../docs/agents/design-acceptance.md#milestone-theme-review). Each waits for the full milestone feature baseline; both milestone gates wait for it. Earlier unchanged UI is out of the matrix except affected shared-style consumers. Milestone 7 keeps its separate site acceptance, including the site's own themes.
- [Task 87](issues/87-test-suite-efficiency.md) and [Task 88](issues/88-explain-complex-code.md) can run beside the milestone 2 product Tasks once milestone 1 closes. The owner authorized one extra slot for each of these two Tasks only. The normal limit and other card order stay unchanged; coordinate shared rule files and merge one implementation at a time.
- [Task 89](issues/89-confirmed-progress-core.md) prepares the shared calculation used by Task 11. [Task 90](issues/90-local-processing-plan.md) pins and classifies local parts for Task 46. They can start with the merged milestone 1 results, without the pending panel or onboarding changes. Tasks 11 and 46 keep their integration prerequisites, and milestone 2 acceptance and refactoring wait for both additions. See the [rollout and tracker reconciliation](../../docs/agents/milestone-2-parallel-plan.md).
- Task 54 creates only the tables that reading a course needs. Every other table is added by the Task that first writes or reads it, together with its line of the recovery from Task 60 and, for data of a course, its line in the inventory of the deletion from Task 13. While Task 13 is not merged, that line is added by Task 13 for everything on `main`. A Task that adds a table, a kind of record or a place for files, or that keeps something an earlier version would clean away, also raises the [generation of the store](../../docs/contracts/entities/persistence.md#storestaterecord) and names it in its Data, even if its text does not repeat this. Otherwise an older plugin would delete the learner's files; a test of Task 54 fails without the new number.
- Up to five independent Tasks run at once, as set by [the workflow](../../WORKFLOW.md#tasks-and-the-tracker) (owner, 2026-12-27). After Task 05 the agent tools of Task 13 start beside the panel Tasks 07, 08, 11, 12 and 21, so the creation of a course does not wait for them.
- Tasks 03 and 04 are document Tasks without blockers. They ran beside the first Tasks.
- Task 46 ships the [onboarding rule](../dsh-learn-roadmap-46/spec.md#rule-for-the-course-creation-skill) for the session agent to check and prepare only missing prerequisites for the requested course. Task 49 adds MinerU instructions and Task 53 adds faster-whisper and FFmpeg instructions under the [course material tools rule](../../docs/agents/task-description-template.md#course-material-tools), so the first own course does not wait for them.
- Tasks 23 and 58 build their forms from the sheets C-16 and C-12 and everything around them from the full boards of the numeric and matching exercises. No boards are drawn before (owner, 2026-12-26, instead of his decision of 2026-12-24).
- Task 55 connects MinerU Cloud, Deepgram and OpenAI Embeddings (owner, 2026-12-24), only when a learner asks for it. Everything works locally without it.

### Maintenance beside milestone 2

- [Refresh DSH Learn project dependencies](../dsh-learn-maintenance/issues/01-refresh-project-dependencies.md) ([#190](https://github.com/swimmwatch/dsh-learn/issues/190)) is a separate, bounded maintenance Task under the [small-Task route](../../WORKFLOW.md#route-small-task). It uses the current milestone 2 product as its integration baseline, counts against the normal Task limit, and does not add a milestone gate or change the order of existing cards. Dot coordinates overlapping manifest and lockfile work before claiming it.

## Panel platform

What the panel is built on, in one place; panel Tasks link here and name only what they add. Sources: [verified host interfaces](../../README.md#verified-host-interfaces), `src/client/index.ts`, and the declarations, code and README files of `dsh-better-sidebar` `0.36.0` and DSH `0.3.0-rc.4` as installed. *Seen* was observed on the stand. *Read* stands in declarations or code and was not seen working; the Task that needs it first proves it on the stand.

| Subject | Rule | State |
| --- | --- | --- |
| Plugin | DSH Learn is a DSH bundle with a Host half (server, tools of the agent) and a Web client half (React of the DSH shell). The panel reaches the Host half by typed RPC, the change stream and HTTP for files | The tab and its client half seen on the stand; RPC and the stream seen in a throwaway plugin without a browser; HTTP read, Task 08 proves it |
| Tab | The learning interface is one tab, `dsh-learn:panel`, registered with `ctx.betterSidebar.registerTab` (`single: true`); title and description come from `ctx.locale`. Only version `0.36.0` is checked; another version still gives a tab, unchecked, and means a new check of this section | Seen |
| Where it stands | In the right sidebar of a conversation; the learner opens it from the start page of that sidebar. When there are many tabs, its card stands in the «More» menu of that page. The same registration also offers it in the bottom workbench of Better Sidebar. Without an open conversation DSH shows no right sidebar and so no panel | Right sidebar seen, the rest read |
| Opening | DSH Learn does not open its tab itself (proposal, LIB-58): the learner opens it. The SDK could do it: `openTab({ type: 'dsh-learn:panel' })` opens the tab in the right sidebar of the current conversation, `target: 'bottom'` in the bottom workbench. The comment of the declaration says otherwise; the code decides | Read |
| Copies | On the right each conversation has its own copy of the tab, and a visited copy stays mounted while it is hidden; it may be mounted again at any change of the chat, so nothing that must last is kept in it. At the bottom one component may serve several conversations, so `scope` is read at the moment of the action. Two copies can be visible at once: a quote goes to the conversation of the copy in which it was selected, and only the copy the learner used last plays a video (proposal). LIB-05 and NAV-37 want the course and step to stay when the chat changes, so they live in the [state of the window](../../docs/contracts/conventions.md#панель-копии-вкладки-и-окно), with one change stream for all copies. "Two panels" in the rules are two browser windows (proposal) | Read |
| What the tab receives | Only `scope` and `visible` are used. `scope.sessionId` is the conversation of the sidebar: it serves quoting (41) and never chooses a course (COURSE-07). `visible: false` means hidden: nothing plays (10), an unsaved draft is saved (12) | Read; Task 05 looks at both on the stand |
| DSH components | `@deepseek-ai/dsh-client-ui-primitives/client`, which the shell shares with plugins: `Button`, `Input`, `Checkbox`, `Menu`, `SegmentedTabs`, `Pill`, `Tag`, `StateDot`, `Modal`, `Tooltip`, `Toast`, `MarkdownText`, `CodeBlock`, `ReferenceChip`, `ImageLightbox` and icons. They take their texts as properties. The shell answers the import, so the bundle does not contain the package. The build and the lint rules of this repository still refuse it; Task 05 opens this one path | Read; Better Sidebar uses it the same way |
| Own components | The package has no radio button, select, multi-line answer field, table, progress bar, loading skeleton or player. DSH Learn builds them by the sheets C-01…C-16 and the design system of DSH, once for all screens ([rule](../../docs/agents/design-acceptance.md#what-has-to-match)). CodeMirror 6 (32) and Mermaid (09) are dependencies of the plugin and part of its client bundle | Read |
| Not used on purpose | File viewers, file icons, file, tab and tree actions, tree docks, `clues`, `windows`, `badge`, `rightActions`, `urlTarget` and `settings` of the SDK: they serve files, other tabs or settings, not a course. Internal components of Better Sidebar are not public. Nothing reads or changes the DOM of DSH | — |
| Settings | The last course and the visible outline lie in `panel_preferences` in the store of the plugin, for the DSH profile, behind `getPanelPreferences` and `savePanelPreferences` (12). The SDK could keep them under `pluginSettings`, but the server must clear the last course together with a deleted course, and data of the learner must not depend on another plugin | Contract |
| Width | DSH gives the right column at least 300 px, 45 % of the window at first and at most 70 %; a window under 768 px shows it full-screen. The boards of 300, 480, 640 and 1440 px are samples, not thresholds (NAV-27); the layout measures the tab, not the window. A split or floating pane can be narrower, down to 220 px: the content stays reachable there by scrolling, no board exists | Read |
| Themes | Colours, radii and the font family come from DSH and its theme by the semantic roles `--dsw-*`, never from fixed values; font sizes and hierarchy follow Stepik (LIB-59). Checked in base Light and Dark and in `dsh-claude-style` Light and Dark | Roles seen in the skeleton |
| Chat | Creating, changing, installing and asking stay in the DSH chat (PRD §8.1). The panel draws no chat and sends nothing; only Task 41 writes, into the draft | Rule |
| Better Sidebar missing or in another version | Missing: the client half waits for the service `betterSidebar`, so there is no tab and no message; the Host half and the tools of the agent work. Another version: the tab is there, unchecked; the client can read it in `ctx.betterSidebar.version`. The agent says each of the two as it is (AGENT-32, Task 14), by the sign that Task 05 tries. The learner can also switch the tab off in the settings of Better Sidebar; that sign does not show it | Read; Task 05 proves it |

## Tasks

| Task | Stage | Result | Blocked by | Screens | Tickets |
| --- | --- | --- | --- | --- | --- |
| 01 | 0 | Verify the DSH 0.3.0-rc.4 interfaces the plugin builds on | — | — | 3 |
| 02 | 0 | Decide how course content and learning state are stored | — | — | 3 |
| 03 | 0 | Close the open questions of the execution server | — | — | 4 |
| 04 | 0 | Decide how books and large materials are processed | — | — | 3 |
| 45 | 1 | Build the package and the typed RPC foundation | 01 | — | 3–4 |
| 61 | 1 | Decide the code structure | 45 | — | 3 |
| 54 | 1 | Store courses safely | 02, 45, 61 | — | 4 |
| 60 | 1 | Write a course and recover after a failure | 54 | — | 3 |
| 05 | 1 | See the course library in the panel | 01, 02, 45, 60 | LIB-LIST, LIB-LOAD, LIB-ERROR, C-01, C-02, C-05, C-08, C-10 | 5–6 |
| 77 | 1 | [Make complex source expressions readable](issues/77-expression-readability.md) | 05 | — | 3 |
| 78 | 1 | [Make the refactoring survey complete and use design patterns deliberately](issues/78-refactoring-survey-and-patterns.md) | — | — | 3 |
| 06 | 1 | Open a course's About page | 05 | LIB-ABOUT | 3 |
| 07 | 1 | Navigate a course's program in any order | 05 | NAV-PROGRAM, NAV-LOAD, NAV-ERROR, NAV-RESTORE, C-11 | 4 |
| 08 | 1 | Read a text step | 07 | TEXT-STEP, C-04, C-07, C-14 | 5–6 |
| 09 | 1 | See Mermaid diagrams in lessons | 08, 17 | MERMAID | 3 |
| 79 | 1 | [Stabilize the panel frame and loading](issues/79-stabilize-panel-loading.md) | 64, 71 | LIB-LOAD, LIB-ABOUT, NAV-LOAD, TEXT-STEP (shared) | 4–5 |
| 80 | 1 | [Stabilize library search, pages and cards](issues/80-polish-course-library.md) | 79 | LIB-LIST, LIB-LOAD, LIB-ERROR (shared) | 4–5 |
| 81 | 1 | [Restore About and program composition](issues/81-polish-about-program.md) | 79 | LIB-ABOUT, NAV-PROGRAM (shared) | 3–4 |
| 82 | 1 | [Restore the text lesson and outline composition](issues/82-polish-text-lesson-outline.md) | 79 | TEXT-STEP, NAV-PROGRAM, C-04, C-11 (shared) | 4–5 |
| 83 | 1 | [Give DSH Learn a sidebar tab icon](issues/83-better-sidebar-tab-icon.md) | 64, 71 | Better Sidebar launcher and tab | 3 |
| 84 | 1 | [Use native DSH motion in lists, tabs and menus](issues/84-native-panel-motion.md) | 80, 81, 82 | LIB-LIST, LIB-ABOUT, NAV-PROGRAM, TEXT-STEP (shared) | 4 |
| 85 | 1 | [Smooth transitions between panel pages and content](issues/85-panel-transitions.md) | 80, 81, 82 | LIB-LOAD, LIB-ABOUT, NAV-LOAD, TEXT-STEP (shared) | 4 |
| 86 | 1 | [Accept the panel in DSH Claude Style and other themes](issues/86-panel-theme-acceptance.md) | 11, 12, 21, 79, 80, 81, 82, 83, 84, 85 | Milestone 2 UI delta only (shared) | 4–5 |
| 87 | 2 | [Simplify and speed up tests and diagnose memory leaks](issues/87-test-suite-efficiency.md) | 64, 71 | — | 4 |
| 88 | 2 | [Explain complex code and enforce useful documentation](issues/88-explain-complex-code.md) | 64, 71 | — | 4 |
| 89 | 2 | [Reuse confirmed progress calculations in the reading model](issues/89-confirmed-progress-core.md) | 08, 64, 71 | — | 3 |
| 90 | 2 | [Pin local processing parts and decide eligible installation routes](issues/90-local-processing-plan.md) | 04, 64, 71 | — | 3 |
| 91 | 2 | [Run focused ticket tests and verify each integrated group once](issues/91-group-test-policy.md) | 64, 71, 87 | — | 3 |
| 11 | 1 | Mark theory as studied and see progress | 08, 64, 71, 80, 81, 82, 89 | STUDIED, REQ-STATUS, C-13 | 4 |
| 10 | 1 | Watch a video step and read formulas | 11, 17 | VIDEO-STEP, C-15 | 3–4 |
| 50 | 1 | See slides and interactive illustrations | 10, 17, 67, 74 | C-15 | 6 |
| 12 | 1 | Continue where the learner left off | 07, 11 | — | 4 |
| 13 | 2 | Give the agent tools to read and change courses | 01, 02, 05 | — | 4 |
| 14 | 2 | Onboard a new course in the chat | 13, 64, 71 | — | 5–6 |
| 48 | 2 | Add course materials in the chat and see what was read | 04, 14 | — | 4–5 |
| 46 | 2 | Install the local material processing environment | 04, 14, 90 | — | 5–6 |
| 47 | 2 | Build the course knowledge base and search it | 46, 48 | — | 5–6 |
| 15 | 2 | Run the short diagnostic without scores | 14, 48 | — | 3 |
| 16 | 2 | Build a personal plan from the learner's sources | 15, 47, 65, 72 | — | 4 |
| 17 | 2 | Prepare a module when the learner starts it | 16, 21 | — | 6–7 |
| 18 | 2 | Follow long preparation and its errors | 17 | C-13 | 3 |
| 19 | 2 | Change the plan and adapt the course | 17, 18, 66, 73 | — | 5–6 |
| 20 | 2 | Get help from the AI teacher in the chat | 12, 13, 15, 17, 21, 47 | — | 3 |
| 49 | 2 | Read documents and scans on this computer | 46, 47, 65, 72 | — | 5–6 |
| 21 | 3 | Answer single and multiple choice exercises | 12 | CHOICE, C-03, C-13 | 6–7 |
| 22 | 3 | Answer numeric and matching exercises | 17, 21, 66, 73 | NUMERIC-MATCHING, C-06, C-13 | 4–5 |
| 23 | 3 | Answer the other Stepik task types | 17, 22, 24 | C-16, C-09, C-12, C-13 | 5–6 |
| 58 | 3 | Formulas and random values | 23 | C-16, C-13 | 4 |
| 36 | 3 | Solve data exercises | 17, 23, 24 | C-12 | 3 |
| 24 | 3 | Limit and count attempts | 16, 21, 66, 73 | C-13 | 4–5 |
| 25 | 3 | Pass a course by its score threshold | 06, 16, 24 | C-13 | 3–4 |
| 26 | 3 | Count the best or the last result and continue | 22, 25 | CONTINUE, C-13 | 4 |
| 27 | 3 | Submit open text work checked by the agent | 17, 24 | GRADE-TEXT | 5 |
| 28 | 3 | Answer open work with files | 27 | GRADE-FILE | 3–4 |
| 29 | 3 | Revise open work and keep the best result | 26, 28 | GRADE-REVISION | 5–6 |
| 30 | 3 | Ask for the full solution and correct a wrong check | 19, 20, 26, 27 | — | 4 |
| 56 | 4 | Check code in a closed container | 03, 61 | — | 5 |
| 63 | 4 | [Stop testing Docker on the learner's computer](issues/63-no-restriction-check-on-computers.md) | 56 | — | 2 |
| 31 | 4 | Choose and install the optional execution build | 14, 63, 67, 74 | — | 5 |
| 32 | 4 | Run and submit code in the panel | 24, 26, 31 | CODE, C-12 | 6 |
| 57 | 4 | Try code with an own input | 32 | CODE-RUN, C-12 | 3–4 |
| 33 | 4 | Handle an unavailable runner and resource limits | 57 | CODE-UNAVAILABLE | 4–5 |
| 34 | 4 | Generate executable exercises with checked tests | 17, 30, 33, 68, 75 | — | 4 |
| 35 | 4 | Add and remove languages through the agent | 31, 33, 68, 75 | — | 5 |
| 62 | 4 | [Solve Rust programming exercises](issues/62-rust-exercises.md) | 34, 35 | CODE, CODE-UNAVAILABLE, CODE-RUN (conditional), C-12 | 4–5 |
| 51 | 4 | Solve SQL exercises | 34, 35 | C-12 | 4–5 |
| 52 | 4 | Solve HTML and CSS exercises | 23, 30, 32, 68, 75 | C-12 | 4–5 |
| 37 | 4 | Run the execution build on macOS, Linux and Windows | 33, 35, 51 | — | 5–6 |
| 38 | 5 | Build a course from books and large files | 16, 49, 67, 74 | — | 3–4 |
| 53 | 5 | Read audio and video on this computer | 49, 67, 74 | — | 4–5 |
| 39 | 5 | See unread parts of materials and choose what to do | 38, 53 | — | 3 |
| 40 | 5 | Keep prepared modules when a source changes | 19, 38 | — | 3–4 |
| 55 | 5 | Process materials in a cloud service on request | 27, 38, 53 | — | 4–5 |
| 41 | 6 | Quote a course step into the current chat | 08, 09, 10, 21, 68, 75 | C-07, C-08 | 3 |
| 42 | 6 | Export a prepared course | 17, 68, 75 | — | 5–6 |
| 43 | 6 | Import a course | 15, 31, 33, 42 | — | 5 |
| 59 | 6 | Onboard the recipient of a course | 24, 43 | — | 3–4 |
| 70 | 6 | [Prepare the plugin's page and its listing in DSH Market](issues/70-plugin-page-and-listing.md) | 43, 51, 52, 62 | — | 3 |
| 44 | 6 | Review the coverage of the PRD and the technical design | 05–43, 45–63, 70 | — | 3 |
| 64 | — | [Accept milestone 1: open and read a course](issues/64-accept-reading.md) | milestone 1 | — | — |
| 65 | — | [Accept milestone 2: study and start an own course](issues/65-accept-own-start.md) | milestone 2 | — | — |
| 66 | — | [Accept milestone 3: an own course from own materials](issues/66-accept-own-course.md) | milestone 3 | — | — |
| 67 | — | [Accept milestone 4: exercises, attempts and points](issues/67-accept-exercises.md) | milestone 4 | — | — |
| 68 | — | [Accept milestone 5: code and large materials](issues/68-accept-code-large.md) | milestone 5 | — | — |
| 69 | — | [Accept milestone 6: languages, exchange and release](issues/69-accept-exchange-release.md) | milestone 6 | — | — |
| 71 | — | [Refactor the project after milestone 1](issues/71-refactor-milestone-1.md) | milestone 1 | — | — |
| 72 | — | [Refactor the project after milestone 2](issues/72-refactor-milestone-2.md) | milestone 2 | — | — |
| 73 | — | [Refactor the project after milestone 3](issues/73-refactor-milestone-3.md) | milestone 3 | — | — |
| 74 | — | [Refactor the project after milestone 4](issues/74-refactor-milestone-4.md) | milestone 4 | — | — |
| 75 | — | [Refactor the project after milestone 5](issues/75-refactor-milestone-5.md) | milestone 5 | — | — |
| 76 | — | [Refactor the project after milestone 6](issues/76-refactor-milestone-6.md) | milestone 6 | — | — |
| 92 | 7 | [Build the final DSH Learn documentation site](issues/92-final-documentation-site.md) | 69, 76 | — | 4 |
| 93 | — | [Accept the final DSH Learn documentation site](issues/93-accept-final-documentation.md) | 92 | — | — |
| 94 | 3 | [Accept milestone 3 UI across DSH themes](issues/94-milestone-3-theme-acceptance.md) | 09, 10, 16, 17, 18, 20, 49 | Preparation rows, VIDEO-STEP, MERMAID and affected existing views (shared) | 4 |
| 95 | 4 | [Accept milestone 4 UI across DSH themes](issues/95-milestone-4-theme-acceptance.md) | 19, 22, 23, 24, 25, 26, 27, 28, 29, 30, 36, 58 | NUMERIC-MATCHING, CONTINUE, GRADE-TEXT, GRADE-FILE, GRADE-REVISION and affected forms/statuses (shared) | 4 |
| 96 | 5 | [Accept milestone 5 UI across DSH themes](issues/96-milestone-5-theme-acceptance.md) | 31, 32, 33, 38, 39, 40, 50, 53, 55, 57 | CODE, CODE-RUN, CODE-UNAVAILABLE and affected media/source states (shared) | 4 |
| 97 | 6 | [Accept milestone 6 UI across DSH themes](issues/97-milestone-6-theme-acceptance.md) | 34, 35, 37, 41, 42, 43, 44, 51, 52, 59, 62, 70 | Rust/SQL/HTML-CSS variants, quote, import lock and Learn listing (shared) | 4 |

## Boundaries between Tasks

Where two Tasks touch the same behaviour, this is the split.

| Behaviour | Split |
| --- | --- |
| Unread parts of materials | 48 shows them and asks for the choice from the first plan on. 39 adds books, scans and recordings |
| Materials and the knowledge base | 48 adds and reads materials, 47 builds the base from them, 16 plans with it. 38, 40, 49 and 53 fill the same base |
| Long operations | 47 builds the shared record, its reading and its stop. 17 puts a module into the queue, starts the next one and leaves the queue on a failure or at the end of a Turn; at the start of DSH 17 stops the interrupted operation and clears the queue in one step. 18 lets the learner remove a module from the queue, settles the queue on a stop and explains a restart. 49, 38 and 55 the processing of materials, 42 and 43 export and installation |
| Processing tools | 46 owns the skill instructions for Qdrant and the Qwen model. 49 adds MinerU, 53 adds faster-whisper with FFmpeg |
| Practice with the engine | 14 asks at the first set-up and stores the choice. 31 installs and removes the environment for the learner. A course only reads the choice |
| Threshold | 16 proposes it with the plan and refuses a plan without practice worth a positive score. 05 calculates passing from the points, 21 supplies them to the same function, so a course can be passed from 21 on. 25 proves it, shows what is missing and changes the threshold |
| Kinds of change to an exercise | 19 owns the three kinds and the display of consequences. 30 uses them for a disputed result |
| Unknown outcome of an action | 11 builds the shared overlay. 21 and 32 use it. A failed read shows its own error with a retry |
| Studied mark on a video step | 11 owns the mark, 10 shows it on the video step |
| Data, SQL, HTML/CSS | 36 data without the environment, 51 SQL as a language profile, 52 HTML/CSS without the environment, in this order |
| Code structure | 61 decides the folders, layers, import boundaries, rules for code, commits, pull requests and the changelog, and the checks that hold them; 45 keeps the build recipe and the package layout it created. Every later Task that writes code follows `docs/ARCHITECTURE.md` and changes it only in the same pull request, with the reason |
| Foundation | 45 owns the package layout, typed RPC, the build recipe and the first error codes. 54 owns the own store: its lock, the unchanged storage of others, the record envelope, the generation number, unreadable records and the tables for reading a course. 60 owns the files of a course, the queue and the record of a change, the recovery at the start and the stand plugin with the sample course. A Task that first returns another error code adds it with its `details` |
| Content kinds | 17 supplies the writing of steps and refuses a kind that no Task has opened. The Task that shows a kind also opens it for writing, with the check on the server, the instruction for the skill and samples, and its name in the list of the planning skill of 16: 09 diagrams (MERM-02, MERM-15, MERM-17), 10 video, 50 slides and illustrations, 22, 23, 27, 28, 36, 51, 52 and 58 their kinds of exercises, 34 code. Opening a kind also adds its strict form to every table that stores it (`step_contents`, `step_drafts`, `exercise_checks`, `drafts`, `submissions`, `condition_variants` as they apply) and raises their `v`; the Task that first writes such a table names the kind itself |
| Recovery of a preparation | At the start of DSH 17 marks the interrupted operation as stopped, clears the queue in the same step and keeps the finished parts. 18 explains this to the learner and owns what he asks for: stop, continue, retry and the queue after a stop |
| Kinds of `learn_preview:preparation` and `learn_work_start:preparation` | 17 accepts the first preparation and refuses the rest. 18 opens `restart`, 19 opens `replace` and `edit` |
| «Продолжить» on «О курсе» | 12 builds the action, 06 shows the button once the action exists; until then the page has no button. Neither blocks the other |
| Repeated check of past code attempts | 34 runs them as a long operation with progress and stop, on the shared record of 47, and not inside one call. 30 corrects a check and uses the result |
| Local and cloud processing | 46, 47, 49, 53 and 38 use local recipients only. 38 owns large materials: the start with what has been read, the end without the rest, stop and continue. 55 owns the cloud on the learner's request: the choice of a recipient, the consent, the question before a paid start, and parts with an unknown outcome. The withdrawal of a consent belongs to 27, where the first consent appears; 55 extends it. It extends the operations of 49 and 47 |
| New versions of a source | 17 prepares from the versions in force and looks for no newer ones. 40 checks a source only on the learner's request, and a new version waits for his decision |
| Execution of code | 56 owns the execution server, the container, the three base profiles and their control runs. 31 owns the consent, the installation, its continuation and the removal. 32 submits code, 57 runs it with an own input. 35 adds, updates and removes languages and updates the environment. No version that can install the environment or holds an exercise of a track is released before the file of notices of 37 is in the package |
| Gate for learner code | One switch in the code of the server, closed by 32 for submitting and by 57 for the trial run; no setting and no variable opens it. A criterion of 32 and of 57 fails when code runs with the gate closed. 33 opens it in the same pull request as the proofs (LIMIT-13) |
| Open and closed tests of Go | An open and a closed subtest never share a test function, because its code holds both. 32 shows the code of the check version, never the code from a report, and splits its fixtures the same way; 34 refuses such a check when it is written |
| Formulas and random values | 23 owns sorting, table, gaps, text and Parsons. 58 owns the formula and random values in a number, a formula or gaps |
| What a draft still needs (`missingForPlan`) | Each Task fills its own entry: 14 the goal and the language, 48 the materials and the choice about gaps, 49 `reading` while a processing is running, stopped or failed, 47 the knowledge base, 15 the diagnostic. 16 reads the list and closes a shown plan when the purpose of a material changes |
| An installed course | 43 owns the installation, an interrupted installation, the lessons that stay closed until the diagnostic is finished (RCPT-05, RCPT-12, RCPT-15, RCPT-20, RCPT-21) and the first build of the recipient's own knowledge base. 59 owns the author's questions, the starting values and the sources that the recipient supplies |
| Subtitles of a video | 10 takes a separate subtitle file and shows it. In 53 the agent extracts embedded subtitles with a direct FFmpeg command and supplies the result; until then such a video has none |
| Instructions of the agent | 13 delivers the skills and the short section. A Task that demands a dialogue writes its steps into one named skill in the same pull request and tries it on the stand in a new chat: the skill about courses of 13 gets export (42), installation (43) with the author's questions (59), and its description names «установить курс из пакета» and «передать курс» as triggers; the onboarding skill of 14 gets materials (48), the question in the chat before a local processing (49), the processing environment (46), the base (47), unread parts (39), the code environment (31, 33) and languages (35); the planning skill of 16 gets changes of the plan and of ready content (19), the rules of a course (24, 25, 26) and new versions of sources (40); the preparation skill of 17 the start on a request only and the content kinds; the teacher's skill of 20 the attempts (24), full solutions and disputes (30) |
