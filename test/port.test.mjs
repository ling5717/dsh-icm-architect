import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { apply, inject, name } from '../index.js'

const root = fileURLToPath(new URL('../', import.meta.url))
const vendored = join(root, 'skills', 'icm-architect')
const snapshot = JSON.parse(readFileSync(new URL('./upstream-files.json', import.meta.url), 'utf8'))

function walk(dir, prefix = '') {
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const path = `${prefix}${entry.name}`
    if (entry.isDirectory()) return walk(join(dir, entry.name), `${path}/`)
    assert.ok(entry.isFile(), `unexpected filesystem entry: ${path}`)
    return [path]
  })
}

function blobHash(data) {
  return createHash('sha1').update(`blob ${data.length}\0`).update(data).digest('hex')
}

test('vendored tree contains exactly the pinned upstream bytes', () => {
  assert.deepEqual(walk(vendored).sort(), Object.keys(snapshot.files).sort())
  for (const [path, sha] of Object.entries(snapshot.files)) {
    assert.equal(blobHash(readFileSync(join(vendored, path))), sha, path)
  }
})

test('bundle uses DSH skill discovery and resolves packaged dependencies', () => {
  const manifest = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
  assert.equal(manifest.name, name)
  const patch = readFileSync(join(root, manifest.dsh.bundle.patch), 'utf8')
  assert.match(patch, /- id: dsh-icm-architect\s+name: dsh-icm-architect/u)
  assert.equal(manifest.exports['.'], './index.js')
  assert.ok(existsSync(join(root, manifest.exports['./icon'])))
  assert.ok(manifest.files.includes('skills'))
  for (const language of ['en', 'zh']) {
    const localePath = manifest.exports['./locale/*.json'].replace('*', language)
    const { meta } = JSON.parse(readFileSync(join(root, localePath), 'utf8'))
    assert.ok(meta.title)
    assert.match(meta.description, /\/icm-architect/u)
  }

  assert.deepEqual(inject, ['skills'])
  const registered = []
  apply({ skills: { register(skill) { registered.push(skill) } } })
  assert.equal(registered.length, 1)
  const [skill] = registered
  assert.equal(skill.name, 'icm-architect')
  assert.equal(skill.provider, name)
  assert.equal(skill.path, join(vendored, 'SKILL.md'))
  assert.deepEqual(skill.resourceBase, { kind: 'directory', path: vendored })

  const original = readFileSync(skill.path, 'utf8')
  const originalBody = original.slice(original.indexOf('# ICM Architect'))
  assert.ok(skill.content.endsWith(originalBody))
  assert.match(skill.content, /the user approved this specific plan/u)
  assert.equal(skill.description, /^description: (.+)$/mu.exec(original)[1])
  for (const mode of ['Build mode', 'Restructure mode', 'The walk test']) {
    assert.ok(skill.content.includes(`## ${mode}`))
  }
  for (const form of ['Pipeline', 'Record library', 'Knowledge bundle', 'Context map', 'System map']) {
    assert.ok(skill.content.includes(`**${form}**`))
  }
  for (const [, path] of originalBody.matchAll(/\]\(((?:references|assets|scripts)\/[^)]+)\)/gu)) {
    assert.ok(existsSync(join(skill.resourceBase.path, path)), path)
  }
})
