# review-loop

**Get bugs fixed and missing functionality built without prompting for every fix.** Tell Claude Code or Codex CLI what to build. A small edit gets a quick check. For larger changes, two reviewers independently check the code and the original requirements. The finisher addresses their findings, then both reviewers verify the result.

Imagine a test that confirms a payment reminder shows the right amount. It passes even if opening the preview sends a real email. One reviewer checks how the code works. The other checks your requirement that reminders stay as drafts.

[Install](#install) · [See it in action](#automatic-review) · [Review depth](#review-depth) · [Request a review](#choose-where-to-start) · [Settings](#what-changes-in-your-project)

## Install

You can use this plugin on its own. Run the commands for your client.

**Codex CLI** · Requires Node.js 20 or newer and Git.

```bash
npx github:u13/ai-plugins install codex review-loop
```

Start a new Codex session. Review and trust the `review-loop` hook when prompted or open `/hooks`. Codex skips automatic review until you trust the hook. Check it again if an update prompts you.

**Claude Code** · Automatic review requires Node.js 20 or newer. Add the marketplace once, then install the plugin.

```bash
claude plugin marketplace add u13/ai-plugins
claude plugin install review-loop@u13
```

Start a new Claude Code session with the plugin enabled. [Installation options and updates](../../README.md#install)

## Automatic review

Ask for a change in plain language.

> Add a preview to the invoice reminder editor. Opening it must never send or queue an email.

Before editing, `review-loop` chooses a [review depth](#review-depth) and explains why. For this feature, it implements the preview, runs the project’s checks and sends the change to two reviewers in parallel.

| Role | What they do |
|---|---|
| Code reviewer | Looks for bugs, security risks, performance issues, data loss and missing tests. |
| Delivery auditor | Checks each requirement against the implementation and flags missing behavior or work outside the agreed scope. |
| Finisher | Fixes bugs, completes missing parts of the task, adds or repairs tests and reruns the project’s checks. |

### From finding a bug to verifying the fix

> **Major issue · Preview queues a real email.** Opening the preview calls the same save action as the Send button. That action adds a delivery job.
>
> **Missing test** — The existing test checks the draft text. It never checks the queue.

The finisher separates saving a draft from scheduling delivery and adds a test that opens the preview and checks that the email queue stays empty. Both reviewers then check the revised code and the original requirement again.

**Approval takes two checks.** The code reviewer must approve the changes and the delivery auditor must confirm that every requirement is met. If a fix needs a decision, the plugin asks you. If a reviewer is unavailable or the loop reaches its fix limit, you see what remains open and why.

## Review depth

The plugin chooses a level for each change you ask the assistant to make, including follow-ups. If the work grows or touches a riskier area, it adds the missing checks.

| Level | Typical changes | What runs |
|---|---|---|
| `light` | Typos, comments, formatting, small documentation edits | The assistant checks the edit against your request and runs relevant checks itself. |
| `standard` | New features, UI, shared code or changes across several files | Clarify open questions, implement, run checks and both reviews, then make up to one round of fixes. |
| `strict` | Authentication, payments, migrations, secrets, dependencies, public APIs, deployment or data deletion | Review the plan before editing, then run checks and both reviews with up to three rounds of fixes. |

Say **“quick”** or **“full review”** to override the depth for one change. The plugin asks before lowering the level on a high-risk change. It reports any issues left when it reaches the fix limit.

## Choose where to start

Use a command when you want a specific check. For example, if you edited files yourself or a teammate sent you a patch, ask for a review of that existing change. Automatic review covers changes requested in the assistant session.

| What you have | Codex CLI | Claude Code | What happens |
|---|---|---|---|
| A plan or an idea for a change | `$review-loop:preflight` | `/review-loop:preflight` | Check the plan, return a verdict and wait. No implementation. |
| A change you want built | `$review-loop:change-workflow` | `/review-loop:change-workflow` | Implement it and run checks appropriate to the risk. |
| A change already in your project | `$review-loop:review` | `/review-loop:review` | Review it, fix findings and check the result again. |

Add your request after the skill name. A sentence, a plan file or a checklist is enough. If you’re working without Git, include the files you changed.

### Try a review without edits

**Codex CLI**

```text
$review-loop:review Review only, no edits. Reminders must stay as drafts. Can opening a preview send or queue email? Show me the evidence and any missing tests.
```

**Claude Code**

```text
/review-loop:review Review only, no edits. Reminders must stay as drafts. Can opening a preview send or queue email? Show me the evidence and any missing tests.
```

Replace the reminder rule with a requirement from your project. The more specific you are about what must happen and what must never happen, the easier it is to spot a gap.

## What changes in your project

Reviews appear in the conversation. `preflight` stops at the checklist and verdict. **`review` and `change-workflow` can edit project files.** Use “review only, no edits” when you want a report. The plugin creates no separate review folder and won’t commit or push unless asked.

The defaults work without configuration. For projects with specific requirements, set these [project preferences](../../README.md#project-settings) in `.u13/config.md`.

| Setting | Default | Example |
|---|---|---|
| `level` | `auto` | `strict` checks the plan before each change. |
| `gates` | `auto` | `pnpm lint && pnpm test` runs your chosen checks. |
| `docs_edit` | `propose` | `auto` allows documentation updates. |

## Check tomorrow’s work against today’s decisions

With [project-memory](../project-memory/README.md), a decision like **D-014 · Drafts only** stays available across sessions. A later review can check the code against it. The finisher reports the decisions it followed and any deferred work. The main assistant saves progress and backlog items once, even after several rounds of fixes.

With [task-planner](../task-planner/README.md), each step arrives with its own acceptance checklist. Try “Review the invoice plan before we start. Flag any step that could contact a client.”

[See the complete workflow](../../README.md#how-the-plugins-work-together)
