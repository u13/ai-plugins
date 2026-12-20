const tools = {
  challenger: 'Read, Grep, Glob, WebSearch, WebFetch',
  critic: 'Read, Grep, Glob, WebSearch, WebFetch',
  decider: 'Read, Grep, Glob',
  'change-finisher': 'Read, Write, Edit, Bash, Grep, Glob',
}

export function agent(role, description, memoryRule) {
  return `---
name: ${role}
description: ${JSON.stringify(description)}
tools: ${tools[role] ?? 'Read, Grep, Glob, Bash'}
model: inherit
effort: high
---

Read and follow \`\${CLAUDE_PLUGIN_ROOT}/common/agents/${role}.md\` before starting. ${memoryRule}
`
}

export function skill(plugin, name, description) {
  const hints = {
    'memory-init': 'disable-model-invocation: true',
    preflight: 'argument-hint: "<plan path or description>"',
    review: 'argument-hint: "[intent or acceptance checklist]"',
  }
  const lines = [
    '---', 'name: ' + name, 'description: ' + JSON.stringify(description),
    hints[name], '---',
  ]
  if (name === 'memory-lint') {
    lines.push(
      '\nUse the bundled `scripts/check.mjs` relative to this installed skill’s SKILL.md.',
      'In Claude Code run `node "${CLAUDE_SKILL_DIR}/scripts/check.mjs"` from the requested project root.',
      'If the placeholder is unresolved or points outside this session, resolve the script from the skill folder visible here. Use its quoted absolute path with Node. If only the plugin root is available, use its `common/check.mjs`.',
    )
    return lines.filter(Boolean).join('\n') + '\n'
  }
  lines.push(
    '\nRead and follow `${CLAUDE_PLUGIN_ROOT}/common/skills/' + name + '.md`.',
    'Resolve skills/, agents/ and references/ from `${CLAUDE_PLUGIN_ROOT}/common/`. Read applicable CLAUDE.md and AGENTS.md files. Ask via AskUserQuestion when the batch fits, otherwise use plain text.',
    'Invoke installed skills by plugin:skill name.',
  )
  if (plugin === 'review-loop' || plugin === 'idea-refiner')
    lines.push('Start each requested role as a separate ' + plugin + ':<role> agent. Batch parallel calls if needed.')
  if (plugin === 'task-planner')
    lines.push('For delegated decisions, read `${CLAUDE_PLUGIN_ROOT}/claude/decider-model.md` and start task-planner:decider with fresh context.')
  if (name === 'preflight' || name === 'review') lines.push('\nRequest: $ARGUMENTS')
  return lines.filter(Boolean).join('\n') + '\n'
}
