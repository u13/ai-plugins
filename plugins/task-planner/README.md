# task-planner

**Turn a large request into steps you can review, approve and finish across sessions.** Claude Code or Codex CLI can work through the plan with you, keeping the checklist current as the code changes.

| When a task feels too big… | What the planner gives you |
|---|---|
| You’re unsure where to start. | An order of work that accounts for dependencies and risks. |
| You keep getting interrupted by questions. | One round of open decisions up front, with options and recommendations. |
| “Done” means something different to everyone. | A checklist for each step with specific ways to verify the result. |
| Work spans several sessions. | A saved plan showing completed steps, changed files and what’s left. |

Use it for a feature that crosses the database, API and UI, a migration you need to stage, or a release you want to review in pieces. Small, clear requests can go straight to implementation.

[Install](#install) · [See a sample plan](#see-the-work-before-you-approve-it) · [Who decides](#who-decides) · [Resume work](#follow-progress-and-resume-later)

## Install

You can use this plugin on its own. Run the commands for your client.

**Codex CLI** · Requires Node.js 20 or newer and Git.

```bash
npx github:u13/ai-plugins install codex task-planner
```

**Claude Code** · Add the marketplace once, then install the plugin.

```bash
claude plugin marketplace add u13/ai-plugins
claude plugin install task-planner@u13
```

Start a new session in your project. [Installation options and updates](../../README.md#install)

## Try a plan before changing code

**Codex CLI**

```text
$task-planner:plan-task Let workspace owners invite coworkers by email. Only the invited account can join. Owners must be able to revoke an invite. Stop after writing the plan.
```

**Claude Code**

```text
/task-planner:plan-task Let workspace owners invite coworkers by email. Only the invited account can join. Owners must be able to revoke an invite. Stop after writing the plan.
```

Already have a specification or an approved [idea-refiner](../idea-refiner/README.md) brief? Include its path and say “Treat this as the confirmed requirements.” The planner checks your project and any recorded decisions before asking what’s still open.

## See the work before you approve it

For workspace invitations, the planner might ask how long a link should last, whether resending replaces the old link and what to show someone who signs in with the wrong account. You get the questions together so you can see how the answers affect each other.

Suppose you choose a seven-day expiry and one active invitation per address. The plan might look like this.

| Step | Depends on | How you’ll verify it |
|---|---|---|
| T-1 · Create and revoke invitations | — | Only owners can invite. Resending invalidates the previous link. |
| T-2 · Accept an invitation | T-1 | Only the intended account can join. Expired and revoked links grant no access. |
| T-3 · Build the invitation screen | T-1 | Owners can see pending invitations, resend them and revoke access before acceptance. |
| T-4 · Test the complete flow | T-2, T-3 | Invite a coworker, revoke the invitation while the link is open and verify that joining fails. |

You can spot a missing requirement before implementation. For example, “Add a test for an invitation opened in two browser tabs. Accepting it twice must never create two memberships.”

## Who decides

| What you want | What to say | When implementation starts |
|---|---|---|
| A plan to share or review | “Stop after writing the plan.” | Only when you ask to continue. |
| Control over each open decision | Describe the task. This is the default. | After you answer the questions and give the go-ahead. |
| Help with routine, reversible choices | “You decide.” | As soon as any questions that need your input are settled, without a separate go-ahead. |

In delegated mode, a separate agent weighs the options against the project’s conventions and past decisions. You can find its choices by searching for `[delegated]` in the plan or project memory.

**You still decide** matters involving money, credentials, security, privacy, legal obligations, public wording, irreversible actions or conflicts with previous decisions. For invitations, the planner can follow your existing test conventions, but it will ask before widening access. Uncertain choices also come back to you.

To keep a preference across sessions, set `decisions` to `manual` or `delegate` in [project settings](../../README.md#project-settings). Claude Code asks once which model should handle delegated decisions and stores `decider_model` in `.u13/config.md`. Codex uses the session model.

## Follow progress and resume later

For larger tasks, the planner writes `.u13/plans/<date>-<topic>.md` before changing code. It records the scope, dependencies, open decisions and acceptance checklists. Once work begins, it checks off completed items, tracks changed files and reports after each step.

If something invalidates the plan, the planner pauses, updates the file and explains why. You can also set your own stopping point.

> Implement T-1 only. Run its checks, update the plan and stop so I can review the changes.

In a new session, open the same project in either client and ask this.

> Read the invitation plan in `.u13/plans/`. Verify the completed steps against the current code, then continue with the first unfinished step whose dependencies are met.

## Get each step reviewed

The plan is enough to work from on its own. Add [review-loop](../review-loop/README.md) to check each step against its acceptance criteria. For a change to permissions, that includes checking the plan before implementation.

Add [project-memory](../project-memory/README.md) to keep decisions, status and deferred work available beyond this plan. When you revisit onboarding months later, the next session can look up why invitations are restricted to owners.

[See how the plugins work together](../../README.md#how-the-plugins-work-together)
