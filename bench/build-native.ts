import { execFileSync } from 'node:child_process'
import { copyFileSync } from 'node:fs'
const lib =
  process.platform === 'win32'
    ? 'docs_node.dll'
    : process.platform === 'darwin'
      ? 'libdocs_node.dylib'
      : 'libdocs_node.so'
const flags = ['build', '--locked', '--target-dir', 'target']
execFileSync('cargo', [...flags, '-p', 'docs-cli', '--release'], {
  stdio: 'inherit',
})
execFileSync('cargo', [...flags, '-p', 'docs-node', '--profile', 'addon'], {
  stdio: 'inherit',
})
copyFileSync('target/addon/' + lib, 'target/release/docs.node')
execFileSync(
  'cargo',
  [
    ...flags,
    '-p',
    'docs-query',
    '--target',
    'wasm32-unknown-unknown',
    '--profile',
    'wasm',
  ],
  { stdio: 'inherit' },
)
