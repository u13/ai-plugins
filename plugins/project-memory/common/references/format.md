# Memory file formats

All files are plain Markdown. One entry per line. Fields are separated by ` | `. Aim for at most 300 characters per entry. Use YYYY-MM-DD or `unknown` for an undated imported decision. Preserve existing `n/d` dates on older imports. Examples illustrate the format and must never be copied as project data.

## DECISIONS.md (flat file or active area records)

```
# Decisions
<!-- D-<n> | date | area | decision. Why: reason (optional). Supersedes: D-<n> (optional). [delegated] (optional) -->

D-142 | 2026-10-27 | auth | Use hosted auth, no custom login. Why: ready UI, free tier is enough.
D-143 | 2026-10-27 | plans | Free plan: 50 generations per month.
D-150 | 2026-10-28 | payments | Switch payment provider. Supersedes: D-12. [delegated]
D-151 | 2026-10-28 | global | Store all timestamps in UTC.
```

- A decision can be as short as a few words. Preserve the original line and ID when archiving. A changed decision gets a new ID and a `Supersedes:` reference.
- Append at the end in recording order. Leave legacy headings readable. Never insert into groups, reorder old lines or create internal area headings.
- Use `global` for project-wide decisions as defined in `references/memory-lookup.md`. Both decisions and backlog switch independently to the index format in `references/areas.md` before exceeding 150 lines.
- A long explanation lives in `decisions/D-<n>.md`; the line ends with `-> decisions/D-<n>.md`.

## DECISIONS.archive.md

Same line format. Superseded lines end with `[superseded by D-<n>]`. Obsolete ones end with `[obsolete: reason]`.

## STATUS.md (current state only, about 80 lines at most)

```
# Status
Updated: 2026-10-28

## Now
- T-3 Account page redesign (in progress, 2 of 5 subtasks done)

## Next
- B-07 Retention cron

## Blocked / open questions
- Waiting for: payment provider answer

## Last done (latest 5)
- 2026-10-28 Fixed the invoice total alignment (B-09)
- 2026-10-27 M-12 Billing page shipped
```

`Now`, `Next`, `Blocked` and the last 5 done items stay around 25-40 lines, so the file does not grow with the age of the project. Put longer-term work in the appropriate active backlog file using `references/areas.md`.

## HISTORY.md (append-only, not read by default)

### Milestone rule

Would someone looking back in six months need this result to understand how the project changed? Record a milestone only for a **verified, significant outcome**. If unsure, keep the progress in `STATUS.md` and skip the history entry.

- A shipped release, a major capability that now works end to end, or a completed migration qualifies. Describe what changed for users or the project. Only claim a release or deployment when verified.
- Routine fixes, maintenance, refactoring, individual steps, partial work and cancellations stay out of history. Closing a backlog item alone never qualifies.
- Record one line per outcome, even when several tasks, sessions or backlog items contributed. Check existing history for the same result before assigning an `M-` ID. Reuse its ID when citing it in `STATUS.md`.
- Append `M-<n> | YYYY-MM-DD | result` with the completion date. Optionally cite contributing `B-` IDs in parentheses. A milestone can stand alone. Always archive each closed backlog item separately under its original ID.

```
# History
M-01 | 2026-07-06 | Users can sign in with Google or Apple (B-01, B-02)
M-12 | 2026-10-27 | Billing page shipped
```

## BACKLOG.md (flat file or active area records)

```
# Backlog
B-07 | P1 | billing | Retention cron for expired uploads | source: review of T-2
B-08 | P2 | ui | Empty state on results page | source: code-reviewer NIT -> backlog/B-08.md
```

`P0` blocks release, `P1` is next up and `P2` can wait. Put long descriptions in `backlog/B-<n>.md` using the exact ID from the line. Keep the action and priority in the active record. Include context, steps to reproduce and acceptance criteria in the detail file when useful.

## BACKLOG.archive.md

```
# Archived backlog
B-01 | P1 | auth | Add Google sign-in [done 2026-07-05]
B-02 | P1 | auth | Add Apple sign-in [done 2026-07-06]
B-09 | P2 | billing | Align invoice totals [done 2026-10-28]
B-05 | P1 | mail | Retry failed reminders -> backlog/B-05.md [done 2026-12-20]
B-06 | P2 | ui | Add a print view [dropped 2026-12-21]
```

Move the original line here with a dated outcome when work is completed or dropped. Preserve the ID, source, link and detail file. Keep archived entries unchanged. Assign the next number above the highest B-ID across all active backlog files, the archive and any existing backlog detail files. Never fill gaps or reuse numbers, even with different zero padding. Reopened work gets a new ID with a reference to the old one.

## LESSONS.md (serious lessons only)

```
# Lessons
<!-- L-<n> | date | area | When: situation. Do: what to do. Seen: <n> [verified] [reason] -> lessons/<file>.md (optional) -->

## plugins
L-07 | 2026-11-16 | plugins | When: a frontmatter value contains ": ". Do: quote the value. Seen: 1 [verified] [silent] -> lessons/2026-11-16-yaml-colon.md
```

- `[reason]` is one of `[cost]`, `[silent]`, `[risk]`, `[repeat]`. The gate for writing a lesson is in `lessons.md` (memory-update skill).
- `LESSONS.archive.md` has the same line format; archived lines end with `[obsolete: reason]` or `[merged into L-<n>]`. Both files are created only when needed.

## lessons/<date>-<topic>.md (optional detail)

Only for lessons that were costly or risky. Date is `YYYY-MM-DD`, topic is lowercase ASCII letters, digits and hyphens. At most about 30 lines.

```
# <Short title>
Lesson: L-<n>   Date: <date>   Applies to: <tool or version, or "any">

## Problem
<symptom and context>

## Cause
<what it was and how it was confirmed>

## Fix
<what worked; what did not>

## Conclusion
When: <situation>. Do: <rule>. Avoid: <what not to do>.

## Evidence
<error text, commit, decision IDs>
```

## IDs
- `D-` decisions, `B-` backlog, `M-` milestones, `L-` lessons, `T-` tasks (plans).
- Zero-pad to 3 digits (`D-007`) once an ID passes 99.
