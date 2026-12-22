# Memory init

Set up `.u13/memory/` for this project, mainly to migrate existing notes. Optional: `memory-update` creates the empty folder on its own the first time it needs to write, so run this only to migrate old notes or to create the files up front.

## Steps
Only the main agent may initialize or import memory. Respect read-only requests. Load this skill before initialization and use `memory-update` for subsequent changes.

1. If `.u13/memory/` already exists, say so, show what is in it, and stop (offer `memory-update` for compaction).
2. Create `.u13/memory/STATUS.md`, `DECISIONS.md`, `DECISIONS.archive.md`, `BACKLOG.md` and `HISTORY.md` using the templates in `references/format.md`. Create `BACKLOG.archive.md` only when archiving the first item. Leave optional `.u13/config.md` alone.
3. Look for existing notes that could seed them: `docs/memory/`, `DECISIONS.md`, `docs/decisions/`, `adr/`, `STATUS.md`, `TODO.md`, `CHANGELOG`, project notes mentioned in the project instruction file. If you find any, tell the user what you found and ask whether to migrate.
4. **Migration (only with the user's yes).** Extract each distinct decision as one short `D-` line with its original date if known. Archive clearly superseded decisions. Build a short `STATUS.md` with the current state. Apply the milestone rule in `references/format.md` to past outcomes. Group related work into one entry per milestone and skip routine completions. Preserve closed backlog items in `BACKLOG.archive.md` with their IDs and known outcomes. Never invent dates or infer completion from an ID mentioned in history. Copy the notes and leave the originals untouched. Summarize what was migrated and what was left out.
5. For imports follow `references/areas.md` from the first record. Append in original order and split before either active file exceeds 150 lines. Preserve existing IDs and flag conflicts. Verify every imported record and link before reporting results. Remind the user to check for sensitive data before sharing project notes.
