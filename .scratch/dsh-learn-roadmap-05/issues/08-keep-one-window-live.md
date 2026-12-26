# 08: Keep the library live in one window

**What to build:** An opened DSH Learn tab receives a real list only after its change subscription is ready. Multiple copies keep the same library selection and stay current without duplicate reads as the learner switches chat or hides and shows the panel.

**Blocked by:** [07 — generated native operations](07-expose-native-library-operations.md).

**Group:** 4

**Status:** ready-for-agent

## Inputs

- [Spec D1/D7–D8 and tests](../spec.md#implementation-decisions) (48, 60–62, 81–83); [window and stream](../../../docs/contracts/conventions.md#панель-копии-вкладки-и-окно) (548–585, 617–647); [watch contract](../../../docs/contracts/reading.md#watchchanges) (29–57); [Task 54 ticket 16](../../dsh-learn-roadmap-54/issues/16-track-post-commit-events.md#dsh-learn-adaptation) (13–19) and [Task 45 native reconnect](../../dsh-learn-roadmap/issues/45-package-rpc-storage.md#comments) (158–161). LIB-04/05/24–28/33/42/46/50/57/58, NAV-46.
- [Current Client entry](../../../packages/learn/src/client/index.ts) (1–26), [panel factory](../../../packages/learn/src/client/panel.tsx) (26–45), [generated fixture Client](../../../tests/fixtures/rpc/packages/rpc-fixture/src/client/index.ts) (167–179), [composition test](../../../tests/integration/client-module.test.ts) (24–76, 90–129) and 07's actual generated surface. Installed Gateway `0.3.0-rc.4`, `README.md:58–66,91–93` and `src/client/remote-stream.ts:11–20,38–45`.
- [Task scope](../../dsh-learn-roadmap/issues/05-course-library.md#scope) (31–37) and [Client build](../../../scripts/build.ts) (56–87): permit only `@deepseek-ai/dsh-client-ui-primitives/client` from the DSH UI package for this use. The task pins its development dependency to `0.3.0-rc.4` for types/tests; leave runtime resolution to the shell.

**Design:** Registered panel, basic first visible list and state boundary. `LIB-LIST`: `01 Normal / Courses 640 / InProgress / Full content`, `V640-01/6355b972-e08b-8059-8008-f1051e8c664c.png`. `LIB-LOAD` opening reference: `Loading / library / 480 / page1`, `V480-06/f66d7d1d-7e5f-802a-8008-f30a2e9ecafc.png`. 09–11 own the full visible state designs, labels and interactions, not this stream.

**Expected changes:** `packages/learn/src/client/{index.ts,host-types.ts,panel.tsx,watch-changes.ts,library/api.ts,library/use-course-list.ts}` and the existing composition tests or focused `tests/client/library/window.test.tsx`. Keep stream/cursor ownership outside React and UI intents as narrow typed inputs. Keep product root activation, manifest and generated Client in sync. Enable the single public DSH Client primitive import for the first real shell control, using the existing build/import gate and lockfile, not a local replacement for the host runtime. 09 and 10 consume that same path and do not each patch a build gate. Forecast: about 23 KB docs, 8–10 existing code inputs, about 320–350 changed behavior/test lines across 6–8 owners; existing descriptor/lockfile adjustments follow the actual imported primitive. Do not prebuild view-specific renderers for later slices.

**Test seam:** Actual Client `apply(ctx)` with typed Remote and Better Sidebar substitutes and a normal first visible list. Use the existing native generation/acceptance protocol; no second driver, physical socket setup, native retry counter test or process stop.

## Acceptance criteria

- [ ] Mount the generated contribution and register the user-opened tab through native Client composition, disposing the one stream and contribution with it. An opened visible copy shows a real normal library page and uses a public native primitive in the shell; it does not fetch before a validated and accepted `opened`. Do not bundle the host runtime or open other Harness Client imports.
- [ ] Reopen from the last handled cursor; accept each generation's opening, handle in-order replay, advance past unknown topics without rereading, and reopen from `null` on a semantic cursor error. A new epoch or `resumed: false` rereads recovered state; `resumed: true` waits for applicable invalidations.
- [ ] Relevant invalidations refresh the indicated list. The equivalent requests of visible copies join; a late response cannot replace newer state. No chat identity becomes a library filter or forces a reread; selected view/query/page/course and data survive remount within the same window, not a browser reload.
- [ ] With all copies/page hidden, retain stream/cursor, defer reads and refresh once when shown again. This holds when a copy is recreated and does not suppress reads for another still-visible copy. Do not add durable Client state or a competing carrier lifecycle.
