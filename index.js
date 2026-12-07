import { readFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

export const name = 'dsh-icm-architect'
export const inject = ['skills']

const skillPath = fileURLToPath(new URL('./skills/icm-architect/SKILL.md', import.meta.url))
const dshNotes = [
  '> **DeepSeek Harness:** Resolve `references/`, `assets/templates/`, and `scripts/` against the skill resource directory shown above, not the project directory. The shipped copy is read-only guidance. Work only in the project the user names; a request for an audit or proposal does not authorize writes.',
  '> Use the normal DSH file and shell tools. Copy only required helpers to the project’s `_tools/` and run them from its root. Use `python`, `python3`, or `py -3`, or the Python executable returned by `load_workspace_dependencies` if that tool is available. Python is optional; without it, say which checks you verified by hand and which you did not run.',
  '> In Restructure mode, include a recoverable backup or revision and any case-folded path collisions in the migration proposal. Before copying, moving, replacing, or removing anything, confirm that the backup covers affected files (including untracked files) and that the user approved this specific plan. Do not infer approval from an invocation of the skill.',
].join('\n\n')

export function apply(ctx) {
  const original = readFileSync(skillPath, 'utf8')
  // The pinned upstream file has a single-line description. Reject changed metadata
  // explicitly rather than silently registering a partial or misnamed skill.
  const header = /^---\r?\nname: icm-architect\r?\ndescription: ([^\r\n]+)\r?\nlicense: MIT\r?\n---\r?\n\r?\n/u.exec(original)
  if (!header) throw new Error('ICM Architect: unexpected bundled SKILL.md frontmatter')

  // The registry owns this registration on the calling Cordis context's lifetime.
  ctx.skills.register({
    name: 'icm-architect',
    description: header[1],
    source: 'bundled',
    provider: name,
    path: skillPath,
    resourceBase: { kind: 'directory', path: dirname(skillPath) },
    content: `${dshNotes}\n\n${original.slice(header[0].length)}`,
  })
}
