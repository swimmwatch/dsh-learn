# 70: Prepare the plugin's page and its listing in DSH Market

**Stage:** Stage 6: export, import, quoting and the rest

**Blocked by:** 43, 51, 52, 62

**Issue:** #113

**Status:** needs-triage

**Sources:** [metadata of a DSH plugin and of its listing](../../../docs/research/plugin-metadata.md) with its sources; [technical design](../../dsh-learn/technical-design.md) §3, §9; [package README](../../../packages/learn/README.md); [Task 37](37-platforms-updates.md) for systems and notices

**Designs:** none: this Task has no panel screen.

**Owns:**

**Shares:** TD §3, §9

**Tickets:** about 3.

## Context

The package carries the metadata of a skeleton: a title, one sentence, an icon, no licence, no links, and one exact DSH version. DSH shows these fields before and after an installation, and DSH Market shows an entry of a public catalogue. The features that the texts and pictures describe are complete only now.

## Goal

A person who finds DSH Learn in DSH or in DSH Market sees what it does, what it needs and what it touches, and can install it. Publishing itself stays a step of the owner.

## Scope

- **Licence: Apache 2.0** (owner, 2026-12-26), for the whole product, texts and pictures included: `"license": "Apache-2.0"` and the unchanged text of the licence as `LICENSE` in the repository and in the archive. A `NOTICE` file only if an included part demands one. The parts under other licences are downloaded separately and named by Task 37.
- **Package fields:** `description`, `author`, `repository` with the folder of the package, `homepage`, `bugs`, `keywords`, and the supported range in `engines.dsh`.
- **Dependencies for a stranger's profile:** decide with a clean installation whether `@deepseek-ai/dsh-storage-sqlite` can become a peer dependency, as the catalogue recommends, or stays bundled with the reason written down. No dependency may need a build script.
- **Texts in English and Russian:** `meta.title` and `meta.description`, and a package README for users in English with a Russian version: what it does, requirements, installation, first course, data, removal, help.
- **Pictures:** the icon checked in light and dark, one detail image of 640 × 300, a square raster icon for the catalogue, and 3–6 screenshots of the real panel with the sample course, listed in `screenshots.json`. No personal course, name or address is in a picture.
- **Draft of the catalogue entry** for the owner's later pull request, with `url`, `name`, `category`, both descriptions and `icon`.
- **`docs/RELEASE.md`:** the steps of the owner in order, each with its check: version and changelog, public repository and its topic, npm, waiting until a clean profile installs it, the entry in the catalogue, an update and a withdrawal.
- The rules of the catalogue are read again at the start; the research note is corrected where they changed.

**Decisions of the owner,** asked in the invitation of [acceptance 5](68-accept-code-large.md). Until he answers, this Task prepares everything else and names what is missing. Dot does not take a recommendation by itself: what is public once stays public.

| Question | Recommendation | Why |
| --- | --- | --- |
| Which repository becomes public? | A new one that holds only the product, filled at each release | This one tracks the address of a private host, home paths and research notes, also in its history. DSH Market lists public repositories only |
| Which channel? | npm | DSH's own Discover list holds npm packages only, and nothing is built at the user |

## Business logic

**Actors.** The person who looks for a plugin and decides. The owner, who publishes. Dot and its Sessions publish nothing.

- Every statement of a text is true for the packed build. It names the button, tab or sentence to the agent that leads to the feature.
- The description names plainly: Better Sidebar is required; where courses are stored; which DSH model the agent uses; which downloads require consent; what remains after switching off or removing. Describe Docker separately for code exercises and for supported agent-run material tools; distinguish required and optional paths verified for the release.
- The capability labels of the catalogue are explained by the README, not disputed.
- Supported systems are those that Task 37 proved. While it is not merged, the texts name Linux x64 only.
- No superlatives, no comparison with Stepik, no use of its name or logo as an endorsement.
- `engines.dsh` accepts only versions on which the package check and one run on the stand passed, the newest release of the supported line among them. If that release needs changes in the code, this Task stops there and proposes a separate one.

## Data

No record of a course is added or changed. The pictures show the sample course of the disposable stand.

## Contract

This Task owns no operation.

## Dependencies

- Blocking: [Import a course](43-import-course.md), [Solve SQL exercises](51-sql-exercises.md), [Solve HTML and CSS exercises](52-html-css-exercises.md) and [Solve Rust programming exercises](62-rust-exercises.md) complete what the texts and pictures show.
- Related, not blocking: [Run the execution build on macOS, Linux and Windows](37-platforms-updates.md) proves the systems and gathers the notices. The Task merged second brings the sentence about systems up to date.
- Consumers: [Review the coverage](44-coverage-review.md) and [acceptance 6](69-accept-exchange-release.md), where the owner reads the page and decides about the release.

## Acceptance Criteria

- [ ] In a fresh profile the packed archive installs, and Plugins shows title, description, icon and detail image in English and Russian, in light and dark and at 390 px, without a diagnostic or a fallback.
- [ ] The description and the README answer in both languages what the plugin does, what it needs, what it stores and where, when a model, the network or Docker is used, and what stays after switching off and removing. Every statement names its evidence in the pull request.
- [ ] The oldest and the newest version of the range in `engines.dsh` install and start the plugin; a version outside is refused with the reason.
- [ ] `pnpm run check:package` fails when a field, a language, a picture, the licence file or a listed path is missing, when a picture breaks its size or format, and when the repository in the package differs from the one of the entry.
- [ ] The draft entry passes the catalogue's own check in a local copy, `docs/RELEASE.md` leads through the release without a gap, and nothing was published: visibility, npm, topics and foreign repositories are as before.

## Testing

- Extend the present package tests for the manifest, the locales and the packed file list. No network.
- One installation on the disposable stand per tested DSH version, and one look at the plugin page with the test browser.
- The catalogue's check runs in a temporary clone outside this repository. No pull request, no account and no token is used.
- `pnpm run check` and `pnpm run check:package`.

## Out of Scope

Publishing to npm, a public repository, the pull request to the catalogue, release automation, a website, advertising, a Chinese translation of the plugin, and changes for a newer DSH line.
