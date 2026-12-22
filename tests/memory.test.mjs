import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { runHook } from './hooks.mjs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { checkMemory, readMemory, report } from '../plugins/project-memory/common/memory-lint.mjs'

const root = fileURLToPath(new URL('../plugins/project-memory/', import.meta.url))
const decision = 'D-007 | 2026-12-01 | mail | Keep reminders as drafts.'
const backlog = 'B-042 | P1 | mail | Retry failed reminders | source: review'
const closed = backlog + ' [done 2026-12-21]'
const lesson = 'L-1 | 2026-12-01 | mail | When: Editing. Do: Check queue. Seen: 1 [verified] [risk]'
const read = file => readFileSync(file, 'utf8')

function project(t) {
  const temp = mkdtempSync(join(tmpdir(), 'memory test '))
  t.after(() => rmSync(temp, { recursive: true, force: true }))
  const cwd = join(temp, 'project')
  const dir = join(cwd, '.u13/memory')
  const data = join(temp, 'plugin data')
  mkdirSync(cwd)
  function write(file, value) {
    mkdirSync(dir, { recursive: true })
    writeFileSync(join(dir, file), value)
  }
  function hook(stage, tool, extra = {}) {
    const platform = tool === 'apply_patch' ? 'codex' : 'claude'
    const { hooks } = JSON.parse(read(join(root, platform, 'hooks.json')))
    const [{ matcher, hooks: [rule] }] = hooks[stage]
    assert.ok(new RegExp(matcher).test(tool))
    const input = {
      hook_event_name: stage, tool_name: tool, cwd, session_id: 'session', tool_use_id: 'tool',
      tool_input: tool === 'apply_patch' ? { command: '*** Begin Patch\n*** Update File: .u13/memory/DECISIONS.md\n*** End Patch' }
        : { file_path: join(dir, 'DECISIONS.md') }, ...extra,
    }
    const output = runHook(rule.command, cwd, root, data, input)
    return output ? JSON.parse(output).hookSpecificOutput : null
  }
  const manual = () => spawnSync(process.execPath, [join(root, 'common/check.mjs')], { cwd, encoding: 'utf8' })
  return { cwd, dir, data, write, hook, manual }
}

test('existing entries and references are distinct from ID definitions', t => {
  const { cwd } = project(t)
  const { issues } = checkMemory(cwd, {
    'DECISIONS.md': '# Choices\n<!-- D-<n> -->\n' + decision + ' Supersedes: D-6.',
    'DECISIONS.archive.md': 'D-6 | unknown | mail | Disable. [superseded by D-007]',
    'STATUS.md': '## Next\n- B-2, D-007\n## Last done\n- 2026-12-01 M-1 Launch',
    'BACKLOG.md': 'B-2 | P1 | mail | Review D-007 | source: T-2',
    'HISTORY.md': 'M-1 | 2026-12-01 | Launch',
    'LESSONS.md': lesson,
  })
  assert.deepEqual(issues, [])
})

test('the memory templates allow several archived items per milestone and routine work without one', t => {
  const { cwd, dir, write } = project(t)
  const format = read(join(root, 'common/references/format.md'))
  const indexes = {}
  for (const file of ['STATUS.md', 'HISTORY.md', 'BACKLOG.md', 'BACKLOG.archive.md']) {
    const section = format.split('## ' + file)[1]
    indexes[file] = section.split('```')[1].trim()
  }
  mkdirSync(join(dir, 'backlog'), { recursive: true })
  for (const [, path] of Object.values(indexes).join('\n').matchAll(/-> (backlog\/B-\d+\.md)/g))
    write(path, 'Example details')
  assert.deepEqual(checkMemory(cwd, indexes).issues, [])
  const history = indexes['HISTORY.md']
  const archived = indexes['BACKLOG.archive.md']
  assert.match(history, /^M-\d+ .*\(B-\d+, B-\d+\)$/m)
  assert.match(history, /^M-\d+ (?!.*B-).*$/m)
  assert.match(archived, /^B-09 .*\[done /m)
  assert.doesNotMatch(history, /B-09\b/)
})

test('legacy undated decisions and prose arrows do not hide genuine broken links', t => {
  const { cwd } = project(t)
  const indexes = {
    'DECISIONS.md': 'D-007 | n/d | mail | Workflow: draft -> review -> sent.',
    'DECISIONS.archive.md': 'D-1 | n/d | mail | Inbox -> archive. [obsolete: replaced]',
    'LESSONS.md': lesson + ' -> lessons/missing.md',
  }
  const { issues } = checkMemory(cwd, indexes)
  assert.equal(issues.length, 1)
  assert.match(report(issues), /Missing or invalid detail file for L-1/)
})

test('malformed dates, IDs, priorities, lesson fields and cross-archive duplicates are errors', t => {
  const { cwd } = project(t)
  const { issues } = checkMemory(cwd, {
    'DECISIONS.md': decision + '\nmissing ID\nD-9 | 2026-02-30 | mail | No.',
    'DECISIONS.archive.md': decision.replace('007', '7'),
    'BACKLOG.md': 'B-3 | P7 | mail | Test',
    'LESSONS.md': lesson.replace('[verified]', ''),
    'LESSONS.archive.md': lesson,
    'HISTORY.md': 'D-3 | 2026-12-01 | Oops',
  })
  assert.equal(issues.length, 7)
  assert.ok(issues.every(issue => issue.level === 'error'))
  assert.match(report(issues), /Duplicate D-7/)
  assert.match(report(issues), /Duplicate L-1/)
  assert.doesNotMatch(report(issues), /Keep reminders/)
})

test('line limits, long Unicode entries and missing detail links produce warnings', t => {
  const { cwd, dir, write } = project(t)
  write('DECISIONS.md', decision + ' -> decisions/D-007.md\n' + '# heading\n'.repeat(150))
  write('LESSONS.md', lesson + ' -> lessons/mail.md\n' + '# heading\n'.repeat(60))
  write('STATUS.md', '😀'.repeat(300) + '\n' + 'x'.repeat(301) + '\n' + '# heading\n'.repeat(79))
  const check = () => checkMemory(cwd, readMemory(cwd)).issues
  assert.equal(check().length, 6)
  assert.ok(check().every(issue => issue.level === 'warning'))
  for (const folder of ['decisions', 'lessons']) mkdirSync(join(dir, folder))
  write('decisions/D-007.md', 'Longer reasoning')
  write('lessons/mail.md', 'Evidence')
  assert.equal(check().length, 4)
  for (const [name, lines] of [['DECISIONS.md', 150], ['STATUS.md', 80], ['LESSONS.md', 60]])
    write(name, '# heading\r\n'.repeat(lines))
  assert.deepEqual(check(), [])
})

test('active backlog items can change priority and close, but closed IDs stay reserved', t => {
  const { cwd } = project(t)
  const active = { 'BACKLOG.md': backlog }
  const archive = { 'BACKLOG.archive.md': closed }
  const before = checkMemory(cwd, active).snapshot.entries
  const after = checkMemory(cwd, archive, before)
  assert.deepEqual(after.issues, [])
  assert.deepEqual(checkMemory(cwd, { 'BACKLOG.md': backlog.replace('P1', 'P2') }, before).issues, [])
  assert.deepEqual(checkMemory(cwd, { 'BACKLOG.archive.md': closed.replace('done', 'dropped') }, before).issues, [])
  for (const invalid of [backlog, closed.replace('12-21', '02-30')])
    assert.match(report(checkMemory(cwd, { 'BACKLOG.archive.md': invalid }).issues), /End archived/)
  assert.match(report(checkMemory(cwd, { 'BACKLOG.md': closed }).issues), /Move closed/)
  assert.match(report(checkMemory(cwd, {}, before).issues), /B-42 disappeared/)
  const check = indexes => report(checkMemory(cwd, indexes, after.snapshot.entries).issues)
  assert.equal(check({ ...archive, 'BACKLOG.md': backlog.replace('042', '043') + ' (follow-up to B-042)' }), '')
  assert.match(check({ ...archive, 'BACKLOG.md': backlog.replace('042', '42') }), /Duplicate B-42/)
  assert.match(check({ ...archive, 'BACKLOG.md': backlog.replace('042', '9') }), /above B-42/)
  assert.match(check(active), /reused/)
  assert.match(check({ 'BACKLOG.archive.md': closed.replace('Retry', 'Cancel') }), /archive entry changed/)
  assert.match(check({}), /B-42 disappeared/)
})

test('backlog details stay linked through archival and misplaced or mismatched files are flagged', t => {
  const { cwd, dir, write } = project(t)
  write('BACKLOG.md', backlog + ' -> backlog/B-042.md')
  const check = () => report(checkMemory(cwd, readMemory(cwd)).issues)
  assert.match(check(), /Expected backlog\/B-042.md/)
  for (const folder of ['decisions', 'backlog']) mkdirSync(join(dir, folder))
  write('backlog/B-042.md', 'Steps')
  assert.equal(check(), '')
  write('BACKLOG.md', '')
  write('BACKLOG.archive.md', backlog + ' -> backlog/B-042.md [done 2026-12-21]')
  assert.equal(check(), '')
  const misplaced = checkMemory(cwd, {
    'BACKLOG.archive.md': backlog + ' -> decisions/B-042.md [done 2026-12-21]',
  }).snapshot.entries
  assert.deepEqual(checkMemory(cwd, readMemory(cwd), misplaced).issues, [])
  write('BACKLOG.archive.md', backlog.replace('042', '043') + ' -> backlog/B-042.md [done 2026-12-21]')
  assert.match(check(), /Expected backlog\/B-043.md/)
  assert.match(check(), /No matching active or archived/)
  write('decisions/B-043.md', 'Old notes')
  write('BACKLOG.archive.md', '')
  write('BACKLOG.md', backlog.replace('042', '043') + ' -> decisions/B-043.md')
  assert.match(check(), /Misplaced backlog detail/)
  assert.match(check(), /Expected backlog\/B-043.md/)
})

test('backlog hooks allow archival, catch reuse and allow restoring the archive without Git', t => {
  const { write, hook, data } = project(t)
  const change = (active, archived) => {
    const input = { tool_input: { command: '*** Update File: .u13/memory/BACKLOG.md\n*** Update File: .u13/memory/BACKLOG.archive.md' } }
    hook('PreToolUse', 'apply_patch', input)
    write('BACKLOG.md', active)
    write('BACKLOG.archive.md', archived)
    return hook('PostToolUse', 'apply_patch', input)?.additionalContext
  }
  write('BACKLOG.md', backlog)
  assert.match(change('', ''), /disappeared/)
  assert.match(change(backlog.replace('Retry failed reminders', 'Unrelated work'), ''), /reused/)
  assert.equal(change('', closed), undefined)
  assert.match(change(backlog, ''), /reused/)
  assert.equal(change('', closed), undefined)
  assert.match(change(backlog.replace('042', '009'), closed), /fills a gap/)
  assert.equal(change(backlog.replace('042', '043'), closed), undefined)
  assert.deepEqual(readdirSync(join(data, 'memory-checks')), [])
})

test('archive moves and grouping preserve history while rewrites and deletions fail', t => {
  const { cwd } = project(t)
  const before = checkMemory(cwd, { 'DECISIONS.md': decision }).snapshot.entries
  const compare = indexes => report(checkMemory(cwd, indexes, before).issues)
  assert.equal(compare({ 'DECISIONS.md': '## mail\n' + decision }), '')
  const archived = decision + ' [superseded by D-8]'
  assert.equal(compare({ 'DECISIONS.archive.md': archived,
    'DECISIONS.md': 'D-8 | 2026-12-02 | mail | Allow sending. Supersedes: D-007.' }), '')
  assert.equal(compare({ 'DECISIONS.archive.md': decision + ' [obsolete: feature removed]' }), '')
  assert.match(compare({ 'DECISIONS.archive.md': archived.replace('Keep', 'Remove') }), /rewritten/)
  assert.match(compare({}), /disappeared/)
})

for (const tool of ['Write', 'Edit', 'apply_patch', 'Bash']) {
  test(tool + ' hook detects a rewrite without Git and cleans up its private snapshot', t => {
    const { dir, data, write, hook } = project(t)
    write('DECISIONS.md', decision)
    assert.equal(hook('PreToolUse', tool), null)
    const folder = join(data, 'memory-checks')
    const [file] = readdirSync(folder)
    assert.doesNotMatch(read(join(folder, file)), /mail|reminders/)
    write('DECISIONS.md', decision.replace('Keep', 'Delete'))
    const result = hook('PostToolUse', tool)
    assert.equal(result.hookEventName, 'PostToolUse')
    assert.match(result.additionalContext, /rewritten/)
    assert.ok(!existsSync(join(folder, file)))
    assert.equal(readdirSync(folder).length, 1)
    assert.doesNotMatch(read(join(folder, readdirSync(folder)[0])), /mail|reminders/)
    assert.deepEqual(readdirSync(dir), ['DECISIONS.md'])
  })
}

test('subagent edits are denied when identified, while unrelated files and reads stay quiet', t => {
  const { hook, write, data } = project(t)
  write('DECISIONS.md', 'invalid')
  assert.equal(hook('PreToolUse', 'Edit', { agent_id: 'finisher' }).permissionDecision, 'deny')
  assert.equal(hook('PreToolUse', 'Edit', { agent_id: 'finisher', tool_input: { file_path: '.u13/memory-other/file' } }), null)
  assert.ok(!existsSync(data))
  assert.equal(hook('PreToolUse', 'Bash'), null)
  assert.equal(hook('PostToolUse', 'Bash'), null)
})

test('manual lint is read-only, works with no Git and never follows index symlinks', t => {
  const { dir, write, manual, cwd } = project(t)
  assert.equal(manual().status, 0)
  assert.ok(!existsSync(dir))
  write('DECISIONS.md', 'invalid')
  const result = manual()
  assert.equal(result.status, 1)
  assert.match(result.stdout, /DECISIONS.md:1/)
  assert.equal(read(join(dir, 'DECISIONS.md')), 'invalid')
  // Junctions need no Windows developer mode or administrator privileges.
  mkdirSync(join(cwd, 'other'))
  symlinkSync(join(cwd, 'other'), join(dir, 'STATUS.md'), process.platform === 'win32' ? 'junction' : 'dir')
  assert.throws(() => readMemory(cwd), /safely read/)
})

test('restoring an accidentally rewritten decision clears the warning', t => {
  const { write, hook } = project(t)
  write('DECISIONS.md', decision)
  hook('PreToolUse', 'Edit')
  write('DECISIONS.md', decision.replace('Keep', 'Remove'))
  assert.match(hook('PostToolUse', 'Edit').additionalContext, /rewritten/)
  hook('PreToolUse', 'Edit')
  write('DECISIONS.md', decision)
  assert.equal(hook('PostToolUse', 'Edit'), null)
})

test('first write checks new memory, and shell changes by identified subagents are reported', t => {
  const { write, hook } = project(t)
  assert.equal(hook('PreToolUse', 'Write'), null)
  write('DECISIONS.md', decision + '\n' + decision)
  assert.match(hook('PostToolUse', 'Write').additionalContext, /Duplicate/)
  write('DECISIONS.md', decision)
  const shell = { agent_id: 'finisher', tool_input: { command: './script' } }
  assert.equal(hook('PreToolUse', 'Bash', shell), null)
  write('STATUS.md', '## Now\n- Test')
  assert.match(hook('PostToolUse', 'Bash', shell).additionalContext, /subagent/)
})

test('an archive move in one tool call passes without leaving a snapshot', t => {
  const { write, hook, data } = project(t)
  write('DECISIONS.md', decision)
  hook('PreToolUse', 'apply_patch')
  write('DECISIONS.md', 'D-8 | 2026-12-02 | mail | Allow sending. Supersedes: D-007.')
  write('DECISIONS.archive.md', decision + ' [superseded by D-8]')
  assert.equal(hook('PostToolUse', 'apply_patch'), null)
  assert.deepEqual(readdirSync(join(data, 'memory-checks')), [])
})

test('manual lint compares tracked decisions and backlog with HEAD in an isolated Git fixture', t => {
  const { cwd, write, manual } = project(t)
  // Git for Windows rejects Node's null device as a configuration file.
  const globalConfig = join(cwd, 'empty.gitconfig')
  writeFileSync(globalConfig, '')
  const git = (...args) => {
    const result = spawnSync('git', args, {
      cwd, encoding: 'utf8',
      env: { PATH: process.env.PATH, SystemRoot: process.env.SystemRoot, GIT_CONFIG_GLOBAL: globalConfig, GIT_CONFIG_NOSYSTEM: '1' },
    })
    assert.equal(result.status, 0, result.stderr)
  }
  git('init', '--quiet')
  write('DECISIONS.md', decision)
  write('BACKLOG.md', backlog.replace('042', '043'))
  write('BACKLOG.archive.md', closed)
  git('add', '.u13/memory')
  git('-c', 'user.name=Fixture', '-c', 'user.email=test@example.invalid', 'commit', '-qm', 'Initial decision')
  write('DECISIONS.md', decision.replace('Keep', 'Remove'))
  const result = manual()
  assert.equal(result.status, 1)
  assert.match(result.stdout, /rewritten/)
  write('DECISIONS.md', '')
  write('DECISIONS.archive.md', decision + ' [obsolete: feature removed]')
  assert.equal(manual().status, 0)
  write('BACKLOG.md', backlog)
  write('BACKLOG.archive.md', '')
  const reused = manual()
  assert.equal(reused.status, 1)
  assert.match(reused.stdout, /B-42 was reused/)
  assert.match(reused.stdout, /B-43 disappeared/)
  write('BACKLOG.md', backlog.replace('042', '043'))
  write('BACKLOG.archive.md', closed)
  write('DECISIONS.md', decision)
  write('DECISIONS.archive.md', '')
  assert.equal(split(cwd, 'DECISIONS.md', [globals, mail]).status, 0)
  assert.equal(split(cwd, 'BACKLOG.md', [mail]).status, 0)
  assert.equal(manual().status, 0)
  git('add', '.u13/memory')
  git('-c', 'user.name=Fixture', '-c', 'user.email=test@example.invalid', 'commit', '-qm', 'Indexed')
  const candidate = () => spawnSync(process.execPath, [join(root, 'common/check.mjs'), '--next-ids'], { cwd, encoding: 'utf8' })
  assert.equal(candidate().status, 0)
  const saved = readMemory(cwd)
  write('DECISIONS.md', saved['DECISIONS.md'].split('\n').filter(line => !line.includes('mail.md')).join('\n'))
  rmSync(join(cwd, '.u13/memory/decisions/active/mail.md'))
  const missing = candidate()
  assert.notEqual(missing.status, 0)
  assert.equal(missing.stdout, '')
  assert.match(missing.stderr, /D-7 disappeared/)
  write('DECISIONS.md', saved['DECISIONS.md'])
  write('decisions/active/mail.md', decision)
  write('BACKLOG.archive.md', '')
  assert.match(candidate().stderr, /B-42 disappeared/)
  write('BACKLOG.archive.md', closed)
  write('decisions/active/mail.md', decision.replace('Keep', 'Remove'))
  write('backlog/active/mail.md', '')
  const edited = manual()
  assert.equal(edited.status, 1)
  assert.match(edited.stdout, /D-7 was rewritten/)
  assert.match(edited.stdout, /B-43 disappeared/)
  write('decisions/active/mail.md', '')
  write('DECISIONS.archive.md', decision + ' [obsolete: removed]')
  write('BACKLOG.archive.md', closed + '\n' + closed.replace('042', '043'))
  assert.equal(manual().status, 0)
  write('DECISIONS.archive.md', '')
  assert.match(manual().stdout, /D-7 disappeared/)
})

const areaHeader = '| File | Created | Scope |\n|---|---|---|\n'
const globalRow = '| [global](decisions/active/global.md) | 2026-12-22 | All project work |\n'
const globalIndex = areaHeader + globalRow
const globalPath = 'decisions/active/global.md'
const globals = { name: 'global', scope: 'Always read', areas: ['global'] }
const mail = { name: 'mail', scope: 'Mail and notifications', areas: ['mail'] }

function split(cwd, source, groups, digest) {
  const script = join(root, 'common/split.mjs')
  const run = (args, input) => spawnSync(process.execPath, [script, source, ...args], { cwd, input, encoding: 'utf8' })
  if (!digest) {
    const preview = run([])
    assert.equal(preview.status, 0, preview.stderr)
    digest = JSON.parse(preview.stdout).digest
  }
  return run(['--apply'], JSON.stringify({ digest, groups }))
}

test('split legacy decisions before overflow, preserving cross-area IDs, order, details and hooks', t => {
  const { cwd, dir, write, hook, manual } = project(t)
  const rows = Array.from({ length: 148 }, (_, i) =>
    'D-' + (i + 1) + ' | 2026-12-01 | mail | Rule ' + i + ' — see D-1')
  rows[2] += ' -> decisions/D-3.md'
  write('DECISIONS.md', '# Decisions\r\n## mail\r\n' + rows.join('\r\n') + '\r\n')
  mkdirSync(join(dir, 'decisions'))
  write('decisions/D-3.md', 'Context')
  write('DECISIONS.archive.md', 'D-150 | unknown | api | Old rule [obsolete: removed]')
  write('BACKLOG.md', backlog)
  assert.deepEqual(checkMemory(cwd, readMemory(cwd)).issues, [])
  hook('PreToolUse', 'Bash')
  const result = split(cwd, 'DECISIONS.md', [{ ...globals, ids: ['D-1'] }, mail])
  assert.equal(result.status, 0, result.stderr)
  assert.equal(hook('PostToolUse', 'Bash'), null)
  const files = readMemory(cwd)
  assert.ok(files['DECISIONS.md'].startsWith(areaHeader))
  assert.doesNotMatch(files['DECISIONS.md'], /D-\d/)
  assert.equal(files[globalPath], rows[0] + '\n')
  assert.equal(files['decisions/active/mail.md'], rows.slice(1).join('\n') + '\n')
  assert.equal(files['BACKLOG.md'], backlog)
  assert.equal(read(join(dir, 'decisions/D-3.md')), 'Context')
  assert.equal(manual().status, 0)
  hook('PreToolUse', 'Edit', { tool_input: { file_path: join(dir, globalPath) } })
  write(globalPath, rows[0] + ' changed')
  assert.match(hook('PostToolUse', 'Edit', { tool_input: { file_path: join(dir, globalPath) } }).additionalContext, /rewritten/)
})

test('oversized global rules and backlog split independently into chronological continuations', t => {
  const { cwd, write, manual } = project(t)
  const rows = Array.from({ length: 301 }, (_, i) => 'D-' + (i + 1) + ' | unknown | global | Rule ' + i)
  const actions = rows.map((_, i) => 'B-' + (i + 1) + ' | P2 | mail | Task ' + i)
  write('DECISIONS.md', rows.join('\n'))
  write('BACKLOG.md', actions.join('\n'))
  assert.match(manual().stdout, /BACKLOG.md.*exceeds 150/)
  assert.equal(split(cwd, 'BACKLOG.md', [mail]).status, 0)
  assert.equal(readMemory(cwd)['DECISIONS.md'], rows.join('\n'))
  assert.equal(split(cwd, 'DECISIONS.md', [globals]).status, 0)
  const files = readMemory(cwd)
  for (const [prefix, name, original] of [['decisions', 'global', rows], ['backlog', 'mail', actions]]) {
    const parts = ['', '-002', '-003'].map(suffix => files[prefix + '/active/' + name + suffix + '.md'])
    assert.equal(parts.join(''), original.join('\n') + '\n')
  }
  assert.deepEqual(checkMemory(cwd, files).issues, [])
  const part = 'decisions/active/global-002.md'
  const extra = 'D-302 | unknown | global | Added constraint'
  write(part, files[part] + extra + '\n')
  const overflow = split(cwd, part, [{ ...globals, name: 'global-002' }])
  assert.equal(overflow.status, 0, overflow.stderr)
  const expanded = readMemory(cwd)
  assert.equal(expanded['decisions/active/global-003.md'], files['decisions/active/global-003.md'])
  assert.equal(expanded['decisions/active/global-004.md'], extra + '\n')
  assert.equal(expanded[part], files[part])
  const result = split(cwd, 'backlog/active/mail.md', [mail, { name: 'delivery', scope: 'Retries', ids: ['B-1'] }])
  assert.equal(result.status, 0, result.stderr)
  assert.equal(readMemory(cwd)['backlog/active/delivery.md'], actions[0] + '\n')
  assert.deepEqual(checkMemory(cwd, readMemory(cwd)).issues, [])
})

test('unsafe, incomplete, duplicate and stale split requests never replace the source', t => {
  const { cwd, write, dir } = project(t)
  write('DECISIONS.md', decision)
  const digest = checkMemory(cwd, readMemory(cwd)).snapshot.fingerprint
  for (const groups of [[globals], [globals, mail, mail], [globals, { ...mail, name: '../outside' }], [mail]]) {
    assert.equal(split(cwd, 'DECISIONS.md', groups, digest).status, 1)
    assert.deepEqual(readdirSync(dir), ['DECISIONS.md'])
  }
  write('DECISIONS.md', decision + ' Updated.')
  assert.match(split(cwd, 'DECISIONS.md', [globals, mail], digest).stderr, /Memory changed/)
  assert.equal(read(join(dir, 'DECISIONS.md')), decision + ' Updated.')
  const updated = checkMemory(cwd, readMemory(cwd)).snapshot.fingerprint
  mkdirSync(join(dir, '.split-recovery'))
  write('.split-recovery/DECISIONS.md', 'Recovery copy')
  assert.notEqual(split(cwd, 'DECISIONS.md', [globals, mail], updated).status, 0)
  assert.equal(read(join(dir, '.split-recovery/DECISIONS.md')), 'Recovery copy')
  assert.equal(read(join(dir, 'DECISIONS.md')), decision + ' Updated.')
  rmSync(join(dir, '.split-recovery'), { recursive: true })
  mkdirSync(join(dir, 'decisions/active'), { recursive: true })
  write(globalPath, 'Interrupted copy')
  const result = spawnSync(process.execPath, [join(root, 'common/split.mjs'), 'DECISIONS.md'], { cwd })
  assert.equal(result.status, 1)
  assert.equal(read(join(dir, globalPath)), 'Interrupted copy')
})

test('reject invalid links, mixed formats, unlisted files and duplicate IDs across areas and archives', t => {
  const { cwd } = project(t)
  const check = (table, extra = {}) => report(checkMemory(cwd, { 'DECISIONS.md': table, [globalPath]: decision, ...extra }).issues)
  assert.equal(check(globalIndex), '')
  assert.match(check(globalIndex + globalRow), /Duplicate area link/)
  assert.match(check(globalIndex + decision), /No inline records/)
  assert.match(check(globalIndex.replace('2026-12-22', '2026-02-31')), /creation date/)
  assert.match(check(globalIndex.replace('active', '..')), /local area link/)
  assert.match(check(globalIndex.replaceAll('global', 'other')), /Missing global/)
  assert.match(check(globalIndex + globalRow.replaceAll('global', 'other')), /Missing area file/)
  assert.match(check(globalIndex, { 'decisions/active/other.md': decision }), /Area file missing/)
  assert.match(check(globalIndex, { 'DECISIONS.archive.md': decision.replace('007', '7') }), /Duplicate D-7/)
  const linked = globalIndex + globalRow.replaceAll('global', 'other')
  assert.match(check(linked, { 'decisions/active/other.md': decision }), /Duplicate D-7/)
  assert.match(check(linked, { 'decisions/active/other.md': decision.replace('mail', 'global') }), /Global rule outside/)
  assert.match(check(globalIndex, { [globalPath]: '# heading\n'.repeat(151) }), /exceeds 150/)
})

test('ID lookup scans both layouts, archives and orphaned detail numbers without exposing records', t => {
  const { cwd, write, dir } = project(t)
  write('DECISIONS.md', globalIndex)
  mkdirSync(join(dir, 'decisions/active'), { recursive: true })
  write(globalPath, decision)
  write('BACKLOG.md', backlog)
  write('BACKLOG.archive.md', 'B-0099 | P1 | auth | Earlier [done 2026-12-21]')
  const lookup = path => spawnSync(process.execPath, [join(root, path), '--next-ids'], { cwd, encoding: 'utf8' })
  const common = 'common/check.mjs'
  assert.deepEqual(JSON.parse(lookup(common).stdout), { D: 'D-008', B: 'B-100' })
  write('decisions/D-200.md', 'details')
  write('decisions/B-00400.md', 'legacy')
  assert.deepEqual(JSON.parse(lookup(common).stdout), { D: 'D-201', B: 'B-401' })
  write('DECISIONS.archive.md', 'D-999 | unknown | mail | Old [obsolete: removed]')
  mkdirSync(join(dir, 'backlog'))
  write('backlog/B-700.md', 'context')
  for (const path of [common, 'claude/skills/memory-lint/scripts/check.mjs'])
    assert.deepEqual(JSON.parse(lookup(path).stdout), { D: 'D-1000', B: 'B-701' })
  mkdirSync(join(dir, '.split-recovery'))
  assert.match(lookup(common).stderr, /split-recovery/)
  rmSync(join(dir, '.split-recovery'), { recursive: true })
  write('DECISIONS.md', globalIndex + globalRow.replaceAll('global', 'lost'))
  const result = lookup(common)
  assert.notEqual(result.status, 0)
  assert.equal(result.stdout, '')
  assert.match(result.stderr, /Missing area file/)
})

test('active area discovery refuses linked directories, including Windows junctions', t => {
  const { dir, cwd, write } = project(t)
  write('DECISIONS.md', globalIndex)
  mkdirSync(join(dir, 'decisions'))
  mkdirSync(join(cwd, 'other'))
  symlinkSync(join(cwd, 'other'), join(dir, 'decisions/active'), process.platform === 'win32' ? 'junction' : 'dir')
  assert.throws(() => readMemory(cwd), /Expected a local directory/)
  assert.notEqual(split(cwd, 'DECISIONS.md', [globals], 'untrusted').status, 0)
  assert.deepEqual(readdirSync(join(cwd, 'other')), [])
})
