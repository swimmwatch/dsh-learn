# 08: Read a text step

**Stage:** Stage 1: reading a course with saved progress

**What to build:** A text step shows its Markdown, inline code, code blocks and source references, with loading and load error states and the program shown or hidden.

**Blocked by:** 07

**Status:** needs-triage

**Sources:** [PRD](../../dsh-learn/prd.md) §9.2 (lines 353–367); [screens](../screens.md) of the groups below, [DESIGN.md](../../../DESIGN.md) tokens and components, [design package](../../design-remaining-2084/coding-agent-current/README.md)

**Designs:** TEXT-STEP, C-04, C-07, C-14

**Owns:** screens TEXT-STEP, C-04, C-07, C-14

**Shares:** PRD §9.2

**Depends on:** Program of Task 07.

**Out of scope:** Mermaid (Task 09); mark as studied (Task 11).

**Tickets:** about 4.

- [ ] Markdown, code blocks and source chips render as their components and screens show.
- [ ] Untrusted lesson text never reaches the DOM as raw HTML.
- [ ] Loading, error and program-hidden states match their screens.
