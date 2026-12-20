---
name: change-workflow
description: "Start before each requested edit to code, tests, configuration or docs, including follow-ups. Choose review depth by risk, implement, verify and report."
---

Read and follow `${CLAUDE_PLUGIN_ROOT}/common/skills/change-workflow.md`.
Resolve skills/, agents/ and references/ from `${CLAUDE_PLUGIN_ROOT}/common/`. Read applicable CLAUDE.md and AGENTS.md files. Ask via AskUserQuestion when the batch fits, otherwise use plain text.
Invoke installed skills by plugin:skill name.
Start each requested role as a separate review-loop:<role> agent. Batch parallel calls if needed.

After saving a brief, plan, memory or settings in `.u13/`, the main agent must create `.u13/README.md` if missing. From the project root, run `node "${CLAUDE_PLUGIN_ROOT}/common/ensure-readme.mjs"`. If Node is unavailable, copy the Markdown template from the installed helper using a create-only operation. Never overwrite the guide, follow symlinks or create it on a read-only or unchanged request.
