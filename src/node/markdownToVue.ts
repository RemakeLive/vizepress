import { checkpoint } from './build/cache.ts'
import { nativeRenderer } from './native.js'
import { count, measure } from './profile.js'
import { hash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'

import { resolveTitleFromToken } from '@mdit-vue/shared'
import { LRUCache } from 'lru-cache'
import { createDebug } from 'obug'

import type { SiteConfig } from './config.js'
import {
  createMarkdownRenderer,
  mergeMarkdownLocales,
  type MarkdownOptions,
  type MarkdownRenderer
} from './markdown/markdown.js'
import { findStaleEagerInterpolations } from './markdown/plugins/eagerFrontmatterInterpolation.js'
import { getPageDataTransformer } from './plugins/dynamicRoutesPlugin.js'
import {
  EXTERNAL_URL_RE,
  getLocaleForPath,
  slash,
  treatAsHtml,
  type HeadConfig,
  type MarkdownEnv,
  type PageData
} from './shared.js'
import { getGitTimestamp } from './utils/getGitTimestamp.js'

const debug = createDebug('vizepress:md')
const cache = new LRUCache<string, MarkdownCompileResult>({
  maxSize: 64 * 1024 * 1024,
  sizeCalculation(value, key) {
    return Math.max(
      1,
      2 * (key.length + value.vueSrc.length + value.source.length)
    )
  }
})

const scriptRE = /<\/script>/
const scriptLangTsRE = /<\s*script[^>]*\blang=['"]ts['"][^>]*/
const scriptSetupRE = /<\s*script[^>]*\bsetup\b[^>]*/
const scriptClientRE = /<\s*script[^>]*\bclient\b[^>]*/
const defaultExportRE = /((?:^|\n|;)\s*)export(\s*)default/
const namedDefaultExportRE = /((?:^|\n|;)\s*)export(.+)as(\s*)default/

let routeVersion = 0
const resolutions = new WeakMap<SiteConfig, ReturnType<typeof resolveRoutes>>()

export interface MarkdownCompileResult {
  searchHtml: string
  source: string
  vueSrc: string
  pageData: PageData
  deadLinks: { url: string; file: string; line?: number }[]
  includes: string[]
}

export function clearCache(relativePath?: string) {
  if (!relativePath) {
    cache.clear()
    return
  }

  for (const key of cache.keys()) {
    if (key.endsWith(`:${relativePath}`)) cache.delete(key)
  }
}

function normalizeDriveLetter(file: string) {
  return file.replace(/^[a-z]:/i, (drive) => drive.toLowerCase())
}

function resolveRoutes({ pages, dynamicRoutes, rewrites, srcDir }: SiteConfig) {
  const absolute = (file: string) => normalizeDriveLetter(slash(path.join(srcDir, file)))
  return {
    source: { pages, dynamicRoutes, rewrites, srcDir },
    pages: pages.map((p) => slash(p.replace(/\.md$/, ''))),
    dynamicRoutes: new Map<string, [string, string]>(
      dynamicRoutes.map((r) => [
        r.fullPath,
        [slash(path.join(srcDir, r.route)), r.loaderPath]
      ])
    ),
    rewrites: new Map(
      Object.entries(rewrites.map).map(([key, value]) => [absolute(key), absolute(value!)])
    ),
    version: ++routeVersion
  }
}

// Route discovery replaces the collections on each update. Keep each site's
// lookup tables and cache keys independent, including interleaved builds.
function getResolutionCache(config: SiteConfig) {
  const cached = resolutions.get(config)
  if (
    cached &&
    cached.source.pages === config.pages &&
    cached.source.dynamicRoutes === config.dynamicRoutes &&
    cached.source.rewrites === config.rewrites &&
    cached.source.srcDir === config.srcDir
  ) return cached
  const next = resolveRoutes(config)
  resolutions.set(config, next)
  return next
}

export async function createMarkdownToVueRenderFn(
  srcDir: string,
  options: MarkdownOptions,
  base: string,
  includeLastUpdatedData: boolean,
  cleanUrls: boolean,
  siteConfig: SiteConfig
) {
  const md = await createMarkdownRenderer(
    srcDir,
    mergeMarkdownLocales(options, siteConfig?.site.locales),
    base,
    siteConfig?.logger,
    siteConfig?.publicDir
  )

  const native =
    base.startsWith('/') &&
    !Object.values(siteConfig?.site.locales ?? {}).some(
      (locale) => 'markdown' in locale
    )
      ? nativeRenderer(options)
      : undefined
  async function compile(
    src: string,
    file: string
  ): Promise<MarkdownCompileResult> {
    const { pages, dynamicRoutes, rewrites, version } =
      getResolutionCache(siteConfig)

    const dynamicRoute = dynamicRoutes.get(file)
    const fileOrig = dynamicRoute?.[0] || file
    const transformPageData = [
      siteConfig?.transformPageData,
      getPageDataTransformer(dynamicRoute?.[1])
    ].filter((fn) => fn != null)

    file = rewrites.get(normalizeDriveLetter(file)) || file
    const relativePath = slash(path.relative(srcDir, file))

    const srcHash = hash('sha256', src, 'base64url')
    const cacheKey = `${srcHash}:${version}:${relativePath}`
    if (options.cache !== false) {
      const cached = cache.get(cacheKey)
      if (cached) {
        count('markdownCacheHits')
        debug(`[cache hit] ${relativePath}`)
        return cached
      }
    }

    const disk = checkpoint(siteConfig)
    const id = 'md:' + fileOrig
    const diskKey = disk
      ? JSON.stringify([srcHash, relativePath, includeLastUpdatedData ? await getGitTimestamp(fileOrig) : 0])
      : ''
    const restored = disk?.get<MarkdownCompileResult>(id, diskKey)
    if (restored) {
      count('diskMarkdownHits')
      cache.set(cacheKey, restored)
      return restored
    }
    const start = Date.now()

    // resolve params for dynamic routes
    let params
    src = src.replace(
      /^__VP_PARAMS_START([^]+?)__VP_PARAMS_END__/,
      (_, paramsString) => {
        params = JSON.parse(paramsString)
        return ''
      }
    )

    const localeIndex = getLocaleForPath(siteConfig?.site, relativePath)

    // reset env before render; the include plugin fills `includes` and
    // exposes the include-expanded source as `env.src`
    const env: MarkdownEnv = {
      projectRoot: siteConfig?.root ?? srcDir,
      path: file,
      relativePath,
      cleanUrls,
      relativizeUrls: true,
      includes: [],
      realPath: fileOrig,
      localeIndex
    }
    let html: string
    try {
      html = await measure('markdown', async () => {
        const rendered = native ? await native(src, env) : undefined
        count(rendered === undefined ? 'typescriptPages' : 'nativePages')
        return rendered ?? md.renderAsync(src, env)
      })
    } catch (e) {
      // surface the dependencies collected so far, so that the caller can
      // watch them and a missing snippet or include recovers once created
      ;(e as { includes?: string[] }).includes = env.includes
      throw e
    }
    const {
      content,
      frontmatter = {},
      headers = [],
      includes = [],
      linkLines = [],
      links = [],
      sfcBlocks,
      title = ''
    } = env
    src = env.src ?? src
    const contentLineOffset = countLineBreaks(
      content && src.endsWith(content) ? src.slice(0, -content.length) : ''
    )

    // validate data.links
    const deadLinks: MarkdownCompileResult['deadLinks'] = []
    const recordDeadLink = (url: string, line?: number) => {
      deadLinks.push(
        line == null ? { url, file: fileOrig } : { url, file: fileOrig, line }
      )
    }

    function shouldIgnoreDeadLink(url: string) {
      if (!siteConfig?.ignoreDeadLinks) {
        return false
      }
      if (siteConfig.ignoreDeadLinks === true) {
        return true
      }
      if (siteConfig.ignoreDeadLinks === 'localhostLinks') {
        return url.replace(EXTERNAL_URL_RE, '').startsWith('//localhost')
      }

      return siteConfig.ignoreDeadLinks.some((ignore) => {
        if (typeof ignore === 'string') return url === ignore
        if (ignore instanceof RegExp) return ignore.test(url)
        if (typeof ignore === 'function') return ignore(url, fileOrig)
        return false
      })
    }

    if (links && siteConfig?.ignoreDeadLinks !== true) {
      const dir = path.dirname(file)
      for (const [index, rawUrl] of links.entries()) {
        let url = rawUrl
        const line =
          linkLines[index] == null
            ? undefined
            : linkLines[index] + contentLineOffset
        const { pathname } = new URL(url, 'http://a.com')
        if (!treatAsHtml(pathname)) continue

        url = url.replace(/[?#].*$/, '').replace(/\.(html|md)$/, '')
        if (url.endsWith('/')) url += `index`

        let resolved = decodeURIComponent(
          slash(
            url.startsWith('/')
              ? url.slice(1)
              : path.relative(srcDir, path.resolve(dir, url))
          )
        )
        const rewriteSource = siteConfig?.rewrites.inv[resolved + '.md']
        if (rewriteSource) resolved = rewriteSource.slice(0, -3)

        // a link to the pre-rewrite path of a rewritten page 404s in the
        // built site even though the page itself exists
        const rewritten = rewriteSource
          ? undefined
          : siteConfig?.rewrites.map[resolved + '.md']

        if (
          (!pages.includes(resolved) ||
            (rewritten != null && rewritten !== resolved + '.md')) &&
          !(
            siteConfig?.publicDir &&
            fs.existsSync(path.join(siteConfig.publicDir, `${resolved}.html`))
          ) &&
          !shouldIgnoreDeadLink(url)
        ) {
          recordDeadLink(url, line)
        }
      }
    }

    let pageData: PageData = {
      title: inferTitle(md, frontmatter, title),
      titleTemplate: frontmatter.titleTemplate as any,
      description: inferDescription(frontmatter),
      frontmatter,
      headers,
      params,
      relativePath,
      filePath: slash(path.relative(srcDir, fileOrig))
    }

    if (includeLastUpdatedData && frontmatter.lastUpdated !== false) {
      if (frontmatter.lastUpdated instanceof Date) {
        pageData.lastUpdated = +frontmatter.lastUpdated
      } else {
        pageData.lastUpdated = await getGitTimestamp(fileOrig)
      }
    }

    for (const fn of transformPageData) {
      if (fn) {
        const dataToMerge = await fn(pageData, { siteConfig })
        if (dataToMerge) pageData = { ...pageData, ...dataToMerge }
      }
    }

    // interpolations were inlined from the frontmatter as rendered - values
    // rewritten by `transformPageData` afterwards would silently diverge
    if (transformPageData.length && env.eagerInterpolations?.length) {
      const stale = findStaleEagerInterpolations(
        env.eagerInterpolations,
        (pageData.frontmatter ?? {}) as Record<string, unknown>
      )
      if (stale.length) {
        siteConfig?.logger?.warn(
          `${relativePath}: ${stale.map((e) => `{{ ${e} }}`).join(', ')} ` +
            `resolved while rendering markdown, but transformPageData changed ` +
            `the underlying frontmatter afterwards - the rendered content ` +
            `keeps the old value. Avoid rewriting interpolated keys, or set ` +
            `markdown.eagerFrontmatterInterpolation: false.`
        )
      }
    }

    const scripts = injectPageDataCode(
      sfcBlocks?.scripts.map((item) => item.content) ?? [],
      pageData
    )
    const prefix = '<template><div>'
    const startOfHtml = scripts.reduce(
      (n, s) => n + s.length + 1,
      prefix.length
    )
    const vueSrc = [
      ...scripts,
      `${prefix}${html}</div></template>`,
      ...(sfcBlocks?.styles.map((item) => item.content) ?? []),
      ...(sfcBlocks?.customBlocks.map((item) => item.content) ?? [])
    ].join('\n')

    debug(`[render] ${file} in ${Date.now() - start}ms.`)

    const result = {
      vueSrc,
      pageData,
      deadLinks,
      includes,
      // Keep a slice of the SFC in the cache instead of a second rendered copy.
      searchHtml:
        frontmatter.search === false
          ? ''
          : vueSrc.slice(startOfHtml, startOfHtml + html.length),
      source: (content ?? src).replace(
        /<!-- @include-(?:start: .*|end) -->/g,
        ''
      )
    }
    disk?.set(id, diskKey, result, includes)
    if (options.cache !== false) cache.set(cacheKey, result)
    return result
  }
  const pending = new Map<string, Promise<MarkdownCompileResult>>()
  return (source: string, file: string) => {
    if (options.cache === false) return compile(source, file)
    const key = file + ':' + hash('sha256', source, 'base64url')
    const current = pending.get(key)
    if (current) return current
    const work = compile(source, file).finally(() => pending.delete(key))
    pending.set(key, work)
    return work
  }
}

function injectPageDataCode(tags: string[], data: PageData) {
  // Keep HTML closing tags in page data from terminating the SFC script.
  const code = `\nexport const __pageData = JSON.parse(${JSON.stringify(
    JSON.stringify(data)
  ).replace(/</g, '\\u003c')})`

  const existingScriptIndex = tags.findIndex((tag) => {
    return (
      scriptRE.test(tag) &&
      !scriptSetupRE.test(tag) &&
      !scriptClientRE.test(tag)
    )
  })

  const isUsingTS = !tags.length || tags.some((tag) => scriptLangTsRE.test(tag))

  if (existingScriptIndex > -1) {
    const tagSrc = tags[existingScriptIndex]
    // user has <script> tag inside markdown
    // if it doesn't have export default it will error out on build
    const hasDefaultExport =
      defaultExportRE.test(tagSrc) || namedDefaultExportRE.test(tagSrc)
    tags[existingScriptIndex] = tagSrc.replace(
      scriptRE,
      () =>
        code +
        (hasDefaultExport
          ? ``
          : `\nexport default {name:${JSON.stringify(data.relativePath)}}`) +
        `</script>`
    )
  } else {
    tags.unshift(
      `<script ${
        isUsingTS ? 'lang="ts"' : ''
      }>${code}\nexport default {name:${JSON.stringify(
        data.relativePath
      )}}</script>`
    )
  }

  return tags
}

const inferTitle = (
  md: MarkdownRenderer,
  frontmatter: Record<string, any>,
  title: string
) => {
  if (typeof frontmatter.title === 'string') {
    const titleToken = md.parseInline(frontmatter.title, {})[0]
    if (titleToken) {
      return resolveTitleFromToken(titleToken, {
        shouldAllowHtml: false,
        shouldEscapeText: false
      })
    }
  }
  return title
}

const inferDescription = (frontmatter: Record<string, any>) => {
  const { description, head } = frontmatter

  if (description !== undefined) {
    return description
  }

  return (head && getHeadMetaContent(head, 'description')) || ''
}

function countLineBreaks(str: string) {
  return str.match(/\r?\n/g)?.length ?? 0
}

const getHeadMetaContent = (head: HeadConfig[], name: string) => {
  if (!head || !head.length) {
    return undefined
  }

  const meta = head.find(([tag, attrs = {}]) => {
    return tag === 'meta' && attrs.name === name && attrs.content
  })

  return meta && meta[1].content
}
