import { mkdir, mkdtemp, realpath, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import {
  createMarkdownRenderer,
  disposeMdItInstance
} from 'node/markdown/markdown'
import { markdownDependency } from 'node/markdown/dependency'
import { slash, type MarkdownEnv } from 'node/shared'

describe('Markdown file dependencies', () => {
  let project: string
  let src: string
  let env: MarkdownEnv

  beforeEach(async () => {
    project = await realpath(await mkdtemp(path.join(tmpdir(), 'markdown-deps-')))
    src = path.join(project, 'docs')
    await mkdir(src)
    env = {
      path: path.join(src, 'index.md'),
      relativePath: 'index.md',
      cleanUrls: false,
      includes: []
    }
  })

  afterEach(async () => {
    disposeMdItInstance()
    await rm(project, { recursive: true, force: true })
  })

  test('standalone renderers are scoped to their source directory', async () => {
    const sibling = path.join(project, 'docs-copy')
    await mkdir(sibling)
    expect(() => markdownDependency(src, env, sibling)).toThrow()
    await symlink(sibling, path.join(src, 'link'), 'junction')
    expect(() => markdownDependency(src, env, path.join(src, 'link', 'page.md'))).toThrow()
    expect(env.includes).toEqual([])
  })

  test('a site with a nested source can share project files', async () => {
    env.projectRoot = project
    await writeFile(path.join(project, 'intro.md'), 'Project introduction')
    await writeFile(path.join(project, 'sample.ts'), 'const sample = 1')
    const md = await createMarkdownRenderer(src, { highlight: (code) => code })
    const html = await md.renderAsync(
      '<!-- @include: ../intro.md -->\n\n<<< ../sample.ts',
      env
    )
    expect(html).toContain('Project introduction')
    expect(html).toContain('const sample = 1')
    expect(env.includes).toHaveLength(2)
  })

  test('absolute links through the approved workspace alias resolve inside it', async () => {
    const alias = path.join(project, 'workspace')
    await symlink(src, alias, 'junction')
    env.projectRoot = alias
    env.path = path.join(alias, 'index.md')
    const intro = path.join(src, 'intro.md')
    const sample = path.join(src, 'sample.ts')
    await writeFile(intro, 'Workspace introduction')
    await symlink(path.join(alias, 'intro.md'), path.join(src, 'part.md'), 'file')
    await symlink(path.join(alias, 'sample.ts'), path.join(src, 'snippet.ts'), 'file')
    const md = await createMarkdownRenderer(alias, { highlight: (code) => code })
    expect(await md.renderAsync('<!-- @include: ./part.md -->', env))
      .toContain('Workspace introduction')
    // Bundler page IDs may already use the physical directory.
    env.realPath = path.join(src, 'index.md')
    expect(markdownDependency(alias, env, path.join(alias, 'snippet.ts'))).toBe(sample)
    expect(markdownDependency(alias, env, path.join(src, 'snippet.ts'))).toBe(sample)
    await writeFile(sample, 'const fromAlias = 1')
    expect(await md.renderAsync('<<< ./snippet.ts', env)).toContain('fromAlias')
  })

  test('a link to the project root can be an intermediate directory', async () => {
    env.projectRoot = project
    const shared = path.join(src, 'shared')
    await symlink(project, shared, 'junction')
    await writeFile(path.join(project, 'part.md'), 'Welcome')
    await writeFile(path.join(project, 'part.ts'), 'const value = 3')
    const md = await createMarkdownRenderer(src, { highlight: (code) => code })
    const html = await md.renderAsync(
      '<!-- @include: ./shared/part.md -->\n\n<<< ./shared/part.ts',
      env
    )
    expect(html).toContain('Welcome')
    expect(html).toContain('const value = 3')
    expect(() => markdownDependency(src, env, shared)).toThrow()
  })

  test('a fenced include watches a missing in-project link target until creation', async () => {
    const target = path.join(src, 'generated.md')
    const alias = path.join(src, 'intro.md')
    await symlink('generated.md', alias, 'file')
    const md = await createMarkdownRenderer(src, { highlight: (code) => code })
    const example = '```txt\n<!-- @include: ./intro.md -->\n```'
    expect(await md.renderAsync(example, env)).toContain('@include: ./intro.md')
    expect(env.includes).toEqual([slash(alias), slash(target)])
    await writeFile(target, 'Generated documentation')
    expect(await md.renderAsync(example, { ...env, includes: [] }))
      .toContain('Generated documentation')
  })

  test('a missing linked snippet keeps its normal error and recovers', async () => {
    env.projectRoot = project
    const target = path.join(project, 'generated.ts')
    const alias = path.join(src, 'sample.ts')
    await symlink(target, alias, 'file')
    const md = await createMarkdownRenderer(src, { highlight: (code) => code })
    await expect(md.renderAsync('<<< ./sample.ts', env))
      .rejects.toThrow('Code snippet path not found')
    expect(env.includes).toEqual([alias, target])
    await writeFile(target, 'const generated = 4')
    expect(await md.renderAsync('<<< ./sample.ts', { ...env, includes: [] }))
      .toContain('const generated = 4')
  })

  test('rejects an overlong dependency chain before watching it', async () => {
    for (let i = 0; i < 41; i++) {
      await symlink(String(i + 1), path.join(src, String(i)), 'file')
    }
    expect(() => markdownDependency(src, env, path.join(src, '0')))
      .toThrow('Too many source links')
  })

  test('cyclic dependencies are rejected before watcher registration', async () => {
    await symlink('second.md', path.join(src, 'first.md'), 'file')
    await symlink('first.md', path.join(src, 'second.md'), 'file')
    const md = await createMarkdownRenderer(src)
    await expect(md.renderAsync('<!-- @include: ./first.md -->', env))
      .rejects.toThrow('Invalid Markdown include path')
    expect(env.includes).toEqual([])
  })
})
