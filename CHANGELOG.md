# Changelog

Notable changes for learners and package users are recorded here. This changelog follows [Keep a Changelog 1.1.0](https://keepachangelog.com/en/1.1.0/) and [Semantic Versioning 2.0.0](https://semver.org/spec/v2.0.0.html). See the [contribution guide](docs/CONTRIBUTING.md#changelog) for entry and exception rules.

## [Unreleased]

### Added

- Add an isolated local execution server that qualifies pinned Python, Go and TypeScript runner profiles (#96).
- Store course records and last place in private, profile-scoped SQLite, with safe writes and protection against incompatible records (#92).
- Publish course changes atomically and recover interrupted writes without exposing partial course content (#112).
- Browse and search the profile's course library in the sidebar, with saved progress and automatic refresh (#125).
- Open any prepared lesson from the course program and use the outline to navigate without changing progress (#128).
- Open a course's About page to read its description, prepared content, and results, then return to the same library view (#129).
- Find, read, and edit courses in the native chat, and delete a course only after explicit confirmation (#134).
- Read prepared text lessons, inspect pinned sources, download saved PDFs, and continue without marking progress (#135).
- Identify DSH Learn by an open book in the sidebar launcher and on the open tab (#154).
- Start and resume course drafts in chat, and save practice choices and learner preferences for later use (#158).
- Add course materials in chat, see what was read, and choose what to do with unread parts (#176).
- Run a short diagnostic in chat, save the learner's exact answers and continue after reopening without awarding credit (#192).
- Mark theory steps as studied, see confirmed progress without changing points, and check a lost save reply without sending the mark again (#193).
- Build and search a course's local knowledge base in chat, with word fallback and resumable indexing (#197).
- Continue courses from the last opened step, with saved exercise drafts and outline preferences restored in the same profile (#200).
- Answer single- and multiple-choice exercises with saved selections, confirmed scores, and recovery after a lost reply (#202).

### Changed

- Qualify local language profiles without a separate Docker restriction self-check; keep every container restriction (#110).
- Make complex source expressions easier to read without changing plugin behaviour (#127).
- Simplify the internal library, reading, storage, and runner boundaries without changing learner behaviour (#147).
- Check storage generations from runtime schemas and add an opt-in memory diagnostic without changing learner behaviour (#152).
- Require JSDoc for long callables in maintained code without changing learner behaviour (#153).
- Reuse the confirmed progress calculation without changing course program results (#160).
- Guide the session agent to check and prepare only the dependencies a new course needs (#177).
- Smooth transitions between library, course and lesson views while preserving focus and respecting reduced motion (#189).
- Refresh HTML and Office reader dependencies without changing supported runtime versions (#194).

### Deprecated

### Removed

### Fixed

- Keep the learning pane stable while opening, retrying, or offering a newer edition of a lesson (#169).
- Restore a readable course About page and program, keeping known course information visible during loading and retry (#172).
- Restore a distinct lesson strip and readable text layout, with local outline retry that keeps the current step (#175).
- Keep course library search and paging stable during loading, and make list errors easier to read and retry (#179).

### Security
