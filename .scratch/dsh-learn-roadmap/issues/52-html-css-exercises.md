# 52: Solve HTML and CSS exercises

**Stage:** Stage 4: practice with code execution

**Blocked by:** 23, 30, 32, 68, 75

**Issue:** #58

**Status:** needs-triage

**Sources:** [PRD](../../dsh-learn/prd.md) §9.1, §9.1.1; [technical design](../../dsh-learn/technical-design.md) §5, §6; [HTML and CSS](../../../docs/business-logic/code-practice.md#html-и-css): WEB; [exercises](../../../docs/business-logic/exercises.md#общие-правила-заданий): EX-02, EX-05, EX-08, EX-14, EX-18–EX-20, TEXT-04; contracts [answers by type](../../../docs/contracts/exercises.md#ответ-по-типам-заданий), [results by type](../../../docs/contracts/exercises.md#результат-по-типам-заданий), [`resetDraft`](../../../docs/contracts/exercises.md#resetdraft), [`learn_module_write:step`](../../../docs/contracts/creation-course.md#learn_module_writestep), [frames without network](../../../docs/contracts/conventions.md#изоляция-иллюстрации); types [WebForm](../../../docs/contracts/entities/practice.md#webform), [WebKey](../../../docs/contracts/entities/server-only.md#webkey), [WebRule](../../../docs/contracts/entities/server-only.md#webrule); `.scratch/dsh-learn/stepik-task-types-reference.md`; [screens](../screens.md), [DESIGN.md](../../../DESIGN.md) tokens and components, [design package](../../design-remaining-2084/coding-agent-current/README.md); [trial of the selectors](../../../docs/research/formulas-and-selectors.md#selectors-of-html-and-css-exercises)

**Designs:** C-12

**Owns:** rules WEB

**Shares:** PRD §9.1; screens C-12; rules CODE, EX

**Tickets:** about 4–5.

## Context

The owner split the former Task 36 into data, SQL and HTML/CSS exercises, in this order (2026-12-24). [Task 32](32-run-submit-code.md) built the CodeMirror 6 editor with autosave for one program. HTML and CSS are two texts of one answer, they are shown and not run, and the documents propose to check them on the plugin server by a closed list of rules (WEB-05). So this type works for a learner who refused the execution environment as well.

## Goal

The learner edits HTML and CSS in two tabs, looks at a preview that can reach neither the panel nor the network, and submits the work for a check by the rules that the condition names, with or without the execution environment.

## Scope

- **Panel.** React components inside the DSH Learn tab of Better Sidebar `0.36.0`; [platform rules](../map.md#panel-platform).
- **The step** for the type `web`: condition with its rules in words, tabs «HTML» and «CSS», «Предпросмотр» with «Обновить предпросмотр», «Отправить на проверку», scoring and success texts, result. The path of a submission is that of [Task 21](21-choice-exercises.md).
- **Editor:** CodeMirror 6 of Task 32 with `@codemirror/lang-html` and `@codemirror/lang-css` (both MIT). No list of languages, no run, no input.
- **Preview** in the browser only, from the text in the editor, without a request to the server.
- **Check** on the plugin server: both texts are parsed, never executed, and the rules are applied. Neither Docker nor a browser nor a language model takes part. Proposal for the parsers, after a trial with Node 24: `parse5` (MIT) reads HTML as the standard says, `css-tree` (MIT) reads CSS. Elements are found by a search of our own in one pass over the page: for each element it is known which first parts of a selector ended at it or above it, so the time is the number of elements times the number of parts. A test repeated within a part (`.a.a`) counts once, and elements without classes or attributes skip those tests: without both the allowed limits came near 1 second. The library `css-select` is not used: it goes through the ancestors again and needed 1.6–2.3 s for `x div div` on 1 000 nested elements. A regular expression over the text is no check.
- **Preparation:** the kind `web` opens for the agent in the skill of [Task 17](17-prepare-module.md). The name of the kind also joins the list of the planning skill of [Task 16](16-plan-from-sources.md).
- Sheet C-12 (`e24280e9-9035-8039-8008-eaad061a8f29`) shows the form; there is no full screen, so only the look of the full step is open ([screens](../screens.md#requirements-with-an-interface-and-no-screen)). Follow the `CODE` step of Task 32. The sheet shows both files at once as an overview; the panel shows one tab at a time. Match density and shapes; only the palette differs, and the layout follows the width of the panel.
- Where sheet and rules differ, the rules win: «результат соответствует образцу» does not say what is checked. The scoring text names the rules, because PRD line 327 asks for the success condition before sending.
- No question of the owner blocks this Task. WEB-05, WEB-06 and the exact meaning of the four rules are proposals and can still change.

## Business logic

**Actors.** The learner writes, looks and submits. The browser draws the preview. The plugin server applies the rules and counts points. The agent prepares condition, rules and a reference, and explains results in the chat; its opinion and the look of the preview give no points.

| Rules | What this Task does |
| --- | --- |
| WEB-01 | Two tabs, a preview that is renewed by its button, and a separate submission. The preview costs nothing and changes no progress |
| WEB-02 | The preview has no scripts, no network and no access to the panel, whatever the learner writes or pastes |
| WEB-03, EX-05 | The check applies rules to structure and styles that the condition names. A picture is not compared |
| WEB-07, GENX-05 | The rules are proved before the exercise is ready: by the reference, another correct page, wrong pages and the initial texts |
| WEB-04, EX-08, EX-20 | The maximum for all rules, otherwise 0. With groups set in advance each complete group gives its points; the number of complete groups is shown, not the place of the mistake |
| WEB-05, ENV-03, ENV-06 | No execution environment: the exercise is prepared, opened and checked with the practice switched off and without Docker |
| WEB-06, EX-35 | A closed set of selectors, and at most 1 second for the check of an answer. A check that takes longer is a technical failure and costs no attempt |
| CODE-09, EX-14, EX-46 | Both texts are saved as one draft while the learner types and survive every error |
| CODE-11, CODE-25 | «Сбросить код» returns both initial texts after a confirmation; attempts stay |
| CODE-35 | Both tabs are highlighted |
| EX-02, EX-10 | Maximum, scoring and success condition stand in the step. Two empty texts are not sent; one empty text is allowed |
| EX-18, EX-19 | Rules in their exact form and the reference never reach the browser; a message to a wrong answer names neither |
| EX-27, EX-41 | An answer to an earlier version is refused without an attempt and shown apart from the new form |
| NAV-46 | One loading indicator per request: the button of the submission. The preview needs none |

Proposals in this section, not confirmed by the owner: WEB-02, WEB-03, WEB-05, WEB-06, WEB-07, CODE-25, EX-35, EX-46, EX-18, EX-27, EX-41, TEXT-04.

All rules of the group WEB are implemented here.

**States.** Those of the form in Task 21; there is no run and no state for a missing environment. The preview has its own small state: up to date, or older than the text («Обновить предпросмотр» is then marked). A new preview replaces the old one as a whole; reset and another version clear it.

**What the four rules mean** ([contract](../../../docs/contracts/entities/server-only.md#webrule)). The list is closed: another kind is refused.

| Rule | Passed when | Exactly |
| --- | --- | --- |
| `element` | From `minCount` to `maxCount` elements match the selector; `null` is no upper bound. 0 and 0 mean that none may be there | Elements are counted in the parsed document. The parser adds `html`, `head`, `body` and `tbody` itself, so an `element` rule that only asks for one of them to be there is always true and proves nothing: the skill tells the agent not to write it, and a group of such rules alone is refused, because nothing fails it. Rules `attribute`, `text` and `style` about them are allowed |
| `attribute` | Elements match, and each has the attribute, with this value if one is given | Names in any case, values exactly |
| `text` | At least one matching element has this text | The text of all its children, spaces as in TEXT-04, case counts |
| `style` | In the learner's CSS the rule with this selector declares the property with this value | Selectors are compared after removing needless spaces; `h1, h2` counts for each. The last declaration wins. Values ignore needless spaces and case, and `#abc` equals `#aabbcc`. Another notation is another value (`red` and `#f00`), so the condition names the notation. Names of elements are compared without case, classes, identifiers and values of attributes with it. `!important` is not part of the value and does not change which declaration is the last one. Rules inside `@media`, styles in HTML and inheritance do not count |

**Example.** Condition: a heading of level 1 with the text «Привет!» inside `main`, its colour `#4176e6`, 2 points for all. `<main><h1> Привет! </h1></main>` with `h1{color:#4176E6}` gets 2 of 2. The same page with `style="color:#4176e6"` in the HTML looks alike and gets 0, because the condition asks for a rule in the CSS.

**Edge cases.** HTML with mistakes: it is read as a browser would read it and is no refusal. CSS with a mistake: the broken declaration is dropped, the rest counts. A `<script>`, an event attribute or an outside address in the answer: accepted as text, never carried out, and it fails no rule by itself. A learner uses another selector for the same element (`main h1` instead of `h1`): the rule is not passed, so the condition names the selector wherever a `style` rule exists. Thousands of nested elements: the check has a limit of time and does not hold up DSH. The practice is switched off or the environment removed: nothing changes for this step. The text changed during the check: the submitted one is graded.

**Different from Stepik.** The help of Stepik says only that students write structure and style of a document. The separate preview comes from sheet C-12. No outside images, fonts or scripts in the preview: it would tell an outside server about the learner.

## Data

| Name | Fields that matter here | Stored or derived |
| --- | --- | --- |
| [WebForm](../../../docs/contracts/entities/practice.md#webform) | `starterHtml`, `starterCss` | Stored in the step version |
| [WebKey](../../../docs/contracts/entities/server-only.md#webkey) with [WebRuleGroup](../../../docs/contracts/entities/server-only.md#webrulegroup) and [WebRule](../../../docs/contracts/entities/server-only.md#webrule) | `groups` with `groupId` and `rules`; `referenceHtml`, `referenceCss` | Stored in the check version, server only |
| [WebAnswer](../../../docs/contracts/entities/practice.md#webanswer) | `html`, `css`, always both | Stored in draft and submission; long texts as files |
| [GradingRule](../../../docs/contracts/entities/practice.md#gradingrule) | `exact`, or `groups` with `points`, `requiredForSuccess`, `minPoints` | Stored |
| [CheckResult](../../../docs/contracts/entities/practice.md#checkresult) | `points`, `success`, `message`, `comment`, `correctParts` with groups, `assessedBy: 'formal'` | Stored with the submission |
| [ExerciseView](../../../docs/contracts/entities/practice.md#exerciseview) | `practice: null` | Derived: the type needs no environment |

The preview is stored nowhere. No new table. The strict forms that this Task adds ([rule of the map](../map.md#order-of-work)): `web` in the step, its key with rules and samples in drafts of steps and in the check, and its answer in drafts and submissions.

## Contract

This Task owns no operation. It adds the type `web` to these:

- `getStep` (Task 08): the form with both initial texts, `practice: null`, without rules and reference.
- `saveDraft` (Task 12): the answer `web` with `html` and `css` whole, each up to 256 KiB. An unfinished page is saved too.
- `resetDraft` (Task 21): both initial texts. The panel asks for the confirmation; `languageProfileId` is refused.
- `submitAnswer`, `resolveSubmission` (Task 21): `answer-empty` when both are empty, `answer-format` above the limit. `practice-unavailable` never comes for this type. Both texts together stay far below the 4 MiB of a request.
- `learn_module_write:step` (Task 17): the task `web`, table below.
- `learn_module_write:check` (Task 17): the check `answers` applies the rules to the reference and to every correct page, which must get the maximum and success, and to every wrong page and the initial texts, which must not reach success. With groups each group is failed by at least one wrong page or by the initial texts. The check of the reference, of each sample and of the initial texts takes at most half of the limit of time, otherwise it is not passed. `code` is not used, and no environment is needed.
- `learn_regrade_propose:check` (Task 30): past answers are checked again by the same function.
- `learn_solution_read:dispute` (Task 30): the key with rules and reference for the agent.

**Input of the task `web`** ([types](../../../docs/contracts/tools.md#запись)); all fields are required.

| Field | Limits |
| --- | --- |
| `starterHtml`, `starterCss` | Up to 256 KiB each, may be empty |
| `ruleGroups` | One list of rules without groups, one list per group of `grading` with them; no list is empty |
| `selector` in a rule | Type, `.class`, `#id`, `[name]`, `[name="value"]`, the descendant, the child `>` and lists with commas. Parts may stand together, as in `p.intro[lang]`. Pseudo-classes, `*`, `+` and `~` are refused with `format` when the step is written. At most 200 characters, and 4 parts joined by a space or `>` in each element of a list; at most 50 rules and 400 parts in all selectors of one exercise, every element of a list counted; more is `too-long` |
| `referenceHtml`, `referenceCss` | Up to 256 KiB each |
| `grading` | `exact` or `groups` |
| `answerSamples` | Up to 20, each with `correct` and `values` of two texts, HTML and CSS. At least one correct page other than the reference, written only from the condition, and one wrong page with a typical mistake |

The skill tells the agent: write each rule into the condition in words, with selector and notation; check only what the lesson taught; write the other correct page from the condition alone, without looking at the rules.

**The check as a function:** two texts and the groups in, one yes or no per group out. It has no access to files, network or time, and gives the same answer on every system. It runs in a worker thread with a limit of 1 second, like the [patterns of a text answer](../../../docs/contracts/entities/server-only.md#textkey) of [Task 23](23-other-task-types.md), because rules can come from an installed package. An exceeded limit is a technical failure, `checker-error`, and costs no attempt.

**The preview** (proposal, to be proved here):

| Layer | What is set |
| --- | --- |
| Frame of the page | `srcdoc` built from both texts; the CSS is put in so that `</style` in it cannot end the element, and the preview and the check read the same two texts. An empty `sandbox` without any permission, `referrerpolicy="no-referrer"` |
| Policy inside, before the learner's text | `default-src 'none'; style-src 'unsafe-inline'; img-src data:; form-action 'none'; base-uri 'none'` |
| Outer frame | A page of the panel with `frame-src 'none'`, so that a link cannot lead the inner frame to an outside address |
| Exchange | No messages in either direction |

The preview has a white ground in every theme: it shows the learner's page, not the panel. It has a title for screen readers, and the keyboard can leave it.

**Lists:** none. **Events:** `submission`, `progress` and `draft` as in Task 21.

## Dependencies

- Blocking: [Accept milestone 5: code and large materials](68-accept-code-large.md). The owner tries the milestone before; his remarks may change this Task.
- Blocking: [Run and submit code in the panel](32-run-submit-code.md) supplies the CodeMirror 6 editor with autosave, reset with confirmation and highlighting. The execution environment itself is not needed.
- Blocking: [Answer the other Stepik task types](23-other-task-types.md) supplies the worker thread with its limit of time.
- Blocking: [Ask for the full solution and correct a wrong check](30-solutions-and-corrections.md) supplies the dispute and the review of past answers after a corrected check.
- Inherited: [Answer single and multiple choice exercises](21-choice-exercises.md) supplies the path of a submission; [Prepare a module when the learner starts it](17-prepare-module.md) the writing of steps.
- Related: [Solve SQL exercises](51-sql-exercises.md) comes before this Task in the owner's order and does not block it. [See slides and interactive illustrations](50-slides-illustrations.md) proves a stricter frame for foreign files with scripts; whichever comes first supplies the test server for the other.

## Acceptance Criteria

- [ ] The learner edits both tabs, renews the preview and submits. The preview creates no request, attempt or progress, and both texts survive an error, a reload, a restart and a change of the tab (WEB-01, EX-14).
- [ ] A page that tries scripts, event attributes, outside images, styles and fonts, forms, links, a redirect and reading the panel reaches neither the panel nor the outside server of the test, in every browser where the preview is on. Chrome and Firefox are required, Safari joins after the same test on a Mac (WEB-02).
- [ ] The result follows only the rules of the condition: each of the four kinds passes and fails as in the table, two pages that look alike may differ, and two that look different may both pass. Full work gives the maximum; groups give their points and the number of complete groups. An exercise whose rules the initial texts or a wrong page pass, or a correct page fails, is not published (WEB-03, WEB-04, WEB-07, GENX-05).
- [ ] With the practice refused, unanswered or broken and without Docker the exercise is prepared, opened, saved and checked in the same way (WEB-05).
- [ ] The browser gets neither rules nor reference before or after a result. Tabs, editor, preview and result work with the keyboard in all four themes, with at least 3:1 contrast of borders, state and focus (EX-18, EX-19).

## Testing

- Table-driven tests of the check: every kind with a pass, a fail and no match; broken HTML and CSS; lists of selectors; `H1` and `h1`, `p.intro[lang]`, `!important`; `</style>` in a comment of the CSS; repeated declarations; `#abc`; an attribute without a value; Cyrillic text and spaces; `@media`; groups with a required one.
- A test of the proof: initial texts that pass already, a wrong page that passes, a correct page with `main h1` that fails, a group that nothing fails: all refused.
- A test of the limits: 50 rules with 400 parts together on 256 KiB of HTML — nested and flat, with and without closing tags, lists of many short elements and of few long ones — end within 1 second. 401 parts are refused. 256 KiB of broken CSS (`}{;:` repeated, 9 s in `css-tree` 3.2.1) give `checker-error` after 1 second; the worker is stopped, another request is answered meanwhile, and no attempt is spent.
- A comparison of the search with `css-select`, as a tool of the test only, on every allowed form of a selector.
- Service tests: refusals, reset, an answer to an earlier version, a corrected check with past answers, and the whole path with the choice of the practice `disabled`.
- The preview in a real browser with an own outside server that must receive no connection. jsdom proves nothing here. A browser that was not tested, or in which one trial gets through, is no proof: the preview is off there, with a line that says so, and the exercise can still be answered and checked.
- Component tests through `apply(ctx)`: tabs, keyboard, a narrow panel, the mark of an old preview. Compare with sheet C-12.
- On the worker stand with a real model: one prepared exercise with groups, solved wrongly and rightly. Run `pnpm run check`.

## Out of Scope

JavaScript exercises in the browser, comparing pictures, computed styles, outside libraries and several files are not built. Programs belong to [Run and submit code in the panel](32-run-submit-code.md), queries to [Solve SQL exercises](51-sql-exercises.md), data files to [Solve data exercises](36-web-data-exercises.md). Interactive illustrations with scripts are [See slides and interactive illustrations](50-slides-illustrations.md).
