---
name: memory-init
description: "Optional. Migrate existing notes or decision logs into the short ID format in .u13/memory, or create the memory folder up front. Not required - the memory-update skill creates the folder itself the first time it writes."
disable-model-invocation: true
---

Read and follow `${CLAUDE_PLUGIN_ROOT}/common/skills/memory-init.md`.
Resolve skills/, agents/ and references/ from `${CLAUDE_PLUGIN_ROOT}/common/`. Read applicable CLAUDE.md and AGENTS.md files. Ask via AskUserQuestion when the batch fits, otherwise use plain text.
Invoke installed skills by plugin:skill name.
