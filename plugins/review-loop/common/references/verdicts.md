# Verdicts and what to do with them

| Agent | Verdicts | Orchestrator action |
|---|---|---|
| `preflight-reviewer` | `GO` | Keep its checklist. Implement only if requested. A plan-only check ends here. |
| | `NEEDS_INPUT` | Ask all its questions in one batch, then re-run it with the answers. Loop until `GO`. |
| | `STOP` | Report to the user and wait. Do not implement. |
| `code-reviewer` | `APPROVE` | Nothing to fix. |
| | `FIXES_NEEDED` | Send findings to `change-finisher`. |
| | `NEEDS_INPUT` | Ask the questions, pass answers on. |
| `delivery-auditor` | `COMPLETE` | Nothing to fix. |
| | `INCOMPLETE` | Send its fix list to `change-finisher`. |
| | `NEEDS_INPUT` | Ask the questions, pass answers on. |
| `change-finisher` | per item `FIXED` / `BLOCKED` / `DISAGREE` | Never accept its work as final. Re-run both reviewers. If an item is `DISAGREE`, judge the evidence yourself and, if it is a real disagreement, tell the user. |

## Finish loop
1. Run `code-reviewer` and `delivery-auditor` in parallel.
2. Stop after reporting findings for a read-only request. Otherwise resolve `NEEDS_INPUT` in one batch and return answers to the reviewers. If fixes are needed and rounds remain, run `change-finisher` with the combined findings and acceptance checklist. Recheck the level and gates after fixes.
3. Re-run step 1. Stop when both approve, or after the level's maximum rounds (standard: 1, strict: 3).
4. If still not approved, report what is left and why.

## Hand-off rules
- Always pass: the intent, the user's earlier answers, the acceptance checklist if one exists, the change manifest, the report language.
- Agents report; they do not coordinate. You decide the next step.
- Subagents never edit product docs or `.u13/memory/*`. Collect their confirmed decisions, reasons and deferrals. Only the main agent writes memory, after loading `project-memory:memory-update`. If unavailable, report the handoff in chat. Respect read-only requests and opt-outs.
