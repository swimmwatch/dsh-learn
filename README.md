# DSH Learn

DSH Learn is a plugin for DeepSeek Harness (DSH). Its Better Sidebar tab keeps the profile's course library current as courses change. A course title opens About, where Content opens the published program. Choosing a prepared lesson selects its first step without recording progress.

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
| Build the Host, public types and Web client under `packages/learn/lib/` | `pnpm run build` |
| Unit, integration and component tests with coverage (need a build) | `pnpm run test` |
| Opt-in synthetic memory diagnostic | `pnpm run test:memory` |
| Offline stand tests | `pnpm run test:stand` |
| Full verification | `pnpm run check` |
| Build, pack and check the archive, or check a given `.tgz` | `pnpm run check:package [archive]` |
| Check one commit message from stdin | `pnpm run lint:commit` |
| Disposable test stand, optionally with model access | `pnpm run stand start [--port N] [--with-model]\|stop\|reset\|status` |
| Lasting stand of the owner | `pnpm run stand:lasting update [archive]\|start\|stop\|status` |
| Playwright check of the disposable stand, optionally with its native RPC fixture | `pnpm run stand:browser [--rpc] <chrome executable>` |

`check` runs typecheck, lint, format check, build, tests and offline stand tests, in that order. There are no Bash scripts, so `lint:shell` is not defined; add it with the first maintained Bash script. `check:package` and commit-message linting are not part of `check`; CI runs them as separate jobs.

## Tests

Vitest runs three projects (`vitest.config.ts`): `node` for `tests/tooling/`, `tests/integration/` and `tests/host/`, `client` for component tests in `tests/client/` under jsdom with Testing Library, and `stand` for `tests/stand/`. `pnpm run test` runs the first two with V8 coverage of `packages/learn/src/` and writes a text summary, HTML and LCOV to `coverage/`. Coverage below the floors in `vitest.config.ts` fails the run. Component tests render the panel through the public `apply(ctx)` with fake Client services and check it with axe-core; jsdom has no layout, so contrast is left to `stand:browser`. React and React DOM 19.3.1 are test-only dependencies matching DSH 0.3.0-rc.4; the bundle still takes React from the Web shell.

Follow [What to test](AGENTS.md#what-to-test). For a focused check from the checkout root, select the owning project and test file, for example `pnpm exec vitest run --project node tests/tooling/storage-generation.test.ts`. This runs one file without coverage; it does not replace the required `check`.

To include the native Plugin Manager integration, set `DSH_LEARN_PLUGIN_MANAGER_ANCHOR` to the installed DSH 0.3.0-rc.4 application's `package.json` when running the tests. The test uses that anchor only to resolve the public package; it composes a separate temporary inventory without starting a stand or using the installed profile. Without the anchor, that one test is skipped and the substituted inventory cases still run.

### Memory diagnosis

Run `pnpm run test:memory` only when investigating retention; neither `test` nor `check` runs it. The [diagnostic](scripts/test-memory.ts) repeats course write queue work and disposal with fixed synthetic promises, in bounded batches in one Node process. At the end of warm-up and each measured batch, it samples after cleanup, one event-loop turn and one explicit garbage collection request. Use only synthetic data, never a stand, owner profile or learner data. Take a local snapshot of the synthetic process only if needed for attribution.

Compare post-cleanup heap used, external memory and resident set size (RSS) separately against the warm-up sample. These are byte counts for that process, not peak memory or a measure of the full suite. Temporary growth, normal allocation or a cache that levels off can occur without a leak; RSS growth alone is not evidence of one. Require reproducible retained growth and a concrete retaining reference or missed release in a named project file. Otherwise report that no leak was confirmed and state the workload and scope; a bounded run does not rule out leaks elsewhere.

## Layout

| Path | Owner |
| --- | --- |
| `package.json`, `pnpm-workspace.yaml` | Root developer commands and workspace configuration |
| `packages/learn/package.json` | Installable `dsh-learn` package manifest |
| `packages/learn/src/host/index.ts` | Composes private profile storage and the native Cordis service `dshLearn` in the RPC namespace `dsh-learn` |
| `packages/learn/src/host/input-limits.ts` | Application-side request and text limits |
| `packages/learn/src/host/types.ts` | Public Host contract types and typed error details, exported as `dsh-learn/types` |
| `packages/learn/src/client/index.ts` | Web composition: generated Remote mount, locale and Better Sidebar tab registration |
| `packages/learn/src/client/watch-changes.ts`, `packages/learn/src/client/library/` | Change cursor, shared library selection, visible requests and React subscription |
| `packages/learn/src/client/reading/` | Typed program read and program page |
| `packages/learn/src/client/host-types.ts` | Narrow types of the Client services the plugin injects |
| `scripts/build.ts` | Native Host generation, declaration emit and bundling; wraps the Web client for the DSH loader |
| `scripts/stand.ts`, `scripts/stand/layout.ts` | Test stand lifecycle and isolation rules |
| `playwright.config.ts`, `tests/e2e/stand.spec.ts` | Live tests of the disposable stand in a headless Chromium |
| `packages/learn/{cordis.patch.yml,locale/,icon.svg}` | Bundle row, Plugin Manager metadata, icon |

The Web bundle uses React, Zod and the public `@deepseek-ai/dsh-client-ui-primitives/client` module from the shell. Its only inlined Harness code is the generated Remote descriptor's pure factory, not Gateway or any Client runtime. The panel styles with `--dsw-alias-*` theme tokens.

## Native package build

See the [native RPC build recipe](docs/RPC-BUILD.md) for generation order, fixture growth, archive contents, dependencies and troubleshooting. `pnpm run check:package` builds and verifies the single product archive.

## Verified host interfaces

The [Host integration test](tests/integration/host-service.test.ts) loads the built entry in Cordis and verifies that `dshLearn` registers without storage under the `dsh-learn` namespace and is removed on disposal. This is separate from the live Web stand evidence below.

The generated [native RPC interface](docs/RPC-BUILD.md) exposes the owner-only `listCourses`, `getCourse`, `getProgram`, `getStep`, `getSource`, `markStudied` and `watchChanges` operations. The unary operations use the recovered private profile store; the change stream needs no store. Open **DSH Learn** in Better Sidebar, then select a course title or **About the Course** to read its confirmed description and summary. **Back to Courses** preserves the original library selection. **Content** opens the program. Choosing a prepared lesson opens its first step; reading material, opening source details and choosing **Next step** do not mark it as studied or save a place. To complete a current text step, choose **Mark as studied**. The first confirmed mark survives restart and updates progress without changing points. If the save response is lost, the panel reads the step; **Check status** reads again without resending the mark. **My Learning** returns from the program or lesson. Tab copies in one Web window share the change cursor, library selection, course reads and the current mark operation. The list reads only while a copy is visible and the stream is ready. Navigation is not saved across a page reload.

In a DSH conversation, ask the agent to find a course or load `dsh-learn-course-management`. `learn_course_read` finds courses (including drafts) and reads program, confirmed progress and points. After course discovery the agent can use `learn_course_write` for exact details and explicit conversation links, and `learn_discard` for deletion, subject to native tool restrictions. Deletion requires the native confirmation button; separately selected conversations may be archived, not erased. Management remains in the chat; only the learner can mark theory as studied from the panel. Disabling the plugin withdraws these tools and the bundled skills without deleting courses or chat history.

Ask what a local knowledge-base build would include. `learn_preview:knowledge-base` shows eligible read material, the local model and unmet conditions in that chat. It does not start a build or ask for approval. The pinned model alone does not establish that local search is ready; time is unknown without a verified measurement. Native dispatch is verified offline.

On an explicit request to start or continue, `learn_work_start:knowledge-base` uses that chat's current preview (`courseId` and `previewId`). Learn confirms the local prerequisites again, records one build and returns the acknowledged operation. Repeating the admitted start with its preview ID in the same chat returns the stored operation. This interface does not run local tools, install anything or transfer material to another processor. Without an independently verified local-pair observation, no build starts.

Ask for the build status of a named course from any available chat in the same profile. `learn_course_read:operations` reports acknowledged states, counts and available actions; include an `operationId` for its unfinished parts. A request without a course does not list builds. The read neither starts nor stops work.

On request, `learn_stop:operation` takes the course and operation IDs from any available chat in the same profile. It stops only that local build, asks no confirmation, and keeps its confirmed portions. An interrupted build is stopped before the reopened store is ready. To resume, ask explicitly and use a fresh preview for the remaining work.

To start or resume a course, ask in your chosen chat or load `dsh-learn-course-onboarding`. It guides first set-up, looks for a matching draft and saves your answers in short blocks. The same opening message and working title in a chat return the same draft. If the chat is already main for another course, the new link is additional; Learn offers a new chat without switching you. Drafts remain outside the sidebar library until their first plan is approved. Mounted discovery and loading are verified offline; installed activation and actual dialogue verification are pending.

In a Learn conversation, ask the agent to read or change your choice about executable practice. `learn_profile_read:practice` reads the choice for your DSH profile; `learn_learner_write:practice` saves an explicit yes or no, or marks a question that was asked but not answered. The choice neither installs nor checks an execution environment. These registrations are verified offline; installed activation is pending.

You can ask the agent what shared facts it has saved about you and ask it to correct or erase them. `learn_profile_read:learner` reads dated facts for your DSH profile; `learn_learner_write:facts` saves only facts you state and erases them only at your request. Erasing a shared preference does not change saved course preferences or erase chat history. None of these facts appears in the sidebar. The shared read and write are verified offline; installed activation is pending.

For `learn_course_read` sorted by title, the Host uses the saved DSH language preference (**Settings → General → Language**). Without a usable saved preference, title sorting uses English; the Host cannot read automatic browser language selection.

The Web interfaces below were checked against the installed DSH 0.3.0-rc.4 sources and `dsh-better-sidebar` 0.36.0 package types. The [Task 05 installed product check](.scratch/dsh-learn-roadmap-05/map.md#product-check-outcome) passed for the four library views, keyboard search and focus, selection across chats and workspaces, hide/show, and rereading after a confirmed change. The two samples fit on one page. Page turns, disabled pager actions and list loading/error variants were checked offline, not observed in that installed run.

The [Task 06 About](.scratch/dsh-learn-roadmap-06/map.md#product-check-outcome) and [Task 07 Program](.scratch/dsh-learn-roadmap-07/map.md#product-check-outcome) receipts distinguish installed ready states from controlled mounted loading, error and retry checks. The [Task 08 reading journey](.scratch/dsh-learn-roadmap-08/map.md#installed-continuation-outcome) passed its installed functional checks; the whole-pane appearance/axe run exited 1. Its recorded native source-chip and code-block contrast limitations remain uncertified. Mounted checks exercise Learn's rendering and read transitions; they do not prove installed geometry or contrast.

- The Web client loads `lib/client.js`, which registers `window.__ModuleLoader__.load({ id, factory })` under the package name. `dsh.client.inject` only orders activation.
- `ctx.locale.register(ns, { en, ru })` and `ctx.locale.bind(ns)` provide product strings. English is the fallback.
- Better Sidebar publishes the Client service `ctx.betterSidebar` (inject `betterSidebar`). It offers `registerTab`, `registerFileViewer`, `registerFileIcon`, `registerFileAction`, `registerTabAction`, `registerTreeToolbarAction`, `registerTreeDock`, and the `clues` and `windows` faces. Each register call returns a disposer.
- A tab registered with `registerTab` (without `bottomOnly`) also becomes a tab type of the DSH right sidebar. On the stand, "DSH Learn" appeared on the right sidebar start page and opened as a tab.
- The library tab uses Better Sidebar's `visible` prop, not its `scope` (the session). The first list indicator uses the shell's `@deepseek-ai/dsh-client-ui-primitives/client`; the pinned workspace development dependency provides types and the published bundle for offline tests, not a second UI runtime.

## Test stand

There are two stands, two instances of the same script (`scripts/stand.ts`) with their own home, data, Workspace and port: the disposable stand for checks and the lasting stand where the owner keeps courses and progress.

`pnpm run stand start` builds and packs the plugin, installs `dsh-better-sidebar@0.36.0` and the archive into an isolated `web` profile, and starts `dsh --profile web --no-open --host 127.0.0.1 --port 43180`. `--port N` picks another port. The archive is named after its content (`dsh-learn-<sha256 prefix>.tgz`): pnpm keeps an installed `file:` archive whose path did not change, so a changed build with an unchanged version would otherwise stay uninstalled. After installation the script compares every installed file with the archive and refuses to start on a difference. The `dsh` executable comes from `PATH`, or from `DSH_LEARN_DSH`; the version must be 0.3.0-rc.4.

Everything lives under `.local/stand/` (ignored by Git):

| Path | Use |
| --- | --- |
| `dsh-home/` | `DSH_HOME`: profile, sessions, settings and the stand's own credentials file |
| `agents-home/` | `DSH_AGENTS_HOME` |
| `os-home/` | `HOME`, `USERPROFILE` and `XDG_*` directories of stand processes |
| `workspace/` | Working directory and Workspace of the stand |
| `packages/` | Packed plugin archives, one per distinct build |
| `run/` | `state.json`, Linux `pid-namespace.json`, the private `launch-url` with the login token, `current-archive`, `dump-config.yml` |
| `logs/`, `evidence/` | One log per start; screenshots and other evidence |

Isolation rules:

- Stand processes get only an allowlist of the launching environment (`PATH`, locale, terminal and temporary-directory variables). Inherited `DSH_*` values, provider API keys, `NODE_OPTIONS` and `npm_*` settings are dropped.
- Before installation and start, the script refuses any stand path or home variable inside `~/.dsh` or the inherited `DSH_HOME`. After installation it checks `dsh --dump-config` for those paths and refuses to start if any line mentions them.
- The port must be free and the stand listens on 127.0.0.1 only. The login URL is written only to `run/launch-url` (mode 600), never printed; the script blanks the token in the stand log that DSH writes.
- A start is healthy when DSH reports readiness, no entry reports `did not activate`, the process is still alive three seconds later and HTTP answers on the port.
- Each stand refuses the other stand's root; the lasting stand also refuses any path inside the checkout.
- On Linux, disposable `start` requires system `/usr/bin/setpriv` and `/usr/bin/bwrap` with unprivileged PID namespaces, no new privileges and no payload capabilities before installation or model setup. It accepts a fresh home or a home whose previous namespace was verified retired. `stop` asks only the verified launcher through its private per-run socket. A complete stop confirms direct DSH child closure, retirement of the exact namespace init (which also ends detached descendants), and a free port. Then `pnpm run stand start --port N` can reuse the home without a reset.
- If `stop` reports `stand launcher stopped; home ownership could not be verified; state preserved`, it exited nonzero: the launcher has stopped, but a live process's access to the home is unverified. A port still in use also fails the stop and preserves the run. Leave the old home and run files in place. `start` and `reset` refuse that retained run. For a new instance, use a fresh private worktree and a separately verified free port; do not copy the old home or credentials.
- `reset` refuses while the stand runs or its home ownership cannot be verified. On Linux an unscoped legacy stop cannot clear state or authorize reset; reset requires absent data directories or verified namespace retirement and a fresh check of the last reserved port. DSH writes a browser-session signing secret to `dsh-home/.credentials.yaml` at first boot, and `--with-model` puts the Gateway key there. The script never reads the file, so `reset` refuses while it exists unless `--discard-credentials` is given. Logs and evidence are kept.

`pnpm run stand:browser <chrome>` (or `DSH_LEARN_CHROME`) uses the installed executable with Chromium sandboxing and a fresh Playwright profile. It signs in privately, opens the disposable stand's Workspace and DSH Learn panel, and saves panel-only light and dark screenshots under a fresh `evidence/playwright-*` directory. It requires zero page errors, axe-core violations and undecided checks. DSH's transparent click-through overlays are hidden only while axe runs. Automatic screenshots, traces and videos are off. Ambient Playwright remote connections and extra reporters are refused before launch. Use `--rpc` only for the [Task 45 fixture recipe](tests/fixtures/rpc/stand-scenarios.md) on port 43182. The live checks are separate from the offline `pnpm run check`. The former `--lasting` browser flag is intentionally unsupported: the browser checker must never read a lasting stand's sign-in data.

### Disposable sample courses

1. On the stand host, from the checkout you want to test, run `pnpm run stand start --with-sample-course`. This opts the Linux disposable stand into two text-only courses, **Чтение карты** and **Ведение полевых заметок**; no model is needed. Wait for `stand ready`.
2. From another computer, open a loopback SSH tunnel and keep it open:

   ```bash
   ssh -N -L 127.0.0.1:43180:127.0.0.1:43180 user@stand-host
   ```

   In the browser, open `http://127.0.0.1:43180/`, open the stand Workspace and select **DSH Learn**. If you started the stand with `--port N`, replace `43180` in both SSH tunnel endpoints and the browser address with your chosen port. If the browser needs first-time sign-in, use the private sign-in file named in the readiness message. Keep its contents out of terminal output, chat, logs and screenshots; the tunnel command never reads it.
3. Leave the panel open. In a separate shell on the stand host, from the same checkout run `pnpm run stand change-sample` (no arguments). The fixture publishes one change to the short lesson about orienting a map and confirms only after exact internal readback. The command does not touch the database or sign-in data; it connects only to the fixture for that disposable start. If confirmation is lost, the outcome is unknown: do not retry blindly. The command never retries. The library refreshes, but a list of titles cannot confirm the exact lesson edit.
4. Run `pnpm run stand stop`, then start again with `--with-sample-course` and the same port. Return to the **DSH Learn** panel. The fixture reopens both courses internally and does not republish a matching course. After exact readback of both, it records `dsh-learn sample readback: initial` or `dsh-learn sample readback: changed` for **Чтение карты**, without course text or identifiers. Use that line for the [Step 6 product check](WORKFLOW.md#product-check), including after an interrupted change; `stand ready` and the panel do not distinguish the states. Do not reset the stand when checking persistence.

For the Russian reading designs, use `pnpm run stand start --with-sample-course=russian-reading` on a fresh Linux disposable profile. This selects 12 Russian design courses plus **Чтение карты**, which remains the only target of `change-sample`. The named variant does not remove previously seeded courses and cannot be combined with the unqualified option. Native reads have no recorded progress, points or activity for these courses.

For the DSL-85 completion batch only, `pnpm run stand start --port 43188 --with-sample-course=russian-reading-with-reread` adds the existing source-reread course to the same disposable Russian fixture. This reserved variant requires a fresh profile with no credential record or installed Gateway bundle, refuses `--with-model`, and exposes only the fixture's source-retirement command, not edition publication or a progress write.

### Lasting stand

The lasting stand lives in `~/.local/share/dsh-learn-preview/` (mode 700, the same layout as above), outside every checkout, so removing a worktree or resetting the disposable stand never touches it. It listens on `127.0.0.1:43181`; no other address reaches it.

- The stand runs as the systemd user service `dsh-learn-preview.service` (`~/.config/systemd/user/`), enabled for `default.target`. Its unit runs copies of `scripts/stand/serve.ts` and `layout.ts` kept in the stand's `bin/`, so it does not depend on any checkout. `serve.ts` gives dsh the stand environment, writes each start's log with the login token blanked, keeps the URL only in `run/launch-url` and exits with the code of dsh. The unit restarts it after a crash.
- `pnpm run stand:lasting update` builds and packs the checkout; `update <archive.tgz>` takes a given archive instead. It checks the archive with the package check, stops the service, writes the unit and the `bin/` copies (keeping the previous ones in `bin.previous/`), installs the archive into the existing profile, starts it and checks its health. If the archive fails the check, the running stand is left as it was. If the new build fails to install or start healthily, the script stops it, restores `bin.previous/`, reinstalls the previous archive from `run/current-archive`, starts it again and exits with code 1. Sessions, settings, the credentials file and the Workspace are never removed; only the profile's installed plugin changes.
- `start` starts the service with the installed build and checks its health, `stop` stops it until the next boot (`systemctl --user disable dsh-learn-preview` keeps it off), `status` shows the process, the unit's enabled state, the installed archive and the cgroup. `reset` is refused.
- The service belongs to the user manager (`user@1000.service`), not to the shell or Session that started it, so it outlives SSH sessions and restarts of `dsh-worker.service`. Lingering is on for `harness`, so the user manager, and with it the enabled service, starts at boot; a reboot itself is not yet tried. The scripts set `XDG_RUNTIME_DIR=/run/user/<uid>` when it is missing, as in `dsh-worker.service`, so `update` works from a DSH Session as well as over SSH.
- The lasting stand never receives a model key from the scripts; `stand:lasting start --with-model` is refused. A person who wants model access there enters a key in its own settings page. The scripts never read or copy `dsh-home/.credentials.yaml`.
- To update it to `main`: `git -C ~/workspaces/dsh-learn pull --ff-only` and then `pnpm run stand:lasting update` in that checkout.

From the laptop, one command opens an SSH tunnel and prints the login URL in the owner's own terminal; the tunnel stays open until Enter is pressed:

```bash
ssh -t -i ~/.local/share/dsh-worker-secrets/worker-ssh -L 43181:127.0.0.1:43181 harness@192.168.50.111 'cat ~/.local/share/dsh-learn-preview/run/launch-url; read -r _'
```

Open the printed URL in the laptop browser. Every start issues a new token and the old URL stops working, but a browser that signed in once stays signed in across restarts.

### Live model check

`pnpm run stand start --with-model` gives the disposable stand model access, as the owner allowed on 2026-12-23. On a stand without a credentials file (a fresh or reset one) it:

- installs `@doubletapp/dsh-dt-gateway` from the archive the worker's `~/.dsh/profiles/web/package.json` names (`file:…tgz`) and checks that the installed version equals the one in that profile. The archive belongs to the company and stays out of this repository and CI; without it the flag stops with an error;
- copies only the credential record `dt-gateway/gateway-key` (kind `api-key`, its key) from `~/.dsh/.credentials.yaml` into a new `dsh-home/.credentials.yaml` with mode 600. No other key, OAuth file or setting is copied, `~/.dsh` is only read, and the value never reaches output, process arguments, the environment or logs;
- turns off the install scripts of the plugin's dependencies (`protobufjs`) in the stand profile, which pnpm otherwise refuses to leave undecided.

The Gateway catalog then offers `gpt-6.3-astra`, `gpt-6.2-sol`, `gpt-6.1-terra` and `gpt-6-luna` among its models. `reset --discard-credentials` removes the key with the stand. Without the flag the stand has no model key.

## Development on homelab-worker

Development happens on `homelab-worker` in `~/workspaces/dsh-learn`. Tool paths, the browser and the `sudo` restriction are listed in [AGENTS.md](AGENTS.md#project-context). Example from a DSH Session there:

```bash
export PATH=/home/harness/.local/bin:/opt/dsh-worker/current/app/node_modules/.bin:$PATH
pnpm install --frozen-lockfile && pnpm run check
pnpm run stand start
pnpm run stand:browser /home/harness/.cloakbrowser/chromium-146.0.7680.177.5/chrome
pnpm run stand stop
```

The private storage route packages [`@deepseek-ai/dsh-storage-sqlite` 0.3.0-rc.4](https://www.npmjs.com/package/@deepseek-ai/dsh-storage-sqlite/v/0.3.0-rc.4) (MIT). While Learn holds the profile lock, the route opens the private SQLite-backed `dsh_learn` course domain. Startup recovery determines which course changes can proceed before the store is provided as ready; removal of eligible leftovers follows readiness.

## Continuous integration

`.github/workflows/check.yml` runs `pnpm install --frozen-lockfile` and `pnpm run check` on Linux, macOS and Windows for pull requests. The Linux job uploads `coverage/` as the `coverage` artifact. The `package` job builds, packs and checks the archive with `check:package` on Linux: only the files listed in `files` (plus `package.json` and `README.md`), every `exports` target and the bundle patch, a client bundle registered under the package name, and no inlined React or `@deepseek-ai` module. The `commits` job runs commitlint (`@commitlint/config-conventional`) over every non-merge commit of the pull request and fails on an empty range. The stand, the browser panel check and the live model check run only on Linux by hand (the laptop and `homelab-worker`); they are unverified on macOS and Windows.
