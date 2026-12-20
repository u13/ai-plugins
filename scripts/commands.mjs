import { existsSync } from 'node:fs'
import { isAbsolute, join, win32 } from 'node:path'

// npm's .cmd files require cmd.exe. Launch the installed program behind the
// shim directly so marketplace paths remain individual arguments.
const bins = {
  codex: ['@openai', 'codex', 'bin', 'codex.js'],
  claude: ['@anthropic-ai', 'claude-code', 'bin', 'claude.exe'],
}

export function windowsCommand(name, path) {
  for (const entry of path.split(';')) {
    const dir = entry.replace(/^"(.*)"$/, '$1')
    if (!isAbsolute(dir)) continue
    const exe = join(dir, name + '.exe')
    if (existsSync(exe)) return [exe]
    if (!existsSync(join(dir, name + '.cmd'))) continue
    // Both global npm installs and project-local node_modules/.bin launchers.
    for (const parent of [join(dir, 'node_modules'), join(dir, '..')]) {
      const bin = join(parent, ...bins[name])
      if (existsSync(bin)) return bin.endsWith('.js') ? [process.execPath, bin] : [bin]
    }
  }
  throw new Error('Cannot find ' + name + '.exe or its npm installation on PATH.')
}

export function command(name) {
  return process.platform === 'win32' ? windowsCommand(name, process.env.PATH || '') : [name]
}

export function sameSource(a, b, platform = process.platform) {
  if (a === b) return true
  if (platform !== 'win32' || !win32.isAbsolute(a) || !win32.isAbsolute(b)) return false
  const normalize = path => win32.normalize(win32.toNamespacedPath(path)).toLowerCase()
  return normalize(a) === normalize(b)
}
