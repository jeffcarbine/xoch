---
name: xoch-pr
description: Generate an evidence-backed pull request title and body for an active Xoch job, a patch, or manual changes
---

# Xoch - PR

{{xoch-partial:workflow-boundary.md}}

Generate a copyable pull request title and Markdown body for the work on the current branch: an active Xoch job, a patch, or changes the engineer made by hand. This command prepares text only: it does not create a remote pull request, change Git state, or overwrite job artifacts.

{{xoch-partial:estimator-reminder.md}}

{{xoch-partial:storage-root.md}}

## Process

### 1. Choose the evidence source

Take the first source that applies. Whichever applies, resolve the branch's diff as well (below): every source is checked against it.

**Active job** -- when the workflow boundary's `xoch job current --json` result names one. Resolve available job artifacts before reading them:

```bash
xoch job evidence --job "[job-id]" --json
```

Read the active job's state with `xoch state get --job "[job-id]" --json`. Use the smallest sufficient evidence set, preferring targeted sections and existing evidence over broad repository inspection:

1. completed phase snapshots and recorded validation evidence, including patch notes in the job's notes directory;
2. accepted `spec.md` and `plan.md` for scope and acceptance criteria;
3. `review.md` or `closure.md` when present;
4. explicit engineer-provided change and testing details.

**Patch notes** -- with no active job, list `[xoch-root]/work/patches/`. A note counts when its date is on or after the branch's first commit since the base (`git log --reverse --format=%cs [base]..HEAD | head -1`), or, with no commits yet, when it is dated today. Read only those notes, and check each against the diff: a note whose change does not appear in the diff belongs to other work and is set aside.

**Diff only** -- with no job and no matching patch notes, the diff is the only evidence. Summarize what it touches, then ask the engineer what the changes are for before drafting:

```text
There is no active job or recent patch note for this branch. It changes [short summary of files and areas]. What were these changes for, and is there anything a reviewer should check by hand?
```

**Resolve the diff.** Use the base branch the engineer named. Otherwise take the first that exists:

```bash
git symbolic-ref --quiet --short refs/remotes/origin/HEAD
git rev-parse --verify --quiet main
git rev-parse --verify --quiet master
```

Then read the branch's changes since it diverged, preferring the stat and name lists over full diffs:

```bash
git log --oneline [base]...HEAD
git diff --stat [base]...HEAD
git diff --name-status [base]...HEAD
```

If no base resolves, the current branch is the base, or the diff is empty, ask which branch to compare against. Uncommitted changes are not part of the PR: mention them, and include them only if the engineer asks.

When the job or patch notes leave part of the diff unexplained, ask about that part rather than describing it from the diff alone.

### 2. Establish evidence sufficiency

Do not treat planned work, a job title, acceptance criteria, a branch name, or commit messages alone as proof that a change was implemented or tested.

If the available evidence cannot accurately support either the change summary or test instructions, ask focused questions before drafting. For example:

```text
The available evidence does not support an accurate PR. What changes were made in this branch, and how should a reviewer validate them?
```

Do not invent files changed, behavior delivered, commands run, test results, or completion status.

### 3. Draft the pull request text

Use the chosen evidence to produce exactly one title and one Markdown description.

**Title requirements:**

- Describe the implemented outcome, not the task process.
- Be concise and review-friendly; target 72 characters or fewer when that preserves meaning.
- Avoid vague titles such as "updates", "fixes", or a bare job ID.
- Do not claim unverified behavior.

**Description requirements:**

There is no required template or section headings. Write for a reviewer who knows the codebase and the stack:

- Be concise and direct. No flowery language, filler, hype, or restating the title.
- Assume technical knowledge. Do not explain standard concepts, tools, or patterns.
- Cover every change in the branch, and for each one say why it was made. The why matters more than the what; a reviewer can read the diff for the what.
- Scale length to the change. A one-line fix may need a single sentence. A large change may need a few short paragraphs or a grouped list. When in doubt, cut.
- Add structure (a list, a short heading) only when it makes a larger description easier to scan.
- Include how to verify the change only when a reviewer would not know how from the diff, for example a manual step, a migration, or a non-obvious command.
  - Prefer recorded commands and results when they exist.
  - Otherwise derive steps from implemented behavior and acceptance criteria without claiming they have already been run.
  - If evidence cannot support accurate steps, ask the engineer rather than producing generic or invented instructions.
- Call out anything a reviewer must not miss: breaking changes, follow-up work, or known gaps.
- Do not add attribution to the model used or the company that provides it, such as a `Generated with` footer or `Co-Authored-By` lines.

Return the result as two independently copyable `bash` code blocks, without extra commentary after the description. The title block contains only the title; the description block contains the complete Markdown description:

````md
Title:
```bash
[concise PR title]
```

Description:
```bash
[concise description: every change and why it was made]
```
````

## Output

After the title and description blocks, with an active job, make the final line:

```text
{{xoch-partial:next-step.md command="xoch-close"}}
```

With no active job, end after the description block: there is no job to close.

## Rules

- An active Xoch job is the canonical context source; patch notes come next, then the engineer's own account of the diff.
- Ask for missing facts instead of manufacturing certainty.
- Keep the generated content provider-neutral and copyable.
- Do not call Git hosting or other external services.
- Do not modify source code, Git state, job artifacts, or workflow state while generating the draft.
- After a job's PR draft, the next step is `xoch-close`; do not chain into it.
