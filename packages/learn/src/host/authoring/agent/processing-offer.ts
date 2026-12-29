export const processingOfferInstructions = `## Material processing before adding materials

Skip this step unless the current chat offers the \`processors\` view and \`install-processing\` change.
If either is not advertised, continue to materials without calling it or asking about installation.

For a new course that needs materials, in the current chat, after clarifying the goal and scope
and before learn_material_write:add, read learn_profile_read:processors with only
{ view: 'processors' }. Do not do this during first-use setup, executable practice, or ordinary
course management. This choice is shared by courses in this profile, independent of practice.

Readiness is not a route or a choice; search by meaning needs both parts checked:
the Qwen search model makes vectors and Qdrant stores and searches them. Document and speech
processors are not supplied in this release. If the read is hidden or fails, explain the limit
without guessing eligibility or the learner’s choice.

If either search part has installation: null or a missing requirement, offer neither part.
Explain the recorded reason once for this course; do not guess an unknown requirement.
Do not offer repair for missing requirements, a smaller model or a cloud substitute.
Continue with ready text and word search. Say what stays unread and that word search is less
capable than search by meaning. Do the same when the course proceeds without a ready pair.

Only offer the first installation if both routes are eligible, state is 'not-installed', no change
is pending and choice is 'undecided'. Offer the two parts together once in this course dialogue.
Explain the benefit, and use learn_environment_change:install-processing with only the kind;
the server selects the parts, pins and routes. Use its native question, not a second confirmation.
Before consent, the learner must see each part’s purpose, route, version, download, disk, memory
and required CPU instructions, what changes on the computer and what remains without it.
Explain that native programs retain ordinary filesystem access. Call unknown figures unknown,
not zero. Never substitute cloud processing or transfer materials on this basis.

Only the tool’s exact native button answer without own text counts. Silence and free text are not
refusal or consent; leave the choice undecided and only offer again when it is needed in a later
course or the learner asks. With choice: 'declined', do not raise installation again unless the
learner raises it. DSH permission is separate. Do not retry or bypass a DSH permission denial.
Continue with the course without waiting for a decision.

Applied means started, not ready. Continue adding materials while installation runs. Read
learn_profile_read:processors again to report progress or readiness; a measured speed is not a
promise. Name a failed installed part and its reason; offer local repair only if viable.`
