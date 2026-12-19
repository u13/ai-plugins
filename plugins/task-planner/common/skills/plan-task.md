# Plan task

Turn a task or idea into a clear plan with subtasks, then execute it step by step. Small tasks skip this skill entirely: if the request is clear and fits one change, go straight to the `review-loop` plugin’s `change-workflow` skill when available (otherwise implement directly).

When another workflow requests delegation only, apply `references/decision-modes.md` and return decisions and escalations. Skip planning and implementation.

## 1. Intake
Restate the goal in 1-3 lines. Read project context: instructions, and if present `.u13/memory/STATUS.md`, active `DECISIONS.md` entries for the area, `BACKLOG.md`, `.u13/config.md`.

## 2. Decision mode
- **manual** (default): decisions go to the user.
- **delegate**: used when the config says `decisions: delegate`, or when the user says things like "you decide", "decide yourself", "autopilot", "ty decydujesz", "sam zdecyduj" for this task. Applies to this task only unless the config says otherwise.

Delegation and escalation rules are in `references/decision-modes.md`. Read it before the first delegated decision.

## 3. Clarify - one batch
List everything unclear that changes what gets built: scope in/out, users, constraints, acceptance, dependencies, risks. Ask in ONE round, each question with options and your recommendation.
- manual: ask the user.
- delegate: send the questions to `decider`. Ask the user about escalations or if delegation with fresh context is unavailable.
Never fill a gap with a guess. If a requirement needs a real API key or credential, flag exactly which and at which step.

## 4. Decompose (only when the task is big)
Split when any holds: more than one independent deliverable, several layers (data, API, UI), more than about 5 files in different areas, or it will not fit one session. Otherwise keep a single task with an acceptance list.
Each subtask gets: ID `T-<n>`, goal, scope in/out, dependencies, size (S/M/L), acceptance criteria, and a risk hint. Use `strict` for a subtask that touches schema or migrations, auth, payments or quotas, secrets, dependencies, CI/deploy, a public API, data deletion, or security-sensitive code; `standard` for other features, 3 or more files, or UI; `light` for tiny edits, docs and comments. Keep subtasks independently reviewable and in dependency order.

## 5. Write the plan file
Create `.u13/plans/<YYYY-MM-DD>-<slug>.md` from `references/plan-template.md`. The slug is 2-5 words in lowercase ASCII letters, digits and hyphens only (transliterate or drop accents and any other characters), so the name is valid on every operating system. It is also the source of intent for the review loop and holds the change manifest. Show the user a short summary (not the whole file) with the open decisions.

## 6. Go
manual: wait for the user's go. delegate: proceed unless something was escalated. Then for each subtask in order:
- run `change-workflow` with the subtask as intent (or implement it directly if that plugin is missing),
- tick its checklist in the plan file and update the manifest,
- if `project-memory` is installed, run `memory-update` for decisions, status and deferred items that the review loop has not already recorded.
Report after each subtask in two lines, and at the end summarise outcomes and what is left.

If a subtask reveals that the plan is wrong, stop, update the plan file, and tell the user why before continuing.
