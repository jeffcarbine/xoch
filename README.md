```
  :-=-:                                       _
  =@@@@@+                                    | |
    :*@@@*                    __  _____   ___| |__
      :%@@*                   \ \/ / _ \ / __| '_ \
       .%@@*                   >  < (_) | (__| | | |
        :@@@*                 /_/\_\___/ \___|_| |_|
         :%@@%=
           *@@@#-                                                      .+:=..
            =%@@@#-                                                   -#@@#
             .+@@@@%+-:..  ...                              ==++++*##%@@@@%+++++
                =%@@@@@@@@@@@@@%%%#*++==-:::..     .::=**#**#+*##%@@@@@@@@@@#:::
                  -@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@*.
                  .@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@+:
                  *@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@#-.
                 :@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@%*=:
                 -@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@+
                 #@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@=
                +@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@#.
              .%@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@*
             =%@@@@@@@@%#@@@@@@@@@=:-+=++*=:.......:@@@@@@@@@@@#
           -%@@@@@@%*=: :@@@@@@@+.                  +@@@@@@@@@@@#
         :*@@@@%*=:     :@@@@@%.                     %@@@-:+#@@@@@+.
         #@@@%-         =@@@@#.                      -@@@:   .-+%@@%.
         #@@+           %@@@@.                       .@@@:      .*@@%:
         #@@   ...::...:=@@@@*:::..:::::::::..::::::::%@@=.:::::..#@@@=:::::..:
         %@@= .:.:-=-----=#@@@%*+---=-=---=---=--=-=-==@@@*+==---.=%@@%:-::-:..:
         -%@@*:.:=-=-=====-+#@@@@@%*==-=-=--=-=-=--===-*@@@@%****:=+*@@-=:---:..
            .-.:++**#**=+=+==+##%%%#+=+====+==++=****===+:++**+*+=:*=**=*+++-=..
            ::.-##+==+****************************--****+.-+++++++:-*********+::
           .::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::
```

# Xoch

**A development workflow that keeps engineers at the helm of AI-assisted coding.**

Xoch[^1] is an open-source set of skills for your AI coding agent, backed by a small CLI. It walks you and your agent through a piece of work in deliberate steps: agree on what's being built, agree on how, build it in reviewable slices, and check the result. Along the way it writes down what was decided and why, so neither you nor the next agent has to guess.

It works with Claude Code, Codex, GitHub Copilot, and Kiro.

---

## Why Xoch

When an agent writes code for you, your name still goes on it. You're the one who has to explain it in review, debug it when it breaks, and build on it next month. "The agent wrote it" doesn't answer any of the questions you'll be asked.

Xoch exists to avoid vibe coding and keep every change deliberate. Agents can change twenty files in the time it takes you to read one, so Xoch **slows the process down on purpose**. The agent has to tell you what it intends to do and why, then stop and wait for your answer before it goes further. Those pauses let you catch a wrong assumption while it's still a sentence in a plan, and finish the job knowing:

- **what** changed in your codebase
- **why** it changed, and which requirement it serves
- **how you know** it works

Reading a diff isn't the same as understanding it. So whenever the agent writes tests or code, Xoch asks whether you understand the changes, and it doesn't move on until you say you do or have had them explained. If you want an explanation, the agent goes through the files you choose one at a time, showing what changed and why.

---

## How Xoch Keeps You at the Helm

### Check-ins and gates

A standard job stops for you at each of these points:

| When | What you see | What you decide |
|---|---|---|
| **Spec** | Requirements, acceptance criteria, and what will and won't change | Is this the right thing to build? |
| **Plan** | The approach, the files involved, and the work split into phases | Is this the right way to build it? |
| **Start of a phase** | A briefing on the phase: its goal, why it matters, and its risks | Who does the work: you, the agent, or both together? |
| **Tests** | The phase's tests, written and failing | Do these describe what the code should do? |
| **After the agent writes tests or code** | An offer to explain the changes, file by file | Do you understand them, or do you want an explanation? |
| **End of a phase** | What changed, what was checked, and any gaps | Is this ready to move on? |

Nothing carries over from one gate to the next: accepting a plan doesn't approve the code that comes out of it. Each phase also needs its own [`xoch-do`](#xoch-do), so work stops at every phase boundary until you start it again.

After the last phase comes a final review, and [`xoch-close`](#xoch-close) won't close the job while a closing requirement is unmet.

### Acceptance criteria you both work from

Every spec includes acceptance criteria (ACs): short, numbered statements that are either true of the finished work or not. For a "remember me" option on a login form, they might be:

```text
AC-001: Checking "remember me" keeps the user signed in for 30 days.
AC-002: Logging out clears the remembered session.
```

ACs are how you and the agent agree on what code should be written and, just as importantly, what shouldn't. You accept them with the spec, and the rest of the job is held to them:

- **In the plan,** every phase names the ACs it covers, so you can see why each piece of work is there.
- **At the end of each phase,** the changes are compared with that phase's ACs. If something violates an AC, falls short of one, or doesn't belong to the job, Xoch hits the brakes: it tells you before asking whether to move on.
- **In the final review,** every AC is marked with the evidence for it. One that isn't met sends the job back for more work unless you explicitly waive it.

If the ACs themselves turn out to be wrong, [`xoch-revise`](#xoch-revise) changes them with your approval, so the agreement never shifts without you.

### Tests you agree to first

Reading generated code will only tell you so much about whether it's correct. Xoch leans on tests for that, and tests are only useful if they check the right things. So you review them twice, both times before the code they cover exists:

1. **In the plan, before any test is written.** Each phase lists the behaviors it will test, in plain language, tied to the acceptance criteria they prove. A missing case or a misunderstood requirement is cheap to fix here.
2. **In the phase, before the implementation is written.** The tests are written and run to confirm that they fail because the behavior is missing. You then accept or change them. Only after you accept does implementation begin.

By the time the agent writes the code, you've already agreed on what "working" means.

Test-first applies to phases that add or change testable behavior. Documentation, configuration, and research phases skip it. Tests that backfill coverage for existing code are expected to pass right away, but you still review them.

### Is Xoch the right fit?

Xoch adds overhead, and that's the point of it. It earns its keep when you'll have to maintain, explain, or hand off the result: features, risky refactors, unfamiliar code, or work that spans several sessions.

It's a poor fit for throwaway prototypes and one-off scripts, where nobody needs to understand the code later. For a small, well-understood fix, use [`xoch-patch`](#xoch-patch), which skips the spec and plan.

---

## Quick Start

You'll need Node.js 20 or later.

**Install:**

```bash
npm i -g @jeffcarbine/xoch
xoch init
```

The first command installs the CLI. The second copies the skills into your AI tool's directory. To confirm it worked, run [`/xoch-meow`](#xoch-meow) in your agent.

**Configure (optional):**

```bash
xoch config
```

This walks through the main settings, such as where Xoch stores its files and what it does with git. See [Configuration](#configuration).

**Start a job** by describing the work to your agent:

```text
/xoch-open Add a "remember me" option to the login form
```

There's no project setup. The first time you open a job in a repository, Xoch adds it to a map of your projects on this machine (`~/.xoch/workspace-map.json`), which is how it finds other repositories for work that spans more than one. If another folder already uses the project's name, Xoch suggests a fix and asks you.

**Uninstall:**

```bash
xoch remove
npm uninstall -g @jeffcarbine/xoch
```

Run `xoch remove` first. `npm uninstall` alone leaves behind the skills in your AI tools' directories and everything in `~/.xoch`.

> [!WARNING]
> `xoch remove` deletes the whole `~/.xoch` folder without asking. By default that includes every project's specs, plans, and job history in `~/.xoch/projects/`. Copy that folder somewhere else first if you want to keep it.

---

## Concepts

- A **job** is one piece of work, such as a feature, a fix, or a QA pass, with its own spec and plan.
- A **phase** is a slice of a job small enough to review on its own. Jobs move through one phase at a time.
- An **arc** is an optional group of related jobs that share a larger goal.

You'll use two interfaces:

- **Skills** ([`/xoch-open`](#xoch-open), [`/xoch-do`](#xoch-do), ...) are what you type to your agent. They drive the workflow.
- **The CLI** (`xoch config`, `xoch job current`, ...) runs in your shell. Skills call it to read and write Xoch's files. You'll mostly use it to install and configure Xoch.

### A job from start to finish

Here's how that login job might go:

```text
You    /xoch-open Add a "remember me" option to the login form
Agent  Asks how long a session should last, then drafts a spec.
You    Notice that logging out should clear the remembered session. Ask for that, then accept.
Agent  Drafts a two-phase plan, listing the behaviors each phase will test.
You    Accept the plan.

You    /xoch-do
Agent  Explains phase 1 and asks who should do the work.
You    Choose the agent.
Agent  Writes the tests, shows that they fail, and asks if you understand them.
You    Say that you do, then accept the tests.
Agent  Writes the code until they pass, then asks if you understand the changes.
You    Ask for an explanation of the session file.
Agent  Shows its diff and explains why each change was made, then reviews the phase with you.
You    Agree that it's ready to move on.

You    /xoch-do        Phase 2, with the same check-ins.
You    /xoch-do        Final review against the acceptance criteria.
You    /xoch-record    Bring the documentation up to date.
You    /xoch-close     Close the job.
```

The logout requirement is the kind of thing these pauses are for. It took one sentence to fix in the spec. After the code was written, it would have been a bug report.

---

## Commands

### Which command do I need?

| Your situation | Start with |
|---|---|
| You have a feature, refactor, or other real piece of work to do | [`xoch-open`](#xoch-open) |
| You want to pick up work you paused or left unfinished | [`xoch-open`](#xoch-open) |
| You need to test a feature that's already running | [`xoch-qa`](#xoch-qa) |
| You know exactly what's broken, and the fix is small | [`xoch-patch`](#xoch-patch) |
| Something is broken and you don't know why | [`xoch-debug`](#xoch-debug) |
| You can't write good requirements until a question is answered | [`xoch-discovery`](#xoch-discovery) |
| You have an active job and want to continue it | [`xoch-do`](#xoch-do) |
| The requirements or the plan need to change | [`xoch-revise`](#xoch-revise) |
| You've lost track of where a job stands | [`xoch-status`](#xoch-status) |

The first five commands below are the usual ways to begin. The rest support work that's already underway, or stand on their own. [prompts/README.md](prompts/README.md) covers every command in more detail.

### `xoch-open`

**Use it when** you have work that deserves a spec and a plan. This is the main way into Xoch.

Describe the work in as much detail as you have:

```text
/xoch-open Add a "remember me" option to the login form
  People are asked to sign in every time they reopen the browser. Add a
  checkbox that keeps them signed in on that device...
```

The agent asks about anything unclear, then drafts a spec and a plan for you to accept. It stops there, before any code is written. The rest of the job runs through three more commands:

```text
xoch-open -> xoch-do (once per phase, then the final review) -> xoch-record -> xoch-close
```

`xoch-open` is also how you get back to existing work. Run it on its own to look for unfinished or archived jobs, or give it a closed job's ID and some new work to reopen that job.

**Related jobs.** When the work is too big for one job, describe all of it and `xoch-open` can set up an arc: a shared goal with a list of planned jobs. Xoch may suggest one if a job looks too large, and you can decline. Each job in an arc still gets its own spec, plan, and review, and [`xoch-next`](#xoch-next) moves you from one to the next.

**Work across repositories.** A job can span several repositories. One is the primary and owns the spec, plan, and review. The others receive synced copies of those documents, while source code, git history, and test runs stay in the repository they belong to.

### `xoch-qa`

**Use it when** a feature is running and you want it exercised against a planned set of test cases, rather than built.

```text
/xoch-qa
  We added a "remember me" option to the login form. Test signing in with
  and without it, and make sure logging out clears the session...
```

A QA job has its own opening and its own version of the phases:

```text
xoch-qa -> xoch-do (once per phase, then the report) -> xoch-close
```

1. **Intake.** You confirm that the target is `dev` or `staging`. Production is refused. Xoch also records what the agent can do, such as use a browser or send HTTP requests. When it can't run a phase itself, it gives you step-by-step instructions to run it alone or together.
2. **Testing.** Each case is recorded as `pass`, `fail`, `blocked`, or `skipped`, with evidence. You then agree on which failures to patch now and which to defer. Patched failures are re-tested with the original input, and the original failure stays on record.
3. **Report.** `qa-report.md` covers the results, what was patched, what was deferred and how to reproduce it, and any gaps in coverage.

For deferred failures, you choose whether to send them to [`xoch-patch`](#xoch-patch), open a new job for them, or do nothing. If you choose a new job, Xoch leaves a [handoff](#handoffs) with the failures, so the next `xoch-open` can start from them.

QA jobs skip the code review, coverage, and documentation steps that a standard job needs before it closes.

### `xoch-patch`

**Use it when** the fix is small, you already know what the right behavior is, and a full spec and plan would take longer than the change.

The agent agrees on the boundary of the fix with you, including what must not change, then makes it and runs focused checks. If the fix grows beyond that boundary, it stops and points you to `xoch-open`, or to [`xoch-revise`](#xoch-revise) if a job is active.

A patch has fewer check-ins than a job. In particular, you don't get to approve tests before the code is written, so save it for changes you can confidently judge once they're made. Before finishing, the agent still asks whether you understand the changes, and explains them file by file if you'd like.

During an active job, the patch note is saved with that job. Without one, you choose whether to open a job, keep a standalone note, or save nothing. [`xoch-pr`](#xoch-pr) can use the note later to explain the change.

### `xoch-debug`

**Use it when** something is wrong and you don't know the cause yet.

The agent gathers the symptom and evidence, lays out its hypotheses, and tests them until it reaches a root cause or the next thing to check. It doesn't change code unless you ask it to turn the investigation into a patch or a job. That keeps it from "fixing" a symptom before anyone understands the problem.

The findings go into a debug note with a recommended next step: usually `xoch-patch` for a small fix, or a [handoff](#handoffs) to `xoch-open` for a larger one.

### `xoch-discovery`

**Use it when** an open question would change what you ask for: how an API behaves, which of two designs to choose, or what the business rule really is.

You choose who investigates: the agent, you, or both together. Findings are labeled by where they came from, such as something you said, local code, outside sources, the model's own background knowledge, or inference, so a guess doesn't slip into your spec as a fact.

You can run it before any job exists. If `xoch-open` hits a question neither of you can answer while writing a spec, it recommends discovery instead of assuming. Accepted findings are saved outside any single job, so later jobs can use them too. When they call for a new job, discovery also leaves a [handoff](#handoffs), so the next `xoch-open` can use them as starting requirements.

### Handoffs

When `xoch-debug`, `xoch-discovery`, or `xoch-qa` turns up work that deserves its own job, it leaves a handoff: a saved summary of the findings. The next `xoch-open` offers you any pending handoffs as starting requirements and claims the ones you choose, so the same findings aren't picked up twice.

### Moving a job forward

#### `xoch-do`

**Use it to** take the next step in the active job. It works out which step that is, so you run the same command each time:

- **During a phase,** it explains the phase, does the work or guides you through it, and reviews the result with you. When you agree to move on, it saves a snapshot of the phase and handles git the way [you've configured](#configuration).
- **When the agent writes tests or code,** it asks whether you understand the changes before you approve them. Choose `[E]` for an explanation and pick the files you want, or all of them. For each one, the agent shows the diff and explains why it changed, and you can keep asking for more before moving on. Xoch skips the question if the agent didn't change anything.
- **After the last phase,** it runs the final review of acceptance criteria, quality, risks, tests, and documentation.

A plan can also include checkpoint phases, where you try out everything built so far and correct it directly with the agent.

#### `xoch-record`

**Use it to** bring documentation in line with the code once the final review passes. A standard job can't close until this is done. It also applies the version bump agreed in the spec (`none`, `patch`, `minor`, or `major`) and adds a changelog entry if the project keeps one. Xoch never publishes a release.

#### `xoch-next`

**Use it to** move through an arc. It closes the current job, with every closing requirement still enforced, and opens the next planned one. When nothing is left to open, it points you to `xoch-close`.

#### `xoch-close`

**Use it to** finish a job or an arc. If a closing requirement is unmet, it refuses and lists what's missing. Closing writes a final record of the job and frees the project for the next one.

### Changing course

#### `xoch-revise`

**Use it when** you learn something mid-job that changes the spec, the plan, or the arc. You approve the revised version before it's saved, and the earlier history is kept along with the reason for the change. If you already know what needs revising, say so: `/xoch-revise both` covers the spec and the plan.

#### `xoch-pause`

**Use it when** something else needs your attention first. It sets the active job aside with its progress intact so another job can take its place. Run `xoch-open` to resume it.

#### `xoch-sidebar`

**Use it when** you have a question related to the job but don't want to derail it. The agent brings in the job's context to discuss it, and the job stays on the step it was on.

### Staying informed

#### `xoch-status`

**Use it to** see where the active job stands and what the remaining phases contain. It doesn't change anything.

#### `xoch-recap`

**Use it to** get the whole story of a job: its goal, the decisions made, what each phase changed, and how each acceptance criterion turned out. It works on active, closed, and archived jobs, which makes it useful when someone asks about a change you made months ago. Pass a job ID, or choose from a list. It doesn't change anything either.

#### `xoch-help`

**Use it to** list every Xoch command with a short description.

### Sharing and checking work

#### `xoch-commit`

**Use it to** draft a commit message, commit, or commit and push whenever you want, with or without a job. It follows your [`git.behavior`](#configuration) setting unless you say otherwise: `/xoch-commit generate`, `commit`, or `push`.

#### `xoch-pr`

**Use it to** draft a pull request title and description that explain why each change was made. It draws on the active job's records, recent patch notes, or your own account, and checks them against the branch's diff. In a standard job, the best time is after `xoch-record`. It only writes the text; opening the pull request is up to you.

#### `xoch-review`

**Use it to** check the current branch against its base branch for bugs and broken conventions, whether or not the work was done with Xoch. It can draft review comments, but it doesn't post them or change any code. This is separate from the final review that `xoch-do` runs on a job.

#### `xoch-conventions`

**Use it to** write down the coding conventions your reviewers enforce but your linter doesn't. It finds candidates in your review history or existing code, and you accept, change, or drop each one. From then on, planning, implementation, and patches follow the rules for the files they touch, and the final review checks against them. You can also run it to check files on demand.

Findings are advisory unless you set [`conventions.strictness`](#configuration) to `required`. Projects without a conventions document aren't affected.

### Checking your install

#### `xoch-meow`

**Use it to** confirm that the CLI and skills are installed correctly.

---

## How the System Works

An agent's memory is temporary. It ends with the session, gets compressed when the context window fills up, and doesn't follow you to another tool. Xoch keeps the state of a job in files instead, so the job doesn't depend on any one conversation.

### Storage Location

Each project has its own Xoch folder. By default these live in your home directory, outside your repositories, so Xoch adds nothing to your codebase or your diffs:

```text
~/.xoch/projects/<project-slug>/
```

If you'd rather keep the data with the code, set [`storage.mode`](#configuration) to `in-repo` and it goes in `.xoch/` inside each repository. Run `xoch config root` in a project to see which folder it uses.

### What gets saved

```text
[project folder]/
  work/
    current.json             # which job is active
    jobs/
      [job-id]/
        state.json           # current step, phase, and status
        spec.md              # what you agreed to build, with its ACs
        plan.md              # how you agreed to build it
        phases.json          # each phase's goal, files, tests, and ACs
        snapshots/           # what each finished phase changed, and the evidence
        notes/               # implementation, debug, and patch notes
        revisions/           # how the spec or plan changed, and why
        review.md            # final review results
        conventions-check.md # results of the conventions check
        qa-report.md         # QA jobs only
        projects.json        # multi-project jobs only
        closure.md           # how the job ended
    arcs/
      [arc-id]/              # the arc's goal, notes, and list of jobs
    patches/                 # notes for patches made without a job
  handoffs/                  # findings waiting to become a job
  discoveries/               # accepted answers to open questions
  docs/
    conventions.md           # optional coding conventions
    dependencies.json        # optional list of projects this one depends on
```

A job only has the files it has needed so far.

### How agents read and write it

Xoch's skills tell the agent to go through the `xoch` CLI for this data rather than editing the files directly. For example, `xoch job current` reports the active job and its next step, and `xoch phase advance` completes one phase and starts the next. The CLI checks changes to the JSON files before saving them, so a job's progress doesn't depend on an agent editing JSON correctly.

The skills also ask the agent to load only what the current step needs, within a [token budget](#configuration), instead of rereading the whole job each time.

The specs, plans, and notes are plain markdown, so you can read them whenever you like. Don't edit the JSON files by hand.

### Picking up where you left off

Xoch's workflow commands start by checking the active job, so continuing is the same in each of these cases: run `xoch-do`, or `xoch-open` if you paused the job or hadn't finished planning it.

- **You start a new session.** The agent reads the job's current step and the files that step needs. You don't have to explain the work again.
- **The context gets compacted.** The accepted spec, plan, and snapshots are still on disk in full, whatever the summary left out.
- **You switch models or agents.** You could plan in Claude Code and implement in Codex. Every supported tool reads the same files.
- **You come back weeks later.** The reasons behind the work are saved with it, and [`xoch-recap`](#xoch-recap) can walk you through them.

There are limits:

- **Only what was recorded carries over.** A new agent gets the decisions and progress, not the whole conversation. Notes are written as the work goes on and snapshots at the end of each phase, so the end of a phase is the cleanest place to stop.
- **The files stay on your machine.** Xoch doesn't sync them. If you want to share them, use `in-repo` storage and commit the parts others need, such as specs, plans, and `docs/`.

---

## Configuration

Settings live in `~/.xoch/config.json` and are edited with `xoch config` (interactive) or `xoch config set KEY VALUE`:

- **`storage.mode`** -- where Xoch keeps its files: `centralized` (default, `~/.xoch/projects/<project-slug>/`) or `in-repo` (`.xoch/` inside each repository). Switching moves every known repo's data, previewing first and changing nothing on a collision.
- **`documentation.commentMode`** -- whether `xoch-do` adds inline documentation to all new code (`always`) or matches what the file or module already does (`follow-convention`, default).
- **`coverage.strictness`** -- whether the 100%-coverage gate blocks closing a job (`required`) or reports gaps for you to accept (`recommended`, default).
- **`conventions.strictness`** -- whether conventions findings block review (`required`) or are advisory (`recommended`, default).
- **`git.behavior`** -- what `xoch-do`'s `advance` step and `xoch-commit` do with git changes: ask (default), generate a message, commit, push, or nothing. `xoch-commit` asks instead of doing nothing when it is `none`, and an argument (`xoch-commit push`) overrides it.
- **`tokenBudgets.<skill>`** -- per-skill read budgets that keep the agent from loading more context than a step needs. Reading past a budget requires your explicit waiver. Review them with `xoch config budgets`.

See [bin/README.md](bin/README.md#configjs) for every value and the file's full shape.

---

## Documentation

- [prompts/README.md](prompts/README.md) - Command inventory, prompt behavior, and partials.
- [bin/README.md](bin/README.md) - CLI helpers and configuration reference.
- [CHANGELOG.md](CHANGELOG.md) - Release history.
- [CONTRIBUTING.md](CONTRIBUTING.md) - Contribution guidance.

---

## License

MIT License - See [LICENSE](LICENSE).

[^1]: Pronounced "SO-chee." It is also the name of my cat. Hence the ASCII cat on a keyboard.
