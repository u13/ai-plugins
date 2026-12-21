# Memory init

Set up `.u13/memory/` for this project, mainly to migrate existing notes. Optional: `memory-update` creates the empty folder on its own the first time it needs to write, so run this only to migrate old notes or to create the files up front.

## Steps
Only the main agent may initialize or import memory. Respect read-only requests. Load this skill before initialization and use `memory-update` for subsequent changes.

1. If `.u13/memory/` already exists, say so, show what is in it, and stop (offer `memory-update` for compaction).
2. Create `.u13/memory/STATUS.md`, `DECISIONS.md`, `DECISIONS.archive.md`, `BACKLOG.md` and `HISTORY.md` using the templates in `references/format.md`. Create `BACKLOG.archive.md` only when archiving the first item. Leave optional `.u13/config.md` alone.
3. Look for existing notes that could seed them: `docs/memory/`, `DECISIONS.md`, `docs/decisions/`, `adr/`, `STATUS.md`, `TODO.md`, `CHANGELOG`, project notes mentioned in the project instruction file. If you find any, tell the user what you found and ask whether to migrate.
4. **Migration (only with the user's yes).** Read the old files, extract each distinct decision as one short line in the `D-` format with its original date if known, mark clearly superseded ones as archived, build a short `STATUS.md` with only the current state, and put finished milestones into `HISTORY.md` as one line each. Preserve the originals untouched: copy, never move or delete. Show a summary of what was migrated and what was left out, because compression loses detail.
5. Check any validation feedback against the completed import. Report what was created, what was migrated and any unresolved issues. Remind the user to check for sensitive data before sharing project notes.
