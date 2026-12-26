# Metadata of a DSH plugin and of its listing in DSH Market

Date: **2026-12-26**. Read in the documentation of the installed DSH `0.3.0-rc.4`, in the package `dshmarket` 1.88.11, in the rules of its catalogue and in the live catalogue data. It is evidence for [Task 70](../../.scratch/dsh-learn-roadmap/issues/70-plugin-page-and-listing.md), not a decision. Rules of a foreign catalogue change: read them again before use.

## Who reads what

| Reader | Reads | From |
| --- | --- | --- |
| DSH, Plugins and Settings | Title, description and optional detail document per language, icon, `engines.dsh`, version | The installed package |
| DSH, Discover | Name, title, description, homepage, repository, versions with `engines` | A market index the user adds. The one of the catalogue, `dsh-plugin-catalog`, lists npm packages only: 9,140 of 9,140 entries |
| DSH Market | Everything of the catalogue entry, stars, downloads, screenshots, capability labels | [awesome-dsh-plugin](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin), 17,549 entries. The market installs only what is listed there |

## What DSH wants in the package

Sources: the references `host-plugin.md`, `plugin-details.md`, `dsh-version.md` and `artwork.md` of the skill `dsh-doc` in `@deepseek-ai/dsh-agent-preset`.

- `dsh.bundle.patch` makes the package installable. `dsh.client` alone does not.
- `meta.title` and `meta.description` in `locale/en.json` and in every further language. The description says what the plugin does, how to use it, where to find it with the exact labels, and its limits: added model requests, data read or sent elsewhere, risks, and what changes when it is turned off.
- `meta.detail` is optional: a Markdown document inside the package with exactly one image line. The image is a self-contained SVG of 640 × 300, readable in light and dark, without fonts, scripts or remote resources. Without it the page shows the package README. A declared document that is missing is an error, not a fallback.
- Icon: SVG, PNG, JPEG or WebP up to 256 KiB inside the package, exported as `./icon` or named by a top-level `icon`.
- `files` lists the locales, the patch, the icon and the folder of the detail document. The packed file list is what counts.
- `engines.dsh` is a range whose lower bound is a tested version with its prerelease suffix. It alone decides whether DSH installs and loads the plugin.

## What the catalogue wants

Source: `contributing.md` and the pull request template of the catalogue.

| Item | Rule | Checked by |
| --- | --- | --- |
| Repository | Public on GitHub, at least one day old, real working code, maintained, topic `dsh-plugin` | CI and a maintainer |
| `dsh.bundle` | In `package.json` of the root or of a subpackage | CI |
| Entry | One file `data/plugins/<owner>__<repo>.yml`, for a subfolder `<owner>__<repo>--packages-<name>.yml`, with `url`, `name`, `category` and `description.en` on one line, ending with a period; `description.zh` may be left to the maintainers | CI |
| Description | Only what the code does, no advertising. It is compared with the code | A maintainer |
| `category` | One of 23 values. Learning has none of its own; similar plugins stand mostly under `tools` | A maintainer corrects it |
| `icon` | Optional, a raster image hosted on GitHub, square, drawn at about 96 px. SVG is refused | CI |
| Screenshots | Optional: `screenshots.json` beside `package.json`, 1–8 paths inside the plugin's folder, or images on GitHub hosting. Otherwise images are taken from the README | The site build |
| Package | npm recommended: prebuilt and without questions about build scripts. Otherwise a `.tgz` of a GitHub release in `tarball` | — |
| `repository` in `package.json` | Has to point back at the listed repository, or npm package and entry are not linked | Automatic |
| Official `@deepseek-ai/*` packages | Recommended as `peerDependencies`, with an explicit prerelease branch in the range | A maintainer |
| Install scripts | A dependency that needs a build script stops this and every later installation in the profile | — |
| Not covered already | Of two plugins that do the same, the better kept one stays. `omnijk/dsh-learn-expert`, a tutor with a course list, is listed | A maintainer |

The site also scans the published files and shows neutral labels, such as reading and writing files, network, commands, model calls and use of keys. DSH Learn will get most of them, so its description has to explain them.

## What a new npm package meets

- `dsh plugin add <name>` skips versions younger than 24 hours and takes an older one; an exact version installs at once.
- A mirror may serve an empty placeholder as the newest version for a while.
- The name `dsh-learn` existed on npm from 2026-09-03 and was unpublished on 2026-12-21; the registry does not say by whom. By [npm's rule](https://docs.npmjs.com/policies/unpublish) the name can be used again after 24 hours, but the versions `0.1.0` and `0.1.1` never can. Until it is published, anybody can take the name.

## DSH Learn on 2026-12-26

| Item | State | Gap |
| --- | --- | --- |
| Bundle, client, locales `en` and `ru`, icon as SVG | Present and tested | The description speaks of a placeholder panel |
| `engines.dsh` | Exactly `0.3.0-rc.4` | The newest release is `0.3.0-rc.5`; DSH refuses the plugin there |
| `name`, `version` | `dsh-learn`, `0.0.0`, `private: true` | No version for users |
| Licence | `UNLICENSED`, no licence file | Nobody may use it |
| `repository`, `homepage`, `bugs`, `keywords`, `author` | Absent | npm and the catalogue are not linked |
| Official packages | `@deepseek-ai/dsh-storage-sqlite` stands in `dependencies` at an exact version, `dsh-typert-protocol` in `peerDependencies` | Against the recommendation; whether a peer works for the private storage route is open |
| Install scripts | `fs-native-extensions` 1.6.0 has none | — |
| Package README | Two sentences about a skeleton | It is the page of the plugin in DSH and on npm |
| Detail image, raster icon, screenshots | Absent | — |
| Repository | Private. The README names the address of a private host; design notes, research and home paths are tracked and in the history | Opening it would disclose them for good |
