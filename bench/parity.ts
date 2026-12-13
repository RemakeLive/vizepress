import { metadata as readData } from './metadata.ts'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { join, resolve } from 'node:path'
import { languages, queries } from './queries.ts'

const lab = resolve(process.argv[2])
const output = join(lab, 'snapshots')
const hash = (data: string | Buffer) => createHash('sha256').update(data).digest('hex')
function inspect(mode: string) {
  const root = join(output, mode)
  const files = readdirSync(root, { recursive: true, encoding: 'utf8' })
    .filter((p) => p.endsWith('.html'))
    .sort()
  let headings = 0,
    links = 0,
    fences = 0
  const digests = files.map((file) => {
    const html = readFileSync(join(root, file), 'utf8')
    // Compare actual content independently of hydration bundle selection
    // and the two equivalent apostrophe encodings in heading labels.
    const body = html
      .slice(html.indexOf('<body>'))
      .replace(/ data-v-[a-f0-9]+/g, '')
      .replace('<div id="app" data-vp-full>', '<div id="app">')
      .replaceAll('&#39;', "'")
    headings += (body.match(/<h[1-6]\b/g) ?? []).length
    links += (body.match(/<a\b[^>]* href=/g) ?? []).length
    fences += (body.match(/<pre\b/g) ?? []).length
    const metadata = html.match(
      /<html [^>]+>|<title>.*?<\/title>|<meta name="description"[^>]+>|<link rel="(?:canonical|alternate)"[^>]+>/g,
    )
    return [file, hash(JSON.stringify(metadata) + body)]
  })
  assert.ok(fences && headings && links)
  return {
    mode,
    routes: files.length,
    headings,
    links,
    fences,
    rendered: hash(JSON.stringify(digests)),
    digests,
  }
}
const reference = inspect('original')
const originalData = readData(join(output, 'original'))
const records = readFileSync(join(lab, 'control.records'), 'utf8')
const sections = JSON.parse(records) as {
  locale: string
  route: string
  anchor: string
}[]
for (const locale of languages) {
  const rows = sections.filter((row) => row.locale === locale)
  assert.equal(rows.length, 528)
  for (const [anchor] of queries)
    assert.equal(rows.filter((row) => row.anchor === anchor).length, 1)
}
const results = []
for (const mode of [
  'original',
  'initial',
  'control',
  'markdown',
  'index',
  'both',
  'fontless',
  'pagefind',
]) {
  const { digests, ...stats } = inspect(mode)
  const pageData = readData(join(output, mode))
  for (const [file, data] of pageData)
    assert.deepEqual(data, originalData.get(file), mode + ' changed ' + file)
  const diff = digests.filter(
    ([file, hash], i) =>
      reference.digests[i]?.[0] !== file || reference.digests[i]?.[1] !== hash,
  )
  assert.equal(stats.routes, reference.routes)
  assert.equal(
    diff.length,
    0,
    mode + ' SSR mismatch ' + diff.slice(0, 3).map((d) => d[0]),
  )
  if (!['initial', 'original', 'pagefind'].includes(mode))
    assert.equal(hash(readFileSync(join(lab, mode + '.records'))), hash(records))
  results.push({ ...stats, pageData: pageData.size })
}
writeFileSync(
  join(lab, 'parity.json'),
  JSON.stringify(
    { results, records: hash(records), sections: sections.length },
    null,
    2,
  ) + '\n',
)
console.log(results[0], results.length, 'sites verified')
