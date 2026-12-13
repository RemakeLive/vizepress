import { hash } from 'node:crypto'
import { join } from 'node:path'
import pMap from 'p-map'
import {
  staticArticle,
  articleModules,
  type StaticArticle,
} from '../../libraries/docs-content.ts'
import {
  createMarkdownToVueRenderFn,
  type MarkdownCompileResult,
} from '../markdownToVue.ts'
import { cacheAllGitTimestamps } from '../utils/getGitTimestamp.ts'
import { readTextFile } from '../utils/fs.ts'
import { count } from '../profile.ts'
import type { SiteConfig } from '../config.ts'
import { resolveSiteDataByRoute, sanitizeFileName, slash } from '../shared.ts'
import type { PageMeta } from '../plugin.ts'
import { checkpoint } from './cache.ts'

export interface Detached {
  page: string
  name: string
  raw: string
  result: MarkdownCompileResult
  modules: ReturnType<typeof articleModules>
}
export async function detach(config: SiteConfig, meta?: Record<string, PageMeta>) {
  const disk = checkpoint(config)
  if (config.lastUpdated) await cacheAllGitTimestamps(config.srcDir)
  const compile = await createMarkdownToVueRenderFn(
    config.srcDir,
    config.markdown ?? {},
    config.site.base,
    !!config.lastUpdated,
    !!config.cleanUrls,
    config,
  )
  const sources = new Map<string, { raw: string; result: MarkdownCompileResult }>()
  const dynamic = new Map<string, string>()
  let invalid = false
  const pages = await pMap(
    config.pages,
    async (page): Promise<Detached | undefined> => {
      const path = slash(join(config.srcDir, page))
      const raw = await readTextFile(path)
      const result = await compile(raw, path)
      if (result.deadLinks.length) {
        invalid = true
        return
      }
      if (process.env.VIZEDOCS_MANIFEST === '1') sources.set(page, { raw, result })
      const key = hash('sha256', result.vueSrc)
      const id = 'article:' + page
      const cached = disk?.get<StaticArticle | null>(id, key)
      const article = cached === undefined ? staticArticle(result.vueSrc) : cached
      if (cached === undefined) disk?.set(id, key, article ?? null)
      else count('articleHits')
      const data = result.pageData
      const name = sanitizeFileName(data.relativePath.replaceAll('/', '_'))
      if (meta)
        meta[data.relativePath] = {
          lastUpdated: data.lastUpdated,
          article:
            config.userConfig.markdownExports && data.frontmatter.search !== false
              ? {
                  title: data.title,
                  lang: String(
                    data.frontmatter.lang ??
                      resolveSiteDataByRoute(
                        config.site,
                        '/' + data.relativePath,
                        data.filePath,
                      ).lang,
                  ),
                  body: result.source,
                }
              : undefined,
        }
      if (!article) {
        dynamic.set(page, key)
        return
      }
      count('staticArticles')
      return { page, name, raw, result, modules: articleModules(article, data) }
    },
    { concurrency: config.buildConcurrency },
  )
  return {
    detached: pages.filter((p) => p !== undefined),
    dynamic: [...dynamic].sort(([a], [b]) => a.localeCompare(b)),
    invalid,
    search: { ssr: false, pages: sources, compile },
  }
}
