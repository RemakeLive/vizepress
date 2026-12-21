import { hash } from 'node:crypto'
import { existsSync, readdirSync, realpathSync } from 'node:fs'
import { createRequire } from 'node:module'
import { basename, isAbsolute, join, sep } from 'node:path'
import type { Rolldown } from 'vite'
import { BuildCache } from '../../libraries/docs-cache.ts'
import { sourcePath } from '../utils/sourcePath.ts'
import type { SiteConfig } from '../config.ts'
import { count } from '../profile.ts'

const distribution = join(import.meta.dirname, '../..')
const active = new WeakMap<SiteConfig, BuildCache>()
export function checkpoint(config: SiteConfig) {
  return active.get(config)
}

export async function openCache(config: SiteConfig) {
  const salt = process.env.VIZEDOCS_INCREMENTAL || process.env.VIZEDOCS_CACHE
  if (
    !salt ||
    config.markdown?.cache === false ||
    config.mpa ||
    config.transformPageData ||
    config.dynamicRoutes.length
  )
    return
  try {
    const publicHtml =
      config.publicDir && existsSync(config.publicDir)
        ? readdirSync(config.publicDir, { recursive: true, encoding: 'utf8' })
            .filter((p) => p.endsWith('.html'))
            .sort()
        : []
    const key = JSON.stringify(
      [
        'v7',
        config.root,
        realpathSync(config.root),
        process.env.VIZEDOCS_MANIFEST,
        config.metaChunk,
        config.vue,
        config.assetsBase,
        config.assetsDir,
        config.assetsShards,
        config.themeDir,
        process.env.VIZEDOCS_STATIC,
        process.env.VIZEDOCS_CONTENT,
        process.env.VIZEDOCS_SEARCH,
        process.version,
        salt,
        config.srcDir,
        config.pages,
        config.rewrites,
        publicHtml,
        config.site,
        config.markdown,
        config.cleanUrls,
        config.lastUpdated,
        config.ignoreDeadLinks,
        process.env.VIZEDOCS_NATIVE,
        process.env.TZ,
        Intl.DateTimeFormat().resolvedOptions().timeZone,
      ],
      (_, value: unknown) =>
        typeof value === 'function' || value instanceof RegExp ? String(value) : value,
    )
    const globals = [
      ...new Set([
        ...config.configDeps,
        ...(config.configPath ? [config.configPath] : []),
      ]),
    ].sort()
    const bundleRoots = new Set([distribution, join(distribution, '../node_modules')])
    // Only add the installation that actually supplies our required Vue peer.
    // Never derive package roots from paths in the checkpoint.
    const runtime = createRequire(import.meta.url)
    const vueManifest = runtime.resolve('vue/package.json')
    for (const root of runtime.resolve.paths('vue') ?? []) {
      if (basename(root) === 'node_modules' && join(root, 'vue/package.json') === vueManifest)
        bundleRoots.add(root)
    }
    const cache = await BuildCache.open(
      join(config.cacheDir, 'vizedocs-v1.bin'),
      hash('sha256', key),
      globals,
      (file, owners) => {
        if (!isAbsolute(file)) return
        try {
          return sourcePath(config.root, file, { watchMissingLinks: true }).canonical
        } catch {
          // Only the bundle can depend on the installed runtime and its packages.
          for (const id of owners) if (id !== 'shell:client' && id !== 'shell:server') return
          for (const root of bundleRoots) {
            if (!file.startsWith(root + sep)) continue
            try {
              return sourcePath(root, file, { watchMissingLinks: true }).canonical
            } catch {
              return
            }
          }
        }
      },
    )
    active.set(config, cache)
    return cache
  } catch {
    count('cacheUnavailable')
  }
}

// Hash actual emitted server code, including the theme and shared imports.
// Cross-page imports force a conservative whole-server fingerprint.
export function serverKeys(output: Rolldown.RolldownOutput) {
  const shared: string[] = []
  const pages = new Map<string, string>()
  let cross = false
  for (const file of output.output) {
    if (file.type !== 'chunk') {
      if (file.fileName.endsWith('.md.js'))
        pages.set(file.fileName, hash('sha256', file.source))
      continue
    }
    const digest = hash('sha256', file.code)
    if (file.fileName.endsWith('.md.js')) pages.set(file.fileName, digest)
    else shared.push(file.fileName + ':' + digest)
    if ([...file.imports, ...file.dynamicImports].some((id) => id.endsWith('.md.js')))
      cross = true
  }
  if (cross) for (const [page, digest] of pages) shared.push(page + ':' + digest)
  const common = hash('sha256', JSON.stringify(shared.sort()))
  return (name: string) => (pages.has(name) ? common + pages.get(name) : undefined)
}
