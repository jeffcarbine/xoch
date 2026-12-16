---
name: xoch-revise
description: Revise an active Xoch job's specification or implementation plan, or an arc, in one pass
---

# Xoch - Revise

{{xoch-partial:workflow-boundary.md}}

`xoch-revise` revises whichever foundational artifacts need to change -- a job's spec, its plan, or both, and/or an arc -- in one pass.

Spec and plan revisions need an active job; if `job current --json` shows none, ask for the job ID or recommend `xoch-open`. Arc revisions need an arc ID instead, defaulting to the active job's arc.

## Choosing What To Revise

Infer the mode from the engineer's description of what changed:

- **Spec** -- the definition of done changes: requirements, acceptance criteria, scope boundaries, non-goals, constraints, documentation targets, or job purpose.
- **Plan** -- the spec still holds, but the implementation path changes: approach, file ownership, phase order or scope, validation strategy, dependencies, or discovered complexity.
- **Both** -- the definition of done changes *and* the plan has to follow. Most acceptance-criteria changes land here, since the plan's phase coverage has to be rewired to match.
- **Arc** -- the larger goal shared across jobs changes: arc purpose, success outcome, scope, documentation targets, risks, status, or which jobs belong to it and where (active, planned, complete, parked).

Settle the mode before reading anything else, in this order:

1. **Given as an argument** -- if the invocation names the mode (`xoch-revise spec`, `plan`, `both`, `arc`, or the letters `s`, `p`, `b`, `a`), use it without asking.
2. **Clear from context** -- if the revision answers feedback already in this conversation (a review verdict, a `Ready for next step: xoch-revise` recommendation, a plan-stability or spec-stability finding, or findings the engineer just asked to fold in) and that feedback makes the mode unambiguous, use it without asking.
3. **Otherwise ask** -- confirm the inferred mode, naming your read of the change:

```text
This looks like a [spec | plan | spec and plan | arc] change because [reason]. Revise the [S]pec, the [P]lan, [B]oth, or the [A]rc?
```

When the mode comes from an argument or context, state it in one line (`Revising the [mode]: [reason].`) and continue into that step in the same response; the step's own accept/modify gate is where the engineer can still redirect. If the argument and the feedback disagree, or the feedback could reasonably mean more than one mode, ask.

If neither the invocation nor the conversation describes the change, ask what changed instead of guessing.

Then read only the core for the step you are on, or continue from context if you already know its flow:

- spec -- `~/.xoch/prompts/core/revise-spec-core.md`
- plan -- `~/.xoch/prompts/core/revise-plan-core.md`
- arc -- `~/.xoch/prompts/core/revise-arc-core.md`

Do not read the plan core until the spec step is finished, the spec core in plan-only mode unless the plan step finds a spec change, or the arc core unless the arc step is running.

## Moving Between Steps

When both change, spec goes first; the plan is revised against the updated definition of done. Steps run continuously in one invocation, each behind its own accept/modify gate:

- **Spec only** -- `revise-spec-core.md` runs to its end and routes onward (normally `xoch-do`).
- **Plan only** -- `revise-plan-core.md` runs to its end. If its spec-stability check finds the change actually alters the definition of done, it switches to the spec step in this same response, then returns to the plan step -- effectively becoming **Both**.
- **Both** -- `revise-spec-core.md` runs through its gate and writes, then continues directly into `revise-plan-core.md` in this same response. Do not print a `Ready for next step` line between them.
- **Arc** -- `revise-arc-core.md` runs to its end. If it finds the active job's spec or plan has to change too, it offers to continue into that step in this same response.
- **Job steps that touch the arc** -- if the spec or plan step finds the arc association or arc goal changed, it offers to continue into the arc step after the job steps finish, in this same response.

If a step uncovers impact outside the confirmed mode (plan impact from a spec-only revision, arc impact from a job revision, job impact from an arc revision), ask before continuing into that step; never silently expand the revision.

## Output

Follow each step's own ending as written in its core. The response stops only at the mode confirmation (when one is needed), a step's accept/modify gate, or the final `Ready for next step` line after the last step.
