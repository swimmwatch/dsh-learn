# 01: Verify the DSH 0.3.0-rc.4 interfaces the plugin builds on

**Stage:** Stage 0: design decisions

**Blocked by:** None (can start immediately).

**Issue:** #11

**Status:** claimed

**Route:** document Task ([WORKFLOW.md](../../../WORKFLOW.md#route-larger-task)).

**Sources:** [PRD §13](../../dsh-learn/prd.md#13-отложено-в-technical-design); technical design [§1](../../dsh-learn/technical-design.md#1-принятое-направление-и-границы), [§2](../../dsh-learn/technical-design.md#2-что-уже-доказал-мини-mvp), [§4](../../dsh-learn/technical-design.md#4-разделение-ответственности-и-взаимодействие), [§4.1](../../dsh-learn/technical-design.md#41-принято-resthttp-и-rpc-по-назначению), [§4.2](../../dsh-learn/technical-design.md#42-проверенные-интерфейсы-harness-и-безопасность), [§4.3](../../dsh-learn/technical-design.md#43-агентские-возможности-инструменты-скиллы-и-инструкции), [§11](../../dsh-learn/technical-design.md#11-открыто-перед-реализацией); rules of the agent: [AGENT-01–AGENT-09, AGENT-22–AGENT-31](../../../docs/business-logic/plan-and-modules.md); [COURSE-52, COURSE-53, COURSE-72](../../../docs/business-logic/course-structure.md); [QUOTE](../../../docs/business-logic/lesson-steps.md); [ENV](../../../docs/business-logic/code-practice.md); contracts: [what to check on a running DSH](../../../docs/contracts/README.md#что-проверить-на-работающем-dsh), [platform conditions](../../../docs/contracts/conventions.md#платформенные-условия), [DSH question](../../../docs/contracts/conventions.md#вопрос-dsh), [streams](../../../docs/contracts/conventions.md#потоки), [HTTP routes](../../../docs/contracts/conventions.md#http-маршруты), [visibility of tools](../../../docs/contracts/tools.md#размер-и-видимость), [paths from the agent](../../../docs/contracts/tools.md#файлы-и-адреса-от-агента); [README](../../../README.md#verified-host-interfaces) "Verified host interfaces"; `src/client/host-types.ts`; the installed packages of DSH `0.3.0-rc.4` and Better Sidebar `0.36.0`; [trial of typed RPC](../../../docs/research/typed-rpc-and-streams.md)

**Designs:** none: this Task has no panel screen.

**Owns:** TD §1, §2, §4, §4.1, §4.2, §4.3 › Пробы задачи 01 на одноразовом стенде

**Shares:** PRD §13; TD §4.3, §11; rules AGENT, MOD, COURSE, QUOTE, ENV

**Tickets:** about 3.

## Context

The plugin is a placeholder tab. [The README](../../../README.md#verified-host-interfaces) records what that skeleton proved on the stand: the client bundle, the locale service and the Better Sidebar tab. The Task updates the original TD §4.2 and §4.3 from old DSH versions to the target `0.3.0-rc.4`. A previous throwaway plugin proved part of the contracts on an isolated DSH; the rest is a conclusion from code or is still [listed for runtime verification](../../../docs/contracts/README.md#что-проверить-на-работающем-dsh). This Task covers four probe groups.

## Goal

The authors of every later Task know, for DSH `0.3.0-rc.4` and Better Sidebar `0.36.0`, which platform interface they may build on, which one was seen working, and which one is missing together with the Task it blocks.

## Scope

- Correct TD §2 and §4–§4.3 to the target pair. Every claim about an interface gets one of three marks: **seen on a running DSH**, **read in the code** with package, file and line, or **unverified** with the Task it blocks. A package README is documentation, not proof of behaviour.
- Keep the accepted technology of TD §1 unchanged and by name: Docker Engine with the ready-made Exercism Test Runners, a new container for every check, CodeMirror 6 as the editor, Python, Go and TypeScript as the first languages, on macOS, Linux and Windows. This is software on the learner's computer, not the exercism.org service. The mini-MVP of TD §2 proves the runners, not the plugin.
- Run the four in-scope probes on the disposable stand with a throwaway plugin that is not merged. Record the DSH and Better Sidebar versions, the steps, the expected and the actual result in TD §4.2 or §4.3. The other entries stay with their Tasks: [02](02-course-storage-design.md) and [54](54-safe-storage.md) the SQLite domain, two DSH processes and the name of the profile; [05](05-course-library.md) the stream; [08](08-text-step.md), [10](10-media-step.md) and [50](50-slides-illustrations.md) the routes, 50 also the isolation of an illustration; [13](13-agent-course-tools.md) the size of an answer; [17](17-prepare-module.md) and [30](30-solutions-and-corrections.md) the card that hides the key; [28](28-file-answers.md) the upload; [03](03-execution-server-design.md) and [37](37-platforms-updates.md) the container; [41](41-quote-step.md) the quote; [42](42-export-course.md) the link to a package. Tasks 17 and [18](18-long-preparation.md) repeat the end of the executor, [48](48-add-materials.md) the files and 42 the long question on the real tools.
- When a probe contradicts a contract, correct the contract in the same pull request and name the Tasks that use it. When a probe cannot run, the entry stays unverified; it does not become a "works".
- Correct these statements of TD §4.1–§4.3 that the documents or the installed code already contradict:
  - a route of `ctx.webServer.register` is authenticated by default in `0.3.0-rc.4`; TD §4.2 still asks for a manual `ctx.connection.admit`. The check of the owner, the course and the file stays the duty of the plugin;
  - TD §4.1 names the upload of materials as an HTTP use. Materials come only through the agent (COURSE-47), and a file reaches the chat by the attachments of DSH itself, so the plugin has no such route ([differences](../../../docs/contracts/operations.md#расхождения-и-пробелы));
  - TD §4.1 says that names and schemas of the calls are not defined. They are, in the [contracts](../../../docs/contracts/README.md).
- Answer TD §11, second bullet: SDK version and compatibility here; process rights for [Task 31](31-execution-build-consent.md); transport and authentication between the plugin and the execution server for [Task 56](56-closed-container.md), decided in [Task 03](03-execution-server-design.md).
- Open question, with the recommendation that applies until the answer: DSH `0.3.0-rc.4` was found to archive a conversation, not to delete it ([question 36](../../../docs/business-logic/owner-questions.md#вопрос-36), offer archiving under its real name). This Task confirms or refutes the finding.

## Business logic

**Actors.** The implementers read the result. A learner answers the native question; a delegated agent is used to test a refused question and executor identity.

This Task implements no rule. It proves that the platform can carry these:

| Rules | What the platform must allow |
| --- | --- |
| AGENT-01–AGENT-03 | Bundled skills, tools and a short instruction register from the package and work in the current chat, without a profile, a preset or a change of the user's instruction files |
| AGENT-04, AGENT-22 | The plugin can tell that a chat hides a tool, and its registrations disappear when it is switched off |
| AGENT-05–AGENT-09 | A tool knows its conversation and calls the same server code as the panel; the course is always named |
| AGENT-23–AGENT-31 | A plugin tool asks a DSH question with buttons and receives the answer itself. A refusal, a skip, own text, a closed card and a stopped turn are told apart, and an impossible question is an error |
| COURSE-52, COURSE-53 | The panel reads the truth again after a lost event; the server, not an instruction, checks a confirmation |
| COURSE-72 | Whether a plugin can delete or only archive a conversation |
| QUOTE-02–QUOTE-07, QUOTE-19 | Text enters the draft of the current chat without sending, switching the chat or losing the draft and its attachments |
| ENV-08, ENV-18 | A tool can request a DSH permission besides the consent of the learner; the panel needs no form for it |

The owner confirmed AGENT-07, AGENT-22, AGENT-30, AGENT-31 and the conditional outcome for COURSE-72 (question 36). See [Owner answers](#owner-answers). Their implementation and the required platform behavior are separate.

**Edge cases for the probes.** An option whose label ends in «(Recommended)» is preselected; two options with the same label cannot be told apart. An option chosen together with own text is not consent (AGENT-31). After a restart of DSH a chat in program mode shows only `run_code` in its saved request header.

**Different from Stepik.** Nothing: the platform is DSH.

## Data

None: the Task decides on interfaces and stores nothing. The probe plugin uses its own domain and is removed with the stand. Storage is decided in [Task 02](02-course-storage-design.md).

## Contract

This Task owns no operation: it checks the conditions on which all of them stand ([catalogue](../../../docs/contracts/operations.md#операции-по-задачам)).

**Known before the Task starts.** The Task moves these facts, with file and line, into TD §4.2 and §4.3.

| Interface | State for DSH `0.3.0-rc.4` | Used by |
| --- | --- | --- |
| Tab of Better Sidebar `0.36.0` | Seen: `registerTab` also offers the tab in the DSH right sidebar. Read: the component receives `scope`, its conversation, and `visible`; Task 05 looks at both on the stand | 05 and every panel Task |
| Typed RPC (`TypertRemoteService`, `@Remote`, `ctx.remote.$mount`) | Seen, with generated `./typert` and `./remote`, a refused malformed input (`gateway/input-invalid`) and a typed own error. It needs the layout under `packages/` | [45](45-package-rpc-storage.md) builds it and holds the recipe |
| RPC stream | Seen: events continue from a cursor after the socket broke and was opened again. Not seen: recovery by `$stream()` in a browser | 05 |
| `ctx.connection.fetch` | Read: exact paths, `GET`, `HEAD` and `POST`, owner only. Not used by the product: files need prefixes and `PUT` | — |
| `ctx.webServer.register` | Read: exact path or prefix, any method, authentication required by default. The plugin itself must do ranges, limits and the check of the resource | 08, 10, 28, 42, 50 |
| `ctx.storageDomain` with SQLite | Seen: a record survives a stop and a start; one record that fails the schema closes the whole domain. No SQL, index or transaction over records | 02, 54 |
| Answer of the gateway while a service is missing | Read: `gateway/service-unavailable`, `gateway/definition-unavailable`, `gateway/method-unavailable` | 45, 54 |
| `defineTool`, `ctx.tools.register` | Read: input and output schema, `render`, the calling agent may be absent | 13 |
| `AgentToolRegistry.set` | Read; in a separate trial two agents got different sets. Not seen in a conversation | 13 |
| `ctx.userQuestions.ask` | Read: needs a live agent, refuses a subagent, answers with labels, sets no maximum of questions | every action that needs a confirmation, from 13 on |
| `ctx.approval.request` | Read: a DSH permission, refused when nobody can answer | 31, 35, 46 |
| `ctx.skills.registerProvider`, `ctx.systemPrompt.section` | Read. The loader of skills may be absent in a chat | 13, 14 |
| Draft of a chat (`insertQuote`, `requestDraftInitialization`) | Read: client only, inserts without sending. Not seen from a Better Sidebar tab | 41 |

**Probes of this Task.** Each answers with "as the contract says" or with the observed difference.

| Probe | Cases | Contract it proves |
| --- | --- | --- |
| Question from a plugin tool | Consent, refusal, skip, own text, option with own text, closed card (`ASK_CANCELLED`), stopped turn and restart (`ASK_ABORTED`), call from a subagent (`DELEGATED_CALLER`), DSH without an open window; many questions in one card, a question with ten options, several answers allowed (conversations of a deleted course) and a long `detail`: how much can be read and answered at 300 px of width | [DSH question](../../../docs/contracts/conventions.md#вопрос-dsh) |
| Tools by stage | One tool in a new chat, more after its first call, the same set after a restart, and in program mode | [Visibility](../../../docs/contracts/tools.md#размер-и-видимость) |
| End of the executor | End of a turn (`session/event` with the type `turn/end`) with its `reason.kind` for a finished, stopped and failed turn; closed agent (`agent/disposed`); archived conversation, and whether archiving ends the agent. A subagent is recognised as a child of the conversation | [Executor](../../../docs/contracts/tools.md#кто-выполняет-подготовку) |
| Files from the agent | A relative path, a path that the policy of the conversation refuses, an attachment of the conversation, a file changed while it is read | [Paths](../../../docs/contracts/tools.md#файлы-и-адреса-от-агента) |

If tools by stage do not work, all twenty are visible at once; no operation changes. If a question cannot be asked from a tool, every confirmed action is blocked: report it to the owner at once, because AGENT-23 is his decision.

## Dependencies

None. The skeleton and its stand evidence are the baseline.

- Related, not blocking: [Decide how course content and learning state are stored](02-course-storage-design.md) runs beside this Task and owns the storage route.

## Acceptance Criteria

- [ ] Every claim about an interface in TD §2 and §4–§4.3 names DSH `0.3.0-rc.4` or Better Sidebar `0.36.0` and carries one of the three marks; no claim rests on version 0.2 alone, and the three corrections of Scope are made.
- [ ] Each of the four in-scope probes has its versions, steps, expected and actual result in the technical design, or the reason why it could not run and the Tasks it blocks; the list in the contracts README shows the same state.
- [ ] The question probe distinguishes consent, refusal, no answer and an impossible question as the contract does (AGENT-25–AGENT-29, AGENT-31), and a question with many parts can be read whole or its limit is named.
- [ ] TD §11, second bullet, records a sourced decision or names each open part with its Task: compatibility, process rights (31), transport and authentication of the execution server (03, 56). Task 32 consumes the typed client in the panel.
- [ ] Every contract that a probe contradicts is corrected in the same pull request, with the affected Tasks listed.

## Testing

- Compare every cited file and line with the installed packages of the target versions, not with the main branch of their repositories.
- Run the probes on the [disposable stand](../../../docs/TEST-STAND.md) with `--with-model`, because a tool call needs a real turn; afterwards stop it, discard its credentials and remove the probe plugin. This is evidence for a document, not the product check of WORKFLOW.md, which does not apply to a document Task.
- Check the links and `pnpm run check` after the edits.

## Out of Scope

Product code. [Build the package and the typed RPC foundation](45-package-rpc-storage.md) builds the package layout and the typed RPC by its own recipe, [Store courses safely](54-safe-storage.md) the store. [Decide how course content and learning state are stored](02-course-storage-design.md) owns storage, [Close the open questions of the execution server](03-execution-server-design.md) the policy of the runner. Installing the plugin into the owner's DSH is the owner's step.

## Preparation

### Facts from the project

- **Previously observed, not repeated in preparation.** [The skeleton README](../../../README.md#L50-L58) records the Web bundle, native locale service and the right-sidebar tab on DSH `0.3.0-rc.4` and Better Sidebar `0.36.0`. The [typed RPC trial](../../../docs/research/typed-rpc-and-streams.md#L11-L27) records validated unary calls, a typed error, explicit stream continuation by cursor and reading a SQLite record after restart. Its [limits](../../../docs/research/typed-rpc-and-streams.md#L94-L96) exclude a real browser, browser `$stream()` recovery and macOS/Windows. The runner mini-MVP is separate evidence ([TD §2](../../dsh-learn/technical-design.md#2-что-уже-доказал-мини-mvp)), not DSH Learn acceptance.
- **Read in the installed DSH `0.3.0-rc.4` code.** `dsh-host-webserver/src/index.ts:780–805` defaults to required authentication and matches exact paths before prefixes. [TD §4.2](../../dsh-learn/technical-design.md#42-проверенные-интерфейсы-harness-и-безопасность) now records this instead of manual admission; the plugin still authorizes the owner, course and file. [HTTP contracts](../../../docs/contracts/conventions.md#http-маршруты) define the file routes and exclude a plugin route for chat material uploads; the [catalogue](../../../docs/contracts/operations.md) already defines the operations. [TD §4.1](../../dsh-learn/technical-design.md#41-принято-resthttp-и-rpc-по-назначению) now records both boundaries.
- **Read in the installed code: questions.** `dsh-user-questions/src/types.ts:73–86` returns labels and separate custom text; `src/index.ts:347–369,414–415,440–449` checks a supplied live caller, uses no deadline by default and can reject when there is no provider. The plugin contract supplies a live agent and treats a question as distinct from a native DSH permission ([conventions](../../../docs/contracts/conventions.md#L516-L546)).
- **Read in the installed code: visibility, archive and files.** `dsh-tools/src/agent-tools.ts:7–48` gives scopes separate tool sets and preserves their restrictions; visibility is not authorization. `dsh-workspace/src/index.ts:451–489,533–549` exposes reversible archive; the default refuses active work, and the explicit `stopActivity` path requests a stop. A public deletion path for the plugin was not found in the inspected APIs. Preparation did not exercise archive; the [later probe](../../dsh-learn/technical-design.md#пробы-задачи-01-на-одноразовом-стенде) observed turn cancellation, not disposal at archive. `dsh-tool-document/src/index.ts:259–271` is a filesystem-resolution example, not proof that plugin tools can consume all chat attachments. The contracts keep these distinctions in [tool visibility](../../../docs/contracts/tools.md#размер-и-видимость), [executor](../../../docs/contracts/tools.md#кто-выполняет-подготовку) and [files](../../../docs/contracts/tools.md#файлы-и-адреса-от-агента).
- **Read in the installed code: extension and recovery boundaries.** `dsh-skill/src/index.ts:411–443` and `dsh-system-prompt/src/index.ts:550–568` expose disposable registrations. `dsh-api-gateway/src/index.ts:808–860` distinguishes missing service, method and definition. `dsh-client-ui-conversation/src/client/contract/input.ts:192,251,284` declares draft insertion/initialization; this is not evidence of use from Better Sidebar. The panel rereads persisted state after loss of notifications, and the plugin server validates changes and confirmations ([COURSE-52/53](../../../docs/business-logic/course-structure.md#L453-L454), [streams](../../../docs/contracts/conventions.md#L603-L665)).
- **Version and design limits.** The installed CLI manifest confirmed `0.3.0-rc.4`. Better Sidebar `0.36.0` is pinned by [stand layout](../../../scripts/stand/layout.ts#L4-L6) and covered by the recorded skeleton check; no copy of that package was resolvable from the CLI installation or present at the checked disposable package path, so its installed declarations were not re-read here. [Design package](../../design-remaining-2084/coding-agent-current/README.md#L1-L13) and [screen ownership](../screens.md#L14-L62) give no group or component sheet to Task 01. There are no Task 01 snapshots to open. The 300 px question case is a later check of a native DSH card, not a DSH Learn design screen.

### Decided by Dot

- Use only the named version pair as the baseline, without claiming adjacent-version or cross-platform compatibility. Keep prior observations, static code findings and unverified behavior separate. Preparation ran no probes.
- Use the four in-scope probe groups. If a check cannot run, record the reason and affected Tasks. If staged visibility is not viable, use the Task's existing all-twenty fallback without changing operation contracts ([visibility](../../../docs/contracts/tools.md#L1149-L1155)). Do not substitute chat text for a required native confirmation.
- Keep [the existing runner choices](../../dsh-learn/technical-design.md#L8-L18) and the separate ownership of panel, storage and execution work.
- Keep direct service checks separate from model-turn and browser results. Stop browser submissions when the exact workspace cannot be confirmed. OS file denial is not a conversation-policy result; keep the missing boundary open for Tasks 28 and 48 rather than choosing a new access policy here.
- Treat the tested `detail` length as a lower bound, not a platform limit. Keep ordinary Stop, Stop and archive, shutdown, and disappearance of the only browser separate; none substitutes for a coded unavailable result. Do not introduce a timeout or change product behavior based on one bounded run.

### Owner answers

- 2026-12-24 16:02 UTC — Task 03 designs transport and authentication, Task 56 implements the execution server and typed client, and Task 32 consumes that client in the panel. Process rights remain Task 31.
- 2026-12-24 16:10 UTC — **AGENT-07:** Clarify the intended course when the title has several or no matches, to prevent guessing.
- 2026-12-24 16:10 UTC — **AGENT-22:** Disabling the plugin removes its capabilities from chats without deleting courses or chat history. It is not a guarantee about work already started.
- 2026-12-24 16:10 UTC — **AGENT-30:** Require separate native confirmation for changing a plan or course rules, reviewing an attempt, creating a package, starting preparation over and cleaning up unfinished preparation. These actions have consequences to show before committing; ordinary start, resume or retry of preparation does not add a second question.
- 2026-12-24 16:10 UTC — **AGENT-31:** A consent choice accompanied by custom text is not consent. The text may qualify it; clarify and ask again before changing data.
- 2026-12-24 16:10 UTC — **COURSE-72 / question 36:** If public deletion is unavailable and archiving is available, offer a separately and explicitly chosen **Archive conversations** action. Do not archive by default or call it deletion; explain that the conversation history remains. This settles the product choice, not the probe result.
- 2026-12-24 16:22 UTC — The owner permitted the standard private browser sign-in flow, only inside the disposable probe driver, because native questions need an authenticated UI. The browser uses its own stand profile. No sign-in URL or token may leave this flow. The owner also confirmed one-time wider access for the standard stop command to verify the disposable process's ownership.

## Comments

- 2026-12-24 16:02 UTC — Owner confirmed Tasks 03 and 56: Task 03 designs transport and authentication, Task 56 implements the execution server and typed client, and Task 32 uses that client in the panel.
- 2026-12-24 16:04 UTC — Claimed by dsh-learn-roadmap-01 spec on branch `task-dsh-learn-roadmap-01`.
- 2026-12-24 16:10 UTC — Owner confirmed AGENT-07 to avoid guessing the course, AGENT-22 to preserve data without promising an outcome for active work, AGENT-30 to confirm consequential actions without a second question for ordinary start/resume/retry, and AGENT-31 to clarify a possible qualification before changing anything. Confirmed COURSE-72 as explicit, accurately named archiving only if supported, with no automatic archive. See [Owner answers](#owner-answers); no platform capability was verified by this discussion.
- 2026-12-24 16:22 UTC — The owner explicitly allowed private scripted browser sign-in on this disposable stand and a one-time wider permission for its standard stop command. The standing prohibition on credential files and on access to other stands is unchanged.
- 2026-12-24 16:26 UTC — **Superseded owner decision:** MOD-45 was withdrawn from Task 01, including the source-of-turn probe; course generation stays with the chat agent using the plan and skill. The five other decisions stand. The separate change to the rules and contracts follows the merge of Task 01 and does not block this Task.
- 2026-12-24 16:32 UTC — [Documented the attempt](../../dsh-learn/technical-design.md#пробы-задачи-01-на-одноразовом-стенде): confirmed DSH `0.3.0-rc.4`, Better Sidebar `0.36.0`, throwaway plugin activation and private sign-in. The driver stopped before the first prompt at exact model selection; a browser retry was not approved. The four in-scope groups remain unverified. No confirmation substitute was introduced. The disposable stand was stopped and reset, key absence was checked by existence only, and the throwaway plugin was removed. No product acceptance or lasting stand update applies.
- 2026-12-24 16:43 UTC — [Retried the four in-scope groups](../../dsh-learn/technical-design.md#пробы-задачи-01-на-одноразовом-стенде) without a permission escalation. Direct tool answers were observed in five forms, and ten choices and a valid two-part answer at 300 px; long detail and errors when the question cannot be asked were not established. The tool set changed `0->1` and the extra tool ran in an interrupted setup; executor completion and cancellation were observed. The file fixture returned `unknown` for three cases, with no attachment test. The acceptance criteria are not all met. The stand was stopped and reset, credential-file absence checked, and the temporary plugin removed.
- 2026-12-24 16:57 UTC — `dsh-learn-roadmap-01 spec 2` continued `dsh-learn-roadmap-01 spec` from `bd7837c` on the same claim; evidence commit: `docs: record task 01 service probes and limits`. [The TD records the results](../../dsh-learn/technical-design.md#пробы-задачи-01-на-одноразовом-стенде): question error codes in direct service checks, exact synthetic parent and disposal, relative read, OS denial and file-version change. The workspace gate blocked new browser submissions; pending-question lifecycle, stage recovery, turn failure, archive, conversation-policy denial and attachment remain unverified. Confirmed the superseded decision is absent from scope, Glossary and ADR; the separate rules cleanup is not part of this commit. Stand stopped, reset with `--discard-credentials`, credential absence checked by existence only, temporary plugin removed. The Task stays claimed.
- 2026-12-24 16:59 UTC — Evidence commit `b3a50bc15c4000d71c82756fb2c23c15743f61ff`: `pnpm run check` passed (130 node/client and 26 offline stand tests); `git diff --check` passed; 292 local Markdown links and anchors checked without errors. No package contents changed, so `check:package` does not apply. The native-question acceptance criterion is still incomplete; the missing browser cases are not a failure of the tool-to-question call itself.
- 2026-12-24 17:05 UTC — Owner requested agent-browser and authorized an official npm install only in a temporary directory in this Task's worktree, using the existing disposable stand sign-in boundary. Continue the document step in `dsh-learn-roadmap-01 spec 2` from `5e7e3fb`; no new claim or change to the running DSH.
- 2026-12-24 17:17 UTC — [Browser continuation](../../dsh-learn/technical-design.md#пробы-задачи-01-на-одноразовом-стенде): agent-browser `0.45.1` verified the canonical workspace and exact Terra model, 3146 characters visible by scrolling at 300 px, `ASK_CANCELLED` on dismissal and `ASK_ABORTED` on stop-and-archive and on stand restart. Ordinary Stop was unavailable while waiting. The live-agent question with no browser did not settle during the bounded observation; only cleanup aborted it. The coded answer and error distinctions are observed, but full pending-question coverage is incomplete. Fixture, local CLI, and isolated browser removed after standard stop and credential-discard reset; checked credential absence by existence only. Status remains claimed.
- 2026-12-24 — `dsh-learn-roadmap-01 build`, independent document review: base `2af9becb53eda5232bf18139ca50c34f685ba5ae` merged without conflicts; reviewed `743caf05aba6f9ab8395c20bee803507ac628319`. **Spec (2 findings):** the contracts README still assigns the withdrawn turn-source probe to 01 (line 210), and TD line 163 has unmarked interface claims without exact sources. **Standards (4 findings):** COURSE-72 and the native-question status disagree across rules and contracts; TD lines 175–205 lack safe locators for run evidence; TD lines 140 and 163 mix or omit evidence classes and source citations; Task source ranges and the contracts verification matrix retain stale references. No fixes in this review step. MOD-45 remains historical only in this Task and absent from Glossary and ADR; normative cleanup is deferred. The five other owner answers and assignments 03/56/32 remain unchanged.
- 2026-12-24 — **Decided by Dot:** criterion 3 is met as written, not the entire probe matrix. TD lines 179 and 197–205 distinguish consent, refusal and no answer in the browser; closing returned `ASK_CANCELLED`, and restart and Stop and archive returned `ASK_ABORTED`. Direct service checks (TD line 188) separately returned `DELEGATED_CALLER` for a live synthetic delegated caller and `NO_PROVIDER` without an agent or answerer; these are not browser results. Two parts were answered at 300 px, with all 3146 characters across 80 paragraphs of the first part readable by scrolling, a tested lower bound rather than a maximum. Ordinary Stop was unavailable while waiting. A live agent without a browser waited throughout the observed 15 seconds and only cleanup aborted it; this does not establish impossibility or a timeout. No new probes or product check; neither stand was used. `pnpm run check` exited 0 (130 node/client and 26 offline stand tests, 0 Markdown lint issues); 295 local links and anchors checked without errors; `git diff --check` exited 0. No package contents changed. Task remains claimed; fix findings and re-review before any pull request.
- 2026-12-24 — `dsh-learn-roadmap-01 build`, fix step for the review of `89192aa`. Spec: removed the withdrawn turn-source probe's 01 assignment from the runtime matrix; classified the TD scope and loader claims and cited the installed source. Standards: recorded the already approved COURSE-72 choice in its owning rule and aligned the native-question evidence and citations; added safe locators and exact synthetic outputs for the retained probe records; separated RPC artifact generation from runtime mounting and calls; corrected stale source references and aligned the matrix with the observed and open cases. Normative MOD-45 text, the five owner decisions, 03/56/32, scope and acceptance criteria are unchanged. The first aggregate check failed on TD ownership for a new heading; the evidence block now stays within the existing owned subsection.
- 2026-12-24 — **Decided by Dot:** keep evidence excerpts and relative locators in the existing TD subsection, not raw logs in Git. Separate retained output from the contemporaneous record of UI geometry, preflight, duration and cleanup; do not infer missing measurements, re-run the stand or reclassify the windowless wait. Sidebar declaration lines are from the prior types check and cannot be rechecked from the available installation. Criterion 3 remains met at its stated scope; ordinary Stop, broader lifecycle and the other documented limits remain open. No product or package edits, no new probes. Task remains claimed; the next review waits for instruction.
- 2026-12-24 — `dsh-learn-roadmap-01 build`, second independent review. Fresh `origin/main` remained `2af9becb53eda5232bf18139ca50c34f685ba5ae`; reviewed `b20fdf54de9df16d9da9934d2b9d35273ac83f9b` without another merge. **Spec: not clean (3).** Medium: the executor summary in `docs/contracts/tools.md:199` drops deletion as a stop trigger, inconsistent with OP-33 and `docs/contracts/creation-course.md:2687`; Stop and archive did not contradict that rule. Low: TD line 155 does not mark or source `context(...)`; low: TD line 180 and the runtime matrix do not report the initial one-tool visibility or explicitly mark it unverified for Tasks 13, 17 and 30.
- 2026-12-24 — **Decided by Dot:** criterion 3 remains satisfied, not the full matrix. Browser answers, dismissal and cancellation are distinct; 3146 characters in the first of two parts at 300 px are a tested lower bound, not a maximum. `DELEGATED_CALLER` and `NO_PROVIDER` are from direct service checks; no ordinary Stop was available during a pending question, and a live agent without a browser waited through 15 seconds until cleanup, not immediate unavailability. Better Sidebar declarations remain prior evidence only, unavailable for recheck. Keep the five owner decisions and 03/56/32, treat archive as explicit and conditional, and leave normative MOD-45 to its separate change. No new probes or changes to the product or stands.
- 2026-12-24 — **Standards: not clean (2).** Medium: TD citations in `docs/business-logic/plan-and-modules.md:298,568,575` and `docs/business-logic/course-structure.md:454,513,515` still resolve to unrelated lines after the TD changes. Low: the retry advice for `no-answerer` in `docs/contracts/conventions.md:241` treats an open browser as the retry condition, not established by the scoped answerer code or the recorded no-window case at line 544. Retained fixture markers match the excerpts; no additional measurements were inferred. On the reviewed head, `pnpm run check` exited 0 (130 node/client tests, 26 offline stand tests, 0 Markdown lint issues); 1168 local links and anchors checked, 0 errors; `git diff --check` exited 0. No package contents changed, so `check:package` does not apply. This record changes Comments only. Task remains claimed; no pull request until a fix step and clean re-review.
- 2026-12-24 — `dsh-learn-roadmap-01 build`, bounded fix step from `d5a579a`. Restored the OP-33 stop on actual conversation deletion or agent disposal without `turn/end` (`stopped` / `executor-lost`), distinct from the observed cancellation during Stop and archive. Classified `ctx.systemPrompt.context(...)` as read in the installed DSH `0.3.0-rc.4` source, separate from runtime results. Marked initial one-tool visibility unverified for 13/17/30 in TD and the matrix: retained markers show a stage change and the extra tool call, not the initial count. Corrected `no-answerer` retry guidance to require an available answerer for the new request; a pending question is not an unavailable one.
- 2026-12-24 — **Decided by Dot:** preserve the existing rules and their source intent. Of 205 repaired inbound TD citations, 197 point to the exact relocated source text and eight were matched to the replacement section, line or owning contract. Added direct contract citations for cleanup recovery and the last deletion record. Existing normative MOD-45 text, owner decisions and acceptance criteria are unchanged. Link audit: 3358 local links and anchors, with 40 unchanged missing targets in the historical design handoff and no new missing destinations; 62 external links not fetched. `pnpm run check` exited 0 (130 node/client and 26 offline stand tests, 0 Markdown lint issues); `git diff --check` passed. No product or package changes, no new probes. Task remains claimed and awaits explicit instruction for the next review.
