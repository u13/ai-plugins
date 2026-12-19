# Check project memory

Run the supplied read-only check command from the project root. Do not initialize, migrate or edit anything. Report errors first, then warnings and suggested fixes, with file and line numbers. Explain whether a committed baseline was available. A clean structural check cannot confirm that every decision was recorded.

An exit code of 1 with findings means the check found errors. If the checker could not run, report that explicitly. Only when the user requests repairs, have the main agent load and follow `project-memory:memory-update` before editing, preserve existing decision history and rerun the check.
