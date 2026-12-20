// Generated from common/ensure-readme.mjs by scripts/generate.mjs.
import { lstatSync, writeFileSync } from 'node:fs'

const readme = `# Project notes

The [u13 plugins](https://github.com/u13/ai-plugins) use this folder to pick up work across sessions in Claude Code and Codex. You can read these Markdown files without installing anything.

**Picking up a task?** Start with \`memory/STATUS.md\` if it exists. It lists what’s done, what’s blocked and what to do next. For a specific task, open its plan and look for the first unchecked step.

## What goes here

Files appear as you use the plugins. Your project may have only some of them.

| Path | What you’ll find |
|---|---|
| \`briefs/\` | \`idea-refiner\` saves one brief per idea, including the goal, agreed scope and questions still open. |
| \`plans/\` | \`task-planner\` tracks steps, dependencies and acceptance checks as work progresses. |
| \`memory/\` | \`project-memory\` keeps the current status, decisions and their reasons, backlog, milestones and lessons. |
| \`config.md\` | Optional [project settings](https://github.com/u13/ai-plugins#project-settings) such as review depth and who makes decisions. |

\`review-loop\` reports in chat. With \`project-memory\` enabled, decisions and deferred work from a review can also appear in \`memory/\`.

## What to commit

Commit this guide and the notes your team needs to continue the work. Share \`config.md\` only if its preferences should apply to everyone. Keep personal drafts local and check for secrets or sensitive client details before sharing.

You can edit this guide. The plugins leave an existing README untouched.
`

// Only run after a successful project write. Never follow a redirected .u13 directory.
if (lstatSync('.u13', { throwIfNoEntry: false })?.isDirectory()) {
  try {
    writeFileSync('.u13/README.md', readme, { flag: 'wx' })
  } catch (error) {
    if (error.code !== 'EEXIST') throw error
  }
}
