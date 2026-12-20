---
name: refine-idea
description: "Use when the user has a project, product, tool or feature-set idea that is not fully defined - \"I have an idea\", \"help me flesh this out\", \"let's refine this\", \"doprecyzujmy pomysł\". Interviews in rounds and analyses the idea until every important point is agreed, stress-tests the result with independent critics, then writes a brief that planning can start from. The idea comes from the user, so every point is decided by the user, and the AI only asks, analyses and proposes."
---

Read and follow `../../../common/skills/refine-idea.md` relative to this SKILL.md.
Resolve skills/, agents/ and references/ from that common/ directory. Follow applicable AGENTS.md files. Use the available question tool or a numbered list in chat.
Resolve other skills by their installed plugin:skill name. Read their SKILL.md and follow it with the requested input.
Spawn a fresh native u13-<role> subagent for each requested role. Run parallel reviews in batches if necessary. If a role is missing, report it and recommend running the Codex installer.

After saving a brief, plan, memory or settings in `.u13/`, the main agent must create `.u13/README.md` if missing. From the project root, use Node with the absolute path to `../../../common/ensure-readme.mjs` resolved from this SKILL.md. If Node is unavailable, copy the Markdown template from the installed helper using a create-only operation. Never overwrite the guide, follow symlinks or create it on a read-only or unchanged request.
