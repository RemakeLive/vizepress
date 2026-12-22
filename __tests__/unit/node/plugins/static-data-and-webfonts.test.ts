import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'

import {
  staticDataPlugin,
  validateLoaderModule
} from 'node/plugins/staticDataPlugin'
import { webFontsPlugin } from 'node/plugins/webFontsPlugin'

const loadViaPlugin = (file: string) => {
  const plugin = staticDataPlugin({} as any) as any
  return plugin.load.handler.call(
    { environment: { config: { command: 'serve' } } },
    file
  )
}

describe('validateLoaderModule', () => {
  test('names the file when the export is missing or load is not a function', () => {
    expect(() => validateLoaderModule('/x/bad.data.ts', null)).toThrow(/bad\.data\.ts/)
    expect(() => validateLoaderModule('/x/bad.data.ts', undefined)).toThrow(/bad\.data\.ts/)
    expect(() => validateLoaderModule('/x/bad.data.ts', {})).toThrow(/`load` must be a function/)
    expect(() => validateLoaderModule('/x/bad.data.ts', { load: 'no' })).toThrow(/bad\.data\.ts/)
  })

  test('names the file for a malformed watch pattern', () => {
    expect(() =>
      validateLoaderModule('/x/bad.data.ts', { load: () => [], watch: 42 })
    ).toThrow(/bad\.data\.ts.*`watch`/)
    expect(() =>
      validateLoaderModule('/x/bad.data.ts', { load: () => [], watch: ['ok', 1] })
    ).toThrow(/`watch`/)
  })

  test('accepts a well-formed loader', () => {
    const loader = { load: () => [], watch: '*.md' }
    expect(validateLoaderModule('/x/ok.data.ts', loader)).toBe(loader)
  })
})

describe('static data loader file-specific errors', () => {
  let root: string
  beforeEach(async () => {
    root = await mkdtemp(path.join(tmpdir(), 'vizepress-loader-'))
  })
  afterEach(async () => {
    await rm(root, { recursive: true, force: true })
  })

  test('a loader without load fails naming its file', async () => {
    const file = path.join(root, 'empty.data.ts')
    await writeFile(file, 'export default {}\n')
    await expect(loadViaPlugin(file)).rejects.toThrow(/empty\.data\.ts.*`load`/)
  })

  test('a throwing load() fails naming its file and the cause', async () => {
    const file = path.join(root, 'boom.data.ts')
    await writeFile(
      file,
      "export default { watch: '*.md', load() { throw new Error('kaboom') } }\n"
    )
    await expect(loadViaPlugin(file)).rejects.toThrow(/boom\.data\.ts.*kaboom/)
  })

  test('an undefined load() result fails naming its file', async () => {
    const file = path.join(root, 'undef.data.ts')
    await writeFile(
      file,
      "export default { watch: '*.md', load: () => undefined }\n"
    )
    await expect(loadViaPlugin(file)).rejects.toThrow(/undef\.data\.ts.*serialize/)
  })
})

describe('webFontsPlugin multiple markers', () => {
  const css = [
    '/* webfont-marker-begin */',
    '.a { font-family: A; }',
    '/* webfont-marker-end */',
    '.keep { color: red; }',
    '/* webfont-marker-begin */',
    '.b { font-family: B; }',
    '/* webfont-marker-end */',
    ''
  ].join('\n')

  const transform = (enabled: boolean, code: string) =>
    (webFontsPlugin(enabled) as any).transform.handler(code)

  test('enabled keeps every marked block and drops the rest', () => {
    const out = transform(true, css)
    expect(out).toContain('.a { font-family: A; }')
    expect(out).toContain('.b { font-family: B; }')
    expect(out).not.toContain('.keep')
    expect(out).not.toContain('webfont-marker')
  })

  test('disabled removes every marked block and keeps the rest', () => {
    const out = transform(false, css)
    expect(out).toContain('.keep { color: red; }')
    expect(out).not.toContain('.a { font-family: A; }')
    expect(out).not.toContain('.b { font-family: B; }')
    expect(out).not.toContain('webfont-marker')
  })
})
