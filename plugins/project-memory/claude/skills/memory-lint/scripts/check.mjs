// Generated from common/memory-lint.mjs by scripts/generate.mjs.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { lstatSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const files = {
  'STATUS.md': { limit: 80 },
  'DECISIONS.md': { prefix: 'D', limit: 150 },
  'DECISIONS.archive.md': { prefix: 'D' },
  'BACKLOG.md': { prefix: 'B' },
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

function detailExists(cwd, path, prefix) {
  const parts = path.split('/')
  const folder = prefix === 'D' ? 'decisions' : 'lessons'
  if (parts.length !== 2 || parts[0] !== folder || !/^[\w-]+\.md$/.test(parts[1])) return false
  const dir = join(cwd, '.u13/memory', folder)
  return stat(dir)?.isDirectory() && stat(join(dir, parts[1]))?.isFile()
}

// Only fingerprints and numeric IDs are needed to compare two versions.
export function checkMemory(cwd, indexes, previous = {}) {
  const issues = []
  const decisions = {}
  const seen = new Map()
  const details = []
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
        const digest = hash(body)
        if (previous[id] && previous[id] !== digest)
          issue('error', at, id + ' was rewritten. Restore the original and supersede it with a new ID.')
        decisions[id] ??= digest
      }
      if (prefix === 'D' || prefix === 'L') {
        // Arrows also describe transitions in plain prose. Only validate detail links.
        for (const [, path] of line.matchAll(/\s->\s*((?:decisions|lessons)\/\S*)/g)) {
          const exists = Boolean(detailExists(cwd, path, prefix))
          details.push(exists)
          if (!exists) issue('warning', at, 'Missing or invalid detail file for ' + id + '.')
        }
      }
    }
  }
  for (const id of Object.keys(previous)) {
    if (!decisions[id]) issue('error', 'DECISIONS.md', id + ' disappeared. Preserve the original in the archive.')
  }
  return { issues, snapshot: { decisions, fingerprint: hash(JSON.stringify([indexes, details])) } }
}

export function report(issues, max = 20) {
  const lines = issues.slice(0, max).map(({ level, at, message }) => level + ' ' + at + ' — ' + message)
  if (issues.length > max) lines.push((issues.length - max) + ' more issues. Run project-memory:memory-lint.')
  return lines.join('\n')
}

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

export function runCheck() {
  try { manual(process.cwd()) }
  catch (error) {
    console.error('Could not check project memory. ' + error.message)
    process.exitCode = 2
  }
}

runCheck()
