# Contributing to DSH Learn

## Commits

Use [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/): `type(scope): subject` or `type: subject`. Write the subject in English, in the imperative, without a final period. Keep each commit to one coherent change and include its tests and documentation when they belong to it. When a body is useful, say why the change was made; wrap body and footer lines at 100 characters. Separate the body and footer from the preceding text with a blank line. Use `Closes #<issue>` for a closing reference and `BREAKING CHANGE: <impact and migration>` for a breaking change.

| Type | Use |
| --- | --- |
| `feat`, `fix` | New behavior; correction of existing behavior. |
| `docs`, `test` | Documentation; test-only coverage or fixtures. |
| `refactor`, `perf`, `style` | Behavior-preserving restructuring; performance improvement; formatting-only change. |
| `build`, `ci`, `chore` | Build or dependency change; CI workflow; repository maintenance or Task bookkeeping. |
| `revert` | Reverse a previous commit; explain the reason in the body. |

When a scope is present, use only a folder owner from the [architecture map](ARCHITECTURE.md#folder-map-and-imports): `library`, `reading`, `authoring`, `practice`, `materials`, `transfer`, or `shared`. Omit the scope when none applies, including the exact [workflow](../WORKFLOW.md#route-larger-task) messages `chore: claim <id>`, `docs: specify <id>` and `docs: resolve <id>`.

- Right: `fix(library): keep the last valid page after removal`.
- Right: `docs: resolve dsh-learn-roadmap-61`.
- Wrong: `fix(panel): fixed paging.` — `panel` is not a scope, and the subject is not imperative.
- Wrong: `Task 05 — Course library` — missing type and imperative subject. Put the Task reference in the PR body instead.

Before pushing, check the full message with `pnpm run lint:commit` on stdin and the range with `pnpm exec commitlint --from origin/main --to HEAD`.

## Pull requests

Use the same header form for the PR title: the merge commit carries that title. Follow the [PR template](../.github/pull_request_template.md); put the Task and `Closes #<issue>` in Summary, give actual check evidence and describe the risk and way back. Remove inapplicable sections rather than writing “n/a”.

## Changelog

Add an English bullet with the PR number under the applicable heading in [`Unreleased`](../CHANGELOG.md#unreleased) when a change matters to learners or package users. Internal refactors, tests, docs and tracker changes need no entry. If the change still affects package contents, apply `changelog: skip` and explain why in the PR body. The package manifest and its `files` are the source of truth: count the manifest itself, widen globs to their containing folders, and map built `lib/` entries back to `src/`.

Use [Keep a Changelog 1.1.0](https://keepachangelog.com/en/1.1.0/) and [Semantic Versioning 2.0.0](https://semver.org/spec/v2.0.0.html). At release, move the pending entries into a version section dated `YYYY-MM-DD`; release automation is outside this policy.

During the merge of updated `main`, keep both Tasks' entries and consolidate repeated headings under `Unreleased`. Task 61 will add local union-merge behavior and the CI checks after Task 45 merges and the updated `main` is merged into Task 61. The intended checks lint the title alongside commits (including title edits), and check changelog entries, duplicate sections and a reasoned skip on `opened`, `synchronize`, `reopened`, `edited`, `labeled` and `unlabeled`, using current PR labels. These checks are not yet active.
