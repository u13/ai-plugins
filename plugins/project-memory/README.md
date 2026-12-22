# project-memory

**Pick up where you left off in Claude Code or Codex CLI, even after a session restart.** As you work, the assistant automatically saves progress, decisions and deferred tasks in your project. A fresh session checks those notes before picking up the work.

| When you come back and wonder… | Project memory gives you |
|---|---|
| Where did I stop? | The last completed step, work in progress, blockers and what to do next. |
| Why did we choose this approach? | The decision, its reason and any earlier decision it replaced. |
| What did we agree to fix later? | A prioritized backlog, including findings deferred during review. |
| Haven’t we solved this before? | A short record of the cause and fix for problems worth remembering. |

Install once. Each project keeps its own history in `.u13/memory/`. You can start in Claude Code, close the session and resume in Codex using the same files.

[Install](#install) · [Try a restart](#try-a-session-restart) · [What gets recorded](#what-gets-recorded) · [Check memory](#check-project-memory) · [Import notes](#import-existing-notes)

## Install

You can use this plugin on its own. Run the commands for your client.

**Codex CLI** · Requires Node.js 20 or newer and Git.

```bash
npx github:u13/ai-plugins install codex project-memory
```

Start a new Codex session in the project root. Review and trust all three `project-memory` hooks when prompted or open `/hooks`. They load your memory instructions and check edits. Codex skips untrusted hooks. Review them again if an update prompts you.

**Claude Code** · The memory checker requires Node.js 20 or newer. Add the marketplace once, then install the plugin.

```bash
claude plugin marketplace add u13/ai-plugins
claude plugin install project-memory@u13
```

Start a new Claude Code session in the project root with the plugin enabled. [Installation options and updates](../../README.md#install)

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
| You finish or drop a backlog item | `BACKLOG.archive.md` | The original item, its ID, any detail link and the date it was completed or dropped. |
| You ship a release, deliver a major feature or finish a migration | `HISTORY.md` | One dated milestone per significant outcome. |
| You verify the cause of a costly, risky or recurring problem | `LESSONS.md` | When to watch for it and what to do next time. |

**Backlog IDs stay with the work.** Suppose B-042 is the bug where Copy ignores your edits. The assistant keeps a short action in `BACKLOG.md` and saves the steps to reproduce it in `backlog/B-042.md`. When you fix the bug, the entry moves to `BACKLOG.archive.md` and the link still works. If it comes back, the new item gets a fresh ID and refers to B-042.

Longer decision explanations go in `decisions/` and lesson details go in `lessons/`. You can open them when you need the full story.

### When the project grows

Decisions and backlog items start in recording order. Before either file grows past 150 lines, the assistant splits that file by area. You can still open `DECISIONS.md` or `BACKLOG.md` first. Once split, it lists each area, when its file was created and what it covers. New entries go at the end of the relevant area file. Existing IDs and detail links stay the same.

**Global decisions apply across the project.** For example, every screen might need to support translation. The assistant checks those rules on every task. For account deletion, it also checks related areas such as billing and data retention, then searches across active notes for other constraints. A rule stays active until it’s replaced or no longer applies, however old it is.

Before sharing split notes, make sure everyone has [updated the u13 plugins they use](../../README.md#install). Older versions can miss records in area files. If you use chat with attached files, include the area files alongside their index.

### What belongs in history?

Open `HISTORY.md` to see **what changed for the project**. Open `BACKLOG.archive.md` to find out **what happened to a particular task**.

Suppose you finish the reminder editor (B-041), fix Copy (B-042) and align the toolbar buttons (B-043). All three items move to the archive. Together, the editor and Copy fix let freelancers use their own wording for reminders. That’s one milestone.

```text
M-012 | 2026-12-21 | Freelancers can edit and copy payment reminders (B-041, B-042)
```

The alignment fix can appear in the five recent completions in `STATUS.md`. When it rolls off that list, you can still find B-043 in the archive. Routine maintenance and dropped items stay out of history. A major change can earn a milestone even if it never appeared in the backlog.

## Check project memory

Suppose you decide to let freelancers send reminders from the app. **D-014 still explains why the original editor only created drafts.** The assistant records the new decision under a fresh ID and moves D-014 to the archive with a link to its replacement.

The main assistant collects decisions and deferred work from other agents and writes the notes. When the assistant edits memory, the checker flags problems so they can be corrected while the work is still fresh.

| What the checker finds | What to do |
|---|---|
| An ID appears twice, a decision was rewritten or removed, or an entry has invalid fields | Restore the original decision, give a replacement its own ID or correct the entry format. |
| A backlog item disappeared or a closed ID was reused | Restore the original item, archive it if closed and give new work an ID above the highest active or archived number. |
| A backlog file is in `decisions/` | Check which item it belongs to, move it to `backlog/` and update its link. Keep both files if the destination already exists. |
| A detail link is broken or an entry exceeds 300 characters | Repair the link or move the explanation into a detail file. |
| An active decision or backlog file exceeds 150 lines | Ask the assistant to split it by area. Keep all active items. |
| Status exceeds 80 lines or lessons exceed 60 | Ask the assistant to compact the notes while keeping the history intact. |

To check existing notes after a manual edit or a merge, run **`$project-memory:memory-lint`** in Codex or **`/project-memory:memory-lint`** in Claude Code. The check reports issues without changing your notes.

**Using Claude Desktop?** The Claude skill includes its own copy of the checker. If your session can run Node.js and read the skill folder and project files, ask it to check each project separately. Look for a report for each project, including whether the checker could compare decisions with Git. [Check client compatibility](../../README.md#compatibility).

If the checker can’t run, the assistant can do a **manual review** of visible notes. A project marked **Not checked** needs files. Attach the relevant Markdown files from `.u13/memory/` or paste a redacted excerpt. Include each index, its area files and its archive to check for duplicate IDs. Include an earlier copy to check for rewritten decisions or missing backlog items. A manual review doesn’t monitor your local project or save changes.

Automatic checks compare memory before and after supported edits, even without Git. They temporarily store IDs and fingerprints in local plugin data. The manual check compares decisions and backlog entries with the latest Git commit when available. Without an earlier version, it can check the current files but cannot reconstruct past edits.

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

The skill saves notes in `.u13/memory/` and adds a guide at `.u13/README.md` if it’s missing. To share context with teammates or work on another computer, include the notes you want to share when you sync the project. Keep credentials and sensitive client details out of them.

## Import existing notes

Run `$project-memory:memory-init` in Codex or `/project-memory:memory-init` in Claude Code. The skill looks for existing notes, decision logs and to-do lists. It shows you what it found and asks before importing.

Your originals stay untouched. You get a summary of what was copied and what was left out. If `.u13/memory/` already exists, the skill shows its contents and stops. Use `memory-update` to add individual items.

## Put past decisions to work

Pair with [review-loop](../review-loop/README.md) to check a change against D-014 next week. If a review finds an issue you want to tackle later, you can find it in the backlog when you return.

[idea-refiner](../idea-refiner/README.md) can build on questions you’ve already settled. [task-planner](../task-planner/README.md) reads the current status and records progress as each step finishes.

[See how the plugins work together](../../README.md#how-the-plugins-work-together) · [Project settings](../../README.md#project-settings)
