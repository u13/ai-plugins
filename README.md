# u13 / ai-plugins

**Workflow plugins for Claude Code and Codex CLI.** Keep context across sessions, catch and fix gaps in AI-written code, clarify a rough idea or plan a large change in steps.

| What’s getting in your way? | Plugin | How it helps |
|---|---|---|
| How do I pick up where I left off in a new session? | [**project-memory**](plugins/project-memory/README.md) | Automatically save progress, decisions, blockers and backlog. Pick up where you left off, even when you switch clients. |
| The tests pass, but did the AI build what I asked for? | [**review-loop**](plugins/review-loop/README.md) | Automatically check each change against your request, fix bugs and missing behavior, then verify the fixes. |
| Which parts of my idea belong in the first release? | [**idea-refiner**](plugins/idea-refiner/README.md) | Explore alternatives, challenge assumptions and agree on a brief before writing code. |
| How do I split a large task into changes I can verify? | [**task-planner**](plugins/task-planner/README.md) | Break it into ordered steps, define how to verify each one and track progress as you build. |

**For everyday development, start with `project-memory` and `review-loop`.** Ask for a change as usual. The plugins choose how closely to review it and save what the next session needs.

Each plugin works independently. Install your selection once and use it across projects. Each project keeps its own history.

[Compatibility](#compatibility) · [Install for Codex CLI](#codex-cli) · [Install for Claude Code](#claude-code) · [Try memory and review](#everyday-development) · [Explore the full workflow](#how-the-plugins-work-together) · [Skill commands](#skill-commands) · [Settings](#project-settings)

## Compatibility

For automatic review and memory updates, start **Claude Code or Codex CLI in your project folder** with the plugins and hooks enabled. Both workflows need Node.js 20 or newer. [Check the latest test results](https://github.com/u13/ai-plugins/actions/workflows/test.yml) for Windows, macOS and Linux.

| Where you work | What to expect |
|---|---|
| Claude Desktop or claude.ai | [Check project memory](plugins/project-memory/README.md#check-project-memory) when the session can access Node.js, the bundled checker and your notes. In [separate Chat and Cowork modes](https://support.claude.com/en/articles/13837440-use-plugins-in-claude), Chat runs skills while Cowork also supports hooks and subagents. |
| Codex desktop or cloud | Local sessions can use trusted plugin hooks. [Cloud orchestration](https://learn.chatgpt.com/docs/hooks#hooks-with-cloud-orchestration) skips these hooks, so automatic review and memory updates won’t start through them. |
| Native Windows | Use the same install commands below in PowerShell. Install Git for Windows and Node.js, then open a fresh terminal. For Codex, use the native executable or the official npm installation. No symbolic links or Developer Mode are required by the plugins. |

If PowerShell blocks the npm script launcher, use `npx.cmd` in place of `npx`. If you work in WSL, install the CLI, Git and Node.js in that same environment.

## Install

### Codex CLI

You’ll need Node.js 20 or newer, Git and a recent version of Codex CLI.

**From GitHub**, run one of these commands.

```bash
# Start with project memory and review
npx github:u13/ai-plugins install codex project-memory review-loop

# Or install the whole collection
npx github:u13/ai-plugins install codex
```

For a single plugin, use just its name after `install codex`. Start a new Codex session in your project.

**Enable automatic review and memory.** When Codex asks, review and trust the hooks for the plugins you installed. You can also open `/hooks`. Codex skips untrusted hooks and may ask again after an update. Use `/skills` to see the available commands.

<details>
<summary>Check, update or uninstall Codex plugins</summary>

```bash
npx github:u13/ai-plugins check codex
npx github:u13/ai-plugins update codex
npx github:u13/ai-plugins uninstall codex review-loop
```

Omit the plugin name from the uninstall command to remove all your u13 plugins managed this way. Your saved briefs, plans and project notes stay in place.

</details>

### Claude Code

Add the marketplace once.

```bash
claude plugin marketplace add u13/ai-plugins
```

Run the install command for each plugin you want. Automatic review and project memory require Node.js 20 or newer.

```bash
# Keep project context and review changes
claude plugin install project-memory@u13
claude plugin install review-loop@u13

# Refine ideas and plan larger tasks
claude plugin install idea-refiner@u13
claude plugin install task-planner@u13
```

Start a new Claude Code session in your project. Automatic review and memory are active when the plugins and their hooks are enabled. Open `/plugin` to manage or update plugins.

<details>
<summary>Limit installation to one project or share it with teammates</summary>

By default, the plugins are available across your projects. To change the scope, run both commands from the project folder with the same flag.

| Scope | Who can use it |
|---|---|
| `--scope user` (default) | You, across all projects |
| `--scope local` | You, in this project only |
| `--scope project` | Your team, through the project’s shared Claude Code settings |

For example, to use `review-loop` privately in just one project, run both commands below.

```bash
claude plugin marketplace add u13/ai-plugins --scope local
claude plugin install review-loop@u13 --scope local
```

</details>

## Everyday development

### Ask for a change as usual

> Add a preview to the invoice reminder editor. Reminders must stay as drafts. Let’s leave saved tone preferences for later.

That’s the whole request. **You don’t need to ask for a review or remember to save your progress.**

- **review-loop** chooses the depth before editing. A typo gets a quick check. A new preview gets separate checks for code quality and missing requirements. A change to permissions also gets a plan review before implementation.
- **project-memory** records the drafts-only decision, puts tone preferences on the backlog and updates progress as work reaches a stopping point.

A test might check the preview text and pass while the app quietly queues an email. If the reviewers catch that bug, **the finisher fixes it and adds a test** that checks the queue stays empty. Both reviewers then check the revised code against your original request. You don’t have to turn each finding into another prompt.

```text
project-memory ── saved decisions ──▶ review-loop
               ◀─ deferred findings ─
```

### Pick up where you left off

Open the same project in a new session, even in the other client. Ask **“Where did we leave off?”** The assistant checks the saved status and relevant decisions. If you stopped midway through the editor, you might see something like this.

| | Example handoff |
|---|---|
| Done | The overdue list excludes paid invoices. The date-boundary tests pass. |
| In progress | The reminder editor opens with a draft. Copying the edited text is still unfinished. |
| Decision | Drafts only. Freelancers must approve every message before sending it themselves. |
| Blocked | We still need to decide what happens if a payment arrives while the editor is open. |
| Backlog | Saved tone preferences can wait until after launch. |
| Next step | Finish the Copy button and test that it copies the edited text. |

Now you can say **“Continue with the Copy button. Leave the payment question open.”** You don’t have to find the previous chat or explain the whole feature again.

After an unexpected restart, you can resume from the last saved update. See [what project memory records](plugins/project-memory/README.md#what-gets-recorded).

### When to ask explicitly

Use a [skill command](#skill-commands) when you want to check a plan before committing to it, review a change you made outside the session or save a specific stopping point. For an existing change, try **“Review only, no edits. Can opening the preview queue an email? Show me the evidence.”** The [review guide](plugins/review-loop/README.md#choose-where-to-start) shows how to request findings or fixes.

## How the plugins work together

For a new feature, you can start earlier. Here’s how the same reminder feature could go from a rough idea to a reviewed change you can resume in a fresh session.

### Decide what to build with [idea-refiner](plugins/idea-refiner/README.md)

> Help freelancers follow up on overdue invoices without damaging client relationships.

The refiner asks who should receive a reminder, when an invoice counts as overdue and whether the app should send messages. It offers alternatives and explains the trade-offs. You choose **editable drafts only**. The refiner checks the draft for gaps and marks it ready once you approve it.

### Turn the brief into a checklist with [task-planner](plugins/task-planner/README.md)

> Use the approved brief. Show me the plan before changing code.

The planner separates invoice selection from drafting the message. Each step has a clear test for completion. For example, a paid invoice must disappear from the list, and generating a draft must leave the email queue empty. You can change the plan before giving the go-ahead.

### Finish and verify each step with [review-loop](plugins/review-loop/README.md)

> Build the draft feature from the approved plan.

The planner sends each step through review with its acceptance checklist. Suppose draft generation works, but the overdue list still includes paid invoices. The delivery auditor flags the missing requirement, the finisher adds the filter and both reviewers check the result.

### Resume with [project-memory](plugins/project-memory/README.md)

> Continue with the next unfinished step. What did we decide about sending emails?

The decision and its reason stay with the project. The planner can read them before asking questions, and reviewers can flag changes that conflict with them.

### Useful combinations for everyday work

| What you’re doing | Plugins to use together | Why it helps |
|---|---|---|
| Adding a feature to an existing product | `idea-refiner` + `project-memory` | Start with the decisions you’ve already made. Record new ones and save ideas you set aside. |
| Moving a database in stages | `task-planner` + `review-loop` | Check each step against its own acceptance criteria before moving to the next one. |
| Maintaining a project between releases | `review-loop` + `project-memory` | Check changes against earlier decisions and keep deferred findings on the backlog. |
| Handing off a project to a teammate | `task-planner` + `project-memory` | Share the current plan, completed steps and the reasons behind key choices. |

## What gets saved and when

The plugins create notes as you work. Installing them alone creates no project files. Notes are ordinary Markdown files in the project’s `.u13/` folder. You can read, edit and version them alongside the code.

The first time a plugin saves notes or settings, it adds **`.u13/README.md`** with a guide to the folder and what to share with teammates. Existing projects get the guide on the next save. You can customize it. The plugins never overwrite it.

| Location | When it changes | What you’ll find |
|---|---|---|
| `.u13/briefs/` | After the first analysis and each round of questions | One brief per idea, including scope, risks, decisions and the smallest useful release. Drafts can be resumed. |
| `.u13/plans/` | When a larger task is planned and as each step finishes | Tasks, dependencies, acceptance checklists, progress and changed files. |
| `.u13/memory/` | When progress or blockers change, you settle a decision, defer work or learn a costly lesson | Current status, active decisions, backlog, milestones and lessons. The [memory guide](plugins/project-memory/README.md#what-gets-recorded) shows examples. |
| `.u13/config.md` | When you set project preferences or Claude Code saves your choice of decision model | Optional settings for this project. |

`review-loop` reports in the conversation. The finisher sends decisions and deferred work to the main assistant, which updates project memory once. Completed and dropped backlog items keep their IDs in the archive. [Automatic memory checks](plugins/project-memory/README.md#check-project-memory) flag reused IDs, missing items, overwritten decisions and notes that are getting too long.

Review `.u13/` before sharing it with your team. Keep credentials and sensitive client information out of project notes.

On larger projects, [project-memory organizes decisions and backlog by area](plugins/project-memory/README.md#when-the-project-grows). The assistant checks project-wide rules and searches related areas before starting work. Keep your plugins up to date across clients so they can find the same notes.

## Skill commands

Ask in plain language or use the full skill name below followed by your request. Use the full name when you want a specific workflow. `memory-init` always requires an explicit request.

| Task | Codex CLI | Claude Code |
|---|---|---|
| Refine an idea | `$idea-refiner:refine-idea` | `/idea-refiner:refine-idea` |
| Plan a task | `$task-planner:plan-task` | `/task-planner:plan-task` |
| Implement and review | `$review-loop:change-workflow` | `/review-loop:change-workflow` |
| Check a plan without implementing it | `$review-loop:preflight` | `/review-loop:preflight` |
| Review and fix an existing change | `$review-loop:review` | `/review-loop:review` |
| Record a decision or milestone | `$project-memory:memory-update` | `/project-memory:memory-update` |
| Check memory without editing it | `$project-memory:memory-lint` | `/project-memory:memory-lint` |
| Initialize memory or import notes | `$project-memory:memory-init` | `/project-memory:memory-init` |

## Project settings

**Start with the defaults.** You answer open questions, the review depth follows the risk of each change and the plugins suggest documentation updates. For a single task, say “you decide” to delegate routine planning choices or “full review” for a more thorough check.

For preferences you want to keep, put a block like this at the top of `.u13/config.md`. Include only the settings you want to change.

```yaml
---
language: Polish
decisions: manual
level: strict
gates: pnpm test
---
```

| Setting | Default | When to change it |
|---|---|---|
| `language` | `English` | Choose the language of reports. The refiner writes the brief in your conversation language unless you set this. |
| `decisions` | `manual` | Use `delegate` to let the planner handle routine choices. [Some decisions always come back to you](plugins/task-planner/README.md#who-decides). |
| `level` | `auto` | Choose `light`, `standard` or `strict` to set a [review depth](plugins/review-loop/README.md#review-depth) for the project. |
| `docs_edit` | `propose` | Use `auto` to allow the review workflow to apply documentation updates. |
| `gates` | `auto` | Specify your own check command if automatic detection misses a test or build step. |
| `decider_model` | `ask` | Claude Code asks once when you first delegate. Choose `inherit`, `opus`, `sonnet` or `haiku`. Codex uses the session model. |

## License

[MIT](LICENSE)
