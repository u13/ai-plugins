---
name: memory-init
description: "Optional. Migrate existing notes or decision logs into the short ID format in .u13/memory, or create the memory folder up front. Not required - the memory-update skill creates the folder itself the first time it writes."
disable-model-invocation: true
---

Read and follow `${CLAUDE_PLUGIN_ROOT}/common/skills/memory-init.md`.
Resolve skills/, agents/ and references/ from `${CLAUDE_PLUGIN_ROOT}/common/`. Read applicable CLAUDE.md and AGENTS.md files. Ask via AskUserQuestion when the batch fits, otherwise use plain text.
Invoke installed skills by plugin:skill name.

After saving a brief, plan, memory or settings in `.u13/`, the main agent must create `.u13/README.md` if missing. From the project root, run `node "${CLAUDE_PLUGIN_ROOT}/common/ensure-readme.mjs"`. If Node is unavailable, copy the Markdown template from the installed helper using a create-only operation. Never overwrite the guide, follow symlinks or create it on a read-only or unchanged request.
