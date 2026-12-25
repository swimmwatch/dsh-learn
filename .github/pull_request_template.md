<!-- markdownlint-disable-file first-line-heading -- a pull request body starts below its title. -->

## Summary

<!-- What changes for learners or developers, and why. Link the Task and add Closes #<issue>. Remove sections that do not apply. -->

## Evidence

<!-- Show actual check output (before/after where useful). For a changed interface include light and dark screenshots. -->

## Merge Danger

<!-- Door: one-way or two-way. Blast Radius: what could be affected. Describe how to roll back. -->

## Checklist

- [ ] Every commit follows [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/); the `commits` job checks them.
- [ ] `pnpm run check` passes on homelab-worker; `git diff --check` is clean.
- [ ] Package contents changed: `pnpm run check:package` passes.
- [ ] Interface changed: the panel was checked on a fresh stand after the build, in light and dark themes, with focus, disabled and error states, and `pnpm run stand:browser` passes.
- [ ] README, AGENTS.md and `docs/` describe the change; no rule is stated twice.
- [ ] Package contents changed: `CHANGELOG.md` has an entry under `Unreleased`, or the PR has `changelog: skip` and a `Changelog skip reason: <reason>` line in the body.
- [ ] No credentials, tokens, private paths or stand evidence are committed.
