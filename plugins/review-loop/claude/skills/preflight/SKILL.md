---
name: preflight
description: "Pre-implementation review of a planned change (plan file, prompt or description)"
argument-hint: "<plan path or description>"
---

Read and follow `${CLAUDE_PLUGIN_ROOT}/common/skills/preflight.md`.
Resolve skills/, agents/ and references/ from `${CLAUDE_PLUGIN_ROOT}/common/`. Read applicable CLAUDE.md and AGENTS.md files. Ask via AskUserQuestion when the batch fits, otherwise use plain text.
Invoke installed skills by plugin:skill name.
Start each requested role as a separate review-loop:<role> agent. Batch parallel calls if needed.

Request: $ARGUMENTS
