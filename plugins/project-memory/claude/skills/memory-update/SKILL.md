---
name: memory-update
description: "Keep project memory current as work progresses. Save new decisions, completed steps, partial progress, blockers, deferred work and significant lessons in .u13/memory. Skip unchanged state and read-only requests."
---

Read and follow `${CLAUDE_PLUGIN_ROOT}/common/skills/memory-update.md`.
Resolve skills/, agents/ and references/ from `${CLAUDE_PLUGIN_ROOT}/common/`. Read applicable CLAUDE.md and AGENTS.md files. Ask via AskUserQuestion when the batch fits, otherwise use plain text.
Invoke installed skills by plugin:skill name.

After saving a brief, plan, memory or settings in `.u13/`, the main agent must create `.u13/README.md` if missing. From the project root, run `node "${CLAUDE_PLUGIN_ROOT}/common/ensure-readme.mjs"`. If Node is unavailable, copy the Markdown template from the installed helper using a create-only operation. Never overwrite the guide, follow symlinks or create it on a read-only or unchanged request.
