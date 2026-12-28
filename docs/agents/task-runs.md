# Task run commands

Commands that the Sessions of a Task run use for the steps of [WORKFLOW.md](../../WORKFLOW.md). Run each block on homelab-worker after `export PATH=/home/harness/.local/bin:/opt/dsh-worker/current/app/node_modules/.bin:$PATH`, from the directory the step names. A Git command that fails because a `.lock` file is held is repeated after a few seconds, up to three times; lock files are never deleted.

## Active Task runs

The main copy fetches only `main`, so the Task branches are fetched by name. A branch pushed after the fetch has no local copy and counts.

```sh
git fetch --prune origin '+refs/heads/main:refs/remotes/origin/main' '+refs/heads/task-*:refs/remotes/origin/task-*'
for b in $(git ls-remote --heads origin 'task-*' | sed 's#.*refs/heads/##'); do
  t=${b#task-}; f=".scratch/${t%-*}/issues/${t##*-}-*.md"
  git grep -q '^\*\*Status:\*\* resolved$' origin/main -- "$f" 2>/dev/null ||
    git grep -q '^\*\*Status:\*\* needs-triage$' "origin/$b" -- "$f" 2>/dev/null || echo "$b"
done
```

## Claim

From the Workspace root `~/workspaces/dsh-learn`:

```sh
git show origin/main:WORKFLOW.md | cmp - WORKFLOW.md
git show origin/main:<Task file> | cmp - <Task file>
git ls-remote --exit-code --heads origin task-<id>    # exit 2: free
```

Then, in the new worktree after the claim commit:

```sh
git push --porcelain -u origin task-<id>              # the claim holds only on [new branch]
codegraph init . </dev/null                           # own code index of this worktree
```

A rejection or `[up to date]` means another run holds the claim. Recount with [Active Task runs](#active-task-runs) afterwards; over `max_active_tasks`, withdraw with `git push origin --delete task-<id>`.

## Board

The queue in the order of the owner; the first line without an open blocker whose `Starts when` holds is the next Task:

```sh
gh api graphql -f query='{user(login:"swimmwatch"){projectV2(number:13){items(first:100){nodes{
  status:fieldValueByName(name:"Status"){... on ProjectV2ItemFieldSingleSelectValue{name}}
  content{... on Issue{number title state body blockedBy(first:100){nodes{state title}}}}}}}}}' --jq '
  .data.user.projectV2.items.nodes[] | select(.status.name=="Очередь" and .content.state=="OPEN") | .content |
  "#\(.number) \(.title) | open blockers: \([.blockedBy.nodes[]|select(.state=="OPEN")|.title[0:2]]|join(" ")) | \(.body|capture("(?<s>Starts when:.*)";"").s? // "")"'
```

Move the card of this Task, with `В работе`, `Ждёт владельца`, `Проверка`, for an acceptance Task `Приёмка` or, after a cancel, `Очередь`:

```sh
gh project item-edit 13 --owner swimmwatch --url https://github.com/swimmwatch/dsh-learn/issues/<issue> --field Status --value "В работе"
```

## Disposable stand

From the Task worktree. Every active Task run uses its own `.local/stand/` and a port from this ordered pool: 43180 (default), 43182, 43184, 43186, 43188. Before the first `start`, take the first port with no listener and no reservation in another active run's Task file. Dot coordinates allocations one at a time; record the reservation in the Task file before starting and keep it for the whole run, even while the stand is stopped. If none is free, wait rather than using another run's port. Ports 43181 (lasting) and 43183 (acceptance) are outside the Task-run pool.

```sh
pnpm run stand stop
pnpm run stand reset --discard-credentials
pnpm run stand start [--port 43180|43182|43184|43186|43188] [--with-model]
pnpm run stand:browser /home/harness/.cloakbrowser/chromium-146.0.7680.177.5/chrome
pnpm run stand stop
pnpm run stand reset --discard-credentials
test ! -e .local/stand/dsh-home/.credentials.yaml && echo "no key on the stand"
```

## Full local check

From the worktree being verified, the Task coordinator wraps the complete aggregate for the corrected integration, the final Linux substitute and any required post-merge aggregate:

```bash
mkdir -p -- "$HOME/.local/state/dsh-learn" &&
  flock --exclusive --close "$HOME/.local/state/dsh-learn/check.lock" pnpm run check
```

All participating DSH Learn worktrees for this user on the worker share this path. Queue once: `flock` waits when busy and releases on exit, including failure. Continue independent work when resources permit; waiting needs no polling, retry or Dot or owner turn. Keep the file in place between runs; presence does not mean the lock is held. If directory creation or lock acquisition prevents the check from starting, record it as blocked; never run it unlocked. Record the wrapper's actual output and exit. Focused checks, frozen install, archive, commit and PR checks, and hosted CI stay outside this lock.

### Verification examples

1. **Focused ticket.** For a live storage-generation gate change, the owned file is [the tooling gate](../../tests/tooling/storage-generation.test.ts#L211-L220): its live inventory, strict record shapes and append-only history assertions can catch a gate regression. Run `pnpm exec vitest run --project node tests/tooling/storage-generation.test.ts` (one file, no coverage), not `pnpm test`. [DSL-87's measured receipt](../../.scratch/dsh-learn-roadmap-87/issues/08-verify-comparable-results.md#L30-L46) records that command with its sampler and pinned environment on `7a7b31471b8015e247bcc2fad00fc10952733973`: one file, 14 passed, exit `0`. That is historical evidence, not a new pass or a worker limit. Add a consumer only if its behavior is affected and the gate cannot prove it.
2. **Mixed-seam ticket.** If the change also affects the storage [generation fence](../../packages/learn/src/host/storage/generation-fence.ts) or [stamp handling](../../packages/learn/src/host/storage/store-state.ts) (the owners on failure), add `pnpm exec vitest run --project node tests/integration/storage-generation.test.ts`. The tooling gate cannot prove [ordinary locked creation and reopen through SQLite](../../tests/integration/storage-generation.test.ts#L47-L68) or [mutation and cleanup refusal and preserved records on reopen](../../tests/integration/storage-generation.test.ts#L133-L171). Keep the separate [ownership and layout refusals](../../tests/integration/storage-generation.test.ts#L192-L216). The [DSL-91 focused receipt](../../.scratch/dsh-learn-roadmap-91/issues/01-define-verification-rule.md#review-corrections) records that exact command at `d9af063a3ef39b6b5a13925b172c6a38d741c15d`: `Test Files 1 passed (1)`, `Tests 9 passed (9)`, exit `0`, no aggregate. Similarly, a pure calculation needs its own model test; add a consuming test for a changed projection or wire value that the model test cannot see.
3. **Corrected integrated group.** Integrate → review → correct and recheck findings → run the [locked aggregate](#full-local-check) once on the complete candidate → confirm after a pass. If two Tasks arrive together, the second waits on the same path while focused work can continue. Keep outcomes distinct: [DSL-87 group 2's failed integration check](../../.scratch/dsh-learn-roadmap-87/issues/02-expose-reading-record-shapes.md#L48) on `81c313fe4775bf46f28878a04b4dc49819691e9b` exited `1` on a Node timeout; offline helpers did not run. The [same group's corrected receipt](../../.scratch/dsh-learn-roadmap-87/issues/03-expose-feature-record-shapes.md#L59) on `e7881088a11c5dd81f609180f1ab64041b9593a5` records `VITEST_MAX_WORKERS=2 pnpm run check`, 2,252 Node/client passes, 3 skipped and 121 offline helper passes, exit `0`. Those runs predate this shared lock recipe.
4. **Updated merge candidate.** A passing group receipt on head H and base B is superseded for the final gate when a newer base B2 is merged or H changes; [DSL-87 kept its measured result pinned](../../.scratch/dsh-learn-roadmap-87/issues/08-verify-comparable-results.md#L75-L76) after a later correction. Run the [Linux substitute](#checks-while-ci-is-off) on the resolved candidate, locking only its aggregate. Reuse an existing passing final aggregate there only with the exact resolved head and base commit IDs, the same locked command, full Linux scope, tree, frozen dependencies, runtime and relevant environment. An edit only to PR metadata reruns the affected title or changelog check, not that otherwise matching aggregate. Neither the aggregate nor a lock wait substitutes for archive, commit or PR evidence, or for the [pre-merge freshness checks](#merge).

## Checks while CI is off

The three jobs of [the CI workflow](../../.github/workflows/check.yml), on Linux. Set `pr_number`, `base` (the merged `origin/main` SHA), `head` (the resolved and pushed SHA) and `receipt_dir` (a new directory for the attempt under `.local/task-runs/<id>/`). Run the block as Bash on that candidate; every stage must pass. The package check is unconditional here, and an empty non-merge commit range fails. Record `macOS and Windows: not run`. Keep `pr_fields` and the checked `pr_snapshot` for the [merge preflight](#merge). On later verification, reuse an unchanged passing stage receipt only under [Required checks](../../WORKFLOW.md#required-checks).

```bash
set -eo pipefail
git fetch origin
worktree_status=$(git status --porcelain)
test -z "$worktree_status"
test "$(git rev-parse origin/main)" = "${base:?}"
test "$(git rev-parse HEAD)" = "${head:?}"
git merge-base --is-ancestor "$base" "$head"
mkdir -p -- "${receipt_dir:?}"
pr_fields='{number, base: .base.ref, head: .head.sha, title, body, labels: ([.labels[].name] | sort)}'
pr_snapshot="$receipt_dir/pr.json"
(set -C; gh api "repos/swimmwatch/dsh-learn/pulls/${pr_number:?}" --jq "$pr_fields" > "$pr_snapshot")
jq -e --arg head "$head" '.base == "main" and .head == $head' "$pr_snapshot"
pnpm install --frozen-lockfile
(
  mkdir -p -- "$HOME/.local/state/dsh-learn" &&
    flock --exclusive --close "$HOME/.local/state/dsh-learn/check.lock" pnpm run check
)
pnpm run check:package
commits=$(git rev-list --no-merges "$base..$head") || exit $?
if [ -z "$commits" ]; then
  printf '%s\n' 'No non-merge commits between origin/main and HEAD' >&2
  exit 1
fi
for sha in $commits; do
  git log -1 --format=%B "$sha" | pnpm run -s lint:commit
done
jq -er '.title | strings | select(length > 0 and (test("[\r\n]") | not))' "$pr_snapshot" | pnpm run -s lint:commit
node scripts/check-changelog.ts "$base" "$head" < "$pr_snapshot"
```

## Merge

From the Task worktree, with the verified `base`, `head` and `pr_number`. While CI is off, use `pr_fields` and `pr_snapshot` from the passed [Linux substitute](#checks-while-ci-is-off). Set `current_pr` to a new receipt path under the same ignored Task directory for each preflight. Compare the current PR inputs with the snapshot immediately before merging; label order alone is ignored. With CI on, require current hosted checks and omit the local snapshot steps.

```bash
set -eo pipefail
git fetch origin
test "$(git rev-parse origin/main)" = "${base:?}"
test "$(git rev-parse HEAD)" = "${head:?}"
worktree_status=$(git status --porcelain)
test -z "$worktree_status"
test -s "${pr_snapshot:?}"
(set -C; gh api "repos/swimmwatch/dsh-learn/pulls/${pr_number:?}" --jq "${pr_fields:?}" > "${current_pr:?}")
jq -es 'length == 2 and .[0] == .[1]' "${pr_snapshot:?}" "$current_pr"
gh pr merge "${pr_number:?}" --merge --match-head-commit "$head"
git fetch origin
git diff --quiet "$head" origin/main   # the merge has the tree of head
```

If the preflight stops, do not merge. A base, head or PR target change requires revalidating the candidate. For metadata-only drift, mark the affected receipt superseded and use the new snapshot: a title edit requires title lint; a body or label edit requires the changelog check. Reuse unchanged passing stages, retain both snapshots, and repeat the preflight against the now-checked snapshot. The comparison is not atomic with the merge; it cannot prevent a concurrent metadata edit after the read.

If the post-merge trees differ, run the [full local check](#full-local-check) on the fetched `origin/main` in a detached worktree. Run `pnpm run check:package` there when package contents changed, outside the lock. Record these results on the tested `origin/main` SHA; they do not replace the pre-merge commit or PR checks. A failure goes to the owner and nothing is reverted. After verification, delete the branch with `git push origin --delete task-<id>`.

## Main copy

After the merge, from anywhere:

```sh
test -z "$(git -C ~/workspaces/dsh-learn status --porcelain)" && test "$(git -C ~/workspaces/dsh-learn branch --show-current)" = main && git -C ~/workspaces/dsh-learn merge --ff-only origin/main
```

## Lasting stand

After the merge, outside the Task worktree:

```sh
git -C ~/workspaces/dsh-learn fetch origin
git -C ~/workspaces/dsh-learn worktree add --detach ~/workspaces/dsh-learn-worktrees/lasting-update origin/main
cd ~/workspaces/dsh-learn-worktrees/lasting-update && pnpm install --frozen-lockfile
pnpm run stand:lasting update && pnpm run stand:lasting status
cd ~ && git -C ~/workspaces/dsh-learn worktree remove ~/workspaces/dsh-learn-worktrees/lasting-update
```

Expected: `updated to …`, `unit dsh-learn-preview.service: enabled` and a cgroup under `user@1000.service`. Exit code 1 means the previous build was restored.
