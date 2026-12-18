```text
Git changes detected. What would you like me to do? [G]enerate a commit message, [C]ommit, commit and [P]ush, or [N]othing?
```

- `[G]` -- print the drafted message and stop there. Do not run `git add`, `git commit`, or `git push`; the engineer commits manually.
- `[C]` -- stage {{changes}}, commit them with the drafted message, and report the commit. Do not push.
- `[P]` -- as `[C]`, then push the current branch to its configured upstream and report the pushed branch.
- `[N]` -- do not commit or push.