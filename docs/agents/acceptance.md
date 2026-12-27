# Milestones and acceptance

The owner decided on 2026-12-26 that the roadmap is built in six milestones and that he tries the product after each of them. [WORKFLOW.md](../../WORKFLOW.md#milestones-and-acceptance) holds the rules; this file holds the steps, the stand and the texts.

An acceptance is a Task of the [map](../../.scratch/dsh-learn-roadmap/map.md#order-of-work), numbers 64–69. It is blocked by every Task of its milestone and blocks the first Tasks of the next one, so the queue itself stops Dot.

## Steps

1. **Claim** the acceptance Task together with the [refactoring](refactoring.md) of the milestone: no other Task run is active, and none starts until both are resolved, except the parallel Tasks into which the refactoring divides its work. The card goes to `В работе`.
2. **Prepare.** Start the [acceptance stand](#acceptance-stand) from `origin/main`. A Session goes through the whole script of the Task there and prepares the data that the script needs. It adapts the script to the outcome entries of the merged Tasks (`What the owner can try`). A step that fails is corrected before the invitation, as in step 6.
3. **Invite.** Move the card to `Приёмка` and send the [invitation](#invitation), one message.
4. **Wait.** Dot answers questions, restarts the stand on request and writes the owner's remarks down in his words under `## Remarks`. Beside the refactoring nothing is implemented, planned or merged, corrections included. The stand keeps the build of the invitation, whatever the refactoring merges. A reminder goes out once per `reminder_hours`. Silence, an interim remark and a good impression are no acceptance.
5. **Sort.** When the owner says that this is all, Dot answers with one list. Every remark gets one line: what he said, the decision, where it goes.

   | Decision | Meaning |
   | --- | --- |
   | Correct now | The product differs from what its Task promised, or the change is small and the milestone is not whole without it |
   | Change the plan | A later Task gets other rules, scope or criteria |
   | New Task | A wish that no Task covers. Dot proposes the milestone and what it moves |
   | No change | Dot says why; the owner decides |

   Dot adds the later Tasks that become wrong or superfluous by the remarks. The owner confirms or changes the list. Nothing in it starts before his answer.
6. **Correct**, on top of the merged refactoring; step 7 changes documents only and need not wait for it. Move the card back to `В работе`. Corrections run as tickets of the acceptance Task, by the route of a larger Task from step 4 on, with review, checks and a pull request. This pull request says `Refs #<issue>`, never `Closes`, and the branch `task-<id>` stays after the merge: closing the issue would open the next milestone without the owner.
7. **Change the plan** in the same pull request, sources first: PRD, business rules, contracts and designs, then the descriptions of the Tasks and the map. A new Task takes the next free number, the [description template](task-description-template.md), a GitHub issue, a milestone, its blockers and a card. Then a fresh Session reads every Task of the next milestone against the remarks and the changed documents and corrects what contradicts them. `tests/tooling/roadmap.test.ts` passes.
8. **Show again**, with the card in `Приёмка`, only what was corrected, on a stand with the refactored code and after a Session passed the whole script there again, with the list of changed Tasks, one line each. Steps 4–8 repeat until the owner accepts.
9. **Close** when the refactoring is merged and the script passed on that build. An earlier «принято» stays valid: Dot repeats the script itself and asks the owner again only about a step that behaves differently. Only the owner's own word «принято», or an equally clear one, resolves the Task. Record it with its time; the pull request with this entry is the only one that says `Closes #<issue>`. Stop the stand, `reset --discard-credentials`, remove its worktree, and take the first Tasks of the next milestone.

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
Если всё подходит, напишите «принято», и я начну этап <N+1>.
```
