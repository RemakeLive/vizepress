import { lstatSync, realpathSync } from 'node:fs'
import { isAbsolute, join, relative, resolve, sep } from 'node:path'

function assertChild(key: string) {
  if (!key || key === '..' || key.startsWith('..' + sep) || isAbsolute(key))
    throw Error('Path must be inside the source root')
}

// Missing descendants are allowed for virtual pages and watched dependencies.
// An existing link must resolve successfully and stay within the same root.
export function sourcePath(root: string, name: string) {
  const file = resolve(root, name)
  const key = relative(root, file)
  assertChild(key)
  const canonicalRoot = realpathSync(root)
  let current = canonicalRoot
  for (const part of key.split(sep)) {
    current = join(current, part)
    if (lstatSync(current, { throwIfNoEntry: false })?.isSymbolicLink()) {
      current = realpathSync(current)
      assertChild(relative(canonicalRoot, current))
    }
  }
  return { file, canonical: current }
}
