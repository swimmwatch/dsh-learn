# DSH Learn

DSH Learn is a plugin for DeepSeek Harness (DSH). This version is a skeleton: it loads in DSH 0.3.0-rc.4 and shows one placeholder panel through Better Sidebar. It has no course features yet.

## Requirements

- DSH `0.3.0-rc.4` exactly (`engines.dsh`; later releases are unverified) and the `dsh-better-sidebar` plugin, verified with 0.36.0.
- For development: Node `^24.22.3 || >=26.13.1`, the range of DSH 0.3.0-rc.4 (CI uses 24.22.3), and pnpm `11.9.0` (`packageManager`). pnpm is the only package manager; `pnpm-lock.yaml` is the lockfile.

## Commands

| Purpose | Command |
| --- | --- |
| Install locked dependencies | `pnpm install --frozen-lockfile` |
| Type checking and type coverage (Host/tools and browser projects) | `pnpm run typecheck` |
| ESLint with zero warnings, unused code (knip), Markdown structure | `pnpm run lint` |
| Safe lint fixes | `pnpm run lint:fix` |
| Check formatting | `pnpm run format:check` |
| Apply formatting | `pnpm run format` |
| Build `lib/index.js` and `lib/client.js` | `pnpm run build` |
| Unit, integration and component tests with coverage (need a build) | `pnpm run test` |
| Offline stand tests | `pnpm run test:stand` |
| Full verification | `pnpm run check` |
| Build, pack and check the archive, or check a given `.tgz` | `pnpm run check:package [archive]` |
| Check one commit message from stdin | `pnpm run lint:commit` |
| Test stand | `pnpm run stand start\|stop\|reset\|status` |
| Panel and accessibility check in a headless browser | `pnpm run stand:browser <chrome executable>` |

`check` runs typecheck, lint, format check, build, tests and offline stand tests, in that order. There are no Bash scripts, so `lint:shell` is not defined; add it with the first maintained Bash script. `check:package` and commit-message linting are not part of `check`; CI runs them as separate jobs.

## Tests

Vitest runs three projects (`vitest.config.ts`): `node` for `tests/tooling/` and `tests/integration/`, `client` for component tests in `tests/client/` under jsdom with Testing Library, and `stand` for `tests/stand/`. `pnpm run test` runs the first two with V8 coverage of `src/` and writes a text summary, HTML and LCOV to `coverage/`. Coverage below the floors in `vitest.config.ts` fails the run. Component tests render the panel through the public `apply(ctx)` with fake Client services and check it with axe-core; jsdom has no layout, so contrast is left to `stand:browser`. React and React DOM 19.3.1 are test-only dependencies matching DSH 0.3.0-rc.4; the bundle still takes React from the Web shell.

## Layout

| Path | Owner |
| --- | --- |
| `src/host/index.ts` | Host half; registers nothing yet |
| `src/client/index.ts` | Web client half: locale dictionaries and the Better Sidebar panel |
| `src/client/host-types.ts` | Narrow types of the Client services the plugin injects |
| `scripts/build.ts` | esbuild build; wraps the client into the Web module-loader format |
| `scripts/stand.ts`, `scripts/stand/layout.ts` | Test stand lifecycle and isolation rules |
| `scripts/stand-browser.ts` | Panel check of the running stand in a headless Chromium |
| `cordis.patch.yml`, `locale/`, `icon.svg` | Bundle row, Plugin Manager metadata, icon |

The client bundle requires only `react` and `react/jsx-runtime`, which the Web shell shares with every plugin. It imports no Harness Client package and styles with `--dsw-alias-*` theme tokens.

## Verified host interfaces

Checked against the installed DSH 0.3.0-rc.4 sources and `dsh-better-sidebar` 0.36.0 package types, then on the stand.

- The Web client loads `lib/client.js`, which registers `window.__ModuleLoader__.load({ id, factory })` under the package name. `dsh.client.inject` only orders activation.
- `ctx.locale.register(ns, { en, ru })` and `ctx.locale.bind(ns)` provide product strings. English is the fallback.
- Better Sidebar publishes the Client service `ctx.betterSidebar` (inject `betterSidebar`). It offers `registerTab`, `registerFileViewer`, `registerFileIcon`, `registerFileAction`, `registerTabAction`, `registerTreeToolbarAction`, `registerTreeDock`, and the `clues` and `windows` faces. Each register call returns a disposer.
- A tab registered with `registerTab` (without `bottomOnly`) also becomes a tab type of the DSH right sidebar. On the stand, "DSH Learn" appeared on the right sidebar start page and opened as a tab.
- A tab component receives `scope` (the session) and lives in that session's sidebar. Plugin-owned settings persist in Better Sidebar's preferences under `pluginSettings[<tab id>]`.

## Test stand

`pnpm run stand start` builds and packs the plugin into a fresh archive, installs `dsh-better-sidebar@0.36.0` and the archive into an isolated `web` profile, and starts `dsh --profile web --no-open --port 43180`. `--port N` picks another port. The `dsh` executable comes from `PATH`, or from `DSH_LEARN_DSH`; the version must be 0.3.0-rc.4.

Everything lives under `.local/stand/` (ignored by Git):

| Path | Use |
| --- | --- |
| `dsh-home/` | `DSH_HOME`: profile, sessions, settings and the stand's own credentials file |
| `agents-home/` | `DSH_AGENTS_HOME` |
| `os-home/` | `HOME`, `USERPROFILE` and `XDG_*` directories of stand processes |
| `workspace/` | Working directory and Workspace of the stand |
| `packages/` | The packed plugin archive of the last start |
| `run/` | `state.json`, the private `launch-url` with the login token, `dump-config.yml` |
| `logs/`, `evidence/` | One log per start; screenshots and other evidence |
| `browser/` | Profile of the headless test browser |

Isolation rules:

- Stand processes get only an allowlist of the launching environment (`PATH`, locale, terminal and temporary-directory variables). Inherited `DSH_*` values, provider API keys, `NODE_OPTIONS` and `npm_*` settings are dropped.
- Before installation and start, the script refuses any stand path or home variable inside `~/.dsh` or the inherited `DSH_HOME`. After installation it checks `dsh --dump-config` for those paths and refuses to start if any line mentions them.
- The port must be free. The login URL is written only to `run/launch-url` (mode 600), never printed.
- `stop` signals the recorded process group, then on Linux finds any process whose environment carries the stand `DSH_HOME` and stops it. It fails if a stand process or the port remains.
- `reset` refuses while the stand runs. DSH writes a browser-session signing secret to `dsh-home/.credentials.yaml` at first boot, and a person may also save a provider key there. The script never reads the file, so `reset` refuses while it exists unless `--discard-credentials` is given. Logs and evidence are kept.

For browser checks use a separate headless browser profile in `.local/stand/browser/`, never a personal browser or its debugging port. `pnpm run stand:browser <chrome>` (or `DSH_LEARN_CHROME`) does this for a running stand: it signs in with `run/launch-url`, dismisses the first-run dialogs, opens the stand Workspace and the DSH Learn panel, and saves `evidence/panel-light.png` and `evidence/panel-dark.png`. In both themes it runs axe-core on the panel and exits with code 1 on any violation or undecided check, such as contrast it cannot compute. DSH stacks transparent click-through layers over the sidebar, which axe-core counts as overlapping text; the script hides them while axe-core runs. It prints the panel text, colors, accessibility results and page errors, uses a random debugging port and refuses 9222. The theme follows the `system` preference, so emulating `prefers-color-scheme` switches light and dark.

### Live model check

Not automated and not yet run. A person saves the provider key through the stand's own settings page; it is never copied from the owner's DSH, environment or files. Then send one short message in a new session of the stand and confirm a reply. Remove the key in the stand's settings before `reset --discard-credentials`.

## Development on homelab-worker

Development happens on `homelab-worker` in `~/workspaces/dsh-learn`. Tool paths, the browser and the `sudo` restriction are listed in [AGENTS.md](AGENTS.md#project-context). Example from a DSH Session there:

```bash
export PATH=/home/harness/.local/bin:/opt/dsh-worker/current/app/node_modules/.bin:$PATH
pnpm install --frozen-lockfile && pnpm run check
pnpm run stand start
pnpm run stand:browser /home/harness/.cloakbrowser/chromium-146.0.7680.177.5/chrome
pnpm run stand stop
```

## Continuous integration

`.github/workflows/check.yml` runs `pnpm install --frozen-lockfile` and `pnpm run check` on Linux, macOS and Windows for pull requests. The Linux job uploads `coverage/` as the `coverage` artifact. The `package` job builds, packs and checks the archive with `check:package` on Linux: only the files listed in `files` (plus `package.json` and `README.md`), every `exports` target and the bundle patch, a client bundle registered under the package name, and no inlined React or `@deepseek-ai` module. The `commits` job runs commitlint (`@commitlint/config-conventional`) over every non-merge commit of the pull request and fails on an empty range. The stand, the browser panel check and the live model check run only on Linux by hand (the laptop and `homelab-worker`); they are unverified on macOS and Windows.
