import { once } from 'node:events'
import path from 'node:path'

import compression from '@polka/compression'
import { escapeAttribute } from 'entities'
import type { DefaultTreeAdapterTypes } from 'parse5'
import polka, { type IOptions } from 'polka'
import sirv from 'sirv'

import { normalizeAssetsBase, resolveConfig } from '../config.js'
import { EXTERNAL_URL_RE, isRelativeBase } from '../shared.js'
import { readFile } from '../utils/fs.js'

export interface ServeOptions {
  base?: string
  assetsBase?: string
  root?: string
  port?: number
}

// A document base also redirects #fragment links. Parse once, keeping the
// original HTML intact except for the affected href attributes.
async function splitFragmentLinks(html: string): Promise<string[]> {
  const { parse } = await import('parse5')
  const links = new Map<number, { end: number; hash: string }>()
  function visit(node: DefaultTreeAdapterTypes.Node) {
    if ('tagName' in node && (node.tagName === 'a' || node.tagName === 'area')) {
      const href = node.attrs.find(attr => attr.name === 'href')?.value
      const loc = node.sourceCodeLocation?.attrs?.href
      if (loc && href?.startsWith('#')) {
        links.set(loc.startOffset, { end: loc.endOffset, hash: href })
      }
    }
    if ('childNodes' in node) node.childNodes.forEach(visit)
  }
  visit(parse(html, { sourceCodeLocationInfo: true }))
  const parts: string[] = []
  let prefix = ''
  let offset = 0
  for (const [start, { end, hash }] of [...links].sort(([a], [b]) => a - b)) {
    parts.push(prefix + html.slice(offset, start) + 'href="')
    prefix = escapeAttribute(hash) + '"'
    offset = end
  }
  parts.push(prefix + html.slice(offset))
  return parts
}

export async function serve(options: ServeOptions = {}) {
  const port = options.port ?? 4173
  const config = await resolveConfig(options.root, 'serve', 'production')

  const assetsBase =
    typeof options.assetsBase === 'string'
      ? normalizeAssetsBase(options.assetsBase)
      : config.assetsBase

  let rawBase =
    (typeof options.base === 'string' ? options.base : undefined) ??
    config?.site?.base ??
    '/'
  if (isRelativeBase(rawBase)) {
    // a relative base works at any mount point; serve it at the root
    rawBase = '/'
  } else if (EXTERNAL_URL_RE.test(rawBase)) {
    rawBase = new URL(rawBase, 'http://a.com').pathname
  }
  const base = rawBase.replace(/^\/+|\/+$/g, '')

  const notAnAsset = (pathname: string) =>
    !pathname.includes(`/${config.assetsDir}/`)
  let notFound = await readFile(path.resolve(config.outDir, './404.html'))
  let fragments: string[] | undefined
  if (/^<!doctype html>\s*<html\b[^>]*\sdata-vp-relative-404(?=[\s>])/i.test(notFound)) {
    // Only the host knows the mount point when serving a nested miss.
    const mount = base ? `/${base}/` : '/'
    notFound = notFound.replace(
      /<head(?=[\s>])(?:[^'">]|"[^"]*"|'[^']*')*>/i,
      head => `${head}<base data-vp-404-base href="${escapeAttribute(mount)}">`
    )
    fragments = await splitFragmentLinks(notFound)
  }
  const onNoMatch: IOptions['onNoMatch'] = (req, res) => {
    if (base && req.path === '/') {
      res.statusCode = 302
      res.setHeader('location', `/${base}/`)
      res.end()
      return
    }
    res.statusCode = 404
    if (notAnAsset(req.path)) {
      res.setHeader('Content-Type', 'text/html; charset=utf-8')
      // Keep the original query and force a same-origin path even for //.
      res.write(fragments ? fragments.join(escapeAttribute('/.' + req.originalUrl)) : notFound)
    }
    res.end()
  }

  const compress = compression()
  const serve = sirv(config.outDir, {
    etag: true,
    maxAge: 31536000,
    immutable: true,
    setHeaders(res, pathname) {
      if (
        notAnAsset(pathname) ||
        pathname === `/${config.assetsDir}/chunks/metadata.js`
      ) {
        // The optional stable metadata URL must revalidate alongside the HTML.
        res.setHeader('cache-control', 'no-cache')
      }
    }
  })

  const app = polka({ onNoMatch })

  if (assetsBase) {
    if (EXTERNAL_URL_RE.test(assetsBase)) {
      config.logger.info(
        `assetsBase is external (${assetsBase}) — assets will be ` +
          `requested from that URL, not from this preview server.`
      )
    } else {
      // mirror the asset subtree at the configured prefix
      const assetsPath = `${assetsBase}${config.assetsDir}`.replace(/\/+$/, '')
      app.use(
        assetsPath,
        compress,
        sirv(path.join(config.outDir, config.assetsDir), {
          etag: true,
          maxAge: 31536000,
          immutable: true
        })
      )
    }
  }

  if (base) app.use(base, compress, serve)
  else app.use(compress, serve)

  app.listen(port, '127.0.0.1')
  await once(app.server, 'listening')
  const address = app.server.address()
  const boundPort = typeof address === 'object' && address ? address.port : port
  config.logger.info(
    `Built site served at http://127.0.0.1:${boundPort}/${base ? `${base}/` : ''}`
  )

  return app
}
