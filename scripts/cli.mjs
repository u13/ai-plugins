#!/usr/bin/env node
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, lstatSync, mkdirSync, readFileSync, realpathSync, renameSync, unlinkSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { command, sameSource } from './commands.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const home = resolve(process.env.CODEX_HOME || join(homedir(), '.codex'))
const registry = join(home, 'u13-plugins.json')
const agentDir = join(home, 'agents')
const github = 'https://github.com/u13/ai-plugins.git'
const read = file => readFileSync(file, 'utf8')
const json = file => JSON.parse(read(file))
const hash = text => createHash('sha256').update(text).digest('hex')
const usage = 'Usage: ai-plugins <install|update|check|uninstall> codex [--local] [plugin ...]'

function codex(...args) {
  // Avoid repo-scoped marketplaces shadowing a configured marketplace.
  const [bin, ...prefix] = command('codex')
  const result = execFileSync(bin, [...prefix, 'plugin', ...args, '--json'], {
    cwd: home, env: { ...process.env, CODEX_HOME: home }, encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'inherit'],
  })
  return JSON.parse(result)
}

function write(file, contents) {
  const temp = file + '.' + process.pid + '.tmp'
  writeFileSync(temp, contents, { flag: 'wx', mode: 0o600 })
  renameSync(temp, file)
}

function agentPath(role) {
  if (!/^[a-z][a-z0-9-]*$/.test(role)) throw new Error('Invalid role: ' + role)
  return join(agentDir, 'u13-' + role + '.toml')
}

// A native plugin install copies the role templates into the plugin cache.
// Codex discovers custom roles separately, under CODEX_HOME/agents.
function bindings(dir) {
  const common = join(dir, 'common')
  const { agents, skills } = json(join(common, 'plugin.json'))
  for (const name of Object.keys(skills)) {
    read(join(common, 'skills', name + '.md'))
    read(join(dir, 'codex', 'skills', name, 'SKILL.md'))
  }
  const files = {}
  for (const role of Object.keys(agents)) {
    agentPath(role)
    read(join(common, 'agents', role + '.md'))
    const template = read(join(dir, 'codex', 'agents', role + '.toml'))
    if (!template.includes('{{COMMON_ROOT}}')) throw new Error('Missing link for ' + role)
    files[role] = template.replace('{{COMMON_ROOT}}', () => JSON.stringify(common).slice(1, -1))
  }
  return files
}

function protect(role, expected, checking) {
  const file = agentPath(role)
  const stat = lstatSync(file, { throwIfNoEntry: false })
  if (!stat && !checking) return
  if (!stat?.isFile() || hash(read(file)) !== expected)
    throw new Error('Missing, modified or unmanaged agent. Check ' + file + ' before continuing.')
}

function main([action, platform, ...args]) {
  if (action === '--help' || !action) return console.log(usage)
  if (platform !== 'codex' || !['install', 'update', 'check', 'uninstall'].includes(action))
    throw new Error(usage)
  const local = args.includes('--local')
  const names = [...new Set(args.filter(arg => arg !== '--local'))]
  const all = json(join(root, '.agents/plugins/marketplace.json')).plugins.map(p => p.name)
  const state = existsSync(registry) ? json(registry) : { plugins: {} }
  const managed = state.plugins
  const targets = names.length ? names : action === 'install' ? all : Object.keys(managed)
  if (!targets.length) throw new Error('No managed plugins. Run install first.')
  for (const name of targets) {
    if (!all.includes(name)) throw new Error('Unknown plugin: ' + name)
    if (action !== 'install' && !managed[name]) throw new Error('Not managed by this installer: ' + name)
    for (const [role, digest] of Object.entries(managed[name]?.agents ?? {}))
      protect(role, digest, action === 'check')
  }

  mkdirSync(home, { recursive: true })
  const marketplace = codex('marketplace', 'list').marketplaces.find(m => m.name === 'u13')
  const installing = action === 'install' || action === 'update'
  if (installing) {
    // Refuse name collisions before registering a marketplace or changing plugins.
    for (const name of targets) {
      const agents = json(join(root, 'plugins', name, 'common/plugin.json')).agents
      for (const role of Object.keys(agents)) protect(role, managed[name]?.agents[role], false)
    }
  }
  const source = local ? realpathSync(root) : github
  if (marketplace && !sameSource(marketplace.marketplaceSource.source, source))
    throw new Error('u13 already points to ' + marketplace.marketplaceSource.source +
      '. Use the matching checkout and --local for a local marketplace.')
  if (!marketplace) {
    if (action !== 'install') throw new Error('Missing u13 marketplace. Reinstall first.')
    state.createdMarketplace = !codex('marketplace', 'add', source).alreadyAdded
  } else if (installing && !local) {
    codex('marketplace', 'upgrade', 'u13')
  }

  const installed = () => codex('list', '--marketplace', 'u13').installed
  const current = installed()
  if (installing) {
    // Preflight the entire selection before replacing any installed plugin.
    const available = codex('list', '--marketplace', 'u13', '--available')
    for (const name of targets) {
      const entry = [...available.installed, ...available.available].find(p => p.name === name)
      if (!entry?.source.path) throw new Error('Missing marketplace plugin: ' + name)
      for (const role of Object.keys(bindings(entry.source.path)))
        protect(role, managed[name]?.agents[role], false)
    }
  }

  for (const name of targets) {
    const id = name + '@u13'
    const entry = current.find(p => p.pluginId === id)
    const previous = managed[name]?.agents ?? {}
    if (action === 'check') {
      if (!entry?.enabled) throw new Error('Not enabled: ' + id)
      if (entry.version !== json(join(managed[name].path, '.codex-plugin/plugin.json')).version)
        throw new Error('Stale cache path for ' + id + '. Run update.')
      const files = bindings(managed[name].path)
      for (const [role, text] of Object.entries(files)) protect(role, hash(text), true)
    } else {
      let files = {}
      if (installing) {
        const { installedPath } = codex('add', id)
        files = bindings(installedPath)
        if (Object.keys(files).length) mkdirSync(agentDir, { recursive: true })
        const agents = {}
        for (const [role, text] of Object.entries(files)) {
          protect(role, previous[role], false)
          write(agentPath(role), text)
          agents[role] = hash(text)
        }
        managed[name] = { path: installedPath, agents }
      } else {
        if (entry) codex('remove', id)
        delete managed[name]
      }
      for (const role of Object.keys(previous)) {
        if (!(role in files) && existsSync(agentPath(role))) unlinkSync(agentPath(role))
      }
      write(registry, JSON.stringify(state, null, 2) + '\n')
    }
    console.log(action + ' OK: ' + id)
  }
  if (installing) {
    const enabled = installed().filter(p => p.enabled).map(p => p.name)
    if (!targets.every(name => enabled.includes(name))) throw new Error('Some plugins were not enabled. Check codex plugin list.')
  }
  if (!Object.keys(managed).length) {
    if (state.createdMarketplace && !installed().length) codex('marketplace', 'remove', 'u13')
    unlinkSync(registry)
  }
  if (action !== 'check') console.log('Start a new Codex session to load changes.')
  if (action !== 'uninstall') {
    const automatic = targets.filter(name => json(join(managed[name].path, '.codex-plugin/plugin.json')).hooks)
    if (automatic.length)
      console.log('For automatic use, open /hooks in Codex and review and trust the hooks for ' + automatic.join(', ') + '.')
  }
}

try {
  main(process.argv.slice(2))
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
