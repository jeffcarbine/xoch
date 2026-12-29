**Explain gate.** Skip this gate when you changed no files, including when the engineer did the work. Otherwise stop and ask:

```text
Do you [U]nderstand these {{changes}}, or do you want an [E]xplanation?
```

- `[U]` -- continue to {{next}}.
- `[E]` -- list, numbered, every file you changed since the last gate. Leave out the engineer's own changes. Ask `Which files should I explain? Enter numbers, or [A]ll`, and wait. If only one file changed, skip this question and explain that file.

Explain the chosen files one at a time, each in its own response:

1. Show the file's actual diff from git, or the full content of a new file. If the file also holds the engineer's uncommitted edits or changes from before the last gate, show only your new hunks. Split a long diff into sections; summarize a lockfile or generated file and offer its full diff.
2. Explain why each change was made, naming the requirement, plan item, convention, or engineer decision behind it. If a change has no solid reason, say so instead of inventing one.
3. End with `Do you want more [E]xplanation, or the [N]ext file?` On the last chosen file, ask `Do you want more [E]xplanation, or to [R]eturn to review?` instead. On `[E]`, go deeper on the same file and ask again.

On `[R]`, continue to {{next}} without asking the first question again.

Edit nothing during a walkthrough unless the engineer asks. After an edit they ask for, re-run the affected checks, show that file's new diff, and ask step 3's question again. If you change files after this gate for any other reason, run this gate again for those files only.
