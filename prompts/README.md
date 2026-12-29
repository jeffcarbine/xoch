# Xoch Prompts

Prompt source files live in this directory. Each installable top-level markdown file becomes an `xoch-*` command.

`README.md` is documentation only and is not installed as a command.

Reusable prompt fragments live under `prompts/partials/`. They are rendered into top-level prompts during installation and are never installed as commands.

Full reference prompts live under `prompts/core/`. They are rendered to `~/.xoch/prompts/core/` for on-demand loading and are never installed as commands.

---

## Invocation

```text
GitHub Copilot / Cursor: #xoch-[name]
Codex:                  $xoch-[name]
Claude Code:            /xoch-[name]
Kiro:                   #xoch-[name]
```

---

## Core Workflow

```text
open -> do -> record -> close
```

| Command | Purpose | Primary Output |
|---|---|---|
| `open` | Open a fresh job (offering pending handoffs from discovery, debug, or QA as source requirements), reopen a closed one, set up an arc, or resume paused/archived work -- then carry it through `spec` and `plan`. Each entry mode makes sure the project is in the workspace map, settling name conflicts with the engineer (approve a suggested name, rename either entry, or relocate the folder with `xoch storage relocate`). | `.xoch/work/current.json`, job `state.json`, `spec.md`, `plan.md`, `phases.json` |
| `do` | Do whatever the current step calls for: implement the current phase, review and advance it, and run the final quality-gate review once every phase is done. Routes by `job_type` to `standard-job-core.md` or `qa-job-core.md`. | standard: source changes, test evidence, phase snapshots, job `review.md`; QA: case results, triaged patches, `qa-report.md` |
| `record` | Create, refresh, repair, or validate docs, and apply the spec's Version Impact (version bump and changelog entry); a required stop after a passing review. | updated docs, `documentation_status` in job state |
| `close` | Close a completed job or an arc through the gated `xoch job close` / `xoch arc close` helpers. | job `closure.md`, cleared current pointer |

Bundled commands track their position with `current_step` in job state, not with which command was last typed:

- `open` runs `title` -> `spec` -> `plan` continuously in one invocation, each behind its own accept/modify gate, and stops when entering phase 1.
- `do` runs `implement` -> `advance` within one phase in one invocation, then stops at each phase boundary. Once every phase is done, the next `do` runs `final_review`.

Run `do` repeatedly until every phase is complete and the final review passes.

`plan` may mark a phase `**Type**: Checkpoint` when several phases must land together before the engineer can tell whether they actually work. A checkpoint phase carries no implementation of its own: `do` routes it to a live-verification flow instead of the normal ownership/implementation steps -- the engineer exercises everything built so far and collaborates directly on any corrections, with no `revise` ceremony and no amending already-completed phase snapshots. `xoch phase advance` carries each phase's type from `phases.json` into job state.

`do.md` itself is a thin router: it reads `job_type` from `job current --json` and loads exactly one job-type core -- `core/standard-job-core.md` for `standard` (or a job with no `job_type`), `core/qa-job-core.md` for `qa` -- and stops to ask on any other value. Each job-type core owns that type's step routing.

`do`'s `final_review` step is the expected gate before `close`. A passing review always routes to `record` next — documentation is a required stop, not an optional detour — and `record` may route onward to `pr` or directly to `close`. `close` confirms `record` has run before proceeding; a documentation waiver may still exist, but only as something `record` itself recorded. `close` can continue with an explicit engineer waiver for review, and any such waiver must be recorded.

---

## Arcs

Arcs are an optional grouping for related jobs. There are no arc-only commands; the regular commands handle arcs:

| Command | Arc behavior |
|---|---|
| `open` | Set up an arc (optionally adopting the active standalone job), or open a job inside one -- listing it as Active in the arc's `jobs.json`. |
| `next` | Close the active arc job, then open the arc's next Planned job, in one pass. Every closing gate still applies; refuses for standalone jobs or when nothing is Planned. |
| `revise` | Arc mode updates arc purpose, status, notes, risks, documentation targets, or job membership. |
| `close` | Close a job (marking it Complete in its arc's `jobs.json`), or close an arc once its jobs are complete, moved, or parked. |

Arcs reference job IDs. They do not contain nested job folders. `xoch arc job-move` keeps `jobs.json`'s Active/Planned/Complete/Parked lists in step.

`open`'s `spec` step recommends setting up an arc when work appears too broad for one focused job.

---

## Revision Command

| Command | Purpose |
|---|---|
| `revise` | Revise a job's spec (requirements, acceptance criteria, scope, constraints, documentation targets), its plan (approach, phase order, validation strategy, remaining phases), both, or an arc. |

`revise` infers which applies, confirms it, and flows through the needed steps in one invocation -- spec before plan when both change -- each behind its own accept/modify gate. Revisions preserve prior history and record why foundational artifacts changed.

---

## Support Commands

| Command | Purpose |
|---|---|
| `qa` | Open a QA job (`job_type: qa`) and carry it through `title` -> `intake` -> `plan`. See [QA Jobs](#qa-jobs). |
| `commit` | Draft a commit message, commit, or commit and push the current changes on demand, with or without an active job. An argument (`generate`, `commit`, `push`) overrides `git.behavior`; a configured `none` asks, since running the command is the request. Uses the same choice text and message rules as `do`'s `advance` step. |
| `pr` | Generate an evidence-backed pull request title and body for the active job. |
| `review` | Review the current branch against its base branch for convention violations and overlooked bugs, and draft PR comments on request. Read-only; works with or without an active job. |
| `status` | Show active workflow, current progress, and upcoming phase contents without changing state. |
| `recap` | Recap one job from its start to its current step, or in full once finished: goal, scope, acceptance outcomes, what each phase changed, decisions and revisions, review and docs status. Takes a job ID (active, closed, or archived); with none it recaps the active job, or lists the project's jobs (`xoch job list`) and asks. Read-only; reads archived jobs in place without restoring them. |
| `discovery` | Resolve material product, domain, API, design, or implementation unknowns. |
| `debug` | Investigate defects or unclear symptoms before changing code. |
| `patch` | Handle focused small or urgent fixes. |
| `conventions` | Generate or update the project's documented coding conventions, or validate files against them. Routes to its generate or validate core by request and by whether the document exists. |
| `pause` | Pause the active job. Resume it later with `open`. |
| `sidebar` | Explore a related question without advancing job state. |
| `help` | List every Xoch command with its description. |
| `meow` | Verify Xoch installation. |

---

## Current Source Inventory

Installable prompt files should match the command inventory above. Documentation files and partial fragments must not be installed as commands.

Expected top-level prompt files:

```text
close.md
commit.md
conventions.md
debug.md
discovery.md
do.md
help.md
meow.md
next.md
open.md
patch.md
pause.md
pr.md
qa.md
recap.md
record.md
review.md
revise.md
sidebar.md
status.md
```

Expected partial files:

```text
partials/accept-or-modify.md
partials/action-choice.md
partials/arc-context.md
partials/arc-evidence.md
partials/arc-signals.md
partials/behavior-tests.md
partials/budget-check.md
partials/commit-ask.md
partials/commit-message.md
partials/context-economy.md
partials/conventions-check.md
partials/conventions-findings.md
partials/coverage-gate.md
partials/current-phase-context.md
partials/engineer-git-rule.md
partials/estimator-reminder.md
partials/explain-gate.md
partials/job-evidence.md
partials/managed-workflow.md
partials/next-step-choice.md
partials/next-step.md
partials/phase-boundary.md
partials/project-routing.md
partials/response-ending.md
partials/state-phase-index.md
partials/storage-root.md
partials/workflow-boundary.md
partials/xoch-file-helper-rule.md
```

Expected core reference files, named for the step they implement rather than the command that reads them:

```text
core/advance-core.md          do: advance step
core/conventions-generate-core.md   conventions: generate mode
core/conventions-validate-core.md   conventions: validate mode
core/debug-core.md
core/discovery-core.md
core/doc-check-core.md
core/doc-write-core.md
core/foundation-core.md       recovery reference for agents new to Xoch; not loaded by any prompt
core/implement-core.md        do: implement step
core/open-core.md             open: entry modes and title step (also run by next)
core/plan-core.md             open: plan step
core/qa-execute-core.md       do: implement step on a QA job (run cases, triage, patch, re-test)
core/qa-intake-core.md        qa: intake step
core/qa-job-core.md           do: step routing for QA jobs
core/qa-plan-core.md          qa: plan step
core/qa-report-core.md        do: final_review step on a QA job
core/review-core.md           do: final_review step
core/revise-arc-core.md       revise: arc step
core/revise-plan-core.md      revise: plan step
core/revise-spec-core.md      revise: spec step
core/spec-core.md             open: spec step
core/standard-job-core.md     do: step routing for standard jobs
core/workflow-boundary-core.md
```

---

## Partials

Top-level prompt files may include reusable fragments with:

```text
{{xoch-partial:engineer-git-rule.md}}
```

Partials can receive quoted variables:

```text
{{xoch-partial:example.md label="value"}}
```

Inside a partial, variables use `{{label}}`. The installer fails if a partial path is missing, escapes outside `prompts/partials/`, references an unset variable, or leaves unresolved `{{xoch-partial:...}}` markers in rendered prompts.

A prompt file may also select text by the engineer's own config, resolved once at render time instead of the agent reading `~/.xoch/config.json` itself mid-conversation:

```text
{{xoch-config:documentation.commentMode always="Apply inline documentation unconditionally." follow-convention="Match the target project's existing convention." default="Match the target project's existing convention."}}
```

`key` is a dotted path into `~/.xoch/config.json` (e.g. `coverage.strictness`); each other assignment names one possible resolved value and the text to substitute for it, with an optional `default="..."` used when the key is unset or doesn't match any listed value. The installer fails on a malformed marker, an invalid key, or a resolved value with no matching text and no `default=`. `{{xoch-config:...}}` runs after `{{xoch-partial:...}}` substitution, over the whole partial-expanded string, so a config marker nested inside a partial's own body still resolves.

Rendered prompts are written to `~/.xoch/prompts/` and installed from there.

Core reference prompts are rendered to `~/.xoch/prompts/core/`. Wrapper prompts such as `discovery.md`, `debug.md`, and `record.md` tell the agent to read their core only when workflow details are missing. A wrapper that includes `managed-workflow.md` begins its side workflow itself; its core never begins it again. Bundled wrappers pick which core file to read from state or the engineer's message rather than always reading the same one: `open.md` and `do.md` by `current_step`, `revise.md` by mode, and `next.md` by running `xoch job close` then `open-core.md`. `close.md` reads no core file at all: it runs the `xoch job close` / `xoch arc close` helpers, which check every closing gate themselves.

Use `action-choice.md` when a prompt asks who should perform the next action. Use `next-step.md` for command routing at the end of a prompt. Rendered prompts should use the consistent phrasing:

```text
How would you like to proceed? [E]ngineer does, [A]gent does, or [C]ollaborate?
Ready for next step: `xoch-do`
```

Use `accept-or-modify.md` when a prompt drafts foundational artifacts such as specs or plans before writing them. Rendered prompts should ask:

```text
Do you want to [A]ccept the spec, or do you have any [M]odifications?
```

Use `next-step-choice.md` instead of `next-step.md` when the next command is genuinely ambiguous between two options and shouldn't be asserted as a single definitive routing line. Rendered prompts stay in the `Ready for next step: ...` family -- naming both valid commands, not a lettered action choice, since neither option runs in-session:

```text
Ready for next step: `xoch-pr` | `xoch-close`
```

Use `explain-gate.md` wherever the agent finishes writing files and is about to move on: `implement-core.md` (tests, code, and checkpoint corrections), `patch.md`, and `qa-execute-core.md`. Put it after validation and before the existing approval, evidence, or note step, so edits made during a walkthrough are recorded too. `changes` names what was written, and `next` names the step that follows. The partial holds the whole interaction, including when to skip it, so don't restate its rules. `test/explain-gate.test.js` checks its wording and placement in each prompt; update it when you change either. Rendered prompts should ask:

```text
Do you [U]nderstand these changes, or do you want an [E]xplanation?
```

Use `response-ending.md` in prompt rules to keep final responses ordered. Summaries, files, snapshots, notes, and caveats should come before the last line; the last line should be either a text-game choice or `Ready for next step: ...`.

Use `phase-boundary.md` only in the job-type cores (`standard-job-core.md`, `qa-job-core.md`), which every `do` step loads before its step core. It tells agents that `Ready for next step: ...` is a stop sign and that `do` must not roll into later phases without a fresh engineer invocation. Step cores do not repeat it.

Use `context-economy.md` anywhere a prompt may decide which files to inspect. It keeps token budgets modest, avoids rereading files when current conversation context is sufficient, and prefers targeted snippets, search, and diffs before full-file reads.

Use `state-phase-index.md` where a prompt orients on phase progress without a current phase to read (today, `review-core.md`). It names the job-state fields that serve as a compact phase index, so agents do not reread full `spec.md`, `plan.md`, or `phases.json`. Prompts that read the current phase use `current-phase-context.md` instead.

Use `storage-root.md` wherever a prompt names `[xoch-root]`. It renders the configured storage location (`~/.xoch/projects/[repo-slug]/` when centralized, `.xoch/` in-repo) at install time, so the agent never has to look it up. Likewise `do.md` and `advance-core.md` render only the configured `git.behavior`'s instructions, so a setting changed mid-session still reaches an agent working from memory.

Use `project-routing.md` in commands that read or write active job artifacts. It routes optional multi-project jobs through their canonical primary context and requires guarded synchronization after shared writes.

Use `workflow-boundary.md` at the start of every stateful command. It queries `current.json` and, only when a workflow is actually active, reads `workflow-boundary-core.md` for the full protocol -- blocking silent workflow replacement and permitting explicitly chained commands only after pending wrap-up succeeds. `managed-workflow.md` gives discovery, sidebar, debug, and record a common begin/resume/complete lifecycle.

Use `behavior-tests.md` in `implement-core.md`/`plan-core.md`. It sets the write-tests-first, confirm-red, coverage-backfill-is-different discipline. Use `coverage-gate.md` in `plan-core.md`/`review-core.md`; `patch.md` states its own coverage-waiver rule. It sets the 100%-by-default, non-waivable-outside-`xoch-patch` coverage rule and the narrow documented-exception mechanism for a branch proven both non-removable and non-fake-testable.

Use `xoch-file-helper-rule.md` in every prompt that writes job-scoped prose artifacts: `record.md` and the spec, plan, revise-spec, revise-plan, implement, debug, and QA cores. It routes writes/edits of job-scoped `.xoch` artifacts through `xoch file write`/`file edit` instead of the Write/Edit tools, so repeated writes to new `.xoch` paths reuse one already-approved Bash command pattern instead of re-triggering per-path permission prompts.

Use `conventions-check.md` wherever a prompt plans or writes code, or checks code against the project's conventions: `mode="apply"` in `plan-core.md`, `revise-plan-core.md`, `implement-core.md`, and `patch.md`; `mode="check"` in `review-core.md` and `conventions-validate-core.md`. It loads only the rules whose scope matches the files in play through `xoch conventions rules`, and does nothing when the project has no conventions document. It contains no `"`, so it can sit inside a `{{xoch-config:...}}` value. Use `conventions-findings.md` (`source="..."`) wherever a prompt records conventions findings, so the job's `conventions-check.md` has one shape whether validate or `final_review` wrote it.

Use `arc-signals.md` wherever a prompt decides whether work is one job or an arc (`open-core.md`, `spec-core.md`), so both apply the same signals.

Use `commit-message.md` wherever a prompt drafts a commit message (`advance-core.md` and `commit.md`, once each, outside their `git.behavior` markers). Use `commit-ask.md` for the [G]enerate/[C]ommit/[P]ush/[N]othing question and the meaning of each answer; its `changes` variable names what gets staged (`this phase's changes`, `the changes chosen in Step 2`). `advance-core.md` includes it inside its `git.behavior` marker's `default` value; `commit.md` includes it once outside its marker, because an argument override needs the action definitions whatever the configured behavior. It has no trailing newline so the rendered text ends exactly where the quoted value does. It sets the message source, shape, and the no-identifiers, no-attribution, no-mid-sentence-line-break rules. A partial nested inside a `{{xoch-config:...}}` value must contain no `"` or `}}`.

## Multi-Project Jobs

Standalone jobs remain unchanged. Multi-project jobs add `projects.json` to the job directory (`[xoch-root]/work/jobs/[job-id]/`) with one primary project and one or more participants. The primary project owns canonical shared job artifacts; participant job folders are synchronized mirrors.

Prompts must:

- validate and query scope with `xoch project-scope`
- write job artifacts through the primary job directory
- tag plan tasks, files, validation, commits, and evidence by project
- synchronize with `xoch context-sync` after shared context writes
- keep source files, git operations, and active pointers repository-local
- stop when scope validation or synchronization fails

Machine-local paths belong in `~/.xoch/workspace-map.json`, maintained by `xoch workspace`. Shareable dependency declarations may use `.xoch/docs/dependencies.json` and resolve through `xoch dependency`.

## Prompt Style

Prefer concise imperative instructions. Keep command prompts focused on what the agent must do now. Keep rationale only where it changes a decision the agent makes, and never restate a partial's content in a prompt that includes it. Put long templates, lifecycle explanations, and recovery details in `prompts/core/`; wrappers should point there only when the current agent lacks context.

Prefer installed helpers for deterministic mechanics. Use `xoch` for repeatable job, arc, pointer, snapshot, and phase-state actions instead of restating shell/YAML steps in prompts. Keep subjective work in prompts.

Helper filenames use kebab-case consistently. Deterministic helpers cover core state mechanics, README assembly, archives, acceptance coverage, project commands, git state, documentation routing, prompt validation, workspace mapping, dependency resolution, multi-project routing, and guarded context synchronization. See the root README helper inventory.

---

## QA Jobs

A QA job (`job_type: qa`) tests a running feature against planned cases instead of building one. `qa` opens it through `title` -> `intake` -> `plan`; `do` then runs one QA phase per invocation and writes the QA report; `close` finishes it.

- **Intake** records the target, requires engineer confirmation that the environment is `dev` or `staging` (`xoch qa confirm-env`), and records the agent's checked capabilities (`xoch qa capabilities`). `phase advance` refuses to enter phase 1 of a QA job without the confirmation.
- **Cases** carry an ID (`QA-P[n]-[nnn]`), target, exact input values and steps, expected result, and rationale. A phase needing a capability the agent lacks is limited to `[E]`/`[C]` ownership.
- **Results** for each phase go in `notes/qa-phase-[N].md`: per-case status (`pass`, `fail`, `blocked`, `skipped`), evidence, and for each failure its reproduction, expected vs. actual, and proposed severity.
- **Triage** follows each phase's results: failures are grouped into patch-now and defer, the engineer accepts or regroups, and patch-now failures are fixed and re-tested by re-running the original case with its exact input plus any affected passing cases. Source changes are allowed only for these recorded patches; `advance` and `close` flag anything else.
- **Report** (`qa-report.md`) covers per-phase results, failures patched during QA, deferred failures, and coverage gaps, then records a `[P]atch` / `[O]pen a job` / `[N]othing needed` decision for the deferred failures. QA jobs never route to `record`; `close` requires the report and decision instead of the review, coverage, and documentation gates.

---

## Vocabulary

| Old / Borrowed Term | Xoch Term |
|---|---|
| milestone / wave | phase |
| start | open |
| build / implement / audit | do |
| finalize / ship | close |
| context | work or doc, depending on meaning |
| map (as a command) | workspace (maintained by `open`) |
| trace / investigate | debug |
| hotfix | patch |
| replan / respec | revise |
| epic | arc |
| house style / style guide | conventions |

---

## Retired Command Names

Older command names were merged into the current set or renamed. `xoch init` removes their installed copies. Job state that still names a retired command is not rewritten; run its replacement instead.

| Retired | Now |
|---|---|
| `open-job`, `open-arc`, `spec`, `plan`, `resume` | `open` |
| `build`, `make` | `do` |
| `next` (phase advance) | `do` (its `advance` step) |
| `revise-spec`, `revise-plan`, `revise-arc` | `revise` |
| `close-job`, `close-arc` | `close` |
| `doc` | `record` |
| `trace` | `debug` |
| `roadmap` | `status` |
| `map` | `open` (maps the project as it opens a job) |

`next` and `review` are reused names: `next` used to advance a phase and now moves an arc from one job to the next; `review` used to run the final review, which is now `do`'s `final_review` step, and is now the on-demand branch review.

---

## Installer Notes

The installer should:

- install only top-level prompt markdown files that are commands
- skip `prompts/README.md`
- skip `prompts/partials/` fragments
- render but do not install `prompts/core/` reference prompts
- remove stale installed `xoch-*` commands whose source prompt no longer exists
- render prompt partials before installing prompts for each tool in `bin/lib/install-targets.js`
- install Claude Code commands as user-invoked personal skills under `~/.claude/skills/`
- install Kiro commands as manual-inclusion steering files under `~/.kiro/steering/`
- fail if rendered prompts contain unresolved partial markers
