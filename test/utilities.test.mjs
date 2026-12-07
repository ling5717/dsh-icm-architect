import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, dirname, join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const tools = fileURLToPath(new URL('../skills/icm-architect/scripts/', import.meta.url))
const python = process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3')

function fixture(t) {
  const base = tmpdir()
  const prefix = 'dsh-icm-test-'
  const dir = mkdtempSync(join(base, prefix))
  t.after(() => {
    assert.ok(dirname(dir) === base && basename(dir).startsWith(prefix), 'only remove the owned fixture')
    rmSync(dir, { recursive: true, force: true })
  })
  return dir
}

function write(root, path, text) {
  const target = join(root, path)
  mkdirSync(dirname(target), { recursive: true })
  writeFileSync(target, text, 'utf8')
}

function copyTools(root, ...names) {
  const folder = join(root, '_tools')
  mkdirSync(folder, { recursive: true })
  for (const name of names) copyFileSync(join(tools, name), join(folder, name))
}

function run(root, name, expected, ...args) {
  const result = spawnSync(python, ['-I', '-B', join('_tools', name), ...args], {
    cwd: root, encoding: 'utf8', timeout: 15_000, windowsHide: true,
  })
  if (result.error) throw new Error(`Could not run ${python}: set PYTHON to a Python 3.10+ executable`, { cause: result.error })
  assert.equal(result.status, expected, `${name}\n${result.stdout}\n${result.stderr}`)
  return result.stdout
}

function graphRows(path) {
  return readFileSync(path, 'utf8').trimEnd().split('\n').map(line => JSON.parse(line))
}

function bundleData(path) {
  const html = readFileSync(path, 'utf8')
  assert.match(html, /<section id="graph">/u)
  const row = /^window\.BUNDLE = (.+);$/mu.exec(html)
  assert.ok(row, 'HTML viewer embeds graph data')
  return JSON.parse(row[1])
}

test('index builds Markdown links for files and status records; links checks them and detects broken inputs', t => {
  const root = fixture(t)
  copyTools(root, 'index.py', 'links.py')
  write(root, 'records/field note.md', '---\ntitle: 一次核对\nstatus: active\n---\n# Field note\n')
  write(root, 'records/sample/CONTEXT.md', '---\nstatus: verified\n---\n# Sample\n')
  write(root, 'AGENTS.md', '# Workspace\n\n[Records](records/_index.md)\n')
  write(root, 'CLAUDE.md', '@AGENTS.md\n')
  write(root, 'stage/CONTEXT.md', '# Stage\n\n## Inputs\n- Reference: `../AGENTS.md`\n- Working: `output/result.md`\n')
  mkdirSync(join(root, 'stage', 'output'))

  assert.match(run(root, 'index.py', 0, 'records'), /2 notes/u)
  const notes = readFileSync(join(root, 'records', '_index.md'), 'utf8')
  assert.ok(notes.includes('[一次核对](field%20note.md) (active)'))
  assert.ok(notes.includes('[Sample](sample/CONTEXT.md) (verified)'))
  assert.match(run(root, 'links.py', 0, '.', '--graph', 'graph.jsonl'), /6 files, 6 links and inputs checked, 0 broken/u)
  const rows = graphRows(join(root, 'graph.jsonl'))
  assert.deepEqual(rows[0], { root: '.' })
  assert.ok(rows.some(row => row.edge?.[0] === 'CLAUDE.md' && row.edge[1] === 'AGENTS.md'))

  write(root, 'stage/CONTEXT.md', '# Stage\n\n[Broken](missing.md)\n\n## Inputs\n- Reference: `output/missing.md`\n')
  const problem = run(root, 'links.py', 1)
  assert.match(problem, /stage\/CONTEXT\.md: missing\.md/u)
  assert.match(problem, /input `output\/missing\.md`/u)
  assert.match(problem, /2 broken/u)
})

test('viz generates single and merged HTML viewers with embedded notes and cross-workspace links', t => {
  const root = fixture(t)
  const alpha = join(root, 'Alpha notes')
  const beta = join(root, 'Beta notes')
  copyTools(alpha, 'links.py', 'viz.py')
  copyTools(beta, 'links.py')
  write(alpha, 'AGENTS.md', '# Alpha\n')
  write(alpha, 'map.md', '---\ntype: concept\n---\n# Alpha map\n\n[Beta](../Beta%20notes/note.md)\n')
  write(alpha, 'detail.md', '# Alpha detail\n\n[Map](map.md)\n')
  write(beta, 'note.md', '---\ntype: source\n---\n# Beta detail\n\nSynthetic note.\n')
  run(alpha, 'links.py', 0, '.', '--graph', 'alpha.jsonl')
  run(beta, 'links.py', 0, '.', '--graph', 'beta.jsonl')

  assert.match(run(alpha, 'viz.py', 0, 'alpha.jsonl'), /2 nodes, 1 edges/u)
  assert.deepEqual(bundleData(join(alpha, 'viz.html')).nodes.map(node => node.data.id).sort(), ['detail', 'map'])

  assert.match(run(alpha, 'viz.py', 0, 'alpha.jsonl', join(beta, 'beta.jsonl'), '-o', 'both.html'), /3 nodes, 2 edges/u)
  const bundle = bundleData(join(alpha, 'both.html'))
  assert.ok(bundle.edges.some(({ data }) => data.source === 'Alpha notes/map' && data.target === 'Beta notes/note'))
  assert.match(bundle.bodies['Beta notes/note'], /Synthetic note/u)
})

test('quotes accepts local plain, paged and timed sources and rejects unsupported claims and keep-out phrases', t => {
  const root = fixture(t)
  copyTools(root, 'quotes.py')
  write(root, 'sources/raw/brief.txt', 'Open the green folder. The private label is Blue Lantern.\n')
  write(root, 'sources/raw/handbook.txt', 'Page 1\nCarry the field guide.\nPage 2\nWrite down your observations.\n')
  write(root, 'sources/raw/interview.txt', '[01:15] Keep the original receipt.\n[02:30] Store it with the report.\n')
  write(root, '_meta/sources.txt', 'talk = interview.txt\n')
  write(root, '_meta/keep-out.txt', 'Blue Lantern\n')
  const concept = '# Field notes\n\n## In their words\n- "Open the green folder" (brief)\n- "Write down your observations" (handbook p2)\n- "Keep the original receipt" (talk 01:15)\n'
  write(root, 'concepts/field.md', concept)
  assert.match(run(root, 'quotes.py', 0, '.', '--show-cuts'), /3 quotes checked/u)

  write(root, 'concepts/field.md', concept.replace('handbook p2', 'handbook p1') + 'Blue Lantern\n')
  const problem = run(root, 'quotes.py', 1)
  assert.match(problem, /not found on the cited page/u)
  assert.match(problem, /contains a phrase from _meta\/keep-out\.txt/u)
})
