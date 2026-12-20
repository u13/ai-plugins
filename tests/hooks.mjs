import { spawnSync } from 'node:child_process'
import assert from 'node:assert/strict'

// Model the client's plugin placeholders, then run the declared command in
// the platform shell with the event on stdin, including paths with spaces.
export function runHook(command, cwd, root, data, input = {}) {
  const vars = { PLUGIN_ROOT: root, PLUGIN_DATA: data, CLAUDE_PLUGIN_ROOT: root, CLAUDE_PLUGIN_DATA: data }
  const expanded = command.replace(/\$\{(\w+)\}/g, (_, key) => {
    assert.ok(vars[key], 'Unknown hook variable ' + key)
    return process.platform === 'win32' ? '%' + key + '%' : '${' + key + '}'
  })
  const result = spawnSync(expanded, {
    cwd, input: JSON.stringify(input), shell: true, encoding: 'utf8',
    env: { ...process.env, ...vars }, timeout: 10000,
  })
  assert.equal(result.status, 0, String(result.error || result.stderr))
  return result.stdout
}
