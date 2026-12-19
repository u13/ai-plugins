---
name: plan-task
description: "Use at the start of a larger or unclear task - a feature, an idea, a migration, \"plan this\", \"split this into steps\", \"figure out what to build\". Clarifies the goal, splits it into subtasks, writes a plan file, and hands each subtask to the change workflow. Decisions are made by the user (default) or by a separate decider agent when the user says \"you decide\", \"decide yourself\" or \"ty decydujesz\"."
---

Read and follow `../../../common/skills/plan-task.md` relative to this SKILL.md.
Resolve skills/, agents/ and references/ from that common/ directory. Follow applicable AGENTS.md files. Use the available question tool or a numbered list in chat.
Resolve other skills by their installed plugin:skill name. Read their SKILL.md and follow it with the requested input.
For delegated decisions, spawn the native u13-decider subagent without conversation history. Use the session model and leave decider_model untouched.
