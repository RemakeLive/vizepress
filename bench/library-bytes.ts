import { readFileSync, readdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { gzipSync } from 'node:zlib'

const output: Record<
  string,
  Record<string, { files: number; raw: number; gzip: number }>
> = {}
for (const mode of ['previous', 'dictionary', 'search', 'vize-docs']) {
  if (process.argv.includes('--pipeline') && !['previous', 'vize-docs'].includes(mode))
    continue
  const root = resolve(process.argv[2], 'snapshots', mode)
  const totals: Record<string, { files: number; raw: number; gzip: number }> = {}
  for (const file of readdirSync(root, { recursive: true, withFileTypes: true })) {
    if (!file.isFile()) continue
    const data = readFileSync(join(file.parentPath, file.name))
    const size = gzipSync(data, { level: 6 }).length
    const category = file.name.startsWith('@localSearchIndex')
      ? 'index'
      : file.name.endsWith('.lean.js')
        ? 'hydration'
        : /\.md\.[\w-]+\.js$/.test(file.name)
          ? 'navigation'
          : file.name.endsWith('.html')
            ? 'html'
            : 'other'
    for (const key of ['all', category]) {
      const metrics = (totals[key] ??= { files: 0, raw: 0, gzip: 0 })
      metrics.files++
      metrics.raw += data.length
      metrics.gzip += size
    }
  }
  output[mode] = totals
}
console.log(JSON.stringify(output, null, 2))
