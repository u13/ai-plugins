# Model and effort

- Effort is fixed to `high` in the agent definition.
- Model: the first time delegate mode is used, if `decider_model` is `ask` (the default) or missing, ask the user once, and store the answer in `.u13/config.md` as `decider_model`:
  - Recommend the strongest available model (`opus`). Why: decisions are expensive to reverse, calls are few and short, so the extra cost is small and a stronger model catches more weak options. A different model from the implementer also reduces shared blind spots.
  - Alternatives: `inherit` (same as the session) or `sonnet` (cheaper).
  - If a question cannot be asked (headless run), use `inherit` and say so in the report.
- When you start the decider, pass the chosen `model` explicitly in the call as well as relying on the agent definition: some Claude Code versions have been reported to ignore the definition's model setting, and an environment override can change it silently. Note in the report which model you requested.
