import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync, spawn, spawnSync } from 'node:child_process'
import { createInterface } from 'node:readline'
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, readlinkSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const repo = fileURLToPath(new URL('../', import.meta.url))
const read = path => readFileSync(path, 'utf8')
const json = path => JSON.parse(read(path))
const plugins = json(join(repo, '.agents/plugins/marketplace.json')).plugins.map(p => p.name)
const available = cmd => spawnSync(cmd, ['--version']).status === 0
const automatic = ['project-memory', 'review-loop']

test('native entry points resolve one shared implementation', () => {
  const roles = new Set()
  for (const plugin of plugins) {
    const dir = join(repo, 'plugins', plugin)
    const common = join(dir, 'common')
    const { skills, agents } = json(join(common, 'plugin.json'))
    for (const file of readdirSync(common, { recursive: true })) {
      if (!/\.(md|json)$/.test(file)) continue
      const text = read(join(common, file))
      assert.doesNotMatch(text, /claude|codex|AGENTS\.md|AskUserQuestion|\$ARGUMENTS|\b(opus|sonnet|haiku)\b/i)
      for (const [link] of text.matchAll(/(?:references|agents|skills)\/[\w-]+\.md/g))
        assert.ok(existsSync(join(common, link)), plugin + '/' + link)
    }
    for (const role of Object.keys(agents)) {
      assert.ok(!roles.has(role), 'duplicate Codex role ' + role)
      roles.add(role)
      assert.ok(read(join(common, 'agents', role + '.md')).length)
    }
    for (const platform of ['claude', 'codex']) {
      const ext = platform === 'claude' ? '.md' : '.toml'
      const manifest = json(join(dir, '.' + platform + '-plugin/plugin.json'))
      const base = join(dir, manifest.skills)
      assert.deepEqual(readdirSync(base).sort(), Object.keys(skills).sort())
      const agentDir = join(dir, platform, 'agents')
      assert.deepEqual(existsSync(agentDir) ? readdirSync(agentDir).sort() : [],
        Object.keys(agents).map(r => r + ext).sort())
      for (const role of Object.keys(agents)) {
        const agent = read(join(agentDir, role + ext))
        assert.ok(agent.includes('/agents/' + role + '.md'))
        assert.match(agent, /Never write \.u13\/memory\//)
        if (platform === 'claude') assert.equal(readlinkSync(join(dir, 'agents')), 'claude/agents')
      }
      for (const name of Object.keys(skills)) {
        const skill = join(base, name, 'SKILL.md')
        const text = read(skill)
        assert.doesNotMatch(text, platform === 'claude' ? /codex/i : /claude/i)
        const link = text.match(/Read and follow `(.*?)`/)[1].replace('${CLAUDE_PLUGIN_ROOT}', dir)
        const target = resolve(dirname(skill), link)
        assert.equal(target, join(common, 'skills', name + '.md'))
        assert.ok(read(target).length)
      }
    }
  }
  assert.equal(roles.size, 7)
  const memory = join(repo, 'plugins/project-memory')
  assert.match(read(join(memory, 'codex/skills/memory-init/agents/openai.yaml')), /allow_implicit_invocation: false/)
  assert.match(read(join(memory, 'claude/skills/memory-init/SKILL.md')), /disable-model-invocation: true/)
  assert.equal(readdirSync(repo + 'plugins', { recursive: true }).filter(p => p.endsWith('format.md')).length, 1)
})

function fixture(t) {
  const tmp = mkdtempSync(join(tmpdir(), 'u13 plugins '))
  t.after(() => rmSync(tmp, { recursive: true, force: true }))
  const root = join(tmp, 'checkout')
  const home = join(tmp, 'codex')
  for (const folder of ['plugins', 'scripts', '.agents/plugins', '.claude-plugin'])
    cpSync(join(repo, folder), join(root, folder), { recursive: true, verbatimSymlinks: true })
  mkdirSync(join(home, 'agents'), { recursive: true })
  const env = { ...process.env, CODEX_HOME: home, CLAUDE_CONFIG_DIR: join(tmp, 'claude') }
  const run = (cmd, ...args) => execFileSync(cmd, args, {
    cwd: tmp, env, encoding: 'utf8', stdio: 'pipe', timeout: 30000,
  })
  const cli = (action, ...names) => run(process.execPath, join(root, 'scripts/cli.mjs'), action, 'codex', '--local', ...names)
  return { home, root, run, cli, env }
}

test('ordinary prompts load shared instructions without editing the project', t => {
  const { root, run } = fixture(t)
  for (const name of plugins) {
    const dir = join(root, 'plugins', name)
    for (const platform of ['claude', 'codex']) {
      const { hooks } = json(join(dir, '.' + platform + '-plugin/plugin.json'))
      assert.equal(Boolean(hooks), automatic.includes(name))
      if (!hooks) continue
      const { UserPromptSubmit } = json(join(dir, hooks)).hooks
      const [{ hooks: [hook] }] = UserPromptSubmit
      const variable = platform === 'claude' ? '${CLAUDE_PLUGIN_ROOT}' : '${PLUGIN_ROOT}'
      assert.equal(hook.type, 'command')
      assert.equal(hook.command, 'cat "' + variable + '/common/activation.md"')
      const context = run('sh', '-c', hook.command.replace(variable, dir))
      assert.equal(context, read(join(dir, 'common/activation.md')))
      assert.match(context, /read-only/)
      if (name === 'review-loop') assert.match(context, /review-loop:change-workflow/)
      else {
        assert.match(context, /\.u13\/memory\/STATUS\.md/)
        assert.match(context, /project-memory:memory-update/)
      }
    }
  }
  assert.ok(!existsSync(join(dirname(root), '.u13')))
})

// Skill discovery alone doesn't tell us whether Codex actually loaded the hooks.
async function codexHooks({ home, env }) {
  const server = spawn('codex', ['app-server', '--listen', 'stdio://'], { cwd: home, env, timeout: 10000 })
  const send = (id, method, params) => server.stdin.write(JSON.stringify({ id, method, params }) + '\n')
  try {
    send(1, 'initialize', { clientInfo: { name: 'tests', version: '1' }, capabilities: { experimentalApi: true } })
    for await (const line of createInterface({ input: server.stdout })) {
      const { id, error, result } = JSON.parse(line)
      assert.ifError(error)
      if (id === 1) send(2, 'hooks/list', {})
      if (id === 2) {
        const [entry] = result.data
        assert.deepEqual(entry.errors, [])
        return entry.hooks.filter(hook => hook.pluginId?.endsWith('@u13'))
      }
    }
    assert.fail('No hooks/list response')
  } finally {
    server.stdin.end()
  }
}

test('Codex registers both automatic workflows, leaves trust to the user and removes hooks on uninstall',
  { skip: !available('codex') }, async t => {
    const f = fixture(t)
    assert.match(f.cli('install', ...automatic), /\/hooks/)
    const hooks = await codexHooks(f)
    assert.deepEqual(hooks.map(h => h.pluginId + '/' + h.eventName).sort(), [
      'project-memory@u13/postToolUse', 'project-memory@u13/preToolUse',
      'project-memory@u13/userPromptSubmit', 'review-loop@u13/userPromptSubmit',
    ])
    for (const hook of hooks) {
      assert.equal(hook.enabled, true)
      assert.equal(hook.trustStatus, 'untrusted')
      const name = hook.pluginId.split('@')[0]
      const path = json(join(f.home, 'u13-plugins.json')).plugins[name].path
      if (hook.eventName !== 'userPromptSubmit') {
        assert.match(hook.command, /common\/check\.mjs" --hook "[^"]+project-memory-u13"/)
        assert.ok(existsSync(join(path, 'common/check.mjs')))
        assert.ok(new RegExp(hook.matcher).test('apply_patch'))
        continue
      }
      assert.equal(hook.command, 'cat "' + join(path, 'common/activation.md') + '"')
      assert.equal(f.run('sh', '-c', hook.command), read(join(f.root, 'plugins', name, 'common/activation.md')))
    }
    f.cli('uninstall', 'review-loop')
    assert.deepEqual((await codexHooks(f)).map(h => h.pluginId), Array(3).fill('project-memory@u13'))
    f.cli('uninstall')
    assert.deepEqual(await codexHooks(f), [])
  })

test('Codex discovers the native roles and skills, updates links and removes only managed files',
  { skip: !available('codex') }, t => {
    const { home, root, run, cli } = fixture(t)
    const custom = join(home, 'agents/personal.toml')
    const config = join(home, 'config.toml')
    writeFileSync(custom, 'name = "personal"\ndescription = "Example"\ndeveloper_instructions = "Example"\n')
    writeFileSync(config, 'model_reasoning_effort = "medium"\n')
    const prompt = () => run('codex', 'debug', 'prompt-input')
    for (const name of plugins) {
      cli('install', name)
      cli('check')
      const input = prompt()
      for (const plugin of plugins) {
        const { skills, agents } = json(join(root, 'plugins', plugin, 'common/plugin.json'))
        for (const role of Object.keys(agents))
          assert.equal(input.includes('u13-' + role + ':'), plugin === name)
        for (const skill of Object.keys(skills))
          assert.equal(input.includes(plugin + ':' + skill + ':'), plugin === name && skill !== 'memory-init')
      }
      cli('uninstall', name)
    }
    cli('install')
    cli('install')
    cli('check')
    const input = prompt()
    for (const name of plugins) {
      const { skills, agents } = json(join(root, 'plugins', name, 'common/plugin.json'))
      for (const role of Object.keys(agents)) {
        assert.ok(input.includes('u13-' + role + ':'), role)
        const agent = read(join(home, 'agents/u13-' + role + '.toml'))
        const path = JSON.parse(agent.match(/developer_instructions = (.+)/)[1]).split('`')[1]
        assert.equal(read(path), read(join(root, 'plugins', name, 'common/agents', role + '.md')))
      }
      for (const skill of Object.keys(skills))
        assert.equal(input.includes(name + ':' + skill + ':'), skill !== 'memory-init', skill)
    }
    const manifest = join(root, 'plugins/task-planner/.codex-plugin/plugin.json')
    writeFileSync(manifest, JSON.stringify({ ...json(manifest), version: '9.9.9' }))
    cli('update', 'task-planner')
    assert.match(read(join(home, 'agents/u13-decider.toml')), /9\.9\.9/)
    cli('uninstall', 'review-loop')
    assert.doesNotMatch(prompt(), /u13-code-reviewer:/)
    cli('check')
    cli('uninstall')
    assert.deepEqual(readdirSync(join(home, 'agents')), ['personal.toml'])
    assert.match(read(config), /model_reasoning_effort = "medium"/)
    assert.doesNotMatch(read(config), /u13/)
    assert.ok(!existsSync(join(home, 'u13-plugins.json')))
  })

test('rejects unknown plugins, collisions and edits before replacing or removing files',
  { skip: !available('codex') }, t => {
    const { home, cli } = fixture(t)
    assert.throws(() => cli('install', 'typo'), /Unknown plugin/)
    const agent = join(home, 'agents/u13-decider.toml')
    writeFileSync(agent, '# personal file')
    assert.throws(() => cli('install'), /unmanaged agent/)
    assert.equal(read(agent), '# personal file')
    rmSync(agent)
    cli('install', 'task-planner')
    writeFileSync(agent, read(agent) + '# local edit')
    for (const action of ['update', 'uninstall', 'check'])
      assert.throws(() => cli(action), /modified/)
    assert.match(read(agent), /local edit/)
  })

test('Claude validates and installs all plugins, including shared files',
  { skip: !available('claude') }, t => {
    const { root, run } = fixture(t)
    const plugin = (...args) => run('claude', 'plugin', ...args)
    plugin('validate', root, '--strict')
    plugin('marketplace', 'add', root)
    for (const name of plugins) {
      plugin('validate', join(root, 'plugins', name), '--strict')
      plugin('install', name + '@u13')
    }
    const installed = JSON.parse(plugin('list', '--json'))
    for (const name of plugins) {
      const item = installed.find(item => item.id === name + '@u13')
      assert.ok(item.enabled)
      const manifest = json(join(item.installPath, '.claude-plugin/plugin.json'))
      const { skills, agents } = json(join(item.installPath, 'common/plugin.json'))
      const inventory = plugin('details', name + '@u13')
      if (automatic.includes(name)) {
        if (name === 'project-memory') {
          assert.match(inventory, /Hooks \(3\)/)
          for (const event of ['UserPromptSubmit', 'PreToolUse', 'PostToolUse'])
            assert.ok(inventory.includes(event))
          assert.ok(existsSync(join(item.installPath, 'common/check.mjs')))
        } else assert.match(inventory, /Hooks \(1\)\s+UserPromptSubmit/)
        assert.ok(read(join(item.installPath, 'common/activation.md')).length)
      }
      assert.ok(inventory.includes('Skills (' + Object.keys(skills).length + ')'), inventory)
      assert.ok(inventory.includes('Agents (' + Object.keys(agents).length + ')'), inventory)
      for (const role of Object.keys(agents)) {
        assert.ok(inventory.includes(role))
        const agent = read(join(item.installPath, 'agents', role + '.md'))
        const target = agent.match(/\$\{CLAUDE_PLUGIN_ROOT\}\/(common\/agents\/[\w-]+\.md)/)[1]
        assert.ok(read(join(item.installPath, target)).length)
      }
      assert.ok(readdirSync(join(item.installPath, manifest.skills)).length)
    }
  })
