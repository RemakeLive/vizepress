import path from 'node:path'
import type { MarkdownEnv } from '../shared.js'
import { sourcePath } from '../utils/sourcePath.ts'

// Site renders can reference project files alongside a nested srcDir.
// Standalone renderers have only the source directory as their trust boundary.
export function markdownDependency(
  srcDir: string,
  env: MarkdownEnv,
  target: string
) {
  const root = env.projectRoot ?? srcDir
  const { canonical } = sourcePath(root, path.resolve(target), {
    watchMissingLinks: true
  })
  return canonical
}
