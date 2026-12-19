# Levels

Start with the change itself. Use the risk below by default (`level: auto`). Apply a configured level or a specific user override as described below.

## Classification

**strict** - if ANY of these is true:
- database schema or migrations
- authentication, authorization, permissions
- payments, billing, quotas, credits, pricing logic
- secrets, environment variables, credentials
- adding, removing or upgrading dependencies
- CI/CD, deployment, infrastructure configuration
- public API or contract changes
- data deletion or retention
- security- or privacy-sensitive code (file uploads, parsing untrusted input, crypto, personal data)

**standard** - not strict, and ANY of:
- new feature or behaviour change
- 3 or more files, or more than about 100 changed lines
- shared or core modules
- user-visible UI or copy changes that affect meaning or behavior

**light** - everything else: typos, comments, formatting, docs-only edits, a rename within one file, small config of local tooling. Roughly 2 files or fewer, 50 lines or fewer, no behaviour change.

When unsure between two levels, pick the higher one.

## What runs

| Step | light | standard | strict |
|---|---|---|---|
| Preflight (`preflight-reviewer`) | no | only if the plan has open questions or the intent is unclear | always; repeat until `GO` |
| Implement | yes | yes | yes, only what the acceptance checklist covers |
| Gates (typecheck, lint, tests, build) | yes | yes | yes |
| `code-reviewer` + `delivery-auditor` in parallel | no (self-check against the intent) | yes | yes |
| `change-finisher` rounds | n/a | up to 1 | up to 3 |

After the maximum rounds without approval, stop and report what is left and why.

## Re-classification
After implementing, look at the real change (git diff or the manifest). If it now matches a higher level (it grew, or it touched a strict area), move up and run the missing steps. Never move down after the fact.

## User override
An explicit depth request takes precedence over the configured level. "Quick" selects light and "full review" or "be strict" selects strict. Before lowering strict risk, including through configuration, name the signals and confirm once. Recheck if the scope grows. Even a typo gets a light self-check against the request.
