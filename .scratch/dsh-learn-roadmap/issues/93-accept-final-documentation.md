# 93: Accept the final DSH Learn documentation site

**Stage:** Milestone 7: documentation acceptance by the owner

**Blocked by:** 92

**Issue:** #166

**Status:** needs-triage

**Route:** [final documentation acceptance](../../../docs/agents/acceptance.md#final-documentation-acceptance); no product refactoring, stand update or release.

**Sources:** [final documentation site and required locales](92-final-documentation-site.md#scope), [WORKFLOW: milestones and acceptance](../../../WORKFLOW.md#milestones-and-acceptance), and the [documentation acceptance steps](../../../docs/agents/acceptance.md#final-documentation-acceptance).

**Designs:** none: this Task has no panel screen.

**Owns:**

**Shares:**

**Tickets:** none planned; one scoped ticket per confirmed documentation correction if needed.

## Context

The final product milestone and its refactoring are complete. Task 92 has provided a local site for that final build. Automated checks do not show whether an owner can follow the instructions or find the right information.

## Goal

The owner tries the real documentation site and explicitly accepts a known site revision, without releasing the product or publishing the site.

## Scope

- Verify a private preview of the exact site revision and its associated final build; send one short invitation in Russian and record the result of the script.
- Ask the owner to find installation and compatibility, follow the first-course instructions and a representative user workflow against the final product, and locate troubleshooting, data/security and developer guidance. Check links, search, locale selection, mobile and wide layout and light/dark themes on the actual site.
- For the locale step of the acceptance route, the team checks all eleven builds in [Task 92's required roster](92-final-documentation-site.md#scope) on the same revision shown to the owner. Verify both guides, no missing translations masked by fallback, links and switcher, language-appropriate search, titles/descriptions, and discovery metadata where applicable. Use selective visual and semantic review of key instructions and glossary consistency. Give the owner the results and any limitations; the owner's own checks may use selected locales, not all eleven.
- Record remarks without editing during the review. After the owner confirms corrections, handle them as scoped documentation tickets of this Task and show the rebuilt site. The correction PR leaves this issue open. Final acceptance requires the owner's explicit «принято» or equivalent for the reviewed revision; silence, automated success or a preliminary impression are insufficient.

## Business logic

None: the owner decides if the documentation is acceptable; no product rule is changed.

## Data

Record the site and final product revisions, observed checks, remarks and the owner's decision with time. Keep private preview access and owner data out of committed records.

## Contract

No product operation. Preview and acceptance are private, and neither implies authorisation to publish the site, deploy DSH Learn or issue a release.

## Dependencies

- [Build the final DSH Learn documentation site](92-final-documentation-site.md) (#165) provides the checked site; milestone 6 acceptance and refactoring are inherited through that Task.

## Acceptance Criteria

- [ ] The owner can open the real private preview for the exact documented final build and follow the installation, first-course and representative user instructions without misleading steps.
- [ ] The team's evidence lists results for all eleven locales on the actual built site: both guides complete, links/navigation/switcher and localised search and metadata work, and no fallback masks missing translations. The evidence includes selective visual and semantic review, mobile and wide layouts and light/dark themes, and records findings and any corrected build.
- [ ] The owner explicitly accepts the reviewed site revision; the record gives the words and time. No product release or public documentation publication is performed.

## Testing

Use the already verified site build for the owner's documented scenarios against the final build, and record the team's all-locale evidence on that same site revision. Rebuild after corrections and verify the locale evidence on the corrected revision before showing it again, including checks of the changed pages and shared navigation or search. Do not start a product stand or model or repeat unrelated feature regressions.

## Out of Scope

Another product refactoring, product corrections or release, public hosting and publication; those require separate approval.
