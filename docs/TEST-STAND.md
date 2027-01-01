# Test Stand Agent Guide

Read this guide for stand-specific work, not as general startup context. The stand script (`pnpm run stand start|stop|reset|status`) and its layout under `.local/stand/` are described in [README](../README.md#test-stand). `pnpm run stand:browser <chrome>` uses Playwright with the installed sandboxed Chromium to check the panel in both themes and fails on any page error, axe-core violation or undecided check. The [Task 45 native RPC fixture](../tests/fixtures/rpc/stand-scenarios.md) is not a model or protocol-server fixture. Record the first result even when a rerun passes. Do not create, reset or launch a stand merely to validate documentation.

## Isolation and prerequisites

Apply [Resource use and cleanup](agents/task-runs.md#resource-use-and-cleanup) alongside the stand-specific requirements below.

Before any operation, establish:

1. The exact owned process, working directory, runtime, ports, isolated home/workspace and installed artifact.
2. Whether a stand already exists, is running or contains saved credentials, settings or evidence. Existing configured state is user-owned.
3. The authorized test scope: offline helper tests, deterministic fixture acceptance or real-model live acceptance. Authorization for one is not authorization for another.
4. Which existing documented script implements the requested operation. Verify its actual flags and refusal conditions before invocation.

Keep the stand under the canonical ignored `.local/stand/` root, with separate home, workspace, fixture files, metadata logs and exclusive per-run result directories. Do not share the main `~/.dsh` home or credentials. Reserve distinct verified ports for the stand and any local protocol fixture; check listeners before launching.

The lasting stand (`pnpm run stand:lasting`, `~/.local/share/dsh-learn-preview/`, port 43181) belongs to the owner and holds his courses, progress and model key. It is not a test stand: run acceptance only on the disposable stand. Agents may run its `update`, `start`, `stop` and `status` when a task asks for it, never delete or edit its data, and never read its credentials file. It runs as a systemd user service, so `update` may run from a DSH Session or over SSH ([README](../README.md#lasting-stand)).

The active main Harness on `http://127.0.0.1:3080` is outside stand acceptance. Do not update, restart or operate its page as a substitute for an isolated test. If the browser connector cannot reach the authorized isolated stand safely, stop before interaction.

## Offline verification

When the package scripts are implemented, use the selected package manager:

```bash
npm run check
npm run test:stand
# For a pnpm-managed package instead:
pnpm run check
pnpm run test:stand
```

Run only the selected pair, not both. Offline stand regressions must use temporary fixtures, fake transports and stubbed CLIs/probes. They must not start a browser or Harness, read saved credentials, connect to a running stand or call a real model. Include analyzer self-tests and syntax checks for maintained CLI/browser modules when those modules exist. Offline success does not replace browser or live acceptance.

## Initialization, installation and lifecycle

- Initialize only an authorized fresh disposable environment with absent or empty home/workspace and no saved key, settings or evidence. A refusal due to existing state is a safety boundary; never delete state to bypass it.
- Check clean-state prerequisites before installing. For configured environments, preserve the home, workspace, credentials and evidence; coordinate only the owned stand process. Reinstall/reset flags are not a default update procedure.
- Build and pack into a fresh archive directory, install into the isolated profile, then verify the built, packed, installed and actually loaded artifacts. Identical package versions or a successful source build do not prove deployment.
- Use a foreground terminal or a managed background job and retain its ID. Stop only that verified process/job; never use broad process-kill commands or start a second server on an occupied port.
- Before redirecting logs, verify canonical stand-local regular-file targets and reject symlink/hardlink redirection. Append evidence rather than truncating it. Keep token-bearing launch URLs private.
- Refresh the existing stand page after a verified update. A passing stand does not prove that the main host loaded the candidate.

### Task 54: packed storage acceptance (step 6)

Use the isolated stand and existing profile, package-lifecycle, and private storage seams; do not add a diagnostic RPC or call a model. Use two profiles in one disposable `DSH_HOME`, including a path with spaces and Cyrillic. Save independent baselines before installing:

- In each profile configure foreign SQLite as the default and an explicit foreign SQLite route. Seed identifiable foreign records and record the effective foreign rows, default, and reads. Capture the bytes of both profile patches and the home patch. Compare all three patches byte for byte and repeat the effective configuration and data reads after packed install, restart, actual packed update, disable, re-enable, and removal. Repeat the lifecycle with a pre-existing shared patch override of the foreign row.
- Disable only Learn's private SQLite route. The Learn Host stays registered, readiness reports `route-missing`, and neither a substitute database nor a foreign fallback opens. Restore only that route.
- Using the existing private fixture seam, save representative course records and the last place in one profile. Reopen them after restart, after an actual packed update, and in a different workspace. The second profile must not see them. Record representative native open and validation times for the final schemas; these are observations, not a performance cap.
- Start two actual DSH processes on one disposable profile. The contender reports `not-open` and never opens the private database or its sidecars; the holder and foreign stores keep working. Verify no early retry and a later call after five seconds. Record orderly release and acquisition after killing the holder as separate cases; for the latter, leave the lock file in place and verify acquisition by a new process.

Keep the Linux packed-stand evidence separate from Task 54 ticket 02's real-process contention and post-crash acquisition evidence from Linux, macOS, and Windows CI. Save the exact archive/build identity and expected and actual observations with the [product-check evidence](../WORKFLOW.md#product-check).

## Deterministic browser acceptance

- Use a local protocol fixture with fake credentials and deterministic catalog, request and streaming responses. The real Harness, not the fixture, executes native tools.
- Require the driver's expected clean state. A saved real key blocks a clean-fixture run; preserve it and resolve a safe arrangement with the user rather than clearing it or pointing a real credential at the fixture.
- Use an already installed browser automation module and sandboxed browser. Do not install another browser package or disable sandboxing merely to bypass a failure.
- Check native settings, actual style loading, light/dark themes, focus, disabled/error states, authentication failures, model/effort selection, text, supported image history and native tools.
- Restore only settings changed by the run. Remove its fake secret before restoring a real endpoint; close owned browser/fixture processes. Cleanup/restoration failures are test failures, not successful completion.

## Live acceptance

- Real model calls require explicit authorization, an exact model/catalog ID, request budget and deadline. There is no inherited live-test authorization or historical request allowance. A Task run under [WORKFLOW.md](../WORKFLOW.md) is the exception: the owner's command authorizes the checks it describes, the model comes from WORKFLOW.md, no request budget or deadline applies, and its `stuck` limits stop a loop.
- Model access reaches the disposable stand only through `pnpm run stand start --with-model`: it copies the one Gateway key record from the worker's `~/.dsh` ([README](../README.md#live-model-check)). That command is the only permitted read of `~/.dsh`; nothing is written there, and no key goes to the lasting stand or anywhere else. Never obtain a key from chat or environment variables, and never print one. Check presence only.
- Pin the actual owned process, canonical workspace, isolated browser origin and current request counter before sending. When process-ownership proofs exist, verify them immediately before every submission. Use a fresh verified session for cross-session identity tests.
- Preserve captured settings and restore provider/model/effort/options through supported interfaces. Do not modify unrelated endpoints or settings. Test nondefault options only within the explicitly agreed scope.
- No fallback model, automatic retry, duplicate submission, raised deadline or increased cap is allowed to force a pass. A lost owned process or unsafe browser connection stops dependent submissions.
- Check only the authorized capabilities: text, supported efforts, cancellation/errors, native tools, uploaded/tool-result image replay and session separation as applicable. A text reply alone proves neither transport correctness, price, context capacity nor other capabilities.
- Disabled or unsafe drivers remain disabled. Helper-unit tests do not qualify a driver whose pre-send ownership and budget guards are missing.

## Evidence and results

- Use exclusive per-run paths and analyze the metadata belonging to that run, not unrelated historical logs. Keep the first failed attempt recorded as failed even if a later authorized rerun succeeds.
- Inspect stage results and cleanup/restoration fields. Distinguish pass, fail, incomplete and inconclusive. Report exact coverage and known limitations without turning partial coverage into a pass for the full gate.
- Check stable conversation IDs, distinct cross-conversation IDs, unique request IDs, no hidden retries and no credential leakage. Analyze metadata without recovering or requesting secret values.
- Keep logs, screenshots and artifacts private under canonical stand paths. Capture only necessary UI regions; avoid full-page screenshots or dumps of chats/sidebars. Preserve path/symlink/hardlink checks and failed evidence.
- Never overwrite foreign settings or read/copy/print credential stores. Keep `.local/`, secrets, private sessions, generated bundles and archives out of Git. Publication and releases require a separate request.
