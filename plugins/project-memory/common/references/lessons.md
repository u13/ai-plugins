# Lessons: when to write one

A lesson is an observed fact about how something behaves or fails in THIS project, so the same trap is not hit twice. Record a chosen direction as a decision following `references/areas.md`. Lessons are rare on purpose: when in doubt, write nothing.

## The gate
Write a lesson only if ALL four hold:
1. **Verified cause.** The fix worked, a check passed, or the user confirmed it. A hypothesis is not a lesson.
2. **Reusable.** It can plausibly happen again in this project (same tool, area or pattern), not a one-off.
3. **Non-obvious.** It does not follow from the code, the docs or recorded decisions, and it is not well-known behaviour of the tool. Test: would a competent person new to the project hit it again?
4. **New, and safe to store.** Search `LESSONS.md` and `LESSONS.archive.md` first. If the lesson exists, raise its `Seen:` count instead of adding a line. Never store secrets, keys or personal data.

AND at least one reason, written as a tag:
- `[cost]`: two or more failed attempts, or a long diagnosis.
- `[silent]`: a tool reported success while something failed, or nothing flagged the problem.
- `[risk]`: it could break a release, lose data, weaken security or deliver a wrong result.
- `[repeat]`: the second occurrence of the same mistake. It qualifies on its own.

## Not lessons
Typos and errors fixed on the first try. The user's preferences (they go to decisions). Status and progress. Generic good practice. One-off environment problems (a network outage). Guesses. "The AI should be careful". A mistake the AI corrected immediately on its own. An AI mistake counts only when it came from something specific to this project and was caught late (by the user or a review) or happened again.

## Discipline
- Evaluate only when an incident is resolved, not while working on it.
- One lesson per incident at most.
- Always add the one-line index entry. Create a detail file only for `[cost]` or `[risk]` lessons, from the template in `format.md`.
- After writing, tell the user in one line: "Lesson logged: L-<n> <When/Do>". If the user says to drop it, delete the line and its detail file completely.
- Keep the active `LESSONS.md` to about 60 lines. At the cap, merge near-duplicates or archive an obsolete lesson before adding a new one.
- Line and detail file go together: when one is removed, archived or merged, so is the other.

## Promotion
A lesson with `Seen:` 3 or more, or a `[risk]` lesson, may deserve a standing rule. Propose one line for the project instruction file and let the user decide. Never edit those files yourself.

## Reading
Not read by default and not part of `STATUS.md`. Before changing something in an area, grep `LESSONS.md` by area or keyword. Open a detail file only when the line points to it and you need the story.
