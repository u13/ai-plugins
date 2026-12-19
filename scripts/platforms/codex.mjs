export function agent(role, description, memoryRule) {
  const access = role === 'change-finisher'
    ? 'Edit only the authorized files.'
    : 'Read-only role. Do not edit files or run commands that change project state.'
  return `name = "u13-${role}"
description = ${JSON.stringify(description)}
model_reasoning_effort = "high"
developer_instructions = "Read and follow \`{{COMMON_ROOT}}/agents/${role}.md\` before starting. ${access} ${memoryRule}"
`
}

export function skill(plugin, name, description) {
  const lines = [
    '---', 'name: ' + name, 'description: ' + JSON.stringify(description), '---',
    '\nRead and follow `../../../common/skills/' + name + '.md` relative to this SKILL.md.',
    'Resolve skills/, agents/ and references/ from that common/ directory. Follow applicable AGENTS.md files. Use the available question tool or a numbered list in chat.',
    'Resolve other skills by their installed plugin:skill name. Read their SKILL.md and follow it with the requested input.',
  ]
  if (plugin === 'review-loop' || plugin === 'idea-refiner')
    lines.push('Spawn a fresh native u13-<role> subagent for each requested role. Run parallel reviews in batches if necessary. If a role is missing, report it and recommend running the Codex installer.')
  if (plugin === 'task-planner')
    lines.push('For delegated decisions, spawn the native u13-decider subagent without conversation history. Use the session model and leave decider_model untouched.')
  if (name === 'memory-lint') lines.push('Check command: run node with the absolute path to `../../../common/check.mjs` resolved from this SKILL.md.')
  return lines.join('\n') + '\n'
}
