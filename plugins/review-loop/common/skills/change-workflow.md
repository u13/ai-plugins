# Change workflow

Coordinate each requested change from intent through verification. Start before the first edit, including on follow-ups. When a planner is driving the work, run once per approved step. Only the main agent coordinates reviewers and asks the user questions. Keep fixes inside the current loop.

For a request to review an existing change, follow `skills/review.md`. For a plan check alone, follow `skills/preflight.md`. These modes can reuse setup without starting implementation.

## 1. Establish scope
- Read project instructions and optional `.u13/config.md` (see `references/config.md`). If project memory exists, check status and relevant active decisions and lessons.
- Take intent from the request, plan or checklist. Identify the acceptance criteria. Separate existing edits from this task using git status and diffs, including staged and new files. Without git, track files created, modified and deleted in the plan or your notes.
- Pick the level with `references/levels.md`. Give the level and reason in one line. For a tiny edit, include this in the final report.

## 2. Check the plan when required
Follow the level table. If preflight is required, start `preflight-reviewer` before editing. Resolve questions and repeat until `GO` or `STOP`. On `STOP` or a missing required reviewer, report the blocker and wait. Keep the approved checklist.

## 3. Implement and verify
- Implement only the agreed scope. Update the changed file list as you go. If the risk increases, pause before making higher-risk edits and run any newly required preflight.
- Reclassify from the actual changes, including after fixes. Only go up. Run any missing steps and disclose a late preflight. Run the project's relevant checks per `gates`. Report failures and unavailable checks.
- For light changes, inspect the diff against the request yourself. For standard and strict changes, follow the finish loop in `references/verdicts.md`. Pass each reviewer the intent, earlier answers, acceptance criteria, changed files and report language. Never claim approval from a missing reviewer.

## 4. Report and save progress
Report the outcome, checks, review verdicts if applicable, remaining issues and recommended doc updates in the configured language. Edit requested docs directly. Propose additional doc changes unless `docs_edit: auto`. Never commit or push unless asked.

Before returning, if `project-memory` is installed, use its `memory-update` skill for new decisions, progress, blockers and deferred findings. Respect read-only requests and memory opt-outs. Skip events already recorded.

## Questions at any stage
Collect questions from all reviewers in one batch, remove duplicates and include options and recommendations. Resolve unknowns before the affected step. Flag any real credential requirement before that step.
- `decisions: manual` (default) — ask the user, wait and pass answers back to the reviewer.
- `decisions: delegate` or “you decide” — use the task-planner plugin’s `plan-task` skill in delegation-only mode. Ask the user about escalations or if delegation is unavailable.
