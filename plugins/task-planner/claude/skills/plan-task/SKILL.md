---
name: plan-task
description: "Use at the start of a larger or unclear task - a feature, an idea, a migration, \"plan this\", \"split this into steps\", \"figure out what to build\". Clarifies the goal, splits it into subtasks, writes a plan file, and hands each subtask to the change workflow. Decisions are made by the user (default) or by a separate decider agent when the user says \"you decide\", \"decide yourself\" or \"ty decydujesz\"."
---

Read and follow `${CLAUDE_PLUGIN_ROOT}/common/skills/plan-task.md`.
Resolve skills/, agents/ and references/ from `${CLAUDE_PLUGIN_ROOT}/common/`. Read applicable CLAUDE.md and AGENTS.md files. Ask via AskUserQuestion when the batch fits, otherwise use plain text.
Invoke installed skills by plugin:skill name.
For delegated decisions, read `${CLAUDE_PLUGIN_ROOT}/claude/decider-model.md` and start task-planner:decider with fresh context.

After saving a brief, plan, memory or settings in `.u13/`, the main agent must create `.u13/README.md` if missing. From the project root, run `node "${CLAUDE_PLUGIN_ROOT}/common/ensure-readme.mjs"`. If Node is unavailable, copy the Markdown template from the installed helper using a create-only operation. Never overwrite the guide, follow symlinks or create it on a read-only or unchanged request.
