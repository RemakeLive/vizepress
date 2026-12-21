import { outputPath } from '../../libraries/outputPath.ts'
import { externalSearch } from '../plugins/localSearchPlugin.js'
import { prepareAssets, finishAssets } from '../../libraries/docs-assets.ts'
import { startOutput, finishOutput, output } from './output.ts'
import { checkpoint, openCache, serverKeys } from './cache.ts'
import { renderPool } from '../../libraries/docs-ssr.ts'
import { sanitizeFileName, type SSGContext } from '../shared.js'
import { count, startSpan, measure, flushProfile } from '../profile.js'
import { exportMarkdown } from './exports.js'
import { disposeSiteRenderers } from '../markdown/markdown.js'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import {
  chmod,
  lstat,
  mkdir,
  mkdtemp,
  readFile,
  rename,
  rm,
  symlink,
  unlink,
  writeFile
} from 'node:fs/promises'
import { createRequire } from 'node:module'
import path from 'node:path'

import pMap from 'p-map'
import { packageDirectory } from 'package-directory'
import c from 'picocolors'
import type { BuildOptions, Rolldown } from 'vite'

import {
  normalizeAssetsBase,
  normalizeSiteBase,
  resolveConfig,
  type SiteConfig
} from '../config.js'
import {
  VP_ICONS_HASH_PLACEHOLDER,
  generateIconsCSS,
  vpIconsFileName
} from '../icons.js'
import { clearCache } from '../markdownToVue.js'
import type { PageMeta } from '../plugin.js'
import {
  EXTERNAL_URL_RE,
  RELATIVE_BASE_SENTINEL,
  isRelativeBase,
  slash,
  type Awaitable,
  type HeadConfig
} from '../shared.js'
import {
  deserializeFunctions,
  serializeFunctions
} from '../utils/fnSerialize.js'
import { logVersion } from '../utils/logVersion.js'
import { nativeImport } from '../utils/nativeImport.js'
import { task } from '../utils/task.js'
import { bundle } from './bundle.js'
import { generateSitemap } from './generateSitemap.js'
import { renderPage } from './render.js'

export async function build(
  root?: string,
  buildOptions: BuildOptions & {
    base?: string
    assetsBase?: string
    mpa?: string
    onAfterConfigResolve?: (siteConfig: SiteConfig) => Awaitable<void>
  } = {}
): Promise<void> {
  const start = performance.now()
  const setup = startSpan('setup')

  process.env.NODE_ENV = 'production'
  const siteConfig = await resolveConfig(root, 'build', 'production')

  if (buildOptions.onAfterConfigResolve) {
    await buildOptions.onAfterConfigResolve(siteConfig)
  } else {
    logVersion(siteConfig.logger)
  }
  delete buildOptions.onAfterConfigResolve

  if (buildOptions.base) {
    if (typeof buildOptions.base !== 'string') {
      throw new Error('--base requires a value (e.g. --base /docs/)')
    }
    siteConfig.site.base = normalizeSiteBase(buildOptions.base)
    delete buildOptions.base
  }

  if (buildOptions.assetsBase) {
    if (typeof buildOptions.assetsBase !== 'string') {
      throw new Error(
        '--assetsBase requires a value (e.g. --assetsBase https://cdn.example.com/)'
      )
    }
    siteConfig.assetsBase = normalizeAssetsBase(buildOptions.assetsBase)
    delete buildOptions.assetsBase
  }

  if (buildOptions.mpa) {
    siteConfig.mpa = true
    delete buildOptions.mpa
  }

  if (buildOptions.outDir) {
    siteConfig.outDir = path.resolve(process.cwd(), buildOptions.outDir)
    delete buildOptions.outDir
  }

  const destination = siteConfig.outDir
  const relative = path.relative(destination, siteConfig.srcDir)
  if (
    !relative ||
    (!relative.startsWith('..' + path.sep) &&
      relative !== '..' &&
      !path.isAbsolute(relative))
  )
    throw Error('The output directory cannot contain the documentation source.')
  await mkdir(path.dirname(destination), { recursive: true })
  const staging = await mkdtemp(destination + '.build-')
  siteConfig.outDir = staging
  try {
    const media = siteConfig.userConfig.assetPipeline
    const assets = media
      ? await prepareAssets(
          siteConfig.root,
          siteConfig.publicDir,
          siteConfig.site.base,
          siteConfig.assetsDir,
          media
        )
      : undefined
    if (assets) {
      const image = siteConfig.markdown?.image
      if (media?.images && image !== false)
        siteConfig.markdown = {
          ...siteConfig.markdown,
          image: {
            ...(typeof image === 'object' ? image : {}),
            responsive: assets.responsive
          }
        }
      for (const css of assets.styles)
        siteConfig.site.head.push(['style', {}, css])
    }
    const disk = await openCache(siteConfig)
    await startOutput(siteConfig, destination)
    setup()
    await generate(siteConfig, buildOptions)
    if (assets && media) {
      await assets.emit(staging)
      await finishAssets(staging, media)
    }
    // mkdtemp creates a private directory. Restore normal directory permissions
    // so a separate static file server can traverse the finished site.
    await chmod(staging, 0o777 & ~process.umask())
    // Keep the last successful site intact until every hook has completed.
    const backup = staging + '.previous'
    const hadSite = fs.existsSync(destination)
    if (hadSite) await rename(destination, backup)
    try {
      await rename(staging, destination)
    } catch (error) {
      if (hadSite) await rename(backup, destination)
      throw error
    }
    await finishOutput(siteConfig)
    if (disk && !(await disk.save())) count('cacheSaveFailed')
    if (hadSite) await rm(backup, { recursive: true, force: true })
  } finally {
    siteConfig.outDir = destination
    clearCache()
    disposeSiteRenderers(siteConfig)
    await rm(staging, { recursive: true, force: true })
  }
  flushProfile()
  siteConfig.logger.info(
    `build complete in ${((performance.now() - start) / 1000).toFixed(2)}s.`
  )
}

async function generate(siteConfig: SiteConfig, buildOptions: BuildOptions) {
  const unlinkVue = await linkVue()
  const pageMetaMap = Object.create(null) as Record<string, PageMeta>

  try {
    const out = await task(
      'building client + server bundles',
      bundle.bind(null, siteConfig, buildOptions, pageMetaMap)
    )

    if (process.env.BUNDLE_ONLY) {
      return
    }

    await measure('ssrAndOutput', () =>
      task('rendering pages', render.bind(null, siteConfig, out))
    )
  } finally {
    await unlinkVue()
    if (!process.env.DEBUG) {
      await rm(siteConfig.tempDir, {
        recursive: true,
        force: true,
        maxRetries: 10
      })
    }
  }

  const finish = startSpan('postBuild')
  if (siteConfig.sitemap?.hostname) {
    await task(
      'generating sitemap',
      generateSitemap.bind(null, siteConfig, pageMetaMap)
    )
  }

  if (siteConfig.userConfig.markdownExports)
    await exportMarkdown(siteConfig, pageMetaMap)
  await siteConfig.buildEnd?.(siteConfig)
  finish()
}

// link the renderer's Vue package unless the user installed their own
async function linkVue(): Promise<() => Promise<void>> {
  const root = await packageDirectory()
  if (root) {
    const dest = path.resolve(root, 'node_modules/vue')
    const link = await lstat(dest).catch(() => null)
    // a dangling link resolves to nothing — treat it as absent and replace it
    const dangling = !!link?.isSymbolicLink() && !fs.existsSync(dest)
    if (!link || dangling) {
      const src = path.dirname(createRequire(import.meta.url).resolve('vue'))
      if (dangling) await unlink(dest)
      await mkdir(path.dirname(dest), { recursive: true })
      await symlink(src, dest, 'junction')
      return () => unlink(dest)
    }
  }
  return async () => {}
}

async function render(
  siteConfig: SiteConfig,
  {
    articles,
    clientResult,
    serverResult,
    pageToHashMap
  }: Awaited<ReturnType<typeof bundle>>
): Promise<void> {
  const entryPath = path.join(siteConfig.tempDir, 'app.js')
  const { render } = await nativeImport<{
    render: (path: string) => Promise<SSGContext>
  }>(entryPath)

  const clientOutput: (Rolldown.OutputChunk | Rolldown.OutputAsset)[] =
    clientResult?.output || []

  // Look up each page and its hydration asset once by emitted path.
  // MPA scripts have only a source ID, with no client-side page hash.
  const clientFiles = new Map<
    string,
    Rolldown.OutputChunk | Rolldown.OutputAsset
  >()
  for (const file of clientOutput) {
    if (siteConfig.mpa) {
      if (file.type === 'chunk' && file.facadeModuleId)
        clientFiles.set(file.facadeModuleId, file)
    } else {
      clientFiles.set(file.fileName, file)
    }
  }

  const resultOutput: (Rolldown.OutputChunk | Rolldown.OutputAsset)[] =
    (siteConfig.mpa ? serverResult : clientResult)?.output || []

  const appChunk = clientOutput.find(
    (chunk): chunk is Rolldown.OutputChunk =>
      chunk.type === 'chunk' &&
      chunk.isEntry &&
      !!chunk.facadeModuleId?.endsWith('.js')
  )

  const isDefaultTheme = resultOutput.some(
    (chunk): chunk is Rolldown.OutputChunk =>
      chunk.type === 'chunk' &&
      chunk.moduleIds.some((id) => id.includes('client/theme-default'))
  )

  const cssChunk = resultOutput.find(
    (chunk): chunk is Rolldown.OutputAsset =>
      chunk.type === 'asset' && chunk.fileName.endsWith('.css')
  )

  const assetsUrlBase =
    siteConfig.assetsBase ??
    (isRelativeBase(siteConfig.site.base)
      ? RELATIVE_BASE_SENTINEL
      : siteConfig.site.base)

  // prettier-ignore
  const assets = resultOutput.filter(
    (chunk): chunk is Rolldown.OutputAsset =>
      chunk.type === 'asset' && !chunk.fileName.endsWith('.css')
  ).map((asset) => assetsUrlBase + asset.fileName)

  // ----

  const additionalHeadTags: HeadConfig[] = []
  const metadataScript = await generateMetadataScript(pageToHashMap, siteConfig)

  if (isDefaultTheme) {
    const fontURL = assets.find((file) =>
      /inter-roman-latin\.[\w-]+\.woff2/.test(file)
    )
    if (fontURL) {
      additionalHeadTags.push([
        'link',
        {
          rel: 'preload',
          href: fontURL,
          as: 'font',
          type: 'font/woff2',
          crossorigin: ''
        }
      ])
    }
  }

  // pre-seeded with icons SSR collection cannot see (client-only renders)
  const include = siteConfig.icons?.include
  const usedIcons = new Set<string>(Array.isArray(include) ? include : [])

  const disk = checkpoint(siteConfig)
  const keyFor =
    disk && !siteConfig.postRender ? serverKeys(serverResult) : undefined
  const pool = renderPool(
    entryPath,
    siteConfig.postRender ? 0 : Number(process.env.VIZEDOCS_WORKERS),
    render
  )
  const cachedRender = async (route: string) => {
    const key = keyFor?.(
      sanitizeFileName(route.slice(1).replaceAll('/', '_') + '.md') + '.js'
    )
    const id = 'ssr:' + route
    const cached = key && disk?.get<SSGContext>(id, key)
    if (cached) {
      count('ssrCacheHits')
      return cached
    }
    const article = articles.get(route.slice(1) + '.md')
    if (article)
      await writeFile(
        path.join(siteConfig.tempDir, article.name + '.js'),
        article.modules.full
      )
    const ctx =
      route === '/404' ? await render(route) : await pool.render(route)
    if (key)
      disk?.set(id, key, {
        content: ctx.content,
        vpIcons: ctx.vpIcons,
        teleports: ctx.teleports
      })
    return ctx
  }
  try {
    await pMap(
      [...new Set(['404.md', ...siteConfig.pages])],
      async (page) => {
        await renderPage(
          cachedRender,
          siteConfig,
          siteConfig.rewrites.map[page] || page,
          clientFiles,
          appChunk,
          cssChunk,
          assets,
          pageToHashMap,
          metadataScript,
          additionalHeadTags,
          usedIcons,
          articles.get(siteConfig.rewrites.map[page] || page)?.result.pageData
        )
      },
      { concurrency: siteConfig.buildConcurrency }
    )
  } finally {
    if (pool.degraded) count('workerFallback')
    await pool.close()
  }
  await emitIconsCSS(siteConfig, usedIcons)

  // emit page hash map for the case where a user session is open
  // when the site got redeployed (which invalidates current hash map)
  await writeFile(
    outputPath(siteConfig.outDir, 'hashmap.json'),
    JSON.stringify(pageToHashMap)
  )
}

async function emitIconsCSS(
  config: SiteConfig,
  usedIcons: Set<string>
): Promise<void> {
  const { css, warnings } = await generateIconsCSS(
    config.root,
    usedIcons,
    process.env.DEBUG ? 'expanded' : 'compressed'
  )
  for (const warning of warnings) {
    config.logger.warn(c.yellow(`(icons) ${warning}`))
  }

  const placeholder = vpIconsFileName(VP_ICONS_HASH_PLACEHOLDER)

  let hashedName = ''
  if (css) {
    hashedName = vpIconsFileName(
      createHash('sha256').update(css).digest('hex').slice(0, 8)
    )
    const target = outputPath(config.outDir, path.join(config.assetsDir, hashedName))
    await mkdir(path.dirname(target), { recursive: true })
    await writeFile(target, css)
  }

  const linkRE = new RegExp(
    `[ \\t]*<link\\b[^>]*${VP_ICONS_HASH_PLACEHOLDER}[^>]*>\\n?`
  )
  const writer = output(config)
  if (writer) {
    await writer.emit(
      [...writer.pending].map(([name, html]) => ({
        name,
        body: html.replace(linkRE, (tag) =>
          hashedName ? tag.replaceAll(placeholder, hashedName) : ''
        )
      }))
    )
    writer.pending.clear()
    return
  }
  await pMap(
    [...new Set(['404.md', ...config.pages])],
    async (page) => {
      const file = outputPath(
        config.outDir,
        (config.rewrites.map[page] || page).replace(/\.md$/, '.html')
      )
      const html = await readFile(file, 'utf-8').catch(() => null)
      if (html === null || !html.includes(placeholder)) return
      // scoped to the tag so prose mentioning the placeholder stays intact
      await writeFile(
        file,
        html.replace(linkRE, (tag) =>
          hashedName ? tag.replaceAll(placeholder, hashedName) : ''
        )
      )
    },
    { concurrency: config.buildConcurrency }
  )
}

async function generateMetadataScript(
  pageToHashMap: Record<string, string>,
  config: SiteConfig
): Promise<{ html: string; inHead: boolean }> {
  if (config.mpa) {
    return { html: '', inHead: false }
  }

  // We embed the hash map and site config strings into each page directly
  // so that it doesn't alter the main chunk's hash on every build.
  // It's also embedded as a string and JSON.parsed from the client because
  // it's faster than embedding as JS object literal.
  const hashMapString = JSON.stringify(JSON.stringify(pageToHashMap))
  const fns: string[] = []
  const siteDataString = JSON.stringify(
    JSON.stringify(serializeFunctions({ ...config.site, head: [] }, fns))
  )

  const independent = externalSearch(config)
  const manifest = independent
    ? 'window.__VD_SEARCH__=JSON.parse(' +
      JSON.stringify(JSON.stringify(independent.manifest)) +
      ');'
    : ''
  const metadataContent =
    manifest +
    `window.__VP_HASH_MAP__=JSON.parse(${hashMapString});${
      fns.length
        ? `${deserializeFunctions};window.__VP_SITE_DATA__=deserializeFunctions(JSON.parse(${siteDataString}),[${fns.join(',')}]);`
        : `window.__VP_SITE_DATA__=JSON.parse(${siteDataString});`
    }`

  if (config.metaChunk === false) {
    // HTML parses the script boundary before the browser decodes the
    // embedded JSON. Escape a literal closing tag even in a trusted title.
    const safe = metadataContent.replace(
      /<\/script/gi,
      (tag) => '<\\/' + tag.slice(2)
    )
    return { html: `<script>${safe}</script>`, inHead: false }
  }

  const metadataFile = path.join(
    config.assetsDir,
    'chunks',
    independent
      ? 'metadata.js'
      : `metadata.${createHash('sha256')
          .update(metadataContent)
          .digest('hex')
          .slice(0, 8)}.js`
  )

  const resolvedMetadataFile = outputPath(config.outDir, metadataFile)
  const urlBase =
    config.assetsBase ??
    (isRelativeBase(config.site.base)
      ? RELATIVE_BASE_SENTINEL
      : config.site.base)
  const metadataFileURL = urlBase + slash(metadataFile)
  const crossorigin =
    config.assetsBase && EXTERNAL_URL_RE.test(config.assetsBase)
      ? ' crossorigin'
      : ''

  await mkdir(path.dirname(resolvedMetadataFile), { recursive: true })
  await writeFile(resolvedMetadataFile, metadataContent)

  return {
    html: `<script type="module" src="${metadataFileURL}"${crossorigin}></script>`,
    inHead: true
  }
}
