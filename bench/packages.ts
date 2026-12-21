import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { createHash } from 'node:crypto'

interface Archive {
  size: number
  unpackedSize: number
  files: { path: string }[]
}
const lab = resolve(process.argv[2])
const execution = execFileSync(
  'npm',
  ['pack', '--dry-run', '--ignore-scripts', '--offline', '--json'],
  { encoding: 'utf8' },
)
const [pkg] = Object.values(JSON.parse(execution) as Archive[] | Record<string, Archive>)
assert.ok(!pkg.files.some((f) => /\.node$|\.wasm$|docs-cli|^bench\//.test(f.path)))
const platforms: Record<string, { addon: number | null; cli: number }> = {}
const label = process.platform + '-' + process.arch
platforms[label] = {
  addon: statSync('target/release/docs.node').size,
  cli: statSync('target/release/docs-cli' + (process.platform === 'win32' ? '.exe' : ''))
    .size,
}
if (process.argv.includes('--windows-gnu')) {
  const target = 'x86_64-pc-windows-gnu'
  const withNode = Boolean(process.env.LIBNODE_PATH)
  const flags = ['build', '--locked', '--target-dir', 'target', '--target', target]
  execFileSync('cargo', [...flags, '-p', 'docs-cli', '--release'], {
    stdio: 'inherit',
  })
  if (withNode)
    execFileSync('cargo', [...flags, '-p', 'docs-node', '--profile', 'addon'], {
      stdio: 'inherit',
    })
  platforms[target] = {
    addon: withNode
      ? statSync(join('target', target, 'addon/docs_node.dll')).size
      : null,
    cli: statSync(join('target', target, 'release/docs-cli.exe')).size,
  }
}
const wasm = readFileSync('target/wasm32-unknown-unknown/wasm/docs_query.wasm')
const data = {
  archive: pkg.size,
  unpacked: pkg.unpackedSize,
  platforms,
  wasm: wasm.length,
  wasmHash: createHash('sha256').update(wasm).digest('hex'),
}
writeFileSync(join(lab, 'package-sizes.json'), JSON.stringify(data, null, 2) + '\n')
console.log(data)
