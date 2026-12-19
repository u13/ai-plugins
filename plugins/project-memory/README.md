# project-memory

**Pick up where you left off in Claude Code or Codex CLI, even after a session restart.** As you work, the assistant automatically saves progress, decisions and deferred tasks in your project. A fresh session checks those notes before picking up the work.

| When you come back and wonder… | Project memory gives you |
|---|---|
| Where did I stop? | The last completed step, work in progress, blockers and what to do next. |
| Why did we choose this approach? | The decision, its reason and any earlier decision it replaced. |
| What did we agree to fix later? | A prioritized backlog, including findings deferred during review. |
| Haven’t we solved this before? | A short record of the cause and fix for problems worth remembering. |

Install once. Each project keeps its own history in `.u13/memory/`. You can start in Claude Code, close the session and resume in Codex using the same files.

[Install](#install) · [Try a restart](#try-a-session-restart) · [What gets recorded](#what-gets-recorded) · [Import notes](#import-existing-notes)

## Install

You can use this plugin on its own. Run the commands for your client.

**Codex CLI** · Requires Node.js 20 or newer and Git.

```bash
npx github:u13/ai-plugins install codex project-memory
```

Start a new Codex session. Review and trust the `project-memory` hook when prompted or open `/hooks`. Codex skips automatic memory until you trust the hook. Check it again if an update prompts you.

**Claude Code** · Add the marketplace once, then install the plugin.

```bash
claude plugin marketplace add u13/ai-plugins
claude plugin install project-memory@u13
```

Start a new Claude Code session with the plugin enabled. [Installation options and updates](../../README.md#install)

## Try a session restart

Already have project notes to bring over? [Import them](#import-existing-notes) before your first update. Otherwise, just get to work.

### 1. Make a decision as you work

> Keep reminders as drafts. The freelancer decides when to send them. Finish the editor first and leave saved tone preferences for later.

The assistant records the drafts-only decision, puts tone preferences on the backlog and updates the status as work progresses. The first update creates `.u13/memory/`. You can open the Markdown files to see exactly what was saved.

### 2. Open a fresh session

Open the same project in either client. You can ask **“Where did we leave off?”** or go straight to **“Continue with the editor.”** The assistant checks the saved status and relevant decisions automatically.

For an invoicing app, the answer might look like this.

> **Done** — Paid invoices no longer appear in the overdue list. The date tests pass.
>
> **In progress** — You can edit a reminder. The Copy button still copies the original text.
>
> **Decision D-014** — Drafts only. The freelancer decides when to send each reminder.
>
> **Open question** — What happens if a payment arrives while the editor is open?
>
> **Next step** — Make Copy use the edited text and add a regression test. The payment question can wait.

Now you can say **“Continue with the Copy button. Keep D-014 in effect.”** If the session ended unexpectedly, you can resume from the last saved update. Anything discussed only in chat may still need to be recorded.

## What gets recorded

The skill saves short notes when something affects future work. It skips ordinary conversation. You can also ask directly, for example “Log this decision” or “Move saved tone preferences to the backlog.”

| When | File in `.u13/memory/` | What changes |
|---|---|---|
| You finish a step, pause partway through or encounter a blocker | `STATUS.md` | Current work, next steps, blockers and the five most recent completions. |
| You make a decision that affects future work | `DECISIONS.md` | A short entry with a stable ID and a reason when useful. |
| You change your mind | `DECISIONS.archive.md` | The previous decision moves here with a reference to its replacement. |
| You defer an idea or a review finding | `BACKLOG.md` | An action and priority. P0 blocks release, P1 is next up and P2 can wait. |
| You finish a milestone | `HISTORY.md` | A dated record of the result. |
| You verify the cause of a costly, risky or recurring problem | `LESSONS.md` | When to watch for it and what to do next time. |

Longer explanations go in `decisions/` or `lessons/` when needed. That keeps the current status short even on a project you’ve worked on for years.

## Save a specific stopping point

You can also ask for a checkpoint yourself. This is useful if you’re about to switch projects and want to leave a precise next step.

**Codex CLI**

```text
$project-memory:memory-update Save where we stopped. The editor works, but Copy still uses the original text. Start there next time.
```

**Claude Code**

```text
/project-memory:memory-update Save where we stopped. The editor works, but Copy still uses the original text. Start there next time.
```

The skill edits only `.u13/memory/`. To share context with teammates or work on another computer, include the notes you want to share when you sync the project. Keep credentials and sensitive client details out of them.

## Import existing notes

Run `$project-memory:memory-init` in Codex or `/project-memory:memory-init` in Claude Code. The skill looks for existing notes, decision logs and to-do lists. It shows you what it found and asks before importing.

Your originals stay untouched. You get a summary of what was copied and what was left out. If `.u13/memory/` already exists, the skill shows its contents and stops. Use `memory-update` to add individual items.

## Put past decisions to work

Pair with [review-loop](../review-loop/README.md) to check a change against D-014 next week. If a review finds an issue you want to tackle later, you can find it in the backlog when you return.

[idea-refiner](../idea-refiner/README.md) can build on questions you’ve already settled. [task-planner](../task-planner/README.md) reads the current status and records progress as each step finishes.

[See how the plugins work together](../../README.md#how-the-plugins-work-together) · [Project settings](../../README.md#project-settings)
