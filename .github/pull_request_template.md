<!-- markdownlint-disable-file first-line-heading -- a pull request body starts below its title. -->

## Summary

<!-- What changes and why. Link the task in .scratch/<feature>/issues/. -->

## Checklist

- [ ] Every commit follows [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/); the `commits` job checks them.
- [ ] `pnpm run check` passes on homelab-worker; `git diff --check` is clean.
- [ ] Package contents changed: `pnpm run check:package` passes.
- [ ] Interface changed: the panel was checked on a fresh stand after the build, in light and dark themes, with focus, disabled and error states, and `pnpm run stand:browser` passes.
- [ ] README, AGENTS.md and `docs/` describe the change; no rule is stated twice.
- [ ] No credentials, tokens, private paths or stand evidence are committed.
