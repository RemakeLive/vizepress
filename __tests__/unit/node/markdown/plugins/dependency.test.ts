import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import {
  createMarkdownRenderer,
  disposeMdItInstance
} from 'node/markdown/markdown'
import { markdownDependency } from 'node/markdown/dependency'
import type { MarkdownEnv } from 'node/shared'

describe('Markdown file dependencies', () => {
  let project: string
  let src: string
  let env: MarkdownEnv

  beforeEach(async () => {
    project = await mkdtemp(path.join(tmpdir(), 'markdown-deps-'))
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
})
