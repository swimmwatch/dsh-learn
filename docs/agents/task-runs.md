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

## Resource use and cleanup

- **Choose the smallest environment.** Reuse the approved development profile, installed tooling and safe shared dependencies rather than creating a duplicate stack. Run the project-native checks on the host; use an application container only when the image or entrypoint itself needs verification. Start only services the check needs and use synthetic data, never production or user data. For stand-specific work, follow the [Test stand guide](../TEST-STAND.md) and its native `pnpm run stand` workflow. Reuse does not authorize using the owner's profile or a retained stand.
- **Prove ownership before launch.** Record the run and its worktree, owned resources, endpoints and reserved ports before starting. Check that the endpoints and ports are available for the intended use. Where a needed service is used, isolate writes per run: a PostgreSQL database and role, an S3 bucket, a vector collection or tenant, and a RabbitMQ vhost and queues. Isolate all Redis consumers by a run-specific namespace or an exclusive logical database, and use separate Pub/Sub channels where applicable. Never use `FLUSHALL` or flush a shared, persistent or foreign database. Use `FLUSHDB` only on a verified, exclusively allocated disposable database owned by this run. Do not start services just to match these examples. If ownership or isolation cannot be proved, stop before provisioning or writing.
- **Close out each check, pass or fail.** Preserve the required sanitized evidence, gracefully stop only the check's own processes using their documented lifecycle, and verify that their listeners are released. If a documented lifecycle requires a resource to stay up for the next step, record what is retained and why. Remove only proven-owned disposable resources no longer in use, including generated worktree dependencies and indexes at the [final cleanup](#final-cleanup-and-receipt) stage. Keep shared caches, services and volumes, persistent development data, and resources belonging to the owner or other or retained runs. Do not use blanket prune, broad process kills or a cleanup service.
- **Honor project protections.** Existing stand ownership, fixture and evidence requirements take precedence. This rule gives no cleanup authority over active, paused, unmerged, unverified or explicitly retained worktrees or archives, [main-copy screenshots and fonts](../../AGENTS.md#project-context), the [owner's running Harness or lasting stand on port 43181](../TEST-STAND.md#isolation-and-prerequisites), or retained native test evidence. Follow [Final cleanup and receipt](#final-cleanup-and-receipt) for confirmed closure; closure alone never authorizes removing unmerged work.

## Disposable stand

From the Task worktree. Every active Task run uses its own `.local/stand/` and a port from this ordered pool: 43180 (default), 43182, 43184, 43186, 43188. Before the first `start`, take the first port with no listener and no reservation in another active run's Task file. Dot coordinates allocations one at a time; record the reservation in the Task file before starting and keep it for the whole run, even while the stand is stopped. If none is free, wait rather than using another run's port. Ports 43181 (lasting) and 43183 (acceptance) are outside the Task-run pool.

The owner confirmed on 2026-12-29 that ordinary `pnpm run stand start --with-model` may copy exactly one Gateway key record from the main Worker profile into this Task's disposable stand through the [existing exception](../../WORKFLOW.md), without asking again for that copy; the script's safety checks and the scope of the Task's live check still apply.

```sh
pnpm run stand stop
pnpm run stand reset --discard-credentials
pnpm run stand start [--port 43180|43182|43184|43186|43188] [--with-model]
pnpm run stand:browser /home/harness/.cloakbrowser/chromium-146.0.7680.177.5/chrome
```

After the last check, preserve its evidence before using the [owned stand stop and verification commands](#final-cleanup-and-receipt). This does not defer a required credential cleanup until after merge.

## Full local check

From the worktree being verified, the Task coordinator wraps the complete aggregate for the corrected integration and any required post-merge aggregate:

```bash
mkdir -p -- "$HOME/.local/state/dsh-learn" &&
  flock --exclusive --close "$HOME/.local/state/dsh-learn/check.lock" pnpm run check
```

All participating DSH Learn worktrees for this user on the worker share this path. Queue once: `flock` waits when busy and releases on exit, including failure. Continue independent work when resources permit; waiting needs no polling, retry or Dot or owner turn. Keep the file in place between runs; presence does not mean the lock is held. If directory creation or lock acquisition prevents the check from starting, record it as blocked; never run it unlocked. Record the wrapper's actual output and exit. Focused checks, frozen install, archive, commit and PR checks, and hosted CI stay outside this lock.

### Verification examples

1. **Focused ticket.** For a live storage-generation gate change, the owned file is [the tooling gate](../../tests/tooling/storage-generation.test.ts#L211-L220): its live inventory, strict record shapes and append-only history assertions can catch a gate regression. Run `pnpm exec vitest run --project node tests/tooling/storage-generation.test.ts` (one file, no coverage), not `pnpm test`. [DSL-87's measured receipt](../../.scratch/dsh-learn-roadmap-87/issues/08-verify-comparable-results.md#L30-L46) records that command with its sampler and pinned environment on `7a7b31471b8015e247bcc2fad00fc10952733973`: one file, 14 passed, exit `0`. That is historical evidence, not a new pass or a worker limit. Add a consumer only if its behavior is affected and the gate cannot prove it.
2. **Mixed-seam ticket.** If the change also affects the storage [generation fence](../../packages/learn/src/host/storage/generation-fence.ts) or [stamp handling](../../packages/learn/src/host/storage/store-state.ts) (the owners on failure), add `pnpm exec vitest run --project node tests/integration/storage-generation.test.ts`. The tooling gate cannot prove [ordinary locked creation and reopen through SQLite](../../tests/integration/storage-generation.test.ts#L47-L68) or [mutation and cleanup refusal and preserved records on reopen](../../tests/integration/storage-generation.test.ts#L133-L171). Keep the separate [ownership and layout refusals](../../tests/integration/storage-generation.test.ts#L192-L216). The [DSL-91 focused receipt](../../.scratch/dsh-learn-roadmap-91/issues/01-define-verification-rule.md#review-corrections) records that exact command at `d9af063a3ef39b6b5a13925b172c6a38d741c15d`: `Test Files 1 passed (1)`, `Tests 9 passed (9)`, exit `0`, no aggregate. Similarly, a pure calculation needs its own model test; add a consuming test for a changed projection or wire value that the model test cannot see.
3. **Corrected integrated group.** Integrate → review, with the [locked aggregate](#full-local-check) in the background → correct the findings and failures of both and recheck → after corrections run the aggregate once more on the complete candidate → confirm after a pass. If two Tasks arrive together, the second waits on the same path while focused work can continue. Keep outcomes distinct: [DSL-87 group 2's failed integration check](../../.scratch/dsh-learn-roadmap-87/issues/02-expose-reading-record-shapes.md#L48) on `81c313fe4775bf46f28878a04b4dc49819691e9b` exited `1` on a Node timeout; offline helpers did not run. The [same group's corrected receipt](../../.scratch/dsh-learn-roadmap-87/issues/03-expose-feature-record-shapes.md#L59) on `e7881088a11c5dd81f609180f1ab64041b9593a5` records `VITEST_MAX_WORKERS=2 pnpm run check`, 2,252 Node/client passes, 3 skipped and 121 offline helper passes, exit `0`. Those runs predate this shared lock recipe.
4. **Updated merge candidate.** A passing group receipt on head H and base B is superseded for the final gate when a newer base B2 is merged or H changes; [DSL-87 kept its measured result pinned](../../.scratch/dsh-learn-roadmap-87/issues/08-verify-comparable-results.md#L75-L76) after a later correction. Neither the local aggregate nor a lock wait substitutes for [required hosted checks on the resolved candidate](../../WORKFLOW.md#pull-request-and-merge) or for the [pre-merge freshness checks](#merge).

## Merge

From the Task worktree, with the verified `base`, `head` and `pr_number` after the [required hosted checks](../../WORKFLOW.md#pull-request-and-merge) pass on that candidate.

```bash
set -eo pipefail
git fetch origin
test "$(git rev-parse origin/main)" = "${base:?}"
test "$(git rev-parse HEAD)" = "${head:?}"
worktree_status=$(git status --porcelain)
test -z "$worktree_status"
gh pr merge "${pr_number:?}" --merge --match-head-commit "$head"
git fetch origin
git diff --quiet "$head" origin/main   # the merge has the tree of head
```

If the preflight stops, do not merge. A base, head or PR target change requires revalidating the candidate. For metadata-only drift, follow the [PR merge rule](../../WORKFLOW.md#pull-request-and-merge).

If the post-merge trees differ, run the [full local check](#full-local-check) on the fetched `origin/main` in a detached worktree. Run `pnpm run check:package` there when package contents changed, outside the lock. Record these results on the tested `origin/main` SHA; they do not replace the pre-merge commit or PR checks. A failure goes to the owner and nothing is reverted. After verification, delete the branch with `git push origin --delete task-<id>`.

## Final cleanup and receipt

Run once the merge is verified or a final result without a merge is confirmed. Do not waive a security, product or merge gate. Do not apply this step to an active, paused, cancelled or unmerged run. For earlier Tasks, use the same procedure only in a separate, owner-authorized one-time pass outside any other Task, after verifying that each candidate Task is merged and closed. Before removing a worktree, prove ownership and disposability of every ignored or untracked item it would remove, including any stopped stand. Neither a stopped stand nor a clean tracked tree is proof. Preserve necessary unique evidence wherever it is stored, and verify its sanitized durable copies and receipt references under step 1 before removal. Leave uncertain items and their worktrees intact. Do not reset or remove anything inside an unknown, paused, cancelled, unmerged or dirty worktree. Follow any explicit owner retention decision. On an ownership failure or cleanup refusal, leave the affected paths and data intact, continue only with independent proven-owned items and report what remains and why. Never force cleanup.

1. **Preserve evidence before removing anything.** Record the result, checked SHAs, exact commands and exit statuses, check receipts, logs (including failures) and required screenshots and other artifacts. Put sanitized evidence at a permitted durable path outside every tree or directory to be removed, verify it is readable there, and compare the SHA-256 hashes of copied files with their sanitized originals. Point required Task and PR receipt references there, or explicitly supersede the old references in those records before removal. Do not copy credential files, login URLs, private owner data or unrelated files. If evidence or its required references cannot be preserved safely, keep the source and report the residual.
2. **Stop and verify only this run's resources.** Match each temporary job, process, stand and port to this run's recorded launcher or tool receipt. Use its normal cancellation, close or stop action; confirm completion and that the run's own ports no longer listen. Revoke any access granted just for this run with its normal revocation action and verify the outcome; never revoke shared or owner access. For a proven-owned disposable or acceptance stand, run the following from that stand's worktree, only after evidence is safe and the stand is no longer needed. Use the exact recorded port and verify the stop and status output before reset. If there was no stand or temporary access, record `not used`.

   ```sh
   pnpm run stand stop && pnpm run stand status &&
     listeners=$(ss -H -ltn "( sport = :${port:?} )") && test -z "$listeners"
   ```

   Run this separate block only after the previous block exited zero, its status output says `stopped` and `stand processes: none`, and the owned port is free. If any fact is missing, do not reset.

   ```sh
   pnpm run stand reset --discard-credentials &&
     test ! -e .local/stand/dsh-home/.credentials.yaml &&
     echo 'no key file on the disposable stand'
   ```

   Record the native cleanup and credential-absence result in the receipt. The copied record is local to the stand; do not revoke its shared source key.

3. **Remove only this run's temporary material.** Check each exact path against the run's inventory. Remove only known temporary files, folders or private caches whose evidence is already retained. Never prune, sweep shared caches, remove owner data or touch the lasting stand or the current checkout. Leave unknown contents and unrelated worktrees untouched.
4. **Leave and remove clean merged worktrees.** For a DSH worktree use `exit_worktree` first; for another checkout, leave it first. From outside the candidate, verify `git worktree list --porcelain` identifies the recorded owned `owned_tree` and its `owned_branch` (if any). Verify the absolute canonical path and ensure no session still uses it. In the following commands, `repo` is the project root and `verified_main` is the confirmed merged `origin/main` commit. Apply to each known owned worktree separately. Inspect untracked and ignored contents before deletion; a clean tracked tree alone is not proof that its ignored data is disposable.

   ```sh
   top=$(git -C "${owned_tree:?}" rev-parse --show-toplevel) && test "$top" = "$owned_tree" &&
     state=$(git -C "$owned_tree" status --porcelain --untracked-files=all) && test -z "$state" &&
     tip=$(git -C "$owned_tree" rev-parse HEAD) &&
     git -C "$repo" merge-base --is-ancestor "$tip" "${verified_main:?}" &&
     git -C "$repo" worktree remove -- "$owned_tree"
   ```

   Verify that the exact owned path is gone and is no longer registered. Only then remove its recorded local branch; omit this for detached worktrees.

   ```sh
   git -C "$repo" merge-base --is-ancestor "refs/heads/${owned_branch:?}" "$verified_main" &&
     git -C "$repo" branch -d -- "$owned_branch"
   ```

   Verify the exact path and local branch are gone. If there is no verified merged head, the worktree is dirty, or a command refuses, preserve the affected worktree or branch and report it. This step does not delete remote branches; the [merge policy](#merge) still governs those.

**Final receipt:** `result/merge | owned jobs/processes and ports | stand/temp paths | worktrees/local branches | retained evidence | temporary access/revocation | residuals and next owner`. Mark each as verified, not used, or retained/unverified with the exact safe path or resource and reason. A successful merge alone is not a successful cleanup.

## Main copy

After the merge, from anywhere:

```sh
test -z "$(git -C ~/workspaces/dsh-learn status --porcelain)" && test "$(git -C ~/workspaces/dsh-learn branch --show-current)" = main && git -C ~/workspaces/dsh-learn merge --ff-only origin/main
```

## Lasting stand

After the merge, outside the Task worktree, only when the update is due and the owner has not deferred it. Use a fresh, owned detached worktree at the path below; do not enter a pre-existing directory. Keep the output and the worktree until [final cleanup](#final-cleanup-and-receipt) can verify the evidence and handle the worktree, not the lasting stand.

```sh
(
  git -C ~/workspaces/dsh-learn fetch origin &&
    git -C ~/workspaces/dsh-learn worktree add --detach ~/workspaces/dsh-learn-worktrees/lasting-update origin/main &&
    cd ~/workspaces/dsh-learn-worktrees/lasting-update && pnpm install --frozen-lockfile &&
    pnpm run stand:lasting update && pnpm run stand:lasting status
)
```

Expected: `updated to …`, `unit dsh-learn-preview.service: enabled` and a cgroup under `user@1000.service`. Exit code 1 means the previous build was restored.
