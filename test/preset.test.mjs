import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import test from 'node:test'
import { apply, inject, name } from '../preset.js'

const file = path => new URL(`../${path}`, import.meta.url)
const read = path => readFileSync(file(path), 'utf8')

test('the bundle ships an opt-in ICM preset without replacing the existing default', () => {
  const pkg = JSON.parse(read('package.json'))
  assert.equal(pkg.exports['./preset'], './preset.js')
  assert.ok(pkg.files.includes('preset.js'))
  assert.ok(pkg.files.includes('preset'))
  for (const lang of ['en', 'zh']) {
    const resource = pkg.exports['./preset/locale/*.json'].replace('*', lang)
    assert.ok(JSON.parse(read(resource)).meta.title)
  }
  assert.ok(existsSync(file(pkg.exports['./preset/icon'])))

  const patch = read(pkg.dsh.bundle.patch)
  const topLevelRows = Array.from(patch.matchAll(/^ {4}- id: ([\w-]+)$/gm), match => match[1])
  assert.deepEqual(topLevelRows, ['dsh-icm-architect', 'preset-icm-project'])
  assert.match(patch, /name: '@deepseek-ai\/dsh-agent-preset'\s+config:\s+id: icm-project/u)
  assert.match(patch, /^ {10}- id: icm-project-guidance\n {12}name: dsh-icm-architect\/preset$/mu)
  assert.match(patch, /name: '@deepseek-ai\/dsh-tool-skill'/u)
  assert.doesNotMatch(patch, /selectedDefault|^\s+default:|preset-standard|dsh-tool-schedule/u)
})

test('the extension contributes built-in project guidance and no project side effects on activation', () => {
  assert.deepEqual(inject, ['systemPrompt'])
  const sections = []
  apply({ systemPrompt: { section: value => sections.push(value) } })
  assert.equal(sections.length, 1)
  assert.deepEqual(sections[0], {
    name,
    order: 40,
    interpolate: false,
    text: read('preset/ICM_PROJECT.md').trim(),
  })
  assert.match(sections[0].text, /Do not wait for a slash command/u)
  assert.match(sections[0].text, /do not create or update any files/u)
  assert.match(sections[0].text, /Wait for explicit approval of that specific migration/u)
  assert.match(sections[0].text, /changed inputs do not qualify/u)
  assert.match(sections[0].text, /continue to the next authorized stage/u)
  assert.match(sections[0].text, /not a permission grant, background service, or code-enforced workflow/u)
})
