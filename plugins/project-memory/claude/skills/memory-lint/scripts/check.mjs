// Generated from common/memory-lint.mjs by scripts/generate.mjs.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { lstatSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const files = {
  'STATUS.md': { limit: 80 },
  'DECISIONS.md': { prefix: 'D', limit: 150 },
  'DECISIONS.archive.md': { prefix: 'D' },
  'BACKLOG.md': { prefix: 'B' },
  'BACKLOG.archive.md': { prefix: 'B' },
  'HISTORY.md': { prefix: 'M' },
  'LESSONS.md': { prefix: 'L', limit: 60 },
  'LESSONS.archive.md': { prefix: 'L' },
}
export const hash = value => createHash('sha256').update(value).digest('hex')
const stat = path => lstatSync(path, { throwIfNoEntry: false })
const number = digits => digits.replace(/^0+(?=\d)/, '')

// Read only known indexes. Never follow project links or open a device or pipe.
export function readMemory(cwd) {
  const indexes = {}
  let dir = cwd
  for (const part of ['.u13', 'memory']) {
    dir = join(dir, part)
    const info = stat(dir)
    if (!info) return indexes
    if (!info.isDirectory()) throw Error('Expected a local .u13/memory directory')
  }
  for (const file of Object.keys(files)) {
    const path = join(dir, file)
    const info = stat(path)
    if (!info) continue
    if (!info.isFile() || info.size > 4 * 1024 * 1024) throw Error('Cannot safely read ' + file)
    indexes[file] = readFileSync(path, 'utf8')
  }
  return indexes
}

function validDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(value)
  return Number.isFinite(+date) && date.toISOString().startsWith(value)
}

function validEntry(prefix, fields) {
  const [, second, third, fourth] = fields
  if (!second || !third) return false
  if (prefix === 'B') return /^P[012]$/.test(second) && fourth
  // Undated imported decisions may already use n/d. Keep those entries immutable.
  if (!validDate(second) && !(prefix === 'D' && /^(unknown|n\/d)$/i.test(second))) return false
  if (prefix === 'M') return true
  if (!fourth) return false
  if (prefix === 'D') return true
  return /^When: .+ Do: .+ Seen: [1-9]\d* \[verified\] \[(cost|silent|risk|repeat)\]/.test(fourth)
}

const folders = { D: 'decisions', B: 'backlog', L: 'lessons' }

function detailExists(cwd, path, prefix, id) {
  const parts = path.split('/')
  const folder = folders[prefix]
  if (parts.length !== 2 || parts[0] !== folder || !/^[\w-]+\.md$/.test(parts[1])) return false
  if (prefix === 'B' && parts[1] !== id + '.md') return false
  const dir = join(cwd, '.u13/memory', folder)
  return stat(dir)?.isDirectory() && stat(join(dir, parts[1]))?.isFile()
}

// Include stray files in the fingerprint so a file-only edit can trigger feedback.
function checkBacklogFiles(cwd, linked, issue, details) {
  for (const folder of ['backlog', 'decisions']) {
    const dir = join(cwd, '.u13/memory', folder)
    if (!stat(dir)?.isDirectory()) continue
    for (const name of readdirSync(dir)) {
      if (!/^B-\d+\.md$/.test(name)) continue
      const path = folder + '/' + name
      details.push(path)
      if (folder === 'decisions') issue('warning', path, 'Misplaced backlog detail. Use backlog/' + name + '.')
      else if (!linked.has(path)) issue('warning', path, 'No matching active or archived backlog link. Reserve this ID.')
    }
  }
}

// Allow correcting the old folder without treating that repair as an archive rewrite.
const backlogHash = line => hash(line.replace(/ -> decisions\/(B-\d+\.md)(?=\s|$)/, ' -> backlog/$1'))

// Active backlog items can change. Archived items and decisions retain their fingerprints.
export function checkMemory(cwd, indexes, previous = {}) {
  const issues = []
  const entries = {}
  const unresolved = {}
  const seen = new Map()
  const backlogBodies = new Map()
  const details = []
  const linked = new Set()
  let highest = 0n
  for (const [id, value] of Object.entries(previous)) {
    if (!id.startsWith('B-') || value === 'unused') continue
    const n = BigInt(id.slice(2))
    if (n > highest) highest = n
  }
  const issue = (level, at, message) => issues.push({ level, at, message })
  for (const [file, text] of Object.entries(indexes)) {
    const { prefix, limit } = files[file]
    const lines = text.split(/\r?\n/)
    if (lines.at(-1) === '') lines.pop()
    if (limit && lines.length > limit)
      issue('warning', file, lines.length + ' lines exceeds ' + limit + '. Compact the index.')
    for (const [i, raw] of lines.entries()) {
      const line = raw.trim()
      if (!line || line.startsWith('#') || /^<!--.*-->$/.test(line)) continue
      const at = file + ':' + (i + 1)
      if ([...line].length > 300) issue('warning', at, 'Entry exceeds 300 characters. Move detail out of the index.')
      if (!prefix) continue // A status line can cite an ID without defining it.
      const fields = line.split('|').map(s => s.trim())
      const match = /^([DBML])-(\d+)$/.exec(fields[0])
      if (match?.[1] !== prefix || !validEntry(prefix, fields))
        issue('error', at, 'Invalid ' + prefix + '-entry. Check the ID, fields and format.')
      if (match?.[1] !== prefix) continue
      const id = prefix + '-' + number(match[2])
      if (seen.has(id)) issue('error', at, 'Duplicate ' + id + ' also defined at ' + seen.get(id) + '.')
      else seen.set(id, at)
      if (prefix === 'D') {
        // Moving a decision may append an archive marker, never change the original text.
        const body = file.endsWith('.archive.md')
          ? line.replace(/\s+\[(?:superseded by D-\d+|obsolete: [^\]]+)\]$/, '') : line
        entries[id] ??= hash(body)
      }
      if (prefix === 'B') {
        const archived = file === 'BACKLOG.archive.md'
        const marker = line.match(/\s+\[(?:done|dropped) ([^\]]+)\]$/)
        const closed = archived && marker && validDate(marker[1])
        if (archived && !closed)
          issue('error', at, 'End archived ' + id + ' with [done YYYY-MM-DD] or [dropped YYYY-MM-DD].')
        if (!archived && marker) issue('error', at, 'Move closed ' + id + ' to BACKLOG.archive.md.')
        if (!archived && (!previous[id] || previous[id] === 'unused') && BigInt(match[2]) <= highest) {
          issue('error', at, id + ' fills a gap. Assign new backlog IDs above B-' + highest + '.')
          // A repair may renumber this newly introduced item without archiving it.
          unresolved[id] = 'unused'
        }
        const body = backlogHash(closed ? line.slice(0, marker.index) : line)
        backlogBodies.set(id, body)
        entries[id] ??= closed ? backlogHash(line) : 'active:' + body
      }
      if (folders[prefix]) {
        // Arrows also describe transitions in plain prose. Only validate detail links.
        for (const [, path] of line.matchAll(/\s->\s*((?:decisions|backlog|lessons)\/\S*)/g)) {
          const exists = Boolean(detailExists(cwd, path, prefix, fields[0]))
          if (exists && prefix === 'B') linked.add(path)
          details.push(exists)
          if (!exists) issue('warning', at, 'Missing or invalid detail file for ' + id + '.' +
            (prefix === 'B' ? ' Expected backlog/' + fields[0] + '.md.' : ''))
        }
      }
    }
  }
  checkBacklogFiles(cwd, linked, issue, details)
  const fingerprint = hash(JSON.stringify([indexes, details]))
  for (const [id, value] of Object.entries(previous)) {
    if (value === 'unused' || entries[id] === value) continue
    // Once an open item disappears, keep its original fingerprint until it is restored
    // or archived. A different item under that number is not a repair.
    if (value.startsWith('active:') && entries[id]) continue
    if (value.startsWith('missing:') && backlogBodies.get(id) === value.slice('missing:'.length)) continue
    unresolved[id] = value.replace(/^active:/, 'missing:')
    if (id.startsWith('B-')) {
      issue('error', seen.get(id) || 'BACKLOG.archive.md', id + (entries[id]
        ? ' was reused or its archive entry changed. Restore the archive and use a fresh ID for new work.'
        : ' disappeared. Preserve the item in BACKLOG.archive.md.'))
    } else if (entries[id]) {
      issue('error', seen.get(id), id + ' was rewritten. Restore the original and supersede it with a new ID.')
    } else issue('error', 'DECISIONS.md', id + ' disappeared. Preserve the original in the archive.')
  }
  return { issues, unresolved, snapshot: { entries, fingerprint } }
}

export function report(issues, max = 20) {
  const lines = issues.slice(0, max).map(({ level, at, message }) => level + ' ' + at + ' — ' + message)
  if (issues.length > max) lines.push((issues.length - max) + ' more issues. Run project-memory:memory-lint.')
  return lines.join('\n')
}

function manual(cwd) {
  const indexes = readMemory(cwd)
  const head = {}
  for (const file of ['DECISIONS.md', 'DECISIONS.archive.md', 'BACKLOG.md', 'BACKLOG.archive.md']) {
    try {
      head[file] = execFileSync('git', ['--no-pager', 'show', 'HEAD:./.u13/memory/' + file],
        { cwd, encoding: 'utf8', stdio: 'pipe', maxBuffer: 4194304, timeout: 3000 })
    } catch { /* No Git, commit or tracked index. Structural checks still work. */ }
  }
  const previous = checkMemory(cwd, head).snapshot.entries
  const { issues } = checkMemory(cwd, indexes, previous)
  console.log(Object.keys(head).length ? 'Compared with HEAD: ' + Object.keys(head).join(', ') + '.' :
    'No committed decision or backlog baseline available. Checked current files only.')
  console.log(report(issues, Infinity) || (Object.keys(indexes).length ? 'No memory issues found.' : 'No memory indexes found.'))
  if (issues.some(issue => issue.level === 'error')) process.exitCode = 1
}

export function runCheck() {
  try { manual(process.cwd()) }
  catch (error) {
    console.error('Could not check project memory. ' + error.message)
    process.exitCode = 2
  }
}

runCheck()
