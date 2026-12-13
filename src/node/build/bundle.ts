import { buildSearchAssets } from '../plugins/localSearchPlugin.js'
import { reuseShell } from '../../libraries/docs-incremental.ts'
import { detach } from './content.ts'
import { output } from './output.ts'
import { checkpoint } from './cache.ts'
import { count } from '../profile.ts'
import type { PreparedPages } from '../staticPage.js'
import { startSpan } from '../profile.js'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import { cp, mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import pMap from 'p-map'
import {
  build,
  normalizePath,
  type BuildOptions,
  type Rolldown,
  type InlineConfig as ViteInlineConfig
} from 'vite'

import { packageNames } from '../configDirectory.js'
import { APP_PATH } from '../alias.js'
import type { SiteConfig } from '../config.js'
import { createVizePressPlugin, type PageMeta } from '../plugin.js'
import {
  RELATIVE_BASE_SENTINEL,
  escapeRegExp,
  isRelativeBase,
  sanitizeFileName,
  slash
} from '../shared.js'
import { buildMPAClient } from './buildMPAClient.js'

// https://github.com/vitejs/vite/blob/a55d0b34400e3360c4100d05e422ae9cf10fa07b/packages/vite/src/node/constants.ts#L50
const CSS_LANGS_RE =
  /\.(css|less|sass|scss|styl|stylus|pcss|postcss|sss)(?:$|\?)/

const clientDir = normalizePath(
  path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../client')
)

// these deps are also being used in the client code (outside of the theme)
// exclude them from the theme chunk so there is no circular dependency
const excludedModules = [
  '/@siteData',
  'node_modules/@vueuse/core/',
  'node_modules/@vueuse/shared/',
  'node_modules/vue/',
  clientDir
]

const cache = new Map<string, boolean>()
const cacheTheme = new Map<string, boolean>()

// bundles the VizePress app for both client AND server.
export async function bundle(
  config: SiteConfig,
  options: BuildOptions,
  pageMetaMap?: Record<string, PageMeta>
): Promise<{
  articles: Map<string, import('./content.ts').Detached>
  clientResult: Rolldown.RolldownOutput | null
  serverResult: Rolldown.RolldownOutput
  pageToHashMap: Record<string, string>
}> {
  const preparedPages: PreparedPages = new Map()
  const pageToHashMap = Object.create(null) as Record<string, string>
  const clientJSMap = Object.create(null) as Record<string, string>

  // define custom rolldown input
  // this is a multi-entry build - every page is considered an entry chunk
  // the loading is done via filename conversion rules so that the
  // metadata doesn't need to be included in the main chunk.
  const writer = output(config)
  const disk = checkpoint(config)
  const enabled =
    !!process.env.VIZEDOCS_CONTENT &&
    !config.mpa &&
    !config.dynamicRoutes.length &&
    !config.vite?.plugins &&
    !config.vite?.configFile &&
    !config.vue &&
    !config.transformPageData &&
    !options.sourcemap &&
    !config.vite?.build?.sourcemap &&
    config.markdown?.cache !== false &&
    !config.assetsShards &&
    !options.rolldownOptions?.plugins &&
    !options.rollupOptions?.plugins &&
    !config.vite?.build?.rollupOptions?.plugins &&
    !config.vite?.build?.rolldownOptions?.plugins
  const plan = enabled ? await detach(config, pageMetaMap) : undefined
  const detached = plan?.detached ?? []
  const articles = new Map(
    detached.map((item) => [item.result.pageData.relativePath, item])
  )
  const staticFiles = new Set(detached.map((item) => item.page))
  const input: Record<string, string> = {}
  config.pages.forEach((file) => {
    // page filename conversion
    // foo/bar.md -> foo_bar.md
    if (staticFiles.has(file)) return
    const alias = config.rewrites.map[file] || file
    input[slash(alias).replace(/\//g, '_')] = path.resolve(config.srcDir, file)
  })

  const themeEntryRE = new RegExp(
    `^${escapeRegExp(slash(path.resolve(config.themeDir, 'index.js'))).slice(0, -2)}m?(j|t)s`
  )

  // resolve options to pass to vite
  const {
    rollupOptions,
    rolldownOptions = rollupOptions,
    ...restOptions
  } = options

  const relativeBase = isRelativeBase(config.site.base)

  // with assetsShards, page chunks and assets spread over `assetsDir/<n>/`
  // (shared chunks stay in `chunks/`) for hosts that cap the files per
  // directory. the shard depends only on the name, so unchanged files keep
  // their url across builds. assets get the same names in the server build,
  // which renders their urls into the html.
  const shard = (name = '') =>
    config.assetsShards
      ? `${createHash('sha256').update(name).digest().readUInt32BE(0) % config.assetsShards}/`
      : ''

  const resolveViteConfig = async (
    ssr: boolean
  ): Promise<ViteInlineConfig> => ({
    root: config.srcDir,
    cacheDir: config.cacheDir,
    // the client build relativizes its own asset URLs natively; the SSR
    // build renders into per-page HTML, so it gets the sentinel base that
    // renderPage swaps for each page's ../-prefix
    base: ssr && relativeBase ? RELATIVE_BASE_SENTINEL : config.site.base,
    logLevel: config.vite?.logLevel ?? 'warn',
    plugins: await createVizePressPlugin(
      config,
      ssr,
      pageToHashMap,
      clientJSMap,
      pageMetaMap,
      undefined,
      options.sourcemap || config.vite?.build?.sourcemap
        ? undefined
        : preparedPages,
      detached
    ),
    ssr: { noExternal: [...packageNames, '@docsearch/css'] },
    build: {
      ...restOptions,
      ...(!ssr && writer ? { write: false } : {}),
      emptyOutDir: true,
      ssr,
      ssrEmitAssets: config.mpa,
      minify: ssr ? !!config.mpa : (options.minify ?? !process.env.DEBUG),
      outDir: ssr ? config.tempDir : config.outDir,
      cssCodeSplit: false,
      rolldownOptions: {
        ...rolldownOptions,
        input: {
          // use different entry based on ssr or not
          app: path.resolve(APP_PATH, ssr ? 'ssr.js' : 'index.js'),
          ...input
        },
        // important so that each page chunk and the index export things for
        // each other
        preserveEntrySignatures: 'allow-extension',
        output: {
          sanitizeFileName,
          ...rolldownOptions?.output,
          assetFileNames: (asset) =>
            `${config.assetsDir}/${shard(asset.names[0])}[name].[hash].[ext]`,
          ...(ssr
            ? {
                entryFileNames: '[name].js',
                chunkFileNames: '[name].[hash].js'
              }
            : {
                entryFileNames: (chunk) => {
                  // only page chunks are sharded; the app entry stays put
                  const dir = chunk.facadeModuleId?.endsWith('.md')
                    ? shard(chunk.name)
                    : ''
                  return `${config.assetsDir}/${dir}[name].[hash].js`
                },
                chunkFileNames(chunk) {
                  // avoid ads chunk being intercepted by adblock
                  return /(?:Carbon|BuySell)Ads/.test(chunk.name)
                    ? `${config.assetsDir}/chunks/[hash].js`
                    : `${config.assetsDir}/chunks/[name].[hash].js`
                },
                codeSplitting: {
                  groups: [{ name: chunkName.bind(null, themeEntryRE) }]
                }
              })
        },
        checks: { pluginTimings: false, ...rolldownOptions?.checks }
      }
    },
    configFile: config.vite?.configFile
  })

  const canReuse =
    enabled &&
    disk &&
    process.env.VIZEDOCS_INCREMENTAL &&
    plan &&
    !plan.invalid &&
    !process.env.VIZEDOCS_RECORDS
  const separate =
    canReuse &&
    plan &&
    process.env.VIZEDOCS_MANIFEST === '1' &&
    config.metaChunk &&
    !config.assetsBase &&
    !relativeBase &&
    config.site.themeConfig?.search?.provider === 'local' &&
    !process.env.VIZEDOCS_NATIVE &&
    !process.env.VIZEDOCS_WASM
      ? await buildSearchAssets(config, plan.search)
      : undefined
  plan?.search.pages.clear()
  async function run(ssr: boolean) {
    const stop = startSpan(ssr ? 'serverBundle' : 'clientBundle')
    const watch: string[] = []
    const search = !ssr && config.site.themeConfig?.search?.provider === 'local'
    if (search && !separate)
      for (const article of detached) watch.push(...article.result.includes)
    const shell =
      canReuse && disk
        ? reuseShell(disk, ssr, [
            plan?.dynamic,
            options,
            config.vite?.build,
            config.vite?.resolve,
            !!separate,
            search && !separate
              ? detached.map((item) => [
                  item.modules.digest,
                  createHash('sha256').update(item.raw).digest('hex')
                ])
              : null,
            process.env.DEBUG,
            process.env.VIZEDOCS_NATIVE,
            process.env.VIZEDOCS_ADDON,
            process.env.VIZEDOCS_WASM
          ])
        : undefined
    const restored = shell?.restore()
    const dir = ssr ? config.tempDir : config.outDir
    let result: Rolldown.RolldownOutput
    if (restored) {
      if (search && !separate) {
        disk?.retain('index:')
        disk?.retain('records:')
      }
      count(ssr ? 'serverBundleHits' : 'clientBundleHits')
      if (!ssr) Object.assign(pageToHashMap, restored.hashes)
      disk?.retain('prepared:')
      disk?.retain(ssr ? 'server:' : 'client:')
      result = restored as Rolldown.RolldownOutput
    } else {
      const viteConfig = await resolveViteConfig(ssr)
      if (shell)
        viteConfig.plugins?.push({
          name: 'vizepress:watch-shell',
          transform(_code, id) {
            watch.push(id)
          }
        })
      result = (await build(viteConfig)) as Rolldown.RolldownOutput
      shell?.store(result, watch, ssr ? {} : pageToHashMap)
    }
    const files: { name: string; body: string | Uint8Array }[] = []
    if (restored || (!ssr && writer)) {
      for (const item of result.output)
        files.push({
          name: item.fileName,
          body: item.type === 'chunk' ? item.code : item.source
        })
    }
    if (separate && !ssr) files.push(...separate.assets)
    const synthetic = (fileName: string, source: string) => {
      if (!ssr || process.env.BUNDLE_ONLY)
        files.push({ name: fileName, body: source })
      result.output.push({
        type: 'asset',
        fileName,
        source,
        names: [],
        originalFileNames: [],
        immutable: false,
        needsCodeReference: false,
        name: fileName,
        originalFileName: null
      } as Rolldown.OutputAsset)
    }
    for (const { name, modules } of detached) {
      if (ssr) synthetic(name + '.js', modules.full)
      else {
        const key = name.toLowerCase()
        if (pageToHashMap[key]) throw Error('Duplicate page name ' + name)
        pageToHashMap[key] = modules.digest
        const stem = config.assetsDir + '/' + name + '.' + modules.digest
        synthetic(stem + '.js', modules.full)
        synthetic(stem + '.lean.js', modules.lean)
      }
    }
    if (!ssr && writer) await writer.emit(files)
    else if (files.length) {
      await mkdir(dir, { recursive: true })
      await pMap(
        files,
        async ({ name, body }) => {
          const dest = path.resolve(dir, name)
          if (!dest.startsWith(path.resolve(dir) + path.sep))
            throw Error('Invalid bundle path')
          if (path.dirname(dest) !== dir)
            await mkdir(path.dirname(dest), { recursive: true })
          await writeFile(dest, body)
        },
        { concurrency: 32 }
      )
    }
    if (
      !ssr &&
      (writer || restored) &&
      config.publicDir &&
      fs.existsSync(config.publicDir) &&
      config.vite?.build?.copyPublicDir !== false
    )
      await cp(config.publicDir, dir, {
        recursive: true,
        dereference: true,
        force: false
      })
    stop()
    return result
  }
  let clientResult = config.mpa ? null : await run(false)
  const serverResult = await run(true)

  if (config.mpa) {
    // in MPA mode, we need to copy over the non-js asset files from the
    // server build since there is no client-side build.
    await pMap(
      serverResult.output,
      async (chunk) => {
        if (!chunk.fileName.endsWith('.js')) {
          const tempPath = path.resolve(config.tempDir, chunk.fileName)
          const outPath = path.resolve(config.outDir, chunk.fileName)
          if (relativeBase && chunk.fileName.endsWith('.css')) {
            // the server build emits sentinel-based url()s; rewrite them
            // relative to the css file's own location
            const css = await readFile(tempPath, 'utf-8')
            const dir = path.posix.dirname(slash(chunk.fileName))
            const toRoot =
              dir === '.' ? './' : '../'.repeat(dir.split('/').length)
            await mkdir(path.dirname(outPath), { recursive: true })
            await writeFile(
              outPath,
              css.replaceAll(RELATIVE_BASE_SENTINEL, toRoot)
            )
          } else {
            await cp(tempPath, outPath)
          }
        }
      },
      { concurrency: config.buildConcurrency }
    )

    // also copy over public dir
    const { publicDir } = config
    if (publicDir && fs.existsSync(publicDir)) {
      // dereference symlinks like vite's own publicDir copy does, and so that
      // copying over an existing symlinked file does not fail with EEXIST
      await cp(publicDir, config.outDir, { recursive: true, dereference: true })
    }

    // build <script client> bundle
    if (Object.keys(clientJSMap).length) {
      clientResult = await buildMPAClient(clientJSMap, config)
    }
  }

  // sort pageToHashMap to ensure stable output
  const sortedPageToHashMap = Object.create(null) as Record<string, string>
  Object.keys(pageToHashMap)
    .sort()
    .forEach((key) => {
      sortedPageToHashMap[key] = pageToHashMap[key]
    })

  return {
    articles,
    clientResult,
    serverResult,
    pageToHashMap: sortedPageToHashMap
  }
}

function chunkName(
  themeEntryRE: RegExp,
  id: string,
  ctx: { getModuleInfo: Rolldown.GetModuleInfo }
): string | undefined {
  const getModuleInfo = ctx.getModuleInfo.bind(ctx)

  // avoid emitting multiple files for assets
  // see: https://github.com/rolldown/rolldown/issues/4246
  if (getModuleInfo(id)?.meta['vite:asset']) {
    return 'assets'
  }

  // move known framework code into a stable chunk so that
  // custom theme changes do not invalidate hash for all pages
  if (
    id.startsWith('\0vite') ||
    id.includes('plugin-vue:export-helper') ||
    (id.includes(`${clientDir}/app`) && id !== `${clientDir}/app/index.js`) ||
    (isEagerChunk(id, getModuleInfo) &&
      /@vue\/(runtime|shared|reactivity)/.test(id))
  ) {
    return 'framework'
  }

  if (
    (id.startsWith(`${clientDir}/theme-default`) ||
      !excludedModules.some((i) => id.includes(i))) &&
    staticImportedByEntry(id, getModuleInfo, cacheTheme, themeEntryRE)
  ) {
    return 'theme'
  }
}

/**
 * Check if a module is statically imported by at least one entry.
 */
function isEagerChunk(id: string, getModuleInfo: Rolldown.GetModuleInfo) {
  if (
    id.includes('node_modules') &&
    !CSS_LANGS_RE.test(id) &&
    staticImportedByEntry(id, getModuleInfo, cache)
  ) {
    return true
  }
}

function staticImportedByEntry(
  id: string,
  getModuleInfo: Rolldown.GetModuleInfo,
  cache: Map<string, boolean>,
  entryRE: RegExp | null = null,
  importStack: string[] = []
): boolean {
  if (cache.has(id)) {
    return !!cache.get(id)
  }
  if (importStack.includes(id)) {
    // circular deps!
    cache.set(id, false)
    return false
  }
  const mod = getModuleInfo(id)
  if (!mod) {
    cache.set(id, false)
    return false
  }

  if (entryRE ? entryRE.test(id) : mod.isEntry) {
    cache.set(id, true)
    return true
  }
  const someImporterIs = mod.importers.some((importer: string) =>
    staticImportedByEntry(
      importer,
      getModuleInfo,
      cache,
      entryRE,
      importStack.concat(id)
    )
  )
  cache.set(id, someImporterIs)
  return someImporterIs
}
