import { lstatSync } from 'node:fs'
import { isAbsolute, join, relative, resolve, sep } from 'node:path'

// Staging may be new. Check existing components, including the final file,
// before creating directories or opening a destination for writing.
export function outputPath(root: string, name: string) {
  const target = resolve(root, name)
  const key = relative(root, target)
  if (!key || key === '..' || key.startsWith('..' + sep) || isAbsolute(key))
    throw Error('Output escapes staging directory')

  let current = resolve(root)
  for (const part of key.split(sep)) {
    current = join(current, part)
    const entry = lstatSync(current, { throwIfNoEntry: false })
    if (!entry) break
    if (entry.isSymbolicLink()) throw Error('Symbolic link in output path')
  }
  return target
}
