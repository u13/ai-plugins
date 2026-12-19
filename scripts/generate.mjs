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
const plugins = readdirSync('plugins', { withFileTypes: true })
  .filter(entry => entry.isDirectory()).map(entry => entry.name).sort()
for (const name of plugins) {
  const dir = './plugins/' + name
  const { version, description, keywords, agents, skills } =
    JSON.parse(readFileSync(dir + '/common/plugin.json', 'utf8'))
  const metadata = { name, version, description, author: owner, homepage: repository, repository, license: 'MIT', keywords }
  for (const [platform, root] of [['claude', '${CLAUDE_PLUGIN_ROOT}'], ['codex', '${PLUGIN_ROOT}']]) {
    const manifest = { ...metadata, skills: './' + platform + '/skills/' }
    if (existsSync(dir + '/common/activation.md')) {
      const command = 'cat "' + root + '/common/activation.md"'
      manifest.hooks = './' + platform + '/hooks.json'
      const hook = { type: 'command', command, statusMessage: 'Loading ' + name + ' instructions' }
      emit(dir + '/' + platform + '/hooks.json', {
        hooks: { UserPromptSubmit: [{ hooks: [hook] }] },
      })
    }
    emit(dir + '/.' + platform + '-plugin/plugin.json', manifest)
  }
  marketplaces.claude.push({ name, source: dir, description, category: 'workflow', tags: keywords })
  marketplaces.codex.push({ name, source: { source: 'local', path: dir }, category: 'Productivity' })

  for (const [role, text] of Object.entries(agents)) {
    emit(dir + '/claude/agents/' + role + '.md', claude.agent(role, text))
    emit(dir + '/codex/agents/' + role + '.toml', codex.agent(role, text))
  }
  for (const [skill, text] of Object.entries(skills)) {
    const path = '/skills/' + skill + '/SKILL.md'
    emit(dir + '/claude' + path, claude.skill(name, skill, text))
    emit(dir + '/codex' + path, codex.skill(name, skill, text))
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
