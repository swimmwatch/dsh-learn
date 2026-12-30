# Milestones and acceptance

The owner tries the product after each of the six product milestones (2026-12-26). [WORKFLOW.md](../../WORKFLOW.md#milestones-and-acceptance) holds the rules; this file holds the steps, the stand and the texts. The [final documentation acceptance](#final-documentation-acceptance) is separate.

An acceptance is a Task of the [map](../../.scratch/dsh-learn-roadmap/map.md#order-of-work), numbers 64–69. It is blocked by every Task of its milestone. The first Tasks of the next milestone, those that come from remarks included, are blocked by both the acceptance and the refactoring (owner, 2026-12-27), so the queue itself stops Dot.

## Steps

1. **Claim** the acceptance Task together with the [refactoring](refactoring.md) of the milestone: no other Task run is active, and none starts until both are resolved, except the parallel Tasks into which the refactoring divides its work. The card goes to `В работе`.
2. **Prepare.** Start the [acceptance stand](#acceptance-stand) from `origin/main`. A Session goes through the whole script of the Task there and prepares the data that the script needs. It adapts the script to the outcome entries of the merged Tasks (`What the owner can try`). A step that fails is corrected before the invitation, as tickets of this Task by the route of a larger Task from step 4 on.
3. **Invite.** Move the card to `Приёмка` and send the [invitation](#invitation), one message.
4. **Wait.** Dot answers questions, restarts the stand on request and writes the owner's remarks down in his words under `## Remarks`. After the invitation Dot sends the Session `/reconcile-tasks DSL-<NN> read`, which changes no Task. Beside this and the refactoring nothing is implemented, planned or merged, corrections included. The stand keeps the build of the invitation, whatever the refactoring merges. A reminder goes out once per `reminder_hours`. Silence, an interim remark and a good impression are no acceptance.
5. **Sort.** When the owner says that this is all, Dot sends `/reconcile-tasks DSL-<NN> read` with his remarks and then answers with one list. Every remark gets one line: what he said, the decision, where it goes.

   | Decision | Meaning |
   | --- | --- |
   | Added to a Task | An existing later Task gets the correction, another rule, scope or criterion |
   | New Task | No later Task covers it: a defect, a difference from the design or a wish. Dot proposes the milestone and what it moves |
   | No change | Dot says why; the owner decides |

   Dot adds the later Tasks that become wrong or superfluous by the remarks, and the questions that the reading leaves to the owner. The list says that the milestone closes with his confirmation. The owner confirms or changes it. Nothing in it starts before his answer.

   **Corrections are later Tasks, never work inside the acceptance** (owner, 2026-12-27). A new Task for a correction stands first in the next milestone, and every Task that builds on the same place is blocked by it: a wrong button is corrected before the next screen uses it. After the last milestone the corrections stand before the release and are shown to him once more. Only when a defect keeps the owner from trying the rest does Dot ask him whether to correct it at once.
6. **Change the plan** in one pull request, sources first: PRD, business rules, contracts and designs, then the descriptions of the Tasks and the map. It changes documents only and need not wait for the refactoring. A new roadmap Task takes the next free number, the [description template](task-description-template.md) with the remark in the owner's words, a GitHub issue, a milestone, its blockers and a card. For milestone 6, use the [final product baseline rule](#final-documentation-acceptance) for corrections after its closure. In the same pull request `/reconcile-tasks DSL-<NN> correct` brings every open Task in line with the remarks and the findings. `tests/tooling/roadmap.test.ts` passes. The Task stays `claimed`; this pull request says `Refs #<issue>`, never `Closes`, and the branch `task-<id>` stays after the merge: closing the issue would open the next milestone early.
7. **Close** when the list is confirmed, or the owner wrote «принято» without remarks, the changed plan and the refactoring are merged, `/reconcile-tasks DSL-<NN> close` left nothing open, and a Session passed the whole script on that build. Dot sends him the list of changed and new Tasks, one line each, and asks him again only about a step that behaves differently than on his stand or a question that `close` still leaves to him. Only the owner's own words resolve the Task; the entry quotes them with their time, and the pull request with this entry is the only one that says `Closes #<issue>`. After verifying that merge, use [final cleanup and receipt](task-runs.md#final-cleanup-and-receipt) for the acceptance stand and other owned resources before taking the first Tasks of the next milestone.
8. **Show the corrections** in the next product acceptance: its script begins with them.

## Final documentation acceptance

**Final product baseline.** In Task 69, record the owner-confirmed list of any product corrections required for the final build, or record that none are required. After 69 and 76 resolve, use the existing [small-Task route](../../WORKFLOW.md#route-small-task) for eligible corrections outside the roadmap milestones. If a correction is too large for that route, obtain an approved plan for it before proceeding. Task 92's `Starts when` condition requires a resolved record and passing evidence for every listed correction, with the correction commits in the final build; unknown or pending work keeps 92 waiting. Mirror the condition in its issue body. Its native and Markdown `Blocked by` sets still name only the two product milestone gates, 69 and 76.

Task 93 is the last milestone gate. Claim it alone after Task 92 is resolved; 92 waits for both gates of milestone 6 and any required final product corrections. Use the site built locally for the final product revision recorded by 92. Preview it privately without the DSH acceptance or lasting stand, a model or a public deployment. Check the preview and send a short Russian invitation with the actual review steps, omitting the product refactoring and next-milestone text. Move the card to `Приёмка` while the owner tries it; no other Task runs beside it.

The owner follows the installation and first-course instructions against the final product, checks the user and developer navigation, links and search, narrow and wide layouts, both themes and the supported locales. Record remarks as usual; make no changes while the owner is trying the site. Once the owner confirms the documentation corrections, return the card to `В работе` and handle them as scoped tickets of Task 93 with normal review and checks. Any correction PR says `Refs #166`, not `Closes`; keep the Task branch, rebuild and verify the site, then return to `Приёмка` and show the corrected pages. Only the PR recording explicit «принято» or equivalent for the reviewed site revision, with the owner's words and time, says `Closes #166`. This does not release the product or authorize publication; public hosting and publication need a separate decision after acceptance.

After the closing merge is verified, use [final cleanup and receipt](task-runs.md#final-cleanup-and-receipt) for the private preview and its temporary access. A correction merge is not a closing merge and does not trigger this cleanup.

## Acceptance stand

Its own worktree and port 43183, so that no Task run and no lasting stand touches it. The model answers through the key that `--with-model` copies; the sample course is there as the [README](../../README.md#test-stand) describes.

```sh
git -C ~/workspaces/dsh-learn worktree add --detach ~/workspaces/dsh-learn-worktrees/acceptance origin/main
cd ~/workspaces/dsh-learn-worktrees/acceptance && pnpm install --frozen-lockfile
pnpm run stand start --port 43183 --with-model
```

The owner opens it from his laptop with one command, the one of the [lasting stand](../../README.md#lasting-stand) with port 43183 and the file `~/workspaces/dsh-learn-worktrees/acceptance/.local/stand/run/launch-url`. Dot writes the whole command into the invitation and never the login address itself. His data on this stand live until the acceptance is closed; the invitation says so.

## Invitation

In Russian, at most one screen, without internal terms, Task numbers only in brackets. The script has at most ten steps and takes the owner about 20 minutes; what goes beyond that stands under «Если есть время».

```text
Приёмка <N>: <название этапа>

Что теперь работает
<3–6 строк: что вы можете делать, а не что сделано внутри>

Куда зайти
<команда для ноутбука и что откроется; где панель, где чат>

Что проверить
1. <действие> → <что должно получиться>
…

Если есть время
<необязательные шаги>

Чего пока нет, и это не ошибка
<что появится позже и на каком этапе>

Решения, которые я принял без вас
<решение и причина, по строке; или «таких нет»>

На что особенно нужен ваш взгляд
<2–4 вопроса>

Что понадобится от вас к следующему этапу
<файлы, доступы, макеты; или «ничего»>

Пишите замечания в любом виде. Когда закончите, напишите «это всё». Пока вы проверяете, я привожу код в порядок отдельно, на ваш стенд это не влияет.
Замечания станут задачами следующего этапа: я пришлю список, вы его подтвердите.
Если всё подходит, напишите «принято», и я начну этап <N+1>.
```
