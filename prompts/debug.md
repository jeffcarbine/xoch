---
name: xoch-debug
description: Investigate root cause for defects or unclear symptoms
---

# Xoch - Debug

{{xoch-partial:workflow-boundary.md}}

{{xoch-partial:managed-workflow.md command="xoch-debug" pending="continue_debug"}}

If you already know the `xoch-debug` workflow from this conversation, continue from context. Otherwise, or when any workflow detail, debug note shape, routing behavior, artifact path, or rule is missing, read and follow:

```text
~/.xoch/prompts/core/debug-core.md
```

{{xoch-partial:estimator-reminder.md}}

For a fresh invocation, capture the symptom, frame the investigation, inspect only relevant evidence, and avoid code changes unless the engineer explicitly turns the investigation into an `xoch-patch` or a job.

When the investigation is complete, put evidence, hypotheses, confidence, risks, and recommendations first. Make the final line the next Xoch step, such as:

```text
{{xoch-partial:next-step.md command="xoch-patch"}}
```
