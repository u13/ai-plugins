---
name: preflight
description: "Pre-implementation review of a planned change (plan file, prompt or description)"
---

Read and follow `../../../common/skills/preflight.md` relative to this SKILL.md.
Resolve skills/, agents/ and references/ from that common/ directory. Follow applicable AGENTS.md files. Use the available question tool or a numbered list in chat.
Resolve other skills by their installed plugin:skill name. Read their SKILL.md and follow it with the requested input.
Spawn a fresh native u13-<role> subagent for each requested role. Run parallel reviews in batches if necessary. If a role is missing, report it and recommend running the Codex installer.
