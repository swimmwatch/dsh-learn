# 02: Search by title without losing the source page

**What to build:** Search from the three course views as I pause typing or immediately on Enter/«Искать», without losing my field focus, letting an obsolete result win, or returning from «О курсе» to the wrong query or page.

**Blocked by:** [01 — Move only the pager on eight boards](01-approve-eight-pager-boards.md) resolved **and** the owner has explicitly approved all eight actual post-edit exports. No product or test code before both.

**Status:** claimed

## Inputs

- [Spec S03–S07 and S11](../spec.md#L19-L27), [D2–D4](../spec.md#L42-L52), [test boundary and visual prerequisite](../spec.md#L112-L123); [Task search scope and return](../../dsh-learn-roadmap/issues/80-polish-course-library.md#L33-L49).
- [LIB-24–28](../../../docs/business-logic/library-and-navigation.md#L79-L98), [LIB-30–32](../../../docs/business-logic/library-and-navigation.md#L120-L127), [ABOUT-03](../../../docs/business-logic/library-and-navigation.md#L177-L184); [`listCourses` input/query](../../../docs/contracts/reading.md#L108-L139), [reread and failure](../../../docs/contracts/reading.md#L179-L200).
- [Existing form](../../../packages/learn/src/client/library/views.tsx#L51-L123), [window intents and confirmed return](../../../packages/learn/src/client/library/window.ts#L315-L392), [same-view prior result](../../../packages/learn/src/client/library/window.ts#L925-L989), and [library-only panel wiring](../../../packages/learn/src/client/panel.tsx#L490-L545).

## Screen and state addresses

- `LIB-LIST`: [address rows](../map.md#lib-list-board-addresses) `LIST-ALL-1/2`, `LIST-IP-1/2`, `LIST-DONE-1`: visible title search and returned list. `LIST-MY-1`: no search, not a fourth search mode. About is an existing route witness, not a new About board or composition.
- `LIB-LOAD`: [address rows](../map.md#lib-load-board-addresses) `LOAD-ALL-1/2`, `LOAD-IP-1/2`, `LOAD-DONE-1`, the still usable field around initial and pending same-view results. Retain the confirmed rows on reread, not the legacy page-2 skeleton.
- `LIB-ERROR`: [address rows](../map.md#lib-error-board-addresses) `ERR-ALL-1/2`, `ERR-IP-1/2`, `ERR-DONE-1`, existing field and recovery while a read has failed. No-match uses the shipped clear-search treatment; no new board. Use [C-06](../map.md#component-board-addresses) Empty, Focus and Filled and [C-05](../map.md#component-board-addresses) Empty/Recovery as specimens. Open the exact current boards at all affected widths and use the register's Penpot paths and `<board ID>.png` evidence convention; the historic wide p2 gaps do not waive this.

## Expected files and focused checks

Write set: [views.tsx](../../../packages/learn/src/client/library/views.tsx) (search field/submit), [window.ts](../../../packages/learn/src/client/library/window.ts) (one intent lifetime if needed), [panel.tsx](../../../packages/learn/src/client/panel.tsx) (only library wiring if needed), [views.test.tsx](../../../tests/client/library/views.test.tsx) and [about-navigation.test.tsx](../../../tests/client/library/about-navigation.test.tsx). Do not alter navigation layout, pager composition, recent reads or About rendering. The existing mounted harness and window tests are read-only inputs. Plan: about 22–30 KB of document excerpts, at most 8 code inputs, about 180–250 changed lines in at most 5 files.

| Rule | Owner if it fails | Smallest sufficient witness |
| --- | --- | --- |
| LIB-30/LIB-32, D3 | `views.tsx`; window/panel only where the intent is owned/wired. | Extend mounted `views.test.tsx:352–406` for the short pause, immediate form submission by button and Enter path, and no second same request when the delay expires. Check independently expected e.g. `{ section: 'in-progress', search: 'Ёлка %', offset: 0 }`, same focused element, no search on My Learning. Use the existing browser Enter path rather than asserting browser key defaults in jsdom. |
| LIB-24/LIB-28, D3 | `window.ts` and the rendered search intent. | Extend `views.test.tsx:410–459` using held obsolete/current replies and view switching from the mounted stream/window. Confirm old rows/query stay only in the same view until the current outcome, and only the latest can win, including refresh. Keep existing literal request assertions; reuse `window.test.tsx:692–763` where it supplies an unchanged witness. |
| ABOUT-03, D3 | `window.ts` origin and its existing panel return wiring. | Extend the existing retained-row and scrolled Back cases in `about-navigation.test.tsx:335–544` only for the new delayed-search path. Open the shown row while a newer query is pending; verify confirmed query/returned offset and usable opener on Back, then deliver the obsolete reply. |

Planned focused command: `pnpm exec vitest run --project client tests/client/library/views.test.tsx tests/client/library/about-navigation.test.tsx tests/client/library/window.test.tsx`. Keep the last suite as the existing consumer of any changed window intent. Use the [later real panel evidence](../map.md#integration-and-verification) for actual keyboard and geometry, not timers or CSS measured in jsdom.

## Acceptance criteria

- [ ] Typing sends the latest title query after a short pause; Enter and «Искать» submit at once and cancel an equivalent pending timer. Do not reuse the skeleton delay as a search policy or issue a dormant intent into a different view. The field retains focus; My Learning has no search.
- [ ] A new query starts at offset zero. Same-view pending search/refresh preserves the confirmed rows, and neither an older reply nor a stale refresh wins. A different view never shows old rows under its heading. Existing query carry-over and clearing behavior stay intact.
- [ ] Opening «О курсе» from a retained row cancels the superseded intent; Back restores the confirmed view, query, returned offset and existing focus fallback, not the unfinished request. No chat switching or new About route.
- [ ] Mounted witnesses exercise the actual owner through `apply(ctx)` and use independently expected requests/results; record exact current board references and later live Enter/focus/Back evidence separately, with gaps explicit.

## Comments

- 2026-12-29 — G2/02 started after the [published G1 approval](01-approve-eight-pager-boards.md#answer). Base: `origin/main` `e005069b` (PR #174). Open the approved revision 2350 originals for their states and inventory the remaining exact current boards before writing code. The Library delivery overviews are not design originals. No stand or Penpot edit in this step.
- 2026-12-29 — The implementer opened all eight approved originals and matched their dimensions and SHA-256. The owner directed behavioral implementation to proceed without waiting on the other 58 exact originals. The one same-origin batch invocation timed out in `Runtime.evaluate` without delivering a ZIP or timings; server completion is unknown. The native PNG 1× fallback returned `REQUEST_TIMEOUT` on the first missing board, `6694e711-09ae-8097-8008-f1af1fc3ac26`. No repeat or design edit; the executor released the shared editor. The retained manifest contains 58 distinct IDs (14 per width, plus C-05 and C-06); 0/58 new PNGs were obtained, so dimensions, SHA-256 and visual checks for those IDs remain unverified. Private attempt receipt: `.local/task-runs/dsh-learn-roadmap-80/design/02/export-attempt.md`. This is not a live visual pass or a measured export time.
