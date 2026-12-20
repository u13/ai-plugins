---
name: memory-init
description: "Optional. Migrate existing notes or decision logs into the short ID format in .u13/memory, or create the memory folder up front. Not required - the memory-update skill creates the folder itself the first time it writes."
---

Read and follow `../../../common/skills/memory-init.md` relative to this SKILL.md.
Resolve skills/, agents/ and references/ from that common/ directory. Follow applicable AGENTS.md files. Use the available question tool or a numbered list in chat.
Resolve other skills by their installed plugin:skill name. Read their SKILL.md and follow it with the requested input.

After saving a brief, plan, memory or settings in `.u13/`, the main agent must create `.u13/README.md` if missing. From the project root, use Node with the absolute path to `../../../common/ensure-readme.mjs` resolved from this SKILL.md. If Node is unavailable, copy the Markdown template from the installed helper using a create-only operation. Never overwrite the guide, follow symlinks or create it on a read-only or unchanged request.
