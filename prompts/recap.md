---
name: xoch-recap
description: Recap a job from its start to its current step, or in full once finished; pass a job ID, or choose from this project's jobs
---

# Xoch - Recap

{{xoch-partial:workflow-boundary.md}}

Tell the story of one job: what it set out to do, what was decided along the way, what each phase changed, and where it stands or how it ended. This command is read-only. It does not change job, phase, workflow, git, or documentation state, and it never restores an archived job.

{{xoch-partial:project-routing.md}}

## Process

### Step 1: Choose The Job

- **A job ID was given** (as an argument or in the message): recap that job, whether it is active, closed, or archived.
- **No ID, and a job is active** (from the workflow boundary's `xoch job current --json`): recap the active job from its start to its current step.
- **Otherwise:** list this project's jobs and ask which one to recap:

  ```bash
  xoch job list
  ```

  ```text
  Which job would you like recapped? Give its ID.
  ```

  If the list is empty, say there are no jobs on file and end with `xoch-open`.

To locate a given ID, run `xoch job list --json` and match `id`. A job in more than one archive folder appears more than once; recap the newest unless the engineer says otherwise. If no job matches, say so, show the list, and ask again.

### Step 2: Load The Job

For a live job (`archived: false`):

{{xoch-partial:job-evidence.md}}

For an archived job (`archived: true`), the helpers above only see live jobs. Read its files from the `directory` that `job list --json` reported instead: `state.json`, `phases.json`, `spec.md`, `plan.md`, `snapshots/`, `revisions/`, `review.md`, and `closure.md`. This is the one place a prompt may open `state.json` or `phases.json` directly, and only to read them. Never write to an archived job or restore it.

{{xoch-partial:context-economy.md}}

Read in this order, stopping once the recap is accurate: state, spec, phases, snapshots (one per completed phase), revision notes, then review and closure. Use the plan only when the phases leave the approach unclear. Skip artifacts that don't exist.

### Step 3: Write The Recap

Cover the job from its start through its current step (active job) or its end (closed or archived job). Omit sections with nothing to say.

```markdown
## [title] (`[id]`)

**Status:** [status] -- [current step, or how it ended] · **Last updated:** [date] · [archived, when it is]

### Goal

[The problem and desired outcome, from the spec, in two or three sentences]

### Scope

[What was in and out of scope; arc membership if any]

### Acceptance Criteria

| AC | Criterion | Outcome |
|---|---|---|
| AC-001 | [short criterion] | [met / partial / not met / not yet reached -- with the phase that settled it] |

### How It Went

1. **Phase [N] - [title]:** [what changed and why, from its snapshot; notable decisions or surprises]

### Decisions And Revisions

- [date]: [spec or plan revision, or a key decision, and why]

### Review And Docs

[Review verdict and waivers, documentation status, version impact applied, PR if recorded]

### Where It Stands

[Active: the current phase and step, what remains, open risks or questions. Finished: how it closed and any follow-up handoffs.]
```

Report only what the job's files support. When an artifact is missing or a phase has no snapshot, say so instead of filling the gap.

## Output

After the recap, end with the next Xoch step: the active job's `next_command` when a job is active (whichever job was recapped), otherwise `xoch-open`.

```text
{{xoch-partial:next-step.md command="[active job's next_command | xoch-open]"}}
```

## Rules

{{xoch-partial:response-ending.md}}

- Do not edit job files, pointers, workflow state, source, docs, or git.
- Never restore, unarchive, or reactivate a job; route to `xoch-open` if the engineer wants to resume one.
- Never invent phase outcomes, decisions, or review results.
