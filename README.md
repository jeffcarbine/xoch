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
| **End of a phase** | What changed, what was checked, and any gaps | Is this ready to move on? |

Nothing carries over from one gate to the next: accepting a plan doesn't approve the code that comes out of it. Each phase also needs its own `xoch-do`, so work stops at every phase boundary until you start it again.

After the last phase comes a final review, and `xoch-close` won't close the job while a closing requirement is unmet.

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

If the ACs themselves turn out to be wrong, `xoch-revise` changes them with your approval, so the agreement never shifts without you.

### Tests you agree to first

Reading generated code will only tell you so much about whether it's correct. Xoch leans on tests for that, and tests are only useful if they check the right things. So you review them twice, both times before the code they cover exists:

1. **In the plan, before any test is written.** Each phase lists the behaviors it will test, in plain language, tied to the acceptance criteria they prove. A missing case or a misunderstood requirement is cheap to fix here.
2. **In the phase, before the implementation is written.** The tests are written and run to confirm that they fail because the behavior is missing. You then accept or change them. Only after you accept does implementation begin.

By the time the agent writes the code, you've already agreed on what "working" means.

Test-first applies to phases that add or change testable behavior. Documentation, configuration, and research phases skip it. Tests that backfill coverage for existing code are expected to pass right away, but you still review them.

### Is Xoch the right fit?

Xoch adds overhead, and that's the point of it. It earns its keep when you'll have to maintain, explain, or hand off the result: features, risky refactors, unfamiliar code, or work that spans several sessions.

It's a poor fit for throwaway prototypes and one-off scripts, where nobody needs to understand the code later. For a small, well-understood fix, use `xoch-patch`, which skips the spec and plan.

---

## Quick Start

You'll need Node.js 20 or later.

**Install:**

```bash
npm i -g @jeffcarbine/xoch
xoch init
```

The first command installs the CLI. The second copies the skills into your AI tool's directory. To confirm it worked, run `/xoch-meow` in your agent.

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

- **Skills** (`/xoch-open`, `/xoch-do`, ...) are what you type to your agent. They drive the workflow.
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
Agent  Writes the tests, shows that they fail, and stops.
You    Accept the tests.
Agent  Writes the code until they pass, then reviews the phase with you.
You    Agree that it's ready to move on.

You    /xoch-do        Phase 2, with the same check-ins.
You    /xoch-do        Final review against the acceptance criteria.
You    /xoch-record    Bring the documentation up to date.
You    /xoch-close     Close the job.
```

The logout requirement is the kind of thing these pauses are for. It took one sentence to fix in the spec. After the code was written, it would have been a bug report.

---

## Core Workflow

### Standard Jobs

A standard job guides an engineer through building a feature. Open one by describing the work:

```text
/xoch-open New Button Variation
  We are adding a new variation to our buttons for when a user...
```

`xoch-open` also reopens a closed job when given its ID plus new work, and a bare `/xoch-open` searches for paused, archived, or otherwise unfinished work to resume.

```text
xoch-open -> xoch-do (once per phase) -> xoch-record -> xoch-close
```

| Step | Command | Purpose |
|---|---|---|
| 1 | `xoch-open` | Start, reopen, or resume a job; define its spec and acceptance criteria and generate the phase plan. |
| 2 | `xoch-do` | Do whatever the current step calls for: implement and advance each phase, then run the final review. |
| 3 | `xoch-record` | Verify or refresh documentation, and apply any version bump the spec calls for. |
| 4 | `xoch-close` | Close the job. Refuses, with a list of what's unmet, until every closing gate passes. |

`xoch-pr` can run between `xoch-record` and `xoch-close` to draft an evidence-backed pull request title and body.

`xoch-do` moves through three steps:

- **`implement`** -- performs or guides the current phase's work and records validation evidence.
- **`advance`** -- compares the work to the phase plan, handles git per `git.behavior` (by default asking: [G]enerate a commit message, [C]ommit, commit and [P]ush, or [N]othing), writes a phase snapshot, and advances after you confirm. Each new phase starts with a fresh `xoch-do`.
- **`final_review`** -- once every phase is complete, checks acceptance coverage, quality, risk, test evidence, and documentation, then routes to `xoch-record`.

### Arcs

When several jobs are related, describe them together and `xoch-open` sets up an arc first:

```text
/xoch-open
  We are going to be working on a number of components related to the user...
```

Xoch may also recommend an arc when a proposed job's scope is large; you can accept or decline. If a standalone job is already active, arc setup can add it to the new arc.

While a project has an active arc, jobs opened with `xoch-open` are added to it. Arc jobs follow the standard rhythm, with `xoch-next` to move from one job to the next:

```text
xoch-open -> xoch-do -> xoch-record -> xoch-next -> xoch-do -> ... -> xoch-close
```

| Step | Command | Purpose |
|---|---|---|
| 1 | `xoch-open` | Set up the arc and its planned jobs, or add another job to it. |
| 2 | `xoch-do` | Implement, advance, and review the current job, as for a standard job. |
| 3 | `xoch-record` | Verify or refresh the current job's documentation. |
| 4 | `xoch-next` | Close the current job (with every closing gate) and open the arc's next planned job. |
| 5 | `xoch-close` | Close the last job, then the arc. |

When no planned jobs remain, `xoch-next` routes to `xoch-close` and notes that the arc can be closed.

### QA Jobs

A QA job exercises a running feature against a planned set of test cases instead of building one:

```text
/xoch-qa
  We added a new button variation that needs to be tested...
```

```text
xoch-qa -> xoch-do (once per QA phase, then the report) -> xoch-close
```

| Step | Command | Purpose |
|---|---|---|
| 1 | `xoch-qa` | Record what's being tested, confirm the environment, and plan phases of test cases. |
| 2 | `xoch-do` | Run each phase's cases, patch narrow failures on the spot, then write the QA report. |
| 3 | `xoch-close` | Close the job and hand off deferred failures. |

- **Intake.** You must confirm the target is `dev` or `staging` -- production is refused, and phase 1 can't start without the confirmation. Xoch also records which capabilities the agent has (browser, HTTP requests, shell); phases needing one it lacks are run by you or collaboratively, with step-by-step instructions.
- **Phases.** Each case is recorded as `pass`, `fail`, `blocked`, or `skipped` with evidence. Failures are sorted into **patch now** (narrow, clearly understood) and **defer** (anything larger), and you confirm the grouping. Patched failures are re-tested with the original input; the original failure stays on record.
- **Report.** `qa-report.md` covers results, patched failures, deferred failures with reproduction steps and severity, and coverage gaps. Xoch then asks `[P]atch`, `[O]pen a job`, or `[N]othing needed` for the deferred failures.
- **Close.** Skips the review, coverage, and documentation gates. `[P]` hands deferred failures to `xoch-patch`; `[O]` leaves a handoff that the next `xoch-open` offers as its starting requirements.

---

## Supporting Commands

| Command | Purpose |
|---|---|
| `xoch-revise` | Revise a job's spec, its plan, both, or an arc, behind an accept/modify gate. Pass the mode (`xoch-revise both`) to skip the mode question. |
| `xoch-record` | Create, refresh, or validate project and feature documentation; apply version bumps and changelog entries. |
| `xoch-commit` | Draft a commit message, commit, or commit and push the current changes on demand, with or without a job. Follows `git.behavior`; pass `generate`, `commit`, or `push` to override it. |
| `xoch-pr` | Draft an evidence-backed pull request title and body for the active job, recent patch notes, or the branch's diff with your account of it. |
| `xoch-review` | Review the current branch against its base branch for convention violations and overlooked bugs, and draft PR comments on request. |
| `xoch-discovery` | Resolve unknowns before they become requirements, from engineer knowledge, local resources, and research. |
| `xoch-debug` | Investigate the root cause of a bug or unclear symptom before changing code. |
| `xoch-patch` | Make a small, bounded fix without the full spec/plan lifecycle. |
| `xoch-conventions` | Generate the project's documented coding conventions, or validate files against them. |
| `xoch-status` | Show progress and remaining phases without changing anything. |
| `xoch-recap` | Recap a job from start to its current step, or in full once finished. Pass a job ID, or choose from this project's jobs. |
| `xoch-sidebar` | Explore a related question without advancing job state. |
| `xoch-pause` | Pause the active job; resume it later with `xoch-open`. |
| `xoch-help` | List every Xoch command with its description. |

See [prompts/README.md](prompts/README.md) for each command's full behavior.

**Handoffs.** When `xoch-discovery`, `xoch-debug`, or `xoch-qa` produce findings that should become a new job, they leave a handoff. `xoch-open` offers pending handoffs as source requirements and claims the ones it uses, so the same findings are never picked up twice.

**Versioning.** The spec records a version impact (`none`, `patch`, `minor`, or `major`) when the job opens. After review passes, `xoch-record` bumps the version and adds a changelog entry if the project keeps one. Xoch never publishes or releases.

**Conventions.** `xoch-conventions` records the coding conventions reviewers enforce but linters don't, mining them from review history (or inferring them from existing code) for you to accept, modify, or drop. Once a project has them, planning, implementation, and patches follow the rules matching the files they touch, and the final review checks every changed file. Findings are advisory by default; `conventions.strictness required` makes unresolved findings against `confirmed` rules block review. Projects without a conventions document are unaffected.

**Multi-project jobs.** A job may span several repositories from the workspace map that `xoch-open` maintains. One primary project owns the spec, plan, and review; participants receive guarded mirrors of those artifacts. Source code, git history, and validation stay with each repository and are never copied between them.

---

## Configuration

Settings live in `~/.xoch/config.json` and are edited with `xoch config` (interactive) or `xoch config set KEY VALUE`:

- **`storage.mode`** -- where Xoch keeps its files: `centralized` (default, `~/.xoch/projects/<project-slug>/`) or `in-repo` (`.xoch/` inside each repository). Switching moves every known repo's data, previewing first and changing nothing on a collision.
- **`coverage.strictness`** -- whether the 100%-coverage gate blocks closing a job (`required`) or reports gaps for you to accept (`recommended`, default).
- **`conventions.strictness`** -- whether conventions findings block review (`required`) or are advisory (`recommended`, default).
- **`git.behavior`** -- what `xoch-do`'s `advance` step and `xoch-commit` do with git changes: ask (default), generate a message, commit, push, or nothing. `xoch-commit` asks instead of doing nothing when it is `none`, and an argument (`xoch-commit push`) overrides it.
- **`tokenBudgets.<skill>`** -- per-skill read budgets that keep the agent from loading more context than a step needs. Reading past a budget requires your explicit waiver. Review them with `xoch config budgets`.

See [bin/README.md](bin/README.md#configjs) for every value and the file's full shape.

---

## Where Files Live

Xoch keeps workflow state and project knowledge in its storage root, `[xoch-root]` (run `xoch config root` to print it):

```text
[xoch-root]/
  work/
    current.json             # the active job pointer
    jobs/
      [job-id]/
        state.json
        phases.json
        projects.json        # multi-project jobs only
        spec.md
        plan.md
        review.md
        qa-report.md         # QA jobs only
        closure.md
        conventions-check.md
        snapshots/
        notes/
        revisions/
    arcs/
      [arc-id]/
        state.json
        jobs.json
        notes.md
        closure.md
        revisions/
    patches/
  handoffs/
  discoveries/
  docs/
    dependencies.json        # optional project dependency declarations
    conventions.md           # optional coding conventions
```

These files are read and written through Xoch's helpers, which validate every change. Don't edit the JSON files by hand. Prose files (specs, plans, notes) are plain markdown and safe to read.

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
