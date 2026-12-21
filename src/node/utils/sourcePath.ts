import { lstatSync, readlinkSync, realpathSync } from 'node:fs'
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'

function isInside(key: string) {
  return key !== '..' && !key.startsWith('..' + sep) && !isAbsolute(key)
}

function assertInside(key: string, allowRoot = false) {
  if ((!key && !allowRoot) || !isInside(key))
    throw Error('Path must be inside the source root')
}

// Missing descendants are allowed for virtual pages and watched dependencies.
// Only Markdown watchers may follow a link to a yet-to-be-created file.
export function sourcePath(
  root: string,
  name: string,
  { watchMissingLinks = false } = {}
) {
  const file = resolve(root, name)
  const canonicalRoot = realpathSync(root)
  // Vite can supply canonical page IDs even when the CLI root is an alias.
  // Only translate these two approved prefixes. Walk the suffix as usual.
  function markdownKey(target: string) {
    const logical = relative(root, target)
    return isInside(logical) ? logical : relative(canonicalRoot, target)
  }
  const key = watchMissingLinks ? markdownKey(file) : relative(root, file)
  assertInside(key)
  let current = canonicalRoot
  const pending = key.split(sep).reverse()
  let hops = 0

  while (pending.length) {
    const part = pending.pop()!
    if (!part || part === '.') continue
    if (part === '..') {
      current = dirname(current)
      assertInside(relative(canonicalRoot, current), true)
      continue
    }

    const next = join(current, part)
    const entry = lstatSync(next, { throwIfNoEntry: false })
    if (!entry?.isSymbolicLink()) {
      // A missing directory cannot establish the meaning of a later parent step.
      if (!entry && pending.includes('..')) throw Error('Unresolved source path')
      if (entry && pending.length && !entry.isDirectory())
        throw Error('Expected a directory')
      current = next
      continue
    }
    if (!watchMissingLinks) {
      current = realpathSync(next)
      assertInside(relative(canonicalRoot, current))
      continue
    }

    // Expand each link before considering its remaining components. Never
    // classify a failed link lookup or a cycle as a missing dependency.
    if (++hops > 40) throw Error('Too many source links')
    const raw = readlinkSync(next)
    const target = sep === '/' ? raw : raw.replaceAll('/', sep)
    if (isAbsolute(target)) {
      if (target.split(sep).includes('..')) throw Error('Ambiguous absolute link')
      const linkKey = markdownKey(target)
      assertInside(linkKey, true)
      current = canonicalRoot
      if (linkKey) pending.push(...linkKey.split(sep).reverse())
    } else {
      pending.push(...target.split(sep).reverse())
    }
  }
  assertInside(relative(canonicalRoot, current))
  return { file, canonical: current }
}
