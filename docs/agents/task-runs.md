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

## Checks while CI is off

The three jobs of `.github/workflows/check.yml`, on Linux, for the pull request `<number>`; every command has to exit 0. Run the block as a Bash script. The commit check fails if Git cannot list the range or if it lists no non-merge commits.

```bash
set -eo pipefail
git fetch origin
worktree_status=$(git status --porcelain)
test -z "$worktree_status"
git merge-base --is-ancestor origin/main HEAD
pnpm install --frozen-lockfile
pnpm run check
pnpm run check:package
commits=$(git rev-list --no-merges origin/main..HEAD) || exit $?
if [ -z "$commits" ]; then
  printf '%s\n' 'No non-merge commits between origin/main and HEAD' >&2
  exit 1
fi
for sha in $commits; do
  git log -1 --format=%B "$sha" | pnpm run -s lint:commit
done
mkdir -p .local && gh api "repos/swimmwatch/dsh-learn/pulls/<number>" --jq '{number, title, body, labels: [.labels[].name]}' > .local/pr.json
gh api "repos/swimmwatch/dsh-learn/pulls/<number>" --jq .title | pnpm run -s lint:commit
node scripts/check-changelog.ts "$(git rev-parse origin/main)" "$(git rev-parse HEAD)" < .local/pr.json
```

## Merge

From the Task worktree, with `base` the `origin/main` commit last merged into the Task branch and `head` the pushed Task branch commit:

```sh
git fetch origin && test "$(git rev-parse origin/main)" = "$base" && gh pr merge <number> --merge --match-head-commit "$head"
git fetch origin && git diff --quiet "$head" origin/main   # the merge has the tree of head
git push origin --delete task-<id>
```

A difference after the merge means another merge landed between the test and the merge: run the required checks on `origin/main` in a detached worktree and record them; a failure goes to the owner and nothing is reverted.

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
