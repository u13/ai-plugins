// The checked-in manifests and native entry points work without a build at install time.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import * as claude from './platforms/claude.mjs'
import * as codex from './platforms/codex.mjs'

process.chdir(fileURLToPath(new URL('../', import.meta.url)))
const check = process.argv.includes('--check')
function emit(path, value) {
  const content = typeof value === 'string' ? value : JSON.stringify(value, null, 2) + '\n'
  if (existsSync(path) && readFileSync(path, 'utf8') === content) return
  if (check) throw new Error('Out of date: ' + path + '. Run npm run generate.')
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, content)
}

const owner = { name: 'u13', url: 'https://github.com/u13' }
const repository = owner.url + '/ai-plugins'
const marketplaces = { claude: [], codex: [] }
const noteWriters = new Set(['refine-idea', 'plan-task', 'memory-init', 'memory-update', 'change-workflow'])
function guideRule(skill, path) {
  if (!noteWriters.has(skill)) return ''
  return '\nAfter saving a brief, plan, memory or settings in `.u13/`, the main agent must create `.u13/README.md` if missing. ' +
    'From the project root, ' + path + '. If Node is unavailable, copy the Markdown template from the installed helper using a create-only operation. ' +
    'Never overwrite the guide, follow symlinks or create it on a read-only or unchanged request.\n'
}

const helper = '// Generated from common/ensure-readme.mjs by scripts/generate.mjs.\n' + readFileSync('common/ensure-readme.mjs', 'utf8')
const lookup = readFileSync('common/memory-lookup.md', 'utf8')
const plugins = readdirSync('plugins', { withFileTypes: true })
  .filter(entry => entry.isDirectory()).map(entry => entry.name).sort()
for (const name of plugins) {
  const dir = './plugins/' + name
  const { version, description, keywords, agents, skills } =
    JSON.parse(readFileSync(dir + '/common/plugin.json', 'utf8'))
  // Each plugin can be installed alone, without the rest of the repository.
  if (Object.keys(skills).some(skill => noteWriters.has(skill))) emit(dir + '/common/ensure-readme.mjs', helper)
  emit(dir + '/common/references/memory-lookup.md', '<!-- Generated from common/memory-lookup.md -->\n' + lookup)
  if (name === 'project-memory')
    emit(dir + '/common/activation.md', readFileSync(dir + '/common/prompt.md', 'utf8') + '\n' + lookup)
  const metadata = { name, version, description, author: owner, homepage: repository, repository, license: 'MIT', keywords }
  for (const [platform, root] of [['claude', '${CLAUDE_PLUGIN_ROOT}'], ['codex', '${PLUGIN_ROOT}']]) {
    const manifest = { ...metadata, skills: './' + platform + '/skills/' }
    if (existsSync(dir + '/common/activation.md')) {
      const command = `node -e "process.stdout.write(require('node:fs').readFileSync(process.argv[1]))" "${root}/common/activation.md"`
      manifest.hooks = './' + platform + '/hooks.json'
      const hook = { type: 'command', command, statusMessage: 'Loading ' + name + ' instructions' }
      const hooks = { UserPromptSubmit: [{ hooks: [hook] }] }
      if (name === 'project-memory') {
        const data = platform === 'claude' ? '${CLAUDE_PLUGIN_DATA}' : '${PLUGIN_DATA}'
        const matcher = platform === 'claude' ? '^(Write|Edit|MultiEdit|Bash|PowerShell)$' : '^(apply_patch|Bash)$'
        const command = 'node "' + root + '/common/check.mjs" --hook "' + data + '"'
        for (const stage of ['PreToolUse', 'PostToolUse'])
          hooks[stage] = [{ matcher, hooks: [{ type: 'command', command, statusMessage: 'Checking project memory' }] }]
      }
      emit(dir + '/' + platform + '/hooks.json', { hooks })
    }
    emit(dir + '/.' + platform + '-plugin/plugin.json', manifest)
  }
  marketplaces.claude.push({ name, source: dir, description, category: 'workflow', tags: keywords })
  marketplaces.codex.push({ name, source: { source: 'local', path: dir }, category: 'Productivity' })

  for (const [role, text] of Object.entries(agents)) {
    const memoryRule = 'Never write .u13/memory/ directly or through tools. Report confirmed decisions, reasons and deferred items to the main agent.'
    emit(dir + '/agents/' + role + '.md', claude.agent(role, text, memoryRule))
    emit(dir + '/codex/agents/' + role + '.toml', codex.agent(role, text, memoryRule))
  }
  for (const [skill, text] of Object.entries(skills)) {
    const path = '/skills/' + skill + '/SKILL.md'
    // A chat session may expose a single skill directory without the plugin root.
    let fallback = ''
    let portable = ''
    if (skill === 'memory-lint') {
      const source = readFileSync(dir + '/common/skills/' + skill + '.md', 'utf8')
      const start = source.indexOf('\n## Manual review\n')
      if (start < 0) throw new Error('Missing manual review instructions for ' + skill)
      fallback = source.slice(start)
      portable = '\n' + source
      const checker = readFileSync(dir + '/common/memory-lint.mjs', 'utf8')
      emit(dir + '/claude/skills/memory-lint/scripts/check.mjs',
        '// Generated from common/memory-lint.mjs by scripts/generate.mjs.\n' + checker + '\nrunCheck()\n')
    }
    emit(dir + '/claude' + path, claude.skill(name, skill, text) + portable +
      guideRule(skill, 'run `node "${CLAUDE_PLUGIN_ROOT}/common/ensure-readme.mjs"`'))
    emit(dir + '/codex' + path, codex.skill(name, skill, text) + fallback +
      guideRule(skill, 'use Node with the absolute path to `../../../common/ensure-readme.mjs` resolved from this SKILL.md'))
  }
}
emit('.claude-plugin/marketplace.json', {
  name: owner.name, owner,
  description: 'Idea refinement, task planning, change review and project memory for coding agents.',
  plugins: marketplaces.claude,
})
emit('.agents/plugins/marketplace.json', {
  name: owner.name, interface: { displayName: 'u13' }, plugins: marketplaces.codex,
})
