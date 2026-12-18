---
name: xoch-commit
description: Generate a commit message, commit, or commit and push the current changes on demand, with or without an active job
---

# Xoch - Commit

{{xoch-partial:workflow-boundary.md}}

Run Xoch's commit flow on demand: draft a commit message for the current changes, and commit or push them when asked. It works with or without an active job, at any step, and uses the same choices and message rules as `xoch-do`'s `advance` step. It changes git state only; it does not touch job state, phases, or job artifacts.

{{xoch-partial:project-routing.md}}

## Process

### Step 1: Check Git State

```bash
xoch git-state inspect --json
git status --short
git status --branch --short
git log --oneline @{u}..HEAD
```

- If `operation` is set (merge, rebase, cherry-pick, or revert) or `conflicts` is non-empty, stop: explain what is in progress and ask the engineer to finish or abort it first. Never commit over it.
- If there are no changes and no unpushed commits, say the working tree is clean and stop.
- If there are no changes but there are unpushed commits, the only action left is a push: offer it, and skip to Step 4's Push once the engineer confirms.

### Step 2: Choose What Goes In The Commit

- If changes are already staged, commit exactly the staged set. Mention any unstaged or untracked changes left out.
- Otherwise, list the changed and untracked files. When they clearly form one change, include them all. When some look unrelated, ask which files to include.
- Never stage files that look like secrets or local configuration (`.env`, credentials, keys, `*.local.*` settings). Name any you left out.

### Step 3: Decide The Action

An argument or the engineer's message decides first: `generate`, `commit`, or `push` (as in `xoch-commit push`) selects that action without asking.

Otherwise, follow the configured `git.behavior`:

{{xoch-config:git.behavior
generate="Your configured behavior is `generate`: use Generate without asking."
commit="Your configured behavior is `commit`: use Commit without asking."
push="Your configured behavior is `push`: use Push without asking."
default="Ask the engineer once. This includes a configured `none`: running this command is itself the request to do something with git.

{{xoch-partial:commit-ask.md changes="the changes chosen in Step 2"}}"
}}

### Step 4: Draft And Act

Draft the message from the changes chosen in Step 2. With an active job, also read its spec and current phase (`xoch phase get --job "[job-id]" --phase [N] --json`) for the purpose behind the change. Without one, draft from the diff alone, using recent `git log` subjects only to match the project's style.

{{xoch-partial:commit-message.md}}

- **Generate:** print the drafted message and stop there. Do not run `git add`, `git commit`, or `git push`; the engineer commits manually.
- **Commit:** stage the chosen changes, commit them with the drafted message, and report the commit hash and subject. Do not push.
- **Push:** as Commit, then push the current branch to its configured upstream and report the pushed branch. If the branch has no upstream, do not set one on your own: report it and ask the engineer how to proceed.
- **Nothing:** leave the changes as they are.

For a multi-project job, run Steps 1-4 separately in each repository with changes. Never combine repository histories or claim one push covers another.

If a commit or push fails (a hook rejects it, the push is refused), report the error output as-is and stop. Do not retry with flags that skip hooks or force the push.

## Output

Report what was done: the message drafted, the commit made, the branch pushed, or that nothing changed. With an active job, end with its `next_command`. Without one, end with `xoch-pr`.

```text
{{xoch-partial:next-step.md command="[active job's next_command | xoch-pr]"}}
```

## Rules

{{xoch-partial:response-ending.md}}

- Only this command and `xoch-do`'s `advance` step may commit or push on Xoch's behalf.
- Never amend, rebase, reset, force-push, or skip hooks unless the engineer explicitly asks.
- Do not change job state, phases, or job artifacts.
