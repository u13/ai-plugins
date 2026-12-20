---
name: refine-idea
description: "Use when the user has a project, product, tool or feature-set idea that is not fully defined - \"I have an idea\", \"help me flesh this out\", \"let's refine this\", \"doprecyzujmy pomysł\". Interviews in rounds and analyses the idea until every important point is agreed, stress-tests the result with independent critics, then writes a brief that planning can start from. The idea comes from the user, so every point is decided by the user, and the AI only asks, analyses and proposes."
---

Read and follow `${CLAUDE_PLUGIN_ROOT}/common/skills/refine-idea.md`.
Resolve skills/, agents/ and references/ from `${CLAUDE_PLUGIN_ROOT}/common/`. Read applicable CLAUDE.md and AGENTS.md files. Ask via AskUserQuestion when the batch fits, otherwise use plain text.
Invoke installed skills by plugin:skill name.
Start each requested role as a separate idea-refiner:<role> agent. Batch parallel calls if needed.

After saving a brief, plan, memory or settings in `.u13/`, the main agent must create `.u13/README.md` if missing. From the project root, run `node "${CLAUDE_PLUGIN_ROOT}/common/ensure-readme.mjs"`. If Node is unavailable, copy the Markdown template from the installed helper using a create-only operation. Never overwrite the guide, follow symlinks or create it on a read-only or unchanged request.
