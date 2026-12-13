import { cp, readFile, readdir, writeFile, stat } from 'node:fs/promises'
import { resolve, join } from 'node:path'
import { stripTypeScriptTypes } from 'node:module'
import assert from 'node:assert/strict'
import * as pagefind from 'pagefind'

const root = resolve(process.argv[2])
const source = join(root, 'snapshots/control')
const dest = join(root, 'snapshots/pagefind')
const records: Array<{
  locale: string
  route: string
  anchor: string
  title: string
  titles: string[]
  text: string
}> = JSON.parse(await readFile(join(root, 'control.records'), 'utf8'))
await cp(source, dest, { recursive: true })
const loader = stripTypeScriptTypes(await readFile('bench/pagefind-client.ts', 'utf8'))
const chunks = join(dest, 'assets/chunks')
for (const name of await readdir(chunks)) {
  if (name.startsWith('@localSearchIndex') && name.endsWith('.js'))
    await writeFile(join(chunks, name), loader)
}
const start = performance.now()
try {
  const { index, errors } = await pagefind.createIndex({})
  assert.ok(index, errors.join(','))
  for (const row of records) {
    const target = row.route + (row.anchor ? '#' + row.anchor : '')
    const result = await index.addCustomRecord({
      url: target,
      language: row.locale,
      content: [...row.titles, row.title, row.text].join(' '),
      meta: { title: row.title, target, parents: JSON.stringify(row.titles) },
    })
    assert.deepEqual(result.errors, [])
  }
  const out = await index.writeFiles({ outputPath: join(dest, 'pagefind') })
  assert.deepEqual(out.errors, [])
} finally {
  await pagefind.close()
}
const durationMs = performance.now() - start
let bytes = 0
for (const item of await readdir(dest, { recursive: true, withFileTypes: true }))
  if (item.isFile()) bytes += (await stat(join(item.parentPath, item.name))).size
await writeFile(
  join(root, 'pagefind.json'),
  JSON.stringify({ records: records.length, durationMs, bytes }),
)
console.log({ records: records.length, durationMs, bytes })
