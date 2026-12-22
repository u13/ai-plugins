// The main agent assigns scope. This helper moves existing lines without regenerating them.
import { constants, copyFileSync, lstatSync, mkdirSync, readFileSync, renameSync, rmdirSync, writeFileSync, unlinkSync } from 'node:fs'
import { join } from 'node:path'
import { areaHeader, areaRoots, checkMemory, globalFile, readMemory, validArea } from './memory-lint.mjs'

const cwd = process.cwd()
const requireThat = (ok, message) => { if (!ok) throw Error(message) }

function prepare(source) {
  const files = readMemory(cwd)
  const root = Object.keys(areaRoots).find(key => key === source || source?.startsWith(areaRoots[key] + '/active/'))
  requireThat(root && Object.hasOwn(files, source), 'Expected a flat root or a listed active area file.')
  const folder = areaRoots[root]
  const flat = source === root
  requireThat(!flat || !files[root].startsWith(areaHeader), 'Already indexed.')
  const before = checkMemory(cwd, files)
  requireThat(!before.issues.some(i => i.level === 'error'), 'Resolve memory errors before splitting.')
  const records = []
  const counts = new Map()
  for (const line of files[source].split(/\r?\n/)) {
    if (!line.trim() || /^\s*#/.test(line) || /^\s*<!--.*-->\s*$/.test(line)) continue
    const [id, , area] = line.split('|').map(s => s.trim())
    requireThat(/^[DB]-\d+$/.test(id) && area, 'Unknown content. Preserve the source and check it manually.')
    records.push({ id, area, line })
    counts.set(area, (counts.get(area) ?? 0) + 1)
  }
  requireThat(records.length, 'Nothing to split.')
  return { source, root, folder, flat, files, records, before,
    summary: { digest: before.snapshot.fingerprint, counts: Object.fromEntries(counts) } }
}

function plan(state, input) {
  const { source, root, folder, flat, files, records, before } = state
  const { digest, groups } = input
  requireThat(digest === state.summary.digest, 'Memory changed. Review the current source and retry.')
  requireThat(Array.isArray(groups) && groups.length, 'Supply area groups.')
  const byId = new Map()
  const byArea = new Map()
  const buckets = new Map()
  const ids = new Set(records.map(r => r.id))
  for (const { name, scope, areas = [], ids: selected = [] } of groups) {
    requireThat(typeof name === 'string' && validArea(name + '.md') && !buckets.has(name), 'Invalid or duplicate area name.')
    requireThat(typeof scope === 'string' && scope.trim() && !/[|\r\n]/.test(scope), 'Invalid area scope.')
    buckets.set(name, { scope: scope.trim(), lines: [] })
    for (const area of areas) {
      requireThat(!byArea.has(area), 'Ambiguous area mapping.')
      byArea.set(area, name)
    }
    for (const id of selected) {
      requireThat(ids.has(id) && !byId.has(id), 'Unknown or duplicate ID assignment.')
      byId.set(id, name)
    }
  }
  for (const { id, area, line } of records) {
    const name = byId.get(id) ?? byArea.get(area)
    requireThat(name, 'Missing destination for ' + id)
    buckets.get(name).lines.push(line)
  }
  const outputs = new Map()
  const active = folder + '/active/'
  const reserved = new Set([...Object.keys(files), ...[...buckets.keys()].map(name => active + name + '.md')])
  const rows = flat ? areaHeader.split('\n') : files[root].trimEnd().split(/\r?\n/)
  const today = new Date().toISOString().slice(0, 10)
  for (const [name, { scope, lines }] of buckets) {
    const global = folder === 'decisions' && globalFile.test(name + '.md')
    requireThat(lines.length || (global && name === 'global'), 'Empty area ' + name)
    const base = name.replace(/-\d{3}$/, '')
    let part = base === name ? 1 : Number(name.slice(-3))
    // Keep an existing area's first part at its original path and preserve its creation date.
    for (let offset = 0; offset < Math.max(lines.length, 1); offset += 150) {
      let slug = name
      if (offset) {
        do { slug = base + '-' + String(++part).padStart(3, '0') }
        while (reserved.has(active + slug + '.md'))
      }
      const path = active + slug + '.md'
      reserved.add(path)
      requireThat(validArea(slug + '.md') && !outputs.has(path) && (path === source || !Object.hasOwn(files, path)),
        'Area path conflict: ' + path)
      const row = rows.findIndex(line => line.startsWith('| [' + slug + '](' + path + ') | '))
      const created = row < 0 ? today : rows[row].split('|')[2].trim()
      rows[row < 0 ? rows.length : row] = '| [' + slug + '](' + path + ') | ' + created + ' | ' + scope + ' |'
      outputs.set(path, lines.slice(offset, offset + 150).join('\n') + (lines.length ? '\n' : ''))
    }
  }
  requireThat(flat || (outputs.has(source) && outputs.size > 1), 'Retain the original area and split out new areas.')
  requireThat(rows.length <= 150, 'Index would exceed 150 lines. Choose broader areas.')
  outputs.set(root, rows.join('\n') + '\n')
  const after = checkMemory(cwd, { ...files, ...Object.fromEntries(outputs) }, before.snapshot.entries)
  requireThat(!after.issues.some(i => i.level === 'error'), 'Split failed validation. Check global.md and area assignments.')
  for (const [id, value] of Object.entries(before.snapshot.entries))
    requireThat(after.snapshot.entries[id] === value, 'Record changed: ' + id)
  return outputs
}

// Recheck every ancestor on the way to each write and cleanup. A replaced directory
// may be a symlink or a Windows junction, including after a failed validation.
function local(file) {
  const parts = file.split('/')
  const name = parts.pop()
  let dir = cwd
  for (const part of ['.u13', 'memory', ...parts]) {
    dir = join(dir, part)
    requireThat(lstatSync(dir).isDirectory(), 'Expected a local directory at ' + dir)
  }
  return join(dir, name)
}

function verify(file, text) {
  const path = local(file)
  requireThat(lstatSync(path).isFile() && readFileSync(path, 'utf8') === text, 'Changed during split: ' + file)
}

function apply(state, outputs) {
  const { root, source, folder, files } = state
  const created = new Map()
  const recovery = '.split-recovery'
  const backup = file => recovery + '/' + file.replaceAll('/', '_')
  const staged = file => backup(file) + '.new'
  const originals = new Map()
  let verified = false
  // This exclusive directory also prevents a second split while recovery is pending.
  mkdirSync(local(recovery), { mode: 0o700 })
  try {
    for (const dir of [folder, folder + '/active']) {
      if (!lstatSync(local(dir), { throwIfNoEntry: false })) mkdirSync(local(dir))
      requireThat(lstatSync(local(dir)).isDirectory(), 'Unsafe area directory: ' + dir)
    }
    for (const [file, text] of outputs) {
      const target = file === root || file === source ? staged(file) : file
      writeFileSync(local(target), text, { flag: 'wx', mode: 0o600 })
      created.set(target, text)
      verify(target, text)
    }
    const current = readMemory(cwd)
    const expected = { ...Object.fromEntries(outputs), ...files }
    requireThat(Object.keys(expected).length === Object.keys(current).length &&
      Object.entries(expected).every(([file, text]) => current[file] === text), 'Concurrent memory edit. Retry.')
    // Capture the actual file being replaced, including an edit just after validation.
    // Never overwrite another writer's replacement. Leave originals on interruption.
    for (const file of new Set([root, source])) {
      verify(file, files[file])
      verify(staged(file), outputs.get(file))
      renameSync(local(file), local(backup(file)))
      originals.set(backup(file), files[file])
      verify(backup(file), files[file])
      copyFileSync(local(staged(file)), local(file), constants.COPYFILE_EXCL)
    }
    const result = readMemory(cwd)
    requireThat([...outputs].every(([file, text]) => result[file] === text), 'Verify the interrupted split with memory-lint.')
    verified = true
  } finally {
    if (verified || !originals.size) {
      for (const [file, text] of [...created, ...originals]) {
        if (verified && outputs.has(file)) continue
        verify(file, text)
        unlinkSync(local(file))
      }
      rmdirSync(local(recovery))
    } else console.error('Split interrupted. Compare originals in .u13/memory/.split-recovery/ before retrying.')
  }
}

try {
  const applying = process.argv[3] === '--apply'
  const input = applying ? JSON.parse(readFileSync(0, 'utf8')) : null
  const state = prepare(process.argv[2])
  if (applying) {
    const outputs = plan(state, input)
    apply(state, outputs)
    console.log('Verified ' + state.records.length + ' records in ' + (outputs.size - 1) + ' area files.')
  } else console.log(JSON.stringify(state.summary))
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
