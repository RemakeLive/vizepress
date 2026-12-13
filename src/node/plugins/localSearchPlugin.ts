import type { SearchManifest } from '../../client/theme-default/support/manifest-search.ts'
import { checkpoint } from '../build/cache.ts'
import { encodeLocale } from '../../libraries/search-encoder.ts'
import { hash } from 'node:crypto'
import { writeFile } from 'node:fs/promises'
import path from 'node:path'

import { prefixRegex } from '@rolldown/pluginutils'
import { decodeHTML } from 'entities'
import MiniSearch from 'minisearch'
import { createDebug } from 'obug'
import c from 'picocolors'
import type { Plugin, ViteDevServer } from 'vite'

import { DEFAULT_THEME_PATH } from '../alias.js'
import { clearCache, type MarkdownCompileResult } from '../markdownToVue.js'
import { queryAssets } from '../native.js'
import { count, startSpan, measure } from '../profile.js'
import type { SiteConfig } from '../config.js'
import type { DefaultTheme } from '../defaultTheme.js'
import { createMarkdownRenderer, mergeMarkdownLocales } from '../markdown/markdown.js'
import {
  getLocaleForPath,
  slash,
  tokenizeSearchText,
  type MarkdownEnv,
} from '../shared.js'
import { readTextFile } from '../utils/fs.js'

const debug = createDebug('vizedocs:local-search')

const previewId = '@localSearchPreview'
const previewPath = '/' + previewId
const LOCAL_SEARCH_INDEX_ID = '@localSearchIndex'
const LOCAL_SEARCH_INDEX_REQUEST_PATH = '/' + LOCAL_SEARCH_INDEX_ID

const headingRegex = /<h(\d*).*?>(.*?<a.*? href="#.*?".*?>.*?<\/a>)<\/h\1>/gi
const headingContentRegex = /(.*)<a.*? href="#(.*?)".*?>.*?<\/a>/i

interface IndexObject {
  id: string
  text: string
  title: string
  titles: string[]
}

interface SearchSource {
  ssr: boolean
  pages?: Map<string, { raw: string; result: MarkdownCompileResult }>
  compile: (raw: string, path: string) => Promise<MarkdownCompileResult>
}
interface IndexedPage {
  locale: string
  records: IndexObject[]
  includes: string[]
}
export interface SearchOutput {
  assets: { name: string; body: string }[]
  manifest: SearchManifest
}

const external = new WeakMap<SiteConfig, SearchOutput>()

export function externalSearch(config: SiteConfig) {
  return external.get(config)
}

export async function buildSearchAssets(
  config: SiteConfig<DefaultTheme.Config>,
  source: SearchSource,
) {
  const output: SearchOutput = { assets: [], manifest: Object.create(null) }
  await createSearchPlugin(config, source, output)
  external.set(config, output)
  return output
}

export async function localSearchPlugin(
  siteConfig: SiteConfig<DefaultTheme.Config>,
  source?: SearchSource,
): Promise<Plugin> {
  if (!source?.ssr && externalSearch(siteConfig)) {
    return {
      name: 'vizedocs:manifest-search',
      config: () => ({ optimizeDeps: { include: ['minisearch'] } }),
      resolveId(id) {
        if (id === LOCAL_SEARCH_INDEX_ID)
          return slash(path.join(DEFAULT_THEME_PATH, 'support/manifest-search.js'))
      },
    }
  }
  return createSearchPlugin(siteConfig, source)
}

async function createSearchPlugin(
  siteConfig: SiteConfig<DefaultTheme.Config>,
  source?: SearchSource,
  output?: SearchOutput,
): Promise<Plugin> {
  const search = siteConfig.site.themeConfig?.search
  if (search?.provider !== 'local' || source?.ssr) {
    return {
      name: 'vitepress:local-search',
      resolveId: {
        filter: { id: prefixRegex(LOCAL_SEARCH_INDEX_ID) },
        handler: () => LOCAL_SEARCH_INDEX_REQUEST_PATH,
      },
      load: {
        filter: { id: prefixRegex(LOCAL_SEARCH_INDEX_REQUEST_PATH) },
        handler: () => 'export default {}',
      },
    }
  }
  const options = search.options ?? {}
  let md: Awaited<ReturnType<typeof createMarkdownRenderer>>
  let server: ViteDevServer | undefined
  let pending = Promise.resolve()
  let version = 0
  let compact = false
  let deferred = false
  let requested = false
  const pages = new Map<string, IndexedPage>()
  const indexes = new Map<string, MiniSearch<IndexObject>>()
  const replacements = new Map<string, string>()
  const artifacts = new Map<string, { wasm: string; index: string }>()
  let native: ReturnType<typeof queryAssets>
  const route = (page: string) => siteConfig.rewrites.map[page] ?? page
  const localeOf = (page: string) => getLocaleForPath(siteConfig.site, route(page))
  const locales = () => [...new Set(siteConfig.pages.map(localeOf))]
  const token = (locale: string) =>
    '__VIZEDOCS_INDEX_' + Buffer.from(locale).toString('hex') + '__'

  const details = options.detailedView !== false && !options.disableDetailedView
  const previewToken = (locale: string) => token(locale).replace('INDEX', 'PREVIEW')
  const manifests = new Map<string, Record<string, string>>()
  const normalizeText = (text: string) => decodeHTML(text).replace(/\s+/g, ' ').trim()
  function previews(locale: string) {
    const texts: Record<string, string> = Object.create(null)
    for (const entry of pages.values()) {
      if (entry.locale !== locale) continue
      for (const record of entry.records) {
        texts[record.id] = normalizeText(record.text)
      }
    }
    return JSON.stringify(texts)
  }

  function indexFor(locale: string) {
    let index = indexes.get(locale)
    if (!index) {
      index = new MiniSearch<IndexObject>({
        fields: ['title', 'titles', 'text'],
        storeFields: ['title', 'titles'],
        tokenize: tokenizeSearchText,
        ...options.miniSearch?.options,
      })
      indexes.set(locale, index)
    }
    return index
  }

  function remove(page: string) {
    const previous = pages.get(page)
    if (!previous) return
    const index = indexes.get(previous.locale)
    for (const record of previous.records)
      if (index?.has(record.id)) index.discard(record.id)
    pages.delete(page)
  }

  async function indexFile(page: string) {
    const file = slash(path.join(siteConfig.srcDir, page))
    const locale = localeOf(page)
    const env: MarkdownEnv = {
      path: file,
      relativePath: page,
      cleanUrls: !!siteConfig.cleanUrls,
      localeIndex: locale,
      includes: [],
    }
    remove(page)
    const entry: IndexedPage = { locale, records: [], includes: [] }
    pages.set(page, entry)
    const disk = deferred ? checkpoint(siteConfig) : undefined
    const transformed = source?.pages?.get(page)
    const key =
      disk && transformed
        ? hash('sha256', JSON.stringify([transformed.raw, transformed.result.vueSrc]))
        : ''
    const restored = key && disk?.get<IndexedPage>('records:' + page, key)
    if (restored) {
      pages.set(page, restored)
      count('diskSearchHits')
      count('sections', restored.records.length)
      return
    }
    let html: string | undefined
    try {
      const cached = source?.pages?.get(page)
      if (deferred && !cached) throw Error('Missing transformed page ' + page)
      const dynamic = siteConfig.dynamicRoutes.find((d) => d.path === page)
      const template = dynamic ? slash(path.join(siteConfig.srcDir, dynamic.route)) : file
      if (dynamic) entry.includes.push(template)
      const raw = cached?.raw ?? (await readTextFile(template))
      if (!options._render || options._rendered) {
        const input =
          !cached && dynamic
            ? '__VP_PARAMS_START' +
              JSON.stringify(dynamic.params) +
              '__VP_PARAMS_END__' +
              raw.replace(/<!--\s*@content\s*-->/, () => dynamic.content ?? '')
            : raw
        const result = cached?.result ?? (await source?.compile(input, file))
        if (result) {
          entry.includes.push(...result.includes)
          count('sharedSearchPages')
          html = options._rendered
            ? await options._rendered(result.searchHtml, result.pageData.frontmatter, raw)
            : result.searchHtml
          if (result.pageData.frontmatter.search === false) html = ''
        }
      }
      if (html === undefined) {
        if (options._render) {
          html = await measure('customRender', async () => options._render!(raw, env, md))
        } else {
          html = await measure('searchRender', () => md.renderAsync(raw, env))
          if (env.frontmatter?.search === false) html = ''
        }
      }
    } catch (error) {
      entry.includes.push(...((error as { includes?: string[] }).includes ?? []))
      if (deferred) throw error
      siteConfig.logger.warn(
        c.yellow('Failed to index ' + page + ' for search: ' + (error as Error).message),
      )
      return
    } finally {
      entry.includes.push(...(env.includes ?? []))
      if (server && entry.includes.length) server.watcher.add(entry.includes)
    }
    if (!html) {
      if (key) disk?.set('records:' + page, key, entry, entry.includes)
      return
    }
    const stop = startSpan('index')
    const sections =
      (await options.miniSearch?._splitIntoSections?.(file, html)) ??
      splitPageIntoSections(html)
    const fileId =
      '/' +
      route(page)
        .replace(/(^|\/)index\.md$/, '$1')
        .replace(/\.md$/, siteConfig.cleanUrls ? '' : '.html')
    const unique = new Map<string, IndexObject>()
    for await (const section of sections) {
      if (!section || !(section.text || section.titles)) break
      const { anchor, text, titles } = section
      const id = anchor ? fileId + '#' + anchor : fileId
      unique.set(id, {
        id,
        text,
        title: titles.at(-1) ?? '',
        titles: titles.slice(0, -1),
      })
    }
    entry.records = [...unique.values()]
    if (key) disk?.set('records:' + page, key, entry, entry.includes)
    count('sections', entry.records.length)
    if (!native && !disk) indexFor(locale).addAll(entry.records)
    stop()
  }

  async function scan() {
    for (const page of siteConfig.pages) await indexFile(page)
    source?.pages?.clear()
  }

  function manifest() {
    return JSON.stringify(
      [...pages.values()].flatMap(({ locale, records }) =>
        records.map(({ id, ...r }) => {
          const [route, anchor = ''] = id.split('#')
          return { locale, route, anchor, ...r }
        }),
      ),
    )
  }

  function updated() {
    if (!server) return
    version++
    const client = server.environments.client
    const mod = client.moduleGraph.getModuleById(LOCAL_SEARCH_INDEX_REQUEST_PATH)
    if (mod) return client.reloadModule(mod)
  }
  function serialize(locale: string) {
    const json = JSON.stringify(indexFor(locale))
    return JSON.stringify(compact ? encodeLocale(json) : json)
  }
  function prepareIndexes(emit: (name: string, source: string) => void) {
    for (const locale of locales()) {
      const cache = checkpoint(siteConfig)
      if (cache) {
        const docs = [...pages.values()]
          .filter((entry) => entry.locale === locale)
          .flatMap((entry) => entry.records)
        const id = 'index:' + locale
        const key = hash('sha256', JSON.stringify([compact, docs]))
        let value = cache.get<string>(id, key)
        if (value === undefined) {
          indexFor(locale).addAll(docs)
          value = serialize(locale)
          cache.set(id, key, value)
        } else count('localeHits')
        replacements.set(token(locale), value)
      } else replacements.set(token(locale), serialize(locale))
      if (details) manifests.set(previewToken(locale), Object.create(null))
    }
    if (!details) return
    const emitted = new Set<string>()
    for (const { locale, records } of pages.values()) {
      if (!records.length) continue
      const route = records[0].id.split('#')[0]
      const texts: Record<string, string> = Object.create(null)
      for (const { id, text } of records) {
        const value = normalizeText(text)
        if (value) texts[id.slice(route.length)] = value
      }
      if (!Object.keys(texts).length) continue
      const source = JSON.stringify(texts)
      const digest = hash('sha256', source).slice(0, 20)
      const name = path.posix.join(
        siteConfig.assetsDir,
        'search',
        digest.slice(0, 2),
        digest + '.json',
      )
      if (!emitted.has(name)) {
        emit(name, source)
        emitted.add(name)
      }
      manifests.get(previewToken(locale))![route] = name
    }
  }
  async function renderer(publicDir: string) {
    return createMarkdownRenderer(
      siteConfig.srcDir,
      mergeMarkdownLocales(siteConfig.markdown, siteConfig.site.locales),
      siteConfig.site.base,
      siteConfig.logger,
      publicDir,
    )
  }
  if (output) {
    deferred = true
    compact = process.env.VIZEDOCS_SEARCH === 'gzip'
    md = await renderer(siteConfig.publicDir)
    await measure('search', scan)
    prepareIndexes((name, body) => output.assets.push({ name, body }))
    const folder = path.posix.join(siteConfig.assetsDir, 'chunks')
    const emit = (id: string, body: string) => {
      const digest = hash('sha256', body).slice(0, 20)
      const name = path.posix.join(folder, id + '.' + digest + '.js')
      output.assets.push({ name, body })
      return siteConfig.site.base + name
    }
    for (const locale of locales()) {
      const payload = replacements.get(token(locale))
      if (!payload) throw Error('Missing locale index for ' + locale)
      const suffix = encodeURIComponent(locale).replaceAll('.', '_')
      const index = emit(
        LOCAL_SEARCH_INDEX_ID + suffix,
        'const data=' + payload + ';export default data',
      )
      const files = manifests.get(previewToken(locale))
      if (!files) {
        output.manifest[locale] = { index }
        continue
      }
      const relative = Object.fromEntries(
        Object.entries(files).map(([route, name]) => [
          route,
          path.posix.relative(folder, name),
        ]),
      )
      const preview = emit(
        previewId + suffix,
        'export const base=import.meta.url;export default ' + JSON.stringify(relative),
      )
      output.manifest[locale] = { index, preview }
    }
    count('independentIndexes', locales().length)
    return { name: 'vizedocs:search-assets' }
  }
  return {
    name: 'vitepress:local-search',
    async configResolved(config) {
      deferred = !!source?.pages && config.command === 'build'
      if (deferred) native = queryAssets()
      compact = deferred && !native && process.env.VIZEDOCS_SEARCH === 'gzip'
      md = await renderer(config.publicDir)
    },
    config() {
      return {
        optimizeDeps: {
          include: ['minisearch'],
        },
      }
    },
    configureServer(vite) {
      server = vite
      pending = scan().then(updated)
    },
    resolveId: {
      filter: { id: [prefixRegex(LOCAL_SEARCH_INDEX_ID), prefixRegex(previewId)] },
      handler(id) {
        return '/' + id
      },
    },
    load: {
      filter: {
        id: [prefixRegex(LOCAL_SEARCH_INDEX_REQUEST_PATH), prefixRegex(previewPath)],
      },
      async handler(id) {
        if (!requested && !server && !deferred) pending = scan()
        requested = true
        await pending
        if (id === LOCAL_SEARCH_INDEX_REQUEST_PATH) {
          const previews: string[] = []
          const records = locales().map((locale) => {
            const key = JSON.stringify(locale)
            const suffix = locale + (server ? '?v=' + version : '')
            if (details && !native) {
              const file = JSON.stringify(previewId + suffix)
              previews.push(`loaders[${key}].preview = () => import(${file})`)
            }
            const specifier = JSON.stringify(LOCAL_SEARCH_INDEX_ID + suffix)
              .slice(1, -1)
              .replaceAll("'", "\\'")
            if (compact)
              return `${key}: () => import('${specifier}').then(async m=>({default:await m.default}))`
            return `${key}: () => import('${specifier}')`
          })
          return [
            'const loaders = {' + records.join(',') + '}',
            ...previews,
            'export default loaders',
          ].join(';\n')
        }
        if (id.startsWith(previewPath)) {
          const locale = id.slice(previewPath.length).split('?')[0]
          if (!deferred) return 'export default ' + previews(locale)
          return (
            'export const base = import.meta.url; export default ' +
            JSON.stringify(previewToken(locale))
          )
        }
        const locale = id.slice(LOCAL_SEARCH_INDEX_REQUEST_PATH.length).split('?')[0]
        if (compact) {
          const decoder = slash(
            path.resolve(DEFAULT_THEME_PATH, '../../libraries/docs-search.js'),
          )
          return (
            'import {decodeLocale} from ' +
            JSON.stringify(decoder) +
            ';export default decodeLocale(' +
            JSON.stringify(token(locale)) +
            ')'
          )
        }
        if (native) {
          const loader = slash(path.join(DEFAULT_THEME_PATH, 'support/native-search.js'))
          return (
            'import { connect } from ' +
            JSON.stringify(loader) +
            ';export default () => connect(' +
            JSON.stringify(token(locale)) +
            ', import.meta.url)'
          )
        }
        return (
          'export default ' +
          (deferred ? JSON.stringify(token(locale)) : serialize(locale))
        )
      },
    },
    // Virtual modules can load before pages. Defer expansion until the
    // entire transform graph is complete, but before chunk hashes are set.
    async renderStart() {
      if (!deferred || !requested) return
      await measure('search', scan)
      const data = native || process.env.VIZEDOCS_RECORDS ? manifest() : ''
      if (process.env.VIZEDOCS_RECORDS)
        await writeFile(process.env.VIZEDOCS_RECORDS, data)
      if (native) {
        const stop = startSpan('nativeIndex')
        const buffers = native.binding.buildIndexes(data)
        stop()
        const emit = (source: Buffer, ext: string) => {
          const fileName = path.posix.join(
            siteConfig.assetsDir,
            'search-' + hash('sha256', source).slice(0, 16) + ext,
          )
          this.emitFile({ type: 'asset', fileName, source })
          return fileName
        }
        const wasm = emit(native.wasm, '.wasm')
        for (const locale of locales()) {
          if (buffers[locale])
            artifacts.set(token(locale), { wasm, index: emit(buffers[locale], '.vdi') })
          else replacements.set(token(locale), 'null')
        }
        return
      }
      prepareIndexes((name, source) => {
        this.emitFile({ type: 'asset', fileName: name, source })
      })
    },
    renderChunk(code, chunk) {
      if (
        !deferred ||
        !code.includes('__VIZEDOCS_') ||
        !chunk.moduleIds.some(
          (id) =>
            id.startsWith(LOCAL_SEARCH_INDEX_REQUEST_PATH) || id.startsWith(previewPath),
        )
      )
        return null
      for (const [key, files] of manifests) {
        if (!code.includes(key)) continue
        const paths = Object.entries(files).map(([route, name]) => [
          route,
          path.posix.relative(path.posix.dirname(chunk.fileName), name),
        ])
        replacements.set(key, JSON.stringify(Object.fromEntries(paths)))
      }
      for (const [key, assets] of artifacts) {
        const relative = (name: string) =>
          path.posix.relative(path.posix.dirname(chunk.fileName), name)
        replacements.set(
          key,
          JSON.stringify({ index: relative(assets.index), wasm: relative(assets.wasm) }),
        )
      }
      return code.replace(
        /(["'`])(__VIZEDOCS_(?:INDEX|PREVIEW)_[0-9a-f]+__)\1/g,
        (match: string, _quote: string, key: string) => replacements.get(key) ?? match,
      )
    },
    async hotUpdate({ file }) {
      if (this.environment.name !== 'client') return
      const changed = slash(file)
      pending = pending.then(async () => {
        const live = new Set(siteConfig.pages)
        let dirty = false
        for (const page of pages.keys())
          if (!live.has(page)) {
            remove(page)
            dirty = true
          }
        for (const page of live) {
          const previous = pages.get(page)
          if (
            previous &&
            slash(path.join(siteConfig.srcDir, page)) !== changed &&
            !previous.includes.includes(changed) &&
            previous.locale === localeOf(page)
          )
            continue
          clearCache(route(page))
          await indexFile(page)
          dirty = true
        }
        if (dirty) {
          debug('Updated search', changed)
          await updated()
        }
      })
      await pending
    },
  }
}
/**
 * Splits HTML into sections based on headings
 */
function* splitPageIntoSections(html: string) {
  const result = html.split(headingRegex)
  result.shift()
  let parentTitles: string[] = []
  for (let i = 0; i < result.length; i += 3) {
    const level = parseInt(result[i]) - 1
    const heading = result[i + 1]
    const headingResult = headingContentRegex.exec(heading)
    const title = clearHtmlTags(headingResult?.[1] ?? '').trim()
    const anchor = headingResult?.[2] ?? ''
    const content = result[i + 2]
    if (!title || !content) continue
    let titles = parentTitles.slice(0, level)
    titles[level] = title
    titles = titles.filter(Boolean)
    yield { anchor, titles, text: getSearchableText(content) }
    if (level === 0) {
      parentTitles = [title]
    } else {
      parentTitles[level] = title
    }
  }
}

function getSearchableText(content: string) {
  content = clearHtmlTags(content)
  return content
}

function clearHtmlTags(str: string) {
  return str.replace(/<[^>]*>/g, '')
}
