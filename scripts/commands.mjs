import { existsSync, realpathSync } from 'node:fs'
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
  if (typeof a !== 'string' || typeof b !== 'string') return false
  if (a === b) return true
  if (platform !== 'win32' || !win32.isAbsolute(a) || !win32.isAbsolute(b)) return false
  // Windows may report the same checkout using a short temp path or its long name.
  const normalize = path => {
    const full = process.platform === 'win32' && existsSync(path) ? realpathSync.native(path) : path
    return win32.normalize(win32.toNamespacedPath(full)).toLowerCase()
  }
  return normalize(a) === normalize(b)
}

export function verifyMarketplace(marketplace, expected, local) {
  // The list command can omit marketplaceSource. A checkout root can identify
  // a local installation, but cannot establish which remote was installed.
  const actual = marketplace.marketplaceSource?.source ?? (local ? marketplace.root : undefined)
  if (!actual) throw new Error('Cannot verify the u13 marketplace source. Check codex plugin marketplace list --json.')
  if (!sameSource(actual, expected))
    throw new Error('u13 already points to ' + actual + '. Use the matching checkout and --local for a local marketplace.')
}
