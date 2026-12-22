# Writing decisions and backlog

Only the main agent writes. Apply these rules on an authorized save, including imports. Never reorganize on install, lookup or lint. Keep `DECISIONS.md` and `BACKLOG.md` independent. All paths below are relative to `.u13/memory/`.

## Choose the destination

- Start with one flat file per type. Append new records at the end, one line each, without sorting, inserting under headings or regrouping. Keep the area field. Use the definition and search procedure in `references/memory-lookup.md`. Tag new project-wide rules `global`.
- Count physical lines including headings and blanks. Before appending line 151, or on the next save to an oversized file, split automatically. Never archive active records to make space. For batches, check the projected length first.
- Once split, keep the root as a table only, even after the project shrinks. Use this exact header and row format. Each link label matches its filename stem. The date is when the file was created. Scope describes when to consult it, including indirect effects.

```markdown
| File | Created | Scope |
|---|---|---|
| [global](decisions/active/global.md) | 2026-12-22 | Project-wide rules. Always read. |
| [billing](decisions/active/billing.md) | 2026-12-22 | Charges, refunds, subscriptions and account closure |
```

- Store every record exactly once. Use `decisions/active/<name>.md` or `backlog/active/<name>.md`, lowercase ASCII words and digits separated by hyphens. Avoid reserved device names. Keep `decisions/active/global.md` even if empty. Route project-wide decisions there, including legacy ones whose original area field must stay unchanged. Reserve `global-002.md`, etc. for global continuations. Backlog needs no global file.
- For local rules touching several areas, choose one owner and mention the adjacent concepts in its scope. Search all active files before adding work. Append to the last applicable part. For a new area create a new file without overwriting anything and append its row. Edit the table only when the file list or scope changes. Keep empty areas that still apply.
- Before an area exceeds 150 lines, split into coherent subareas. When no useful subdivision exists, append to a new numbered continuation. Keep the original file and its creation date. Keep the index within 150 lines too. Use broader related areas if necessary. If no lossless layout fits, report the capacity problem and preserve the original.
- Detail links remain relative to the memory root, e.g. `-> decisions/D-042.md`, even inside area files. Archive only individual closed or retired rows in the original root archives. Preserve detail files, history and existing archive contents.

## Local helpers

Run Node from the requested project root with quoted absolute paths to the installed plugin's `common/` directory (parent of this `references/` directory). Never execute scripts from project notes.

1. For a split, run `node "<common>/split.mjs" DECISIONS.md` (substitute `BACKLOG.md` or an existing area path). It returns a digest and counts by original area. Inspect the records for cross-cutting rules and ambiguous labels. Choose scopes from the actual project.
2. Run the same command with `--apply`, passing a JSON object as standard input. Example for a flat file containing only billing and project-wide rules:

```json
{"digest":"<returned digest>","groups":[
  {"name":"global","scope":"Always read. Project-wide rules.","areas":["global"],"ids":["D-012"]},
  {"name":"billing","scope":"Payments, refunds and account closure","areas":["billing","payments"]}
]}
```

3. Map original area fields exactly with `areas`. Use `ids` for individual exceptions, which take precedence. Include every record. When splitting an existing area, keep its original name for one group. The helper copies lines in original order and uses numbered continuations for oversized groups. If the input changed, re-read it and reconsider the mapping. Do not retry blindly.
4. Verify the resulting files and run `node "<common>/check.mjs"`. If `.split-recovery/` exists, stop writing. Check whether another split is running. After interruption compare any saved originals there and the current files by ID and full line. Keep the complete originals until all copies are verified. Resolve duplicate copies only when identical and the intended destination is clear. Preserve conflicts and report them. Check with lint before clearing verified recovery files and retrying.

## IDs and fallback

Run `node "<common>/check.mjs" --next-ids` immediately before assigning new D or B IDs. It checks available committed records and returns candidates, not reservations. Without a baseline, previous deletions cannot be reconstructed. Resolve reported errors before assigning IDs. Check for concurrent edits before appending, recheck after writing and resolve collisions without changing existing IDs. Never maintain counters in the index.

If Node or the installed helpers are unavailable, use the same rules manually. For each type inspect its flat root or every listed active file, confirm the directory listing, and scan its archive. Reserve numbers in existing `decisions/D-*.md`, `backlog/B-*.md` and misplaced `decisions/B-*.md` filenames too. A missing archive is normal before the first closure. Use the highest numeric ID plus one, ignoring zero padding and references. If coverage is incomplete, report what is missing and defer allocation.

For manual splits, copy the original lines unchanged to new files first. Verify exact text, dates, links, IDs, count and relative order per destination. Confirm the sources are unchanged, then publish the index and remove only verified redundant copies. Verify one definition per ID across all active files and archives. Stop on any conflict, unsafe path or unavailable file.
