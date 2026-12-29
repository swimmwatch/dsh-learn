# 92: Build the final DSH Learn documentation site

**Stage:** Stage 7: final documentation

**Blocked by:** 69, 76

**Starts when:** Task 69 records no required product corrections, or every required correction it records is resolved, checked and merged into the final product build.

**Issue:** #165

**Status:** needs-triage

**Route:** larger Task ([steps](../../../WORKFLOW.md#route-larger-task)); documentation site and owned build tooling, with site verification instead of a new product check. No lasting-stand update.

**Sources:** [installation and user commands](../../../README.md#commands), [folder map](../../../docs/ARCHITECTURE.md#folder-map-and-imports), [contract index](../../../docs/contracts/README.md), [commit rules](../../../docs/CONTRIBUTING.md#commits), [linting and testing](../../../docs/LINTING.md), and [plugin listing scope and release preparation](70-plugin-page-and-listing.md#scope); reference: CloakBrowser MCP's pinned [MkDocs configuration](https://github.com/swimmwatch/cloakbrowser-mcp/blob/2f3086fa3e90033ed8367e82c6d2042c6d94a382/mkdocs.yml), [documentation tree](https://github.com/swimmwatch/cloakbrowser-mcp/tree/2f3086fa3e90033ed8367e82c6d2042c6d94a382/docs), [requirements](https://github.com/swimmwatch/cloakbrowser-mcp/blob/2f3086fa3e90033ed8367e82c6d2042c6d94a382/docs/requirements.txt), [CLI generation hook](https://github.com/swimmwatch/cloakbrowser-mcp/blob/2f3086fa3e90033ed8367e82c6d2042c6d94a382/docs/hooks/generate_cli_docs.py) and [documentation checks](https://github.com/swimmwatch/cloakbrowser-mcp/blob/2f3086fa3e90033ed8367e82c6d2042c6d94a382/package.json).

**Designs:** none: this Task has no panel screen.

**Owns:**

**Shares:**

**Tickets:** about 4: site and build, user guide, developer guide, final-build evidence and verification.

## Context

Existing manuals and contracts are canonical but are not a single navigable site for the final product. The CloakBrowser reference uses Material with suffix-based locales, grouped user and internals pages, a strict build and metadata/translation checks. Its pre-build hook runs the CLI docs generator and renders a metadata-derived `llms.txt`. These are examples to evaluate, not a layout, branding or dependency list to copy. To make the documentation easier to discover, the owner requested its eleven enabled site languages on 2026-12-29; this does not change product localisation.

## Goal

The owner can browse and search a local MkDocs site that accurately documents the finished DSH Learn build for learners and developers in all eleven required locales, without exposing internal material or publishing anything.

## Scope

- **User guide:** installation and supported compatibility, first course, common workflows, local storage and data handling, security and consent, FAQ and troubleshooting. Use accurate screens and instructions for the final accepted and refactored product revision.
- **Developer guide:** architecture, public and internal contracts as suitable for the intended audience, extension and tool seams, local development, tests, and the owner-controlled release procedure. Cite the canonical inputs rather than maintaining a second incompatible manual. Generate only useful facts with a stable existing source; no duplicate specifications or automatic exposure of internal notes, tools or paths.
- **Localisation:** fully translate both guides into exactly the eleven `build: true` locales in the [pinned MkDocs reference](https://github.com/swimmwatch/cloakbrowser-mcp/blob/2f3086fa3e90033ed8367e82c6d2042c6d94a382/mkdocs.yml#L80): `en`, `ru`, `be`, `uk`, `es`, `pt-BR`, `zh` (Simplified Chinese), `ja`, `de`, `fr`, `hi`. Check that list against the then-current reference and report differences; it does not authorise a twelfth language or silently dropping one. Use a shared glossary and one current source for key instructions; do not translate executable code, commands or internal tokens. Require language-appropriate navigation, page and metadata titles/descriptions, links and a working language switcher. Verify actual language-appropriate indexing and query results in the built preview for every locale. Fallback does not count as complete localisation.
- **MkDocs and discovery:** provide a pinned, reproducible local preview and `mkdocs build --strict`. Prefer Material, suffix-based locales where suitable, clear navigation, readable code and light/dark responsive layouts. Include localised metadata and `hreflang`, canonical URLs and sitemap entries where applicable; check them without exposing the private preview or inventing a public site URL. Evaluate macros, metadata/tags, revision dates, privacy, social/SEO and minification, and useful PyMdown extensions. Enable only what this site needs; do not copy logos, CSS or branding.
- **Evidence:** use sanitized screenshots of the final build and synthetic examples, with version or revision evidence. Exclude secrets, login URLs, private paths, owner data and unintended internal sources from the built site. Scope generated files and metadata checks to what a future reader needs. No public deployment, CI enablement or publication.

## Business logic

None: this Task documents existing behavior and does not change product rules or implement user features.

## Data

Only authored pages, vetted generated documentation, pinned configuration and sanitized final-build screenshots. No learner or profile data and no product schema changes.

## Contract

No product operation. The documented commands produce a private preview and a strict build from the approved sources. Verify actual build output for page coverage, translation completeness, navigation, working links, localised metadata and accidental exposure. A clean site build is not permission to publish it.

## Dependencies

- [Acceptance of milestone 6](69-accept-exchange-release.md) (#105) and [its refactoring](76-refactor-milestone-6.md) (#120) jointly establish the baseline. Task 70 and the other product Tasks are already required transitively by both gates. Any required post-close product corrections fall outside milestone 7 and are checked by `Starts when`, under the [final product baseline rule](../../../docs/agents/acceptance.md#final-documentation-acceptance).
- [Task 93](93-accept-final-documentation.md) reviews the resulting site. Neither Task replaces the owner's separate decision to make the site public.

## Acceptance Criteria

- [ ] A clean isolated install from pinned requirements yields a private preview and a successful `mkdocs build --strict`; link, navigation, output leak and applicable locale metadata, `hreflang`, canonical and sitemap checks pass.
- [ ] The user guide matches the final build: installation, supported versions, first course, principal workflows, data and consent, FAQ and failures can be followed without inventing steps. Screenshots are current, sanitized and tied to that build.
- [ ] The developer guide covers architecture, contracts, extension/tooling, development, tests and release with working references to authoritative sources. Any generated content has a clear source, validation and reason to exist.
- [ ] All eleven specified locale builds contain both complete guides, with current key instructions and a consistent glossary. Language-appropriate search returns actual localised pages; navigation, locale links, switcher and localised titles/descriptions work without relying on fallback for completeness.
- [ ] Narrow and wide layouts and light and dark themes work in the local preview. Plugin choices are justified, with original DSH Learn branding and no public deployment or CI changes.

## Testing

Verify the actual local site output and the owned build checks on the final candidate. Use the existing final product evidence and a permitted isolated final-build screenshot capture only where necessary; do not repeat unrelated product suites or operate an owner stand. Normal repository checks still apply.

## Out of Scope

Product changes or localisation, a new product refactoring, hosting configuration, publishing the site or package, and changes to other projects or the owner's running DSH.
