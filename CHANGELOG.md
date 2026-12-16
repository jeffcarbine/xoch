# Changelog

All notable changes to Xoch are documented here. The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.1.1] - 2026-12-16

### Changed

- `xoch-revise` skips the Spec/Plan/Both/Arc question when the mode is given as an argument (`xoch-revise both`) or is clear from feedback already in the conversation, such as a review that recommended it. It still asks when neither settles the mode.
- `xoch-pr` drafts PRs outside a job. It uses the active job when there is one, then patch notes recorded since the branch diverged, and otherwise summarizes the branch's diff and asks what the changes were for. Every source is checked against the diff, and it asks about anything the evidence doesn't explain.

## [1.1.0] - 2026-12-15

### Added

- `xoch-review`: an on-demand, read-only review of the current branch against its base branch. It asks what the changes are for instead of assuming, checks them against the project's conventions and guidance, reports severity-ranked findings with file and line, and can turn them into PR comments grouped by file and marked as file-level or line-specific.

### Changed

- Renamed `xoch-doc` to `xoch-record`, since `xoch-doc` was one character from `xoch-do`. Behavior is unchanged. Run `xoch init` to remove the old installed command. A paused job whose next step still says `xoch-doc` should be continued with `xoch-record`.
- `xoch-pr` no longer uses a fixed description template. Descriptions are concise, cover every change and why it was made, and scale in length with the size of the change.

## [1.0.2] - 2026-10-28

### Changed

- Added a link to the CHANGELOG in the main README.

## [1.0.1] - 2026-10-28

### Changed

- Replaced the package's npm keywords with ones that describe Xoch and the AI tools it supports, so it can be found on npm.
- Normalized the `bin` path in `package.json`, which removes a warning npm printed on every publish.

## [1.0.0] - 2026-10-28

First public release on npm.

### Added

- Global install with `npm i -g @jeffcarbine/xoch`; `xoch init` installs the skills into each supported AI tool, and `xoch remove` uninstalls them.
- Standard job workflow: `xoch-open` (spec and phase plan), `xoch-do` (implement, advance, final review), `xoch-doc`, and `xoch-close`, with closing gates for review, coverage, and documentation.
- Arcs for grouping related jobs, with `xoch-next` to move between them.
- QA jobs via `xoch-qa`: planned test cases against `dev` or `staging`, on-the-spot patches, and a QA report with handoffs for deferred failures.
- Supporting commands: `xoch-revise`, `xoch-pr`, `xoch-discovery`, `xoch-trace`, `xoch-patch`, `xoch-conventions`, `xoch-roadmap`, `xoch-map`, `xoch-sidebar`, `xoch-pause`, and `xoch-help`.
- Documented coding conventions, mined from review history and applied during planning, implementation, and review.
- Multi-project jobs spanning several repositories.
- `xoch` CLI for configuration (`xoch config`) and validated job, arc, and phase state.

[Unreleased]: https://github.com/jeffcarbine/xoch/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/jeffcarbine/xoch/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/jeffcarbine/xoch/compare/v1.0.2...v1.1.0
[1.0.2]: https://github.com/jeffcarbine/xoch/compare/v1.0.0...v1.0.2
[1.0.1]: https://github.com/jeffcarbine/xoch/compare/v1.0.0...v1.0.1
[1.0.0]: https://github.com/jeffcarbine/xoch/releases/tag/v1.0.0
