import { generateDeclaration } from '@vizejs/native'
import { execFileSync } from 'node:child_process'
import {
  chmod,
  cp,
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rename,
  rm,
  writeFile,
} from 'node:fs/promises'
import { dirname, join, relative, sep } from 'node:path'

// Package declarations must resolve in scoped installs and alias installs.
// Keep type imports relative to the archive, independent of the import name.
function localTypes(file: string, source: string) {
  return source
    .replace(/((?:from |import\()(['"])\.[^'"]+)\.ts\2/g, '$1.js$2')
    .replace(/from (['"])(\.[^'"]+)\1/g, (original, quote: string, path: string) => {
      if (/\.(?:[mc]?js|json|css)$/.test(path)) return original
      return 'from ' + quote + path + '.js' + quote
    })
    .replace(
      /from (['"])(@remakelive\/vizepress(?:\/theme)?|markdown-it-async)\1/g,
      (_, quote: string, id: string) => {
        const target =
          id === 'markdown-it-async'
            ? 'types/markdown-it-async.js'
            : id.endsWith('/theme')
              ? 'types/default-theme.js'
              : 'dist/client/index.js'
        const path = relative(dirname(file), target).split(sep).join('/')
        return 'from ' + quote + (path.startsWith('.') ? path : './' + path) + quote
      },
    )
}

async function compile(output: string) {
  execFileSync('tsc', ['-p', 'tsconfig.build.json', '--outDir', output], {
    stdio: 'inherit',
  })
  for (const entry of await readdir('src', { recursive: true, withFileTypes: true })) {
    if (!entry.isFile() || !/\.(vue|css|woff2|txt)$/.test(entry.name)) continue
    const parent = join(output, relative('src', entry.parentPath))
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
  for (const file of await readdir(output, { recursive: true })) {
    if (!file.endsWith('.d.ts')) continue
    const target = join(output, file)
    const original = await readFile(target, 'utf8')
    const mapped = localTypes(join('dist', file), original)
    if (mapped !== original) await writeFile(target, mapped)
  }
}

// A running dev server watches this directory. Replacing the whole tree
// invalidates modules while Vite is still serving the previous build.
async function install(output: string) {
  await mkdir('dist', { recursive: true })
  const previous = new Set(await readdir('dist', { recursive: true }))
  const entries = await readdir(output, { recursive: true, withFileTypes: true })
  for (const entry of entries) {
    const source = join(entry.parentPath, entry.name)
    const file = relative(output, source)
    const target = join('dist', file)
    const existed = previous.delete(file)
    if (entry.isDirectory()) {
      await mkdir(target, { recursive: true })
      continue
    }
    if (existed && (await readFile(source)).equals(await readFile(target))) continue
    await rename(source, target)
  }
  for (const file of previous)
    await rm(join('dist', file), { recursive: true, force: true })
  for (const file of ['dist/cli.js', 'dist/node/cli.js']) await chmod(file, 0o755)
}

const staging = await mkdtemp('.vizepress-build-')
try {
  await compile(staging)
  await install(staging)
} finally {
  await rm(staging, { recursive: true, force: true })
}
