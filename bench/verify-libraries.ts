import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { hash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { parseAst } from 'vite'
import { decodeLocale } from '../src/libraries/docs-search.ts'
import { metadata } from './metadata.ts'

const lab = resolve(process.argv[2], 'snapshots')
function indexes(dir: string) {
  const chunks = join(dir, 'assets/chunks')
  return Promise.all(
    readdirSync(chunks)
      .filter((f) => f.startsWith('@localSearchIndex'))
      .sort()
      .map(async (name) => {
        const nodes = parseAst(readFileSync(join(chunks, name), 'utf8')).body
        for (const node of nodes) {
          if (node.type !== 'VariableDeclaration') continue
          for (const { init } of node.declarations) {
            const arg = init?.type === 'CallExpression' ? init.arguments[0] : init
            const value =
              arg?.type === 'Literal'
                ? arg.value
                : arg?.type === 'TemplateLiteral' && !arg.expressions.length
                  ? arg.quasis[0]?.value.cooked
                  : undefined
            if (
              typeof value !== 'string' ||
              !(value.startsWith('vd1:') || value.startsWith('{"documentCount"'))
            )
              continue
            return [name.split('.')[0], hash('sha256', await decodeLocale(value))]
          }
        }
        throw Error('No locale payload in ' + name)
      }),
  )
}
function digests(dir: string) {
  const files = readdirSync(dir, { recursive: true, encoding: 'utf8' })
    .filter((f) => f.endsWith('.html'))
    .sort()
  return files.map((f) => [f, hash('sha256', readFileSync(join(dir, f)))])
}
for (const edit of ['', '-edit']) {
  const control = join(lab, 'previous' + edit)
  const reference = await indexes(control)
  assert.equal(reference.length, 7)
  const hashes = digests(control)
  const data = metadata(control)
  for (const mode of edit
    ? ['cache', 'vize-docs']
    : ['workers', 'cache', 'dictionary', 'search', 'vize-docs']) {
    if (process.argv.includes('--pipeline') && mode !== 'vize-docs') continue
    const target = join(lab, mode + edit)
    assert.deepEqual(await indexes(target), reference)
    assert.deepEqual(metadata(target), data)
    const same = JSON.stringify(digests(target)) === JSON.stringify(hashes)
    console.log(
      mode + edit,
      '481 page data records and 7 decoded indexes identical',
      same ? 'identical HTML bytes' : 'comparing rendered HTML',
    )
    if (!same)
      execFileSync(process.execPath, ['tests/compare.ts', control, target], {
        stdio: 'inherit',
      })
  }
}
