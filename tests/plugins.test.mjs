import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync, spawn, spawnSync } from 'node:child_process'
import { once } from 'node:events'
import { createInterface } from 'node:readline'
import { cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { command, windowsCommand, sameSource, verifyMarketplace } from '../scripts/commands.mjs'
import { runHook } from './hooks.mjs'

const repo = fileURLToPath(new URL('../', import.meta.url))
const read = path => readFileSync(path, 'utf8')
const json = path => JSON.parse(read(path))
const plugins = json(join(repo, '.agents/plugins/marketplace.json')).plugins.map(p => p.name)
function available(name) {
  try {
    const [bin, ...args] = command(name)
    if (spawnSync(bin, [...args, '--version']).status === 0) return true
  } catch (error) {
    if (process.env.U13_REQUIRE_CLIS) throw error
  }
  if (process.env.U13_REQUIRE_CLIS) throw new Error('Missing required CLI: ' + name)
  return false
}
const automatic = ['project-memory', 'review-loop']

test('all plugins and independent reviewers use the same memory lookup instructions', () => {
  const source = read(join(repo, 'common/memory-lookup.md'))
  for (const plugin of plugins) {
    const dir = join(repo, 'plugins', plugin, 'common')
    assert.ok(read(join(dir, 'references/memory-lookup.md')).endsWith(source))
    const { agents, skills } = json(join(dir, 'plugin.json'))
    for (const role of Object.keys(agents))
      assert.match(read(join(dir, 'agents', role + '.md')), /references\/memory-lookup\.md/)
    for (const name of Object.keys(skills)) {
      if (['refine-idea', 'plan-task', 'change-workflow', 'memory-update'].includes(name))
        assert.match(read(join(dir, 'skills', name + '.md')), /references\/memory-lookup\.md/)
    }
    if (plugin === 'project-memory') assert.ok(read(join(dir, 'activation.md')).endsWith(source))
  }
})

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
      const agentDir = platform === 'claude' ? join(dir, 'agents') : join(dir, 'codex/agents')
      assert.deepEqual(existsSync(agentDir) ? readdirSync(agentDir).sort() : [],
        Object.keys(agents).map(r => r + ext).sort())
      for (const role of Object.keys(agents)) {
        const agent = read(join(agentDir, role + ext))
        assert.ok(agent.includes('/agents/' + role + '.md'))
        assert.match(agent, /Never write \.u13\/memory\//)
        assert.ok(lstatSync(agentDir).isDirectory(), 'Agents must work with Git symlinks disabled')
      }
      for (const name of Object.keys(skills)) {
        const skill = join(base, name, 'SKILL.md')
        const text = read(skill)
        assert.doesNotMatch(text, platform === 'claude' ? /codex/i : /claude/i)
        if (platform === 'claude' && name === 'memory-lint') {
          assert.ok(text.endsWith(read(join(common, 'skills/memory-lint.md'))))
          continue
        }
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
  t.after(() => rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }))
  const root = join(tmp, 'checkout')
  const home = join(tmp, 'codex')
  for (const folder of ['plugins', 'scripts', '.agents/plugins', '.claude-plugin'])
    cpSync(join(repo, folder), join(root, folder), { recursive: true, verbatimSymlinks: true })
  mkdirSync(join(home, 'agents'), { recursive: true })
  const env = { ...process.env, CODEX_HOME: home, CLAUDE_CONFIG_DIR: join(tmp, 'claude') }
  const run = (cmd, ...args) => {
    const [bin, ...prefix] = cmd === process.execPath ? [cmd] : command(cmd)
    return execFileSync(bin, [...prefix, ...args], {
      cwd: tmp, env, encoding: 'utf8', stdio: 'pipe', timeout: 30000,
    })
  }
  const cli = (action, ...names) => run(process.execPath, join(root, 'scripts/cli.mjs'), action, 'codex', '--local', ...names)
  return { home, root, run, cli, env }
}

test('only writing skills reference the bundled project guide helper in both clients', () => {
  const writers = ['memory-init', 'memory-update', 'refine-idea', 'plan-task', 'change-workflow']
  for (const plugin of plugins) {
    const dir = join(repo, 'plugins', plugin)
    for (const platform of ['claude', 'codex']) {
      const base = join(dir, platform, 'skills')
      for (const name of readdirSync(base)) {
        const skill = read(join(base, name, 'SKILL.md'))
        if (!writers.includes(name)) {
          assert.doesNotMatch(skill, /ensure-readme/)
          continue
        }
        const path = platform === 'claude' ? '${CLAUDE_PLUGIN_ROOT}' : '../../..'
        assert.ok(skill.includes(path + '/common/ensure-readme.mjs'), platform + '/' + name)
      }
    }
  }
})

test('each standalone plugin can create the same guide and preserves project edits', t => {
  const { root, run } = fixture(t)
  const folder = join(dirname(root), '.u13')
  const guide = join(folder, 'README.md')
  let template
  for (const plugin of plugins) {
    const helper = join(root, 'plugins', plugin, 'common/ensure-readme.mjs')
    run(process.execPath, helper)
    assert.ok(!existsSync(folder))
    mkdirSync(folder)
    writeFileSync(join(folder, 'config.md'), 'personal settings')
    run(process.execPath, helper)
    template ??= read(guide)
    assert.equal(read(guide), template)
    for (const entry of ['briefs/', 'plans/', 'memory/STATUS.md', 'config.md', 'What to commit'])
      assert.ok(template.includes(entry))
    writeFileSync(guide, 'team notes')
    run(process.execPath, helper)
    assert.equal(read(guide), 'team notes')
    assert.equal(read(join(folder, 'config.md')), 'personal settings')
    rmSync(folder, { recursive: true, maxRetries: 5, retryDelay: 100 })
  }
  const target = join(root, 'elsewhere')
  mkdirSync(target)
  symlinkSync(target, folder, 'junction')
  run(process.execPath, join(root, 'plugins/idea-refiner/common/ensure-readme.mjs'))
  assert.deepEqual(readdirSync(target), [])
})

test('idea refinement uses briefs for drafts and handoff, with legacy discovery', () => {
  const dir = join(repo, 'plugins/idea-refiner/common')
  const skill = read(join(dir, 'skills/refine-idea.md'))
  const path = '.u13/briefs/<YYYY-MM-DD>-<slug>.md'
  assert.ok(skill.includes(path))
  assert.ok(read(join(dir, 'references/brief-template.md')).includes(path))
  assert.ok(skill.includes('.u13/brief/'))
})

test('memory-lint retains a read-only manual review when only the skill is visible', () => {
  const dir = join(repo, 'plugins/project-memory')
  const source = read(join(dir, 'common/skills/memory-lint.md'))
  const manual = source.match(/^## Manual review\n[\s\S]+/m)[0]
  for (const platform of ['claude', 'codex']) {
    const skill = read(join(dir, platform, 'skills/memory-lint/SKILL.md'))
    assert.ok(skill.endsWith(manual))
    assert.match(skill, /common\/check\.mjs/)
  }
  assert.match(manual, /read-only/)
  assert.match(manual, /If no notes are visible/)
  assert.match(manual, /Not checked/)
  assert.match(manual, /each project's findings and ID checks separate/)
  assert.match(manual, /Never claim an automated pass/)
})

test('a detached Claude skill checks two projects independently without the plugin cache', t => {
  const tmp = mkdtempSync(join(tmpdir(), 'detached skill '))
  t.after(() => rmSync(tmp, { recursive: true, force: true }))
  const skill = join(tmp, 'skills', 'memory-lint')
  cpSync(join(repo, 'plugins/project-memory/claude/skills/memory-lint'), skill, { recursive: true })
  const script = join(skill, 'scripts', 'check.mjs')
  assert.ok(read(join(skill, 'SKILL.md')).includes('${CLAUDE_SKILL_DIR}/scripts/check.mjs'))
  assert.ok(!existsSync(join(tmp, 'common')))
  const line = 'D-007 | 2026-12-01 | mail | Keep drafts.\r\n'
  for (const [name, content, status] of [['docs folder', line, 0], ['backend & tests', line.repeat(2), 1]]) {
    const cwd = join(tmp, name)
    const dir = join(cwd, '.u13/memory')
    mkdirSync(dir, { recursive: true })
    writeFileSync(join(dir, 'DECISIONS.md'), content)
    const result = spawnSync(process.execPath, [script], { cwd, encoding: 'utf8' })
    assert.equal(result.status, status, result.stderr)
    assert.match(result.stdout, status ? /Duplicate D-7/ : /No memory issues found/)
    assert.equal(read(join(dir, 'DECISIONS.md')), content)
  }
})

test('Windows native and npm launchers preserve paths and arguments without a command shell', t => {
  const binDir = mkdtempSync(join(tmpdir(), 'u13 bin & tools '))
  t.after(() => rmSync(binDir, { recursive: true, force: true }))
  const npm = join(binDir, 'node_modules/@openai/codex/bin/codex.js')
  mkdirSync(dirname(npm), { recursive: true })
  writeFileSync(npm, 'console.log(JSON.stringify(process.argv.slice(2)))')
  writeFileSync(join(binDir, 'codex.cmd'), 'exit /b 1')
  const [bin, ...args] = windowsCommand('codex', ';"' + binDir + '"')
  const source = 'C:\\work with spaces\\R&D (test)\\repo'
  const input = ['plugin', 'marketplace', 'add', source, '--json']
  assert.deepEqual(JSON.parse(execFileSync(bin, [...args, ...input], { encoding: 'utf8' })), input)
  const native = join(binDir, 'codex.exe')
  writeFileSync(native, '')
  assert.deepEqual(windowsCommand('codex', binDir), [native])
  assert.ok(sameSource('\\\\?\\C:\\Work\\Plugin', 'c:/work/plugin', 'win32'))
  assert.equal(sameSource('C:/work', 'D:/work', 'win32'), false)
  assert.equal(sameSource('https://host/one', 'https://host/two', 'win32'), false)
})

test('a root-only Codex marketplace must match the requested local checkout', () => {
  const root = resolve(repo)
  const marketplace = { name: 'u13', root }
  const github = 'https://github.com/u13/ai-plugins.git'
  assert.doesNotThrow(() => verifyMarketplace(marketplace, root, true))
  assert.throws(() => verifyMarketplace(marketplace, join(root, 'other'), true), /already points/)
  assert.throws(() => verifyMarketplace(marketplace, github, false), /Cannot verify/)
  assert.throws(() => verifyMarketplace({ name: 'u13' }, root, true), /Cannot verify/)
  const remote = { ...marketplace, marketplaceSource: { source: github } }
  assert.doesNotThrow(() => verifyMarketplace(remote, github, false))
  assert.throws(() => verifyMarketplace(remote, root, true), /already points/)
})

test('ordinary prompts load shared instructions without editing the project', t => {
  const { root } = fixture(t)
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
      assert.ok(hook.command.includes(variable + '/common/activation.md'))
      const context = runHook(hook.command, dirname(root), dir)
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
  const [bin, ...args] = command('codex')
  const server = spawn(bin, [...args, 'app-server', '--listen', 'stdio://'], { cwd: home, env, timeout: 20000 })
  const closed = once(server, 'close')
  server.stderr.resume()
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
    // Windows keeps the fixture locked until the server exits and its pipes close.
    server.stdin.end()
    server.stdout.resume()
    await closed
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
        assert.match(hook.command.replaceAll('\\', '/'), /common\/check\.mjs" --hook "[^"]+project-memory-u13"/)
        assert.ok(existsSync(join(path, 'common/check.mjs')))
        assert.ok(new RegExp(hook.matcher).test('apply_patch'))
        continue
      }
      assert.match(hook.command.replaceAll('\\', '/'), /common\/activation\.md"/)
      assert.equal(runHook(hook.command, f.home, path), read(join(f.root, 'plugins', name, 'common/activation.md')))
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
