---
name: plan-task
description: "Use at the start of a larger or unclear task - a feature, an idea, a migration, \"plan this\", \"split this into steps\", \"figure out what to build\". Clarifies the goal, splits it into subtasks, writes a plan file, and hands each subtask to the change workflow. Decisions are made by the user (default) or by a separate decider agent when the user says \"you decide\", \"decide yourself\" or \"ty decydujesz\"."
---

Read and follow `${CLAUDE_PLUGIN_ROOT}/common/skills/plan-task.md`.
Resolve skills/, agents/ and references/ from `${CLAUDE_PLUGIN_ROOT}/common/`. Read applicable CLAUDE.md and AGENTS.md files. Ask via AskUserQuestion when the batch fits, otherwise use plain text.
Invoke installed skills by plugin:skill name.
For delegated decisions, read `${CLAUDE_PLUGIN_ROOT}/claude/decider-model.md` and start task-planner:decider with fresh context.
