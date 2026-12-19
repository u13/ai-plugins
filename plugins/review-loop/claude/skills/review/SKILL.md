---
name: review
description: "Post-implementation review loop - code review and completeness review, then finish until approved"
argument-hint: "[intent or acceptance checklist]"
---

Read and follow `${CLAUDE_PLUGIN_ROOT}/common/skills/review.md`.
Resolve skills/, agents/ and references/ from `${CLAUDE_PLUGIN_ROOT}/common/`. Read applicable CLAUDE.md and AGENTS.md files. Ask via AskUserQuestion when the batch fits, otherwise use plain text.
Invoke installed skills by plugin:skill name.
Start each requested role as a separate review-loop:<role> agent. Batch parallel calls if needed.

Request: $ARGUMENTS
