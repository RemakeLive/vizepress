import { existsSync } from 'node:fs'
import { readdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { projectLayout } from './configDirectory.js'
import { readSite } from '../content.js'
import type { UserConfig } from './siteConfig.js'
import type { DefaultTheme } from './defaultTheme.js'

// Keep the standalone docs/ convention without overriding an explicit site configuration.
export async function projectDefaults(
  root: string,
  directory = projectLayout(root).directory,
): Promise<UserConfig<DefaultTheme.Config>> {
  if (
    existsSync(resolve(root, directory, 'config')) ||
    existsSync(resolve(root, 'index.md')) ||
    !existsSync(resolve(root, 'docs/index.md'))
  )
    return {}
  const articles = await readSite(root, '/')
  const locales: NonNullable<UserConfig['locales']> = {
    root: { label: 'English', lang: 'en' },
  }
  for (const article of articles) {
    const prefix = article.file.split('/')[0]
    if (prefix === article.lang && article.file.includes('/'))
      locales[prefix] = { lang: prefix, label: prefix.toUpperCase() }
  }
  const components = await readdir(resolve(root, 'components')).catch(
    (error: NodeJS.ErrnoException) => {
      if (error.code === 'ENOENT') return []
      throw error
    },
  )
  return {
    globalComponents: Object.fromEntries(
      components
        .filter((file) => /^[A-Z]\w*\.vue$/.test(file))
        .map((file) => [file.slice(0, -4), resolve(root, 'components', file)]),
    ),
    title: 'VizePress',
    lang: 'en',
    srcDir: 'docs',
    outDir: 'dist/vizepress',
    srcExclude: ['**/_*/**', '**/_*.md'],
    markdownExports: true,
    ...(Object.keys(locales).length > 1 ? { locales } : {}),
    themeConfig: {
      search: { provider: 'local' },
      sidebar: articles.map(({ title, href }) => ({ text: title, link: href })),
    },
    vite: { publicDir: resolve(root, 'public'), server: { fs: { allow: [root] } } },
  }
}
