import { readdir, readFile, stat } from 'node:fs/promises'
import { resolve, sep } from 'node:path'
import { parse } from 'yaml'
import { createMarkdownRenderer } from './anchors.ts'

interface Article {
  file: string
  href: string
  lang: string
  title: string
  search: boolean
  headings: { id: string; title: string }[]
}

export const route = (file: string) =>
  file.replace(/(^|\/)index\.md$/, '$1').replace(/\.md$/, '.html')

export async function readSite(root: string, base: string) {
  if (!/^\/(?:[a-zA-Z0-9_-]+\/)*$/.test(base))
    throw Error('Expected a base such as /guide/')
  const docs = resolve(root, 'docs')
  const files = (await readdir(docs, { recursive: true, withFileTypes: true }))
    .filter((f) => f.isFile() && f.name.endsWith('.md'))
    .map((f) =>
      resolve(f.parentPath, f.name)
        .slice(docs.length + 1)
        .split(sep)
        .join('/'),
    )
    .filter((file) => !file.split('/').some((part) => /^[._]/.test(part)))
    .sort()
  if (!files.includes('index.md')) throw Error('Missing docs/index.md')
  const md = createMarkdownRenderer()
  const pages: Article[] = []
  const targets: { file: string; path: string; hash: string }[] = []
  for (const file of files) {
    const source = await readFile(resolve(docs, file), 'utf8')
    const header = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(source)
    const meta: unknown = header?.[1] ? (parse(header[1]) ?? {}) : {}
    if (!meta || typeof meta !== 'object' || Array.isArray(meta))
      throw Error('Invalid metadata in ' + file)
    for (const key of ['title', 'lang'] as const) {
      if (key in meta && typeof Reflect.get(meta, key) !== 'string')
        throw Error(file + ': expected text for ' + key)
    }
    if ('search' in meta && typeof meta.search !== 'boolean')
      throw Error(file + ': expected boolean for search')
    const body = source.slice(header?.[0].length ?? 0)
    const tokens = md.parse(body, {})
    const headings: Article['headings'] = []
    for (const [i, token] of tokens.entries()) {
      if (token.type === 'heading_open')
        headings.push({
          id: String(token.attrGet('id')),
          title: tokens[i + 1]?.content ?? '',
        })
      for (const child of token.children ?? []) {
        const attr = child.type === 'image' ? 'src' : 'href'
        const href = child.attrGet(attr)
        if (typeof href !== 'string' || !href || /^(?:[a-z][\w+.-]*:|\/\/)/i.test(href))
          continue
        const url = new URL(href, 'https://local.invalid/' + route(file))
        try {
          const path = route(decodeURIComponent(url.pathname.slice(1)))
          targets.push({ file, path, hash: decodeURIComponent(url.hash.slice(1)) })
        } catch (cause) {
          if (!(cause instanceof URIError)) throw cause
          throw Error(file + ': broken link to ' + href, { cause })
        }
      }
    }
    const title = String(
      ('title' in meta ? meta.title : undefined) ?? headings[0]?.title ?? file,
    )
    const lang = String(('lang' in meta ? meta.lang : undefined) ?? 'en')
    pages.push({
      file,
      title,
      lang,
      headings,
      href: base + route(file),
      search: !('search' in meta && meta.search === false),
    })
  }
  const routes = new Map(
    pages.flatMap((page) =>
      [route(page.file), page.file.replace(/\.md$/, '.html')].map((path) => [path, page]),
    ),
  )
  for (const { file, path, hash } of targets) {
    const page = routes.get(path)
    if (page && (!hash || page.headings.some((h) => h.id === hash))) continue
    const asset = resolve(root, 'public', path)
    if (
      !page &&
      asset.startsWith(resolve(root, 'public') + sep) &&
      (await stat(asset).catch(() => null))?.isFile()
    )
      continue
    throw Error(file + ': broken link to ' + path + (hash ? '#' + hash : ''))
  }
  return pages
}
