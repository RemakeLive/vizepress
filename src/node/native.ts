import { createRequire } from 'node:module'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { MarkdownOptions } from './markdown/markdown.js'
import type { MarkdownEnv } from './shared.js'
import { count, startSpan } from './profile.js'

export interface NativeAddon {
  buildIndexes(input: string): Record<string, Buffer>
  renderBatch(input: string): string
  echoBatch(input: string): string
}

export function nativeAddon(mode: 'markdown' | 'index'): NativeAddon | undefined {
  if (![mode, 'both'].includes(process.env.VIZEDOCS_NATIVE ?? '')) return
  const path = process.env.VIZEDOCS_ADDON
  if (path) {
    try {
      const addon: unknown = createRequire(import.meta.url)(resolve(path))
      if (
        addon &&
        typeof addon === 'object' &&
        'buildIndexes' in addon &&
        typeof addon.buildIndexes === 'function' &&
        'renderBatch' in addon &&
        typeof addon.renderBatch === 'function' &&
        'echoBatch' in addon &&
        typeof addon.echoBatch === 'function'
      )
        return addon as NativeAddon
    } catch {
      /* Optional, platform-specific binding. */
    }
  }
  count('addonUnavailable')
}
export function queryAssets() {
  const binding = nativeAddon('index')
  const path = process.env.VIZEDOCS_WASM
  if (!binding || !path || !existsSync(path)) return
  try {
    const wasm = readFileSync(path)
    if (WebAssembly.validate(new Uint8Array(wasm))) return { binding, wasm }
  } catch {
    /* Unreadable optional artifact. */
  }
  count('wasmUnavailable')
}

interface NativeDocument {
  html: string
  frontmatter: Record<string, unknown>
  offset: number
  headings: Array<{ level: number; title: string; id: string; text: string }>
  links: Array<[string, number]>
}
interface Request {
  source: string
  finish: (doc: NativeDocument | null) => void
}

// Each Vite transform sees a single document. Combine requests queued in
// the same event loop turn, without reading a second copy of any page.
function batcher(addon: NativeAddon) {
  let queue: Request[] = []
  function flush() {
    const requests = queue
    queue = []
    const stop = startSpan('markdownBoundary')
    try {
      const json = JSON.stringify(requests.map((r) => r.source))
      const parsed: unknown = JSON.parse(addon.renderBatch(json))
      if (!Array.isArray(parsed) || parsed.length !== requests.length)
        throw Error('Invalid render batch')
      requests.forEach((r, i) => r.finish(parsed[i] as NativeDocument | null))
      count('markdownBatchInputs', requests.length)
    } catch {
      count('markdownBatchErrors')
      for (const request of requests) request.finish(null)
    } finally {
      stop()
    }
  }
  return (source: string) =>
    new Promise<NativeDocument | null>((finish) => {
      queue.push({ source, finish })
      if (queue.length === 1) setImmediate(flush)
    })
}

// Only the built-in permalink and link rules are reproduced here. A page
// with a custom Markdown plugin always goes through the configured parser.
function compatible(options: MarkdownOptions) {
  return Object.keys(options).every((key) => {
    if (key === 'frontmatter') {
      const f = options.frontmatter
      return (
        !f ||
        (Object.keys(f).every((k) => k === 'grayMatterOptions') &&
          !Object.keys(f.grayMatterOptions ?? {}).length)
      )
    }
    return [
      'shikiSetup',
      'theme',
      'cache',
      'languages',
      'languageAlias',
      'lineNumbers',
      'codeCopyButton',
      'codeCopyButtonTitle',
    ].includes(key)
  })
}

export function nativeRenderer(options: MarkdownOptions) {
  const addon = nativeAddon('markdown')
  if (!addon) return
  const render = batcher(addon)
  const allowed = compatible(options)
  return async (source: string, env: MarkdownEnv) => {
    if (
      !allowed ||
      source.includes('<') ||
      /^(?:~~~|`{3}|:::|\|)|:[a-z0-9_+-]+:|\{\{|\$\$/im.test(source)
    )
      return
    const result = await render(source)
    if (!result) return
    // The accepted metadata subset is ASCII keys with JSON scalar values.
    // Convert the byte offset to a JS slice even for multibyte titles.
    const body = Buffer.from(source).subarray(result.offset).toString()
    let html = result.html.replace(
      /(^|>)([^<]+)/g,
      (_all: string, start: string, text: string) =>
        start + text.replaceAll('"', '&quot;'),
    )
    let valid = true
    const links: string[] = []
    const linkLines: number[] = []
    let seen = 0
    html = html.replace(/<a href="([^"]+)">/g, (original: string, href: string) => {
      const target = result.links[seen++]
      if (!target || target[0] !== href) {
        valid = false
        return original
      }
      if (href.startsWith('https://'))
        return '<a href="' + href + '" target="_blank" rel="noreferrer">'
      const url =
        (href.startsWith('./') ? '' : './') +
        href
          .replace(/(^|\/)index\.md(?=#|$)/, '$1')
          .replace(/\.md(?=#|$)/, env.cleanUrls ? '' : '.html')
      links.push(url.replace(/\.html$/, ''))
      linkLines.push(target[1])
      return '<a href="' + url + '">'
    })
    if (seen !== result.links.length) return
    let h = 0
    html = html.replace(
      /<h([1-6]) id="([\w-]+)">([^<]*)<\/h\1>/g,
      (tag: string, level: string, id: string, text: string) => {
        const heading = result.headings[h++]
        if (!heading || heading.id !== id || heading.title !== text) {
          valid = false
          return tag
        }
        return (
          '<h' +
          level +
          ' id="' +
          id +
          '" tabindex="-1">' +
          text +
          ' <a class="header-anchor" href="#' +
          id +
          '" aria-label="Permalink to “' +
          text +
          '”">&#8203;</a></h' +
          level +
          '>'
        )
      },
    )
    if (
      !valid ||
      !h ||
      h !== result.headings.length ||
      !html.includes('class="header-anchor"')
    )
      return
    Object.assign(env, {
      frontmatter: result.frontmatter,
      content: body,
      src: source,
      links,
      linkLines,
      title: result.headings[0].title,
    })
    return html
  }
}
