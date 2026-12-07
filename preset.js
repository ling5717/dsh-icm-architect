import { readFileSync } from 'node:fs'

export const name = 'icm-project-guidance'
export const inject = ['systemPrompt']

export function apply(ctx) {
  const text = readFileSync(new URL('./preset/ICM_PROJECT.md', import.meta.url), 'utf8').trim()
  // This row is mounted inside the ICM preset. The native registry owns the
  // scope and disposal; no project I/O, agent scheduling, or tool hooks run here.
  ctx.systemPrompt.section({ name, order: 40, text, interpolate: false })
}
