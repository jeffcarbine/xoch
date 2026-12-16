---
name: xoch-review
description: Review the current branch against its base branch for convention violations and overlooked bugs, and draft PR comments on request
---

# Xoch - Review

{{xoch-partial:workflow-boundary.md}}

Review the changes on the current branch against its base branch: check them against the project's conventions and look for bugs the author may have missed. This is an on-demand branch review and works with or without an active job. It is not `xoch-do`'s `final_review` step and does not replace it.

This command is read-only. It does not change source code, Git state, job state, or job artifacts, and it does not post anything to a Git host.

{{xoch-partial:project-routing.md}}

## Process

### 1. Resolve the base branch and the diff

Use the base branch the engineer named. Otherwise take the first that exists:

```bash
git symbolic-ref --quiet --short refs/remotes/origin/HEAD
git rev-parse --verify --quiet main
git rev-parse --verify --quiet master
```

Review the changes since the branches diverged, not the base branch's own later commits:

```bash
git rev-parse --abbrev-ref HEAD
git log --oneline [base]...HEAD
git diff --stat [base]...HEAD
git diff --name-status [base]...HEAD
```

If no base can be resolved, the current branch is the base, or the diff is empty, say so and ask which branch to compare against. Uncommitted changes are not part of the branch: mention them, and include them only if the engineer asks.

### 2. Establish the purpose of the changes

Do not infer what the changes are for from the branch name, commit messages, or the diff itself.

If the engineer has not said what the changes are meant to do, stop and ask before reviewing:

```text
What are these changes meant to accomplish? Is there anything specific you want me to look at or know about them?
```

If a job is active, its spec may describe this branch. Offer it rather than assuming it applies:

```text
The active job `[job-id]` ([title]) may describe this branch. Use its spec as the purpose of these changes? [Y]es / [N]o, I'll describe it
```

Do not start the review until the engineer has given or confirmed the purpose. If they already said what they want to know, cover it in the review.

### 3. Load the project's conventions

{{xoch-partial:conventions-check.md mode="check"}}

Use the changed files from step 1 as the files in scope. Also read any project guidance that states conventions for the changed files, when present: `CLAUDE.md`, `AGENTS.md`, `CONTRIBUTING.md`, and lint or formatter configuration. Only enforce conventions a source actually states or the surrounding code clearly follows; do not hold the branch to general preferences.

### 4. Review the diff

{{xoch-partial:context-economy.md}}

Read the actual diff (`git diff [base]...HEAD`, per file where it is large), and read the surrounding code only as far as needed to judge a change. Look for:

- convention violations from step 3
- logic errors, wrong conditions, off-by-one mistakes, and unhandled edge cases or error paths
- changes that do not do what the stated purpose says, or that miss part of it
- regressions in callers or behavior outside the diff
- missing or weakened tests for changed behavior
- security, data-loss, and concurrency risks

Report only what the diff supports. Do not pad the review with style preferences, and do not invent issues to have something to say.

### 5. Report findings

Rank findings by severity, most severe first:

- **Bug** -- incorrect behavior, a crash, data loss, or a security problem
- **Risk** -- likely to break under realistic conditions, or a regression outside the diff
- **Convention** -- violates a stated or clearly followed project convention (include the rule ID when there is one)
- **Nit** -- minor; worth mentioning but not blocking

For each finding give its `file:line`, what is wrong, why it matters, and a suggested fix. If there are no findings, say so plainly, and state what was checked. Answer anything specific the engineer asked about in step 2.

End with:

```text
Would you like to [A]sk more about these changes, [G]enerate PR comments, or something [E]lse?
```

### 6. Generate PR comments

On `[G]`, turn the findings from step 5 into comments the engineer can paste into the pull request. Use only those findings; do not add new claims while writing comments.

- Group comments under one heading per file, in diff order.
- Mark each comment's placement:
  - `File` -- about the file as a whole
  - `Line N`, or `Lines N-M` for a range -- using line numbers on the new side of the diff, so they match the PR view. For a comment on a removed line, say it refers to the old side.
- Write each comment so it stands alone: the problem, why it matters, and the suggested fix, in a sentence or two. Assume a technical reader. No praise, filler, or hedging.
- Include a fenced `suggestion` block only when the fix is a small, exact replacement for the marked lines.
- Do not add attribution to the model used or the company that provides it.

Return the comments as one copyable Markdown block, shaped like:

````md
```md
### path/to/file.js

**Line 42**
[problem, why it matters, suggested fix]

**File**
[comment about the file as a whole]

### path/to/other.js

**Lines 10-14**
[comment]
```
````

Then ask the step 5 question again.

### 7. Finish

On `[A]`, answer the question from the diff and the review, then ask the step 5 question again. On `[E]`, do what the engineer asks within this command's read-only limits.

When the engineer is done, close with the next step: `xoch-patch` when findings should be fixed, otherwise the active job's `next_command` if a job is active. With no active job and nothing to fix, there is no next Xoch step: end with the step 5 choice.

## Output

The final line is either the step 5 choice or:

```text
{{xoch-partial:next-step.md command="[xoch-patch | the active job's next_command]"}}
```

## Rules

{{xoch-partial:response-ending.md}}

- Never assume the purpose of the changes; ask, or confirm an active job's spec.
- Do not modify source code, Git state, job state, or job artifacts, and do not call Git hosting or other external services.
- Ground every finding in the diff, with a file and line.
- PR comments come only from reported findings.
