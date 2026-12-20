# idea-refiner

**Turn a rough idea into a brief you’re ready to build from.** Use Claude Code or Codex CLI to explore alternatives, decide what belongs in the first release and spot expensive assumptions before writing code.

| If you’re wondering… | What you’ll work out |
|---|---|
| Who would actually use this? | The person, the problem and how they handle it today. |
| Is there a simpler way? | What you could reuse, test manually or leave out altogether. |
| Can we build it with what we have? | Time, budget, tools, outside services and the risks worth checking first. |
| How do we know the first version works? | A clear scope and success criteria a teammate can verify. |

You can start with one sentence. You’ll get a written brief you approve, and you can pause partway through and resume later.

[Install](#install) · [Try an idea](#try-it-with-an-idea) · [Stress-test it](#stress-test-the-first-release) · [See a sample brief](#what-gets-saved)

## Install

You can use this plugin on its own. Run the commands for your client.

**Codex CLI** · Requires Node.js 20 or newer and Git.

```bash
npx github:u13/ai-plugins install codex idea-refiner
```

**Claude Code** · Add the marketplace once, then install the plugin.

```bash
claude plugin marketplace add u13/ai-plugins
claude plugin install idea-refiner@u13
```

Start a new session in your project. [Installation options and updates](../../README.md#install)

## Try it with an idea

**Codex CLI**

```text
$idea-refiner:refine-idea I want small teams to invite coworkers into a shared workspace. We have two weeks for the first release. What should we build first?
```

**Claude Code**

```text
/idea-refiner:refine-idea I want small teams to invite coworkers into a shared workspace. We have two weeks for the first release. What should we build first?
```

If you have customer feedback, an existing product or a hard constraint, mention it. The skill reads available project context and saved decisions before asking questions.

## Work through a real choice

“Invite coworkers” could mean a link anyone can forward, an invitation for a specific email address or automatic access for everyone at a company. The choice affects who gets in, how much work is involved and what could go wrong.

You’ll get a short summary of the idea, then a few questions at a time, usually about five. Each comes with options, trade-offs and a recommendation. For example, the first round might include this question.

> **Who should be able to invite someone?**
>
> - **Workspace owners only.** A clear starting point for a two-week release if owners already manage access.
> - **Owners and admins.** Useful when someone else handles onboarding.
> - **Any member.** Easier to grow a team, but you’ll need to decide how to prevent unwanted invitations.

Answer in your own words, choose the recommendation or use one of these replies.

| Say | What happens |
|---|---|
| “Discuss” | Compare trade-offs before choosing. |
| “You decide” | Delegate one routine choice. You can revisit it in the final summary. |
| “I don’t know” | Find a way to test it or decide when to revisit it and what can wait. |

You still confirm the core idea, audience, pricing, public messaging, security, privacy, legal matters, paid services and hard-to-reverse choices. In this example, **you approve who gets access**. If questions remain after three rounds, you can continue, set items aside or pause.

## Stress-test the first release

Before final approval, independent reviewers check the draft for contradictions, missing decisions and simpler alternatives. If independent review is unavailable, the skill tells you it reviewed its own draft. What if the owner revokes an invitation after the recipient opens the link? What happens if the same person is invited twice?

The review adapts to what you’re making.

| Project | Questions worth checking |
|---|---|
| Commercial product | What evidence supports demand? How will you reach users? What does it cost to run? |
| Internal tool | Which part of today’s process takes time? Who has to adopt the change? |
| Open source | What do existing projects already solve? Who will maintain this one? |
| Hobby or learning project | What can you finish with your time and tools? What do you want to learn? |

Important findings come back as questions. Smaller risks appear in the summary. Market claims include sources or an `unverified` label. For the invitation example, you could test the owner-only rule by asking a team who actually handles onboarding. If you want to go straight to final approval, say “skip stress-test.”

## What gets saved

After the first analysis, the skill creates `.u13/briefs/<date>-<topic>.md` and updates it after each round. The brief includes the goal, scope, risks, decisions, services you’ll need and items you’ve set aside. Here’s a sample excerpt after you’ve chosen the invitation rules.

| Part of the brief | Agreed scope |
|---|---|
| First release | An owner invites one coworker by email. The coworker signs in and joins that workspace. |
| Out of scope | Public links and automatic access by company domain. |
| Success criteria | Only the intended account can join. A revoked invitation grants no access. |
| Revisit later | Consider bulk invites when a customer needs to onboard a whole department. |

The file stays a draft until you approve the final summary. The skill writes the brief in your conversation language unless you set `language` in [project settings](../../README.md#project-settings). It writes no code.

## Resume or move into planning

To continue later in either client, ask **“Resume the workspace invitation brief in `.u13/briefs/`. Show me which choices still need my answer.”**

If you started a draft in the old `.u13/brief/` folder, the refiner can still find it. When you resume work, it moves that draft to `.u13/briefs/` on the next save. Other files stay where they are.

You can share the approved brief as it stands. With [task-planner](../task-planner/README.md), ask for a step-by-step plan using the brief as confirmed requirements. With [project-memory](../project-memory/README.md), the decisions and deferred ideas are also available to future sessions.

[See how the plugins work together](../../README.md#how-the-plugins-work-together)
