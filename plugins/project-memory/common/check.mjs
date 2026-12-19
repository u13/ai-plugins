import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, readdirSync, renameSync, statSync, unlinkSync, writeFileSync } from 'node:fs'
import { isAbsolute, join, relative, resolve, sep } from 'node:path'
import { checkMemory, hash, readMemory, report } from './memory-lint.mjs'

function manual(cwd) {
  const indexes = readMemory(cwd)
  const head = {}
  for (const file of ['DECISIONS.md', 'DECISIONS.archive.md']) {
    try {
      head[file] = execFileSync('git', ['--no-pager', 'show', 'HEAD:./.u13/memory/' + file],
        { cwd, encoding: 'utf8', stdio: 'pipe', maxBuffer: 4194304, timeout: 3000 })
    } catch { /* No Git, commit or tracked index. Structural checks still work. */ }
  }
  const previous = checkMemory(cwd, head).snapshot.decisions
  const { issues } = checkMemory(cwd, indexes, previous)
  console.log(Object.keys(head).length ? 'Compared decisions with available files in HEAD.' :
    'No committed decision baseline available. Checked current files only.')
  console.log(report(issues, Infinity) || (Object.keys(indexes).length ? 'No memory issues found.' : 'No memory indexes found.'))
  if (issues.some(issue => issue.level === 'error')) process.exitCode = 1
}

function targetsMemory({ cwd, tool_name, tool_input }) {
  const paths = tool_name === 'apply_patch'
    ? Array.from((tool_input.command || '').matchAll(/^\*\*\* (?:Add File|Delete File|Update File|Move to): (.+)$/gm), m => m[1])
    : [tool_input.file_path]
  return paths.some(file => {
    if (!file) return false
    const path = relative(join(cwd, '.u13/memory'), resolve(cwd, file))
    return !isAbsolute(path) && path !== '..' && !path.startsWith('..' + sep)
  })
}

function feedback(hookEventName, message, deny = false) {
  const output = deny ? { permissionDecision: 'deny', permissionDecisionReason: message }
    : { additionalContext: message }
  console.log(JSON.stringify({ systemMessage: message, hookSpecificOutput: { hookEventName, ...output } }))
}

// Pair the two calls by tool ID so simultaneous sessions cannot overwrite each other's baseline.
function hook(event, data) {
  const { cwd, hook_event_name: stage, tool_name, session_id, tool_use_id, agent_id } = event
  const before = stage === 'PreToolUse'
  const shell = ['Bash', 'PowerShell'].includes(tool_name)
  if (!shell && !targetsMemory(event)) return
  if (before && agent_id && !shell)
    return feedback(stage, 'Only the main agent may write project memory. Report decisions and progress instead.', true)

  if (!data || !isAbsolute(data) || !session_id || !tool_use_id) throw Error('Missing hook context')
  const dir = join(data, 'memory-checks')
  const path = join(dir, hash(JSON.stringify([cwd, session_id, tool_use_id])) + '.json')
  const pending = join(dir, hash(JSON.stringify([cwd, session_id])) + '.json')
  const indexes = readMemory(cwd)
  if (before) {
    if (!Object.keys(indexes).length) return
    const { snapshot } = checkMemory(cwd, indexes)
    mkdirSync(dir, { recursive: true, mode: 0o700 })
    // Failed or cancelled tools may never receive a matching PostToolUse event.
    for (const entry of readdirSync(dir)) {
      if (!/^[a-f0-9]{64}\.json$/.test(entry)) continue
      const old = join(dir, entry)
      if (statSync(old, { throwIfNoEntry: false })?.mtimeMs < Date.now() - 86400000) remove(old)
    }
    writeFileSync(path, JSON.stringify(snapshot), { mode: 0o600, flag: 'wx' })
    return
  }

  const previous = readSnapshot(path)
  if (previous) remove(path)
  if (!previous && !Object.keys(indexes).length) return
  // Retain original hashes across repairs so restoring an entry is not itself a rewrite.
  const originals = readSnapshot(pending)
  const baseline = { ...previous?.decisions, ...originals }
  const { issues, snapshot } = checkMemory(cwd, indexes, baseline)
  if (snapshot.fingerprint === previous?.fingerprint) return
  const unresolved = Object.entries(baseline).filter(([id, digest]) => snapshot.decisions[id] !== digest)
  if (unresolved.length) {
    writeFileSync(path, JSON.stringify(Object.fromEntries(unresolved)), { flag: 'wx', mode: 0o600 })
    renameSync(path, pending)
  } else if (originals) remove(pending)
  if (agent_id) issues.unshift({ level: 'error', at: '.u13/memory', message: 'A subagent changed memory. Report this to the main agent.' })
  if (issues.length) feedback(stage, 'Project memory needs attention. The main agent should load project-memory:memory-update and check the final state.\n' + report(issues))
}

function readSnapshot(path) {
  try { return JSON.parse(readFileSync(path, 'utf8')) }
  catch (error) { if (error.code !== 'ENOENT') throw error }
}

function remove(path) {
  try { unlinkSync(path) } catch (error) { if (error.code !== 'ENOENT') throw error }
}

if (process.argv[2] === '--hook') {
  const event = JSON.parse(readFileSync(0, 'utf8'))
  try { hook(event, process.argv[3]) }
  catch {
    feedback(event.hook_event_name, 'Project memory validation unavailable. Check local files and plugin data access, then run project-memory:memory-lint.')
  }
} else {
  try { manual(process.cwd()) }
  catch (error) {
    console.error('Could not check project memory. ' + error.message)
    process.exitCode = 2
  }
}
