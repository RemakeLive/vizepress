import { installedPackage, packageNames } from './configDirectory.js'
import { compactBlocks } from '../libraries/docs-static.ts'
import { checkpoint } from './build/cache.ts'
import { insertBlocks, type PreparedPages } from './staticPage.js'
import { documentationCompiler } from './vize.js'
import { missingDependencies } from './markdown/missingDependencies.ts'
import { realpathSync } from 'node:fs'
import path from 'node:path'

import { exactRegex } from '@rolldown/pluginutils'
import c from 'picocolors'
import {
  mergeConfig,
  normalizePath,
  searchForWorkspaceRoot,
  type EnvironmentModuleNode,
  type Plugin,
  type ResolvedConfig,
  type Rolldown,
  type UserConfig
} from 'vite'

import {
  APP_PATH,
  DEFAULT_THEME_PATH,
  DIST_CLIENT_PATH,
  SITE_DATA_ID,
  SITE_DATA_REQUEST_PATH,
  resolveAliases
} from './alias.js'
import {
  isAdditionalConfigFile,
  resolvePages,
  type SiteConfig
} from './config.js'
import {
  clearCache,
  createMarkdownToVueRenderFn,
  type MarkdownCompileResult
} from './markdownToVue.js'
import { assetsBasePlugin } from './plugins/assetsBasePlugin.js'
import { iconsPlugin } from './plugins/iconsPlugin.js'
import { dynamicRoutesPlugin } from './plugins/dynamicRoutesPlugin.js'
import { localSearchPlugin } from './plugins/localSearchPlugin.js'
import { rewritesPlugin } from './plugins/rewritesPlugin.js'
import { staticDataPlugin } from './plugins/staticDataPlugin.js'
import { webFontsPlugin } from './plugins/webFontsPlugin.js'
import {
  isRelativeBase,
  resolveSiteDataByRoute,
  slash,
  type PageDataPayload
} from './shared.js'
import {
  deserializeFunctions,
  serializeFunctions
} from './utils/fnSerialize.js'
import { cacheAllGitTimestamps } from './utils/getGitTimestamp.js'

declare module 'vite' {
  interface UserConfig {
    vizepress?: SiteConfig
    vizedocs?: SiteConfig
    /** Compatibility alias for plugins that inspect config.vitepress. */
    vitepress?: SiteConfig
  }
}

const themeRE = /(?:^|\/)\.(?:vizepress|vizedocs|vitepress)\/theme\/index\.(m|c)?(j|t)s$/
const startsWithThemeRE = /^@theme(?:\/|$)/
const docsearchRE = /\bdocsearch\b/ // narrow it if any issue arises

const hashRE = /\.([-\w]+)\.js$/
// matches client-side js blocks in MPA mode.
// in the future we may add different execution strategies like visible or
// media queries.
const scriptClientRE = /<script\b[^>]*client\b[^>]*>([^]*?)<\/script>/

const isPageChunk = <T extends Rolldown.OutputChunk | Rolldown.RenderedChunk>(
  chunk: Rolldown.OutputAsset | T
): chunk is T =>
  !!(
    chunk.type === 'chunk' &&
    chunk.isEntry &&
    chunk.facadeModuleId?.endsWith('.md')
  )

const cleanUrl = (url: string): string => url.replace(/[?#].*$/s, '')

// per-page metadata collected during transform, keyed by relativePath
export interface PageMeta {
  article?: { title: string; lang: string; body: string }
  lastUpdated?: number
}

export async function createVizePressPlugin(
  siteConfig: SiteConfig,
  ssr = false,
  pageToHashMap?: Record<string, string>,
  clientJSMap?: Record<string, string>,
  pageMetaMap?: Record<string, PageMeta>,
  restartServer?: () => Promise<void>,
  preparedPages?: PreparedPages,
  detached?: import('./build/content.ts').Detached[]
) {
  const {
    srcDir,
    configPath,
    configDeps,
    markdown,
    site,
    vue: userVuePluginOptions,
    vite: userViteConfig,
    lastUpdated,
    cleanUrls
  } = siteConfig

  // Bundlers may canonicalize page IDs. Keep Markdown and local search
  // keyed by the configured source path while Vite retains its module ID.
  const physicalRoot = normalizePath(realpathSync(siteConfig.root))
  function pageId(id: string) {
    if (physicalRoot === siteConfig.root || id.startsWith(siteConfig.root + '/')) return id
    if (!id.startsWith(physicalRoot + '/')) return id
    const logical = siteConfig.root + id.slice(physicalRoot.length)
    return logical.startsWith(srcDir + '/') ? logical : id
  }

  let markdownToVue: Awaited<ReturnType<typeof createMarkdownToVueRenderFn>>
  const searchPages =
    !ssr && siteConfig.site.themeConfig?.search?.provider === 'local'
      ? new Map<string, { raw: string; result: MarkdownCompileResult }>()
      : undefined

  if (searchPages && detached)
    for (const { page, raw, result } of detached)
      searchPages.set(page, { raw, result })
  const compilers = documentationCompiler(
    ssr,
    userVuePluginOptions,
    preparedPages,
    checkpoint(siteConfig)
  )

  const processClientJS = (code: string, id: string) => {
    return scriptClientRE.test(code)
      ? code.replace(scriptClientRE, (_, content) => {
          if (ssr && clientJSMap) clientJSMap[id] = content
          return `\n`.repeat(_.split('\n').length - 1)
        })
      : code
  }

  let siteData = site
  let allDeadLinks: MarkdownCompileResult['deadLinks'] = []
  let config: ResolvedConfig
  let missing: ReturnType<typeof missingDependencies> | undefined
  const importerMap: Record<string, Set<string> | undefined> = {}

  const vizePressPlugin: Plugin = {
    // Existing plugins locate this hook by its original name.
    name: 'vitepress',

    async configResolved(resolvedConfig) {
      config = resolvedConfig
      // sync with the actual resolved publicDir (can be customized via
      // vite config, or altered by other vite plugins)
      siteConfig.publicDir = config.publicDir
      // pre-resolve git timestamps
      if (lastUpdated) await cacheAllGitTimestamps(srcDir)
      markdownToVue = await createMarkdownToVueRenderFn(
        srcDir,
        markdown,
        // the site base, not the vite base: the ssr build runs under the
        // sentinel, and one md singleton serves both builds
        site.base,
        lastUpdated ?? false,
        cleanUrls ?? false,
        siteConfig
      )
    },

    config() {
      // Resolve theme dependencies from the renderer even when the workspace
      // exposes only its direct dependencies to Vite.
      const renderer = installedPackage(siteConfig.root)
      const baseConfig: UserConfig = {
        resolve: {
          alias: resolveAliases(siteConfig.root, ssr)
        },
        define: {
          __VD_INTENT__: site.router?.prefetchLinks === 'intent',
          __VD_CONTENT__: !!detached?.length,
          __VP_LOCAL_SEARCH__: site.themeConfig?.search?.provider === 'local',
          __ALGOLIA__:
            site.themeConfig?.search?.provider === 'algolia' ||
            (!site.themeConfig?.search && !!site.themeConfig?.algolia),
          __CARBON__: !!site.themeConfig?.carbonAds,
          __ASSETS_DIR__: JSON.stringify(siteConfig.assetsDir),
          __ASSETS_BASE__: JSON.stringify(siteConfig.assetsBase ?? ''),
          __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: !!process.env.DEBUG
        },
        optimizeDeps: {
          // force include vue to avoid duplicated copies when linked + optimized
          include: [
            'vue',
            `${renderer} > @vue/devtools-api`,
            `${renderer} > @vueuse/core`,
            ...(site.themeConfig?.search?.provider === 'local' && !ssr
              ? [`${renderer} > minisearch`]
              : [])
          ],
          exclude: [
            '@docsearch/js',
            '@docsearch/sidepanel-js',
            ...packageNames
          ]
        },
        server: {
          fs: {
            allow: [
              DIST_CLIENT_PATH,
              srcDir,
              searchForWorkspaceRoot(process.cwd())
            ]
          }
        },
        vizepress: siteConfig,
        vizedocs: siteConfig,
        vitepress: siteConfig
      }
      return userViteConfig
        ? mergeConfig(baseConfig, userViteConfig)
        : baseConfig
    },

    resolveId: {
      filter: { id: [exactRegex(SITE_DATA_ID), startsWithThemeRE] },
      handler(id, importer, resolveOptions) {
        if (id === SITE_DATA_ID) {
          return SITE_DATA_REQUEST_PATH
        }
        return this.resolve(
          siteConfig.themeDir + id.slice(6),
          importer,
          Object.assign({ skipSelf: true }, resolveOptions)
        )
      }
    },

    load: {
      filter: { id: exactRegex(SITE_DATA_REQUEST_PATH) },
      handler() {
        let data = siteData
        // head info is not needed by the client in production build
        if (config.command === 'build') {
          data = { ...siteData, head: [] }
          // in production client build, the data is inlined on each page
          // to avoid config changes invalidating every chunk.
          if (!ssr) {
            return `export default window.__VP_SITE_DATA__`
          }
        }
        const fns: string[] = []
        const dataStr = JSON.stringify(
          JSON.stringify(serializeFunctions(data, fns))
        )
        return fns.length
          ? `${deserializeFunctions};export default deserializeFunctions(JSON.parse(${dataStr}),[${fns.join(',')}])`
          : `export default JSON.parse(${dataStr})`
      }
    },

    transform: {
      filter: { id: [docsearchRE, /\.vue$/, /\.md$/] },
      async handler(code, id) {
        if (id.endsWith('.vue')) {
          return processClientJS(code, id)
        }
        if (id.endsWith('.md')) {
          const watchIncludes = (files: string[] = []) => {
            files.forEach((i) => {
              ;(importerMap[slash(i)] ??= new Set()).add(slash(id))
            })
            const existing = missing?.update('page:' + slash(id), files) ?? files
            for (const file of existing) this.addWatchFile(file)
          }

          // transform .md files into vueSrc so Vize can compile it
          const sourceId = pageId(id)
          const result = await markdownToVue(code, sourceId).catch(
            (e: { includes?: string[] }) => {
              // watch the files the failed render did reach, so that creating a
              // missing snippet or include recovers the page
              watchIncludes(e.includes)
              throw e
            }
          )
          const { vueSrc, deadLinks, includes, pageData, source } = result
          if (config.command === 'build') {
            searchPages?.set(slash(path.relative(srcDir, sourceId)), {
              raw: code,
              result
            })
          }
          if (pageMetaMap) {
            pageMetaMap[pageData.relativePath] = {
              lastUpdated: pageData.lastUpdated,
              article:
                siteConfig.userConfig.markdownExports &&
                pageData.frontmatter.search !== false
                  ? {
                      title: pageData.title,
                      lang: String(
                        pageData.frontmatter.lang ??
                          resolveSiteDataByRoute(
                            site,
                            '/' + pageData.relativePath,
                            pageData.filePath
                          ).lang
                      ),
                      body: source
                    }
                  : undefined
            }
          }
          allDeadLinks.push(...deadLinks)
          watchIncludes(includes)
          if (
            this.environment.mode === 'dev' &&
            this.environment.name === 'client'
          ) {
            logDeadLinks(deadLinks, siteConfig.logger, true)
            const payload: PageDataPayload = {
              path: `/${pageData.relativePath}`,
              pageData
            }
            // notify the client to update page data
            this.environment.hot.send({
              type: 'custom',
              event: 'vitepress:pageData',
              data: payload
            })
          }
          return processClientJS(vueSrc, id)
        }
        if (docsearchRE.test(normalizePath(id))) {
          return code
            .replaceAll('[data-theme=dark]', '.dark')
            .replaceAll(
              /@media (?:screen and )?\(max-width:\s*768px\)/g,
              '@media not all and (min-width: 48rem)'
            )
            .replaceAll(
              /\(max-width:\s*768px\)/g,
              'not all and (min-width: 48rem)'
            )
            .replaceAll(/\(min-width:\s*769px\)/g, '(min-width: 48rem)')
        }
      }
    },

    renderStart() {
      if (allDeadLinks.length > 0) {
        logDeadLinks(allDeadLinks, siteConfig.logger)
        siteConfig.logger.info(
          c.cyan(
            '\nUse ignoreDeadLinks in your site config for intentional exceptions.\n'
          )
        )
        throw new Error(`${allDeadLinks.length} dead link(s) found.`)
      }
    },

    closeBundle() {
      missing?.close()
      missing = undefined
    },

    configureServer(server) {
      missing = missingDependencies((file, stats) => server.watcher.emit('add', file, stats))
      if (configPath) {
        server.watcher.add(configPath)
        configDeps.forEach((file) => server.watcher.add(file))
      }

      // serve our index.html after vite history fallback
      return () => {
        server.middlewares.use(async (req, res, next) => {
          const url = req.url && cleanUrl(req.url)
          if (url?.endsWith('.html')) {
            res.statusCode = 200
            res.setHeader('Content-Type', 'text/html')
            // the shell of the requested page's locale, so the first paint
            // already has its language and direction. req.url is the fallback
            // page by now; the original request still names the actual one,
            // served at the root when the base is relative
            const base = isRelativeBase(site.base) ? '/' : site.base
            const page = cleanUrl(req.originalUrl || url).slice(base.length)
            let { lang, dir } = site
            try {
              const source =
                decodeURI(page)
                  .replace(/(^|\/)$/, '$1index')
                  .replace(/\.html$/, '') + '.md'
              // a bare locale root (/fa) counts as its directory
              const localePath = /\.\w+$|\/$/.test(page) ? page : page + '/'
              ;({ lang, dir } = resolveSiteDataByRoute(
                site,
                localePath,
                siteConfig.rewrites.inv[source] || source
              ))
            } catch {
              // malformed percent-encoding: keep the site-level values
            }
            let html = `\
<!DOCTYPE html>
<html lang="${lang}" dir="${dir}">
  <head>
    <title></title>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <meta name="description" content="">
  </head>
  <body>
    <div id="app"></div>
    <script type="module" src="/@fs/${APP_PATH}/index.js"></script>
  </body>
</html>`
            html = await server.transformIndexHtml(url, html, req.originalUrl)
            res.end(html)
            return
          }
          next()
        })
      }
    },

    augmentChunkHash(chunk) {
      if (
        !ssr &&
        process.env.VIZEDOCS_STATIC === 'dictionary' &&
        chunk.facadeModuleId &&
        preparedPages?.get(chunk.facadeModuleId)?.blocks.length
      )
        return 'vizepress-static-dictionary-v1'
    },

    generateBundle: {
      order: ssr ? null : 'post',
      handler(_options, bundle) {
        if (ssr) {
          this.emitFile({
            type: 'asset',
            fileName: 'package.json',
            source: '{ "private": true, "type": "module" }'
          })
          return
        }

        // Resolve by content digest, even if a plugin moves an imported
        // Markdown module into a shared chunk. Only strip the entry itself.
        const blocks: PreparedPages = new Map()
        preparedPages?.forEach((page) => {
          if (page.blocks.length) blocks.set(page.digest, page)
        })
        if (process.env.VIZEDOCS_STATIC === 'dictionary') {
          for (const page of blocks.values())
            page.expressions = compactBlocks(page.blocks)
        }
        for (const name in bundle) {
          const chunk = bundle[name]
          if (isPageChunk(chunk)) {
            // record page -> hash relations, keeping the subdirectory the
            // chunk was sharded into so the client can locate it
            const hash = chunk.fileName.match(hashRE)![1]
            const dir = path.posix.dirname(
              path.posix.relative(siteConfig.assetsDir, chunk.fileName)
            )
            pageToHashMap![chunk.name.toLowerCase()] =
              dir === '.' ? hash : `${dir}/${hash}`

            const page =
              chunk.facadeModuleId && preparedPages?.get(chunk.facadeModuleId)
            if (
              page &&
              page.blocks.length &&
              chunk.code.includes(page.digest)
            ) {
              this.emitFile({
                type: 'asset',
                name: name + '-lean',
                fileName: chunk.fileName.replace(/\.js$/, '.lean.js'),
                source: insertBlocks(chunk.code, blocks, page.digest)
              })
            }
          }
          if (chunk.type === 'chunk' && blocks.size) {
            chunk.code = insertBlocks(chunk.code, blocks)
          }
        }
      }
    },

    async hotUpdate({ file, type }) {
      if (this.environment.name !== 'client') return
      const relativePath = path.posix.relative(srcDir, file)

      // update pages, dynamicRoutes and rewrites on md file creation / deletion
      if (file.endsWith('.md') && type !== 'update') {
        await resolvePages(siteConfig)
      }

      if (
        file === configPath ||
        configDeps.includes(file) ||
        isAdditionalConfigFile(file)
      ) {
        siteConfig.logger.info(
          c.green(
            `${path.relative(process.cwd(), file)} changed, restarting server...\n`
          ),
          { clear: true, timestamp: true }
        )

        return restartServer?.()
      }

      if (
        themeRE.test(relativePath) &&
        type !== 'update' &&
        path.posix.dirname(path.posix.dirname(file)) ===
          path.posix.dirname(siteConfig.tempDir)
      ) {
        siteConfig.themeDir =
          type === 'create' ? path.posix.dirname(file) : DEFAULT_THEME_PATH
        siteConfig.logger.info(c.green('page reload ') + c.dim(relativePath), {
          clear: true,
          timestamp: true
        })
        this.environment.moduleGraph.invalidateAll()
        this.environment.hot.send({ type: 'full-reload' })
        return []
      }
    }
  }

  const hmrFix: Plugin = {
    name: 'vitepress:hmr-fix',
    async hotUpdate({ file, type, modules: existingMods }) {
      if (this.environment.name !== 'client') return
      const modules: EnvironmentModuleNode[] = []
      const fileId = slash(file)

      if (file.endsWith('.md')) {
        const mod = this.environment.moduleGraph.getModuleById(file)
        mod && modules.push(mod)
      }

      importerMap[fileId]?.forEach((importerId) => {
        const relativePath = slash(path.relative(srcDir, pageId(importerId)))
        // the compile cache is keyed by the rewritten path
        clearCache(siteConfig.rewrites.map[relativePath] || relativePath)
        const mod = this.environment.moduleGraph.getModuleById(importerId)
        mod && modules.push(mod)
      })

      if (type === 'delete') {
        // a deleted include: its importers were just invalidated above
        delete importerMap[fileId]
        missing?.release('page:' + fileId)
        // a deleted page: prune it from every importer set
        for (const importers of Object.values(importerMap)) {
          importers?.delete(fileId)
        }
      }

      return modules.length ? [...existingMods, ...modules] : undefined
    }
  }

  return [
    vizePressPlugin,
    {
      name: 'vizepress:components',
      resolveId(id: string) {
        if (id === '@projectComponents') return '\0vizepress:components'
      },
      load(id: string) {
        if (id !== '\0vizepress:components') return
        const entries = Object.entries(
          siteConfig.userConfig.globalComponents ?? {}
        )
        return (
          entries
            .map(
              ([, file], i) =>
                'import c' +
                i +
                ' from ' +
                JSON.stringify(path.resolve(siteConfig.root, file)) +
                ';'
            )
            .join('\n') +
          '\nexport default {' +
          entries
            .map(([name], i) => JSON.stringify(name) + ':c' + i)
            .join(',') +
          '}'
        )
      }
    },
    rewritesPlugin(siteConfig),
    ...compilers,
    hmrFix,
    webFontsPlugin(siteConfig.useWebFonts),
    ...(userViteConfig?.plugins || []),
    // must stay after the user plugins; see assetsBasePlugin
    ...(siteConfig.assetsBase ? [assetsBasePlugin(siteConfig)] : []),
    iconsPlugin(siteConfig),
    await localSearchPlugin(siteConfig, {
      ssr,
      watchMissing: (page, files) => missing?.update('search:' + page, files) ?? files,
      pages: searchPages,
      compile: (src, file) => markdownToVue(src, file)
    }),
    staticDataPlugin(siteConfig),
    await dynamicRoutesPlugin(siteConfig)
  ]
}

function logDeadLinks(
  deadLinks: MarkdownCompileResult['deadLinks'],
  logger: SiteConfig['logger'],
  devMode = false
) {
  const logged = new Set<string>()
  deadLinks.forEach(({ url, file, line }, i) => {
    const location = line == null ? file : `${file}:${line}`
    const key = `${location}:::${url}`
    if (logged.has(key)) return
    logged.add(key)
    const prefix = '\n'.repeat(i === 0 ? (devMode ? 1 : 2) : 0)
    logger.warn(
      c.yellow(
        `${prefix}(!) Found dead link ${c.cyan(url)} in file ${c.white(c.dim(location))}`
      )
    )
  })
}

// Keep integrations importing the original factory working during migration.
export { createVizePressPlugin as createVitePressPlugin }
