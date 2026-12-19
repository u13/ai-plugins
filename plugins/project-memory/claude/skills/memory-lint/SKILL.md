---
name: memory-lint
description: "Check project memory without editing it. Report malformed entries, duplicate IDs, changed decisions, broken links and oversized indexes."
---

Read and follow `${CLAUDE_PLUGIN_ROOT}/common/skills/memory-lint.md`.
Resolve skills/, agents/ and references/ from `${CLAUDE_PLUGIN_ROOT}/common/`. Read applicable CLAUDE.md and AGENTS.md files. Ask via AskUserQuestion when the batch fits, otherwise use plain text.
Invoke installed skills by plugin:skill name.
Check command: `node "${CLAUDE_PLUGIN_ROOT}/common/check.mjs"`
