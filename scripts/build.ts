import { generateDeclaration } from '@vizejs/native'
import { execFileSync } from 'node:child_process'
import { chmod, cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, join, relative, sep } from 'node:path'

// Package declarations must resolve in scoped installs and alias installs.
// Keep type imports relative to the archive, independent of the import name.
function localTypes(file: string, source: string) {
  return source
    .replace(/from (['"])(\.[^'"]+)\1/g, (original, quote: string, path: string) => {
      if (/\.(?:[mc]?js|json|css)$/.test(path)) return original
      return 'from ' + quote + path + '.js' + quote
    })
    .replace(/from (['"])vitepress(\/theme)?\1/g, (_, quote: string, theme?: string) => {
      const target = theme ? 'types/default-theme.js' : 'dist/client/index.js'
      const path = relative(dirname(file), target).split(sep).join('/')
      return 'from ' + quote + (path.startsWith('.') ? path : './' + path) + quote
    })
}

await rm('dist', { recursive: true, force: true })
execFileSync('tsc', ['-p', 'tsconfig.build.json'], { stdio: 'inherit' })
for (const entry of await readdir('src', { recursive: true, withFileTypes: true })) {
  if (!entry.isFile() || !/\.(vue|css|woff2|txt)$/.test(entry.name)) continue
  const parent = join('dist', relative('src', entry.parentPath))
  await mkdir(parent, { recursive: true })
  const target = join(parent, entry.name)
  const filename = join(entry.parentPath, entry.name)
  await cp(filename, target)
  if (target.endsWith('.vue')) {
    const source = await readFile(filename, 'utf8')
    const declaration = generateDeclaration(source, { filename })
    await writeFile(target + '.d.ts', declaration.code)
  }
}
for (const file of await readdir('dist', { recursive: true })) {
  if (!file.endsWith('.d.ts')) continue
  const target = join('dist', file)
  const original = await readFile(target, 'utf8')
  const mapped = localTypes(target, original)
  if (mapped !== original) await writeFile(target, mapped)
}
for (const file of ['dist/cli.js', 'dist/node/cli.js']) await chmod(file, 0o755)
