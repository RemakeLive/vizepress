import { hash } from 'node:crypto'
import { ElementTypes, NodeTypes, parse, type TemplateChildNode } from '@vue/compiler-dom'
import { escapeHtml, isHTMLTag, isVoidTag } from '@vue/shared'
import { bindMedia, frozenContent } from './assets.ts'

interface PreparedPage {
  expressions?: (string|undefined)[]
  digest: string
  source: string
  blocks: string[]
}
export type PreparedPages = Map<string, PreparedPage>

const open = '<template><div>'
const close = '</div></template>'
const helper = 'import { createStaticVNode as __vdStatic } from "vue"'
const excluded =
  /^(?:img|image|video|audio|source|use|picture|iframe|script|style|textarea|template|select|option|input|svg|math|object|embed|link|base|meta|noscript)$/

// Use Vue's whitespace and entity handling. Reusing the original HTML would
// leave extra text nodes between list items. Directives, refs, components,
// asset bindings and other dynamic subtrees must still go through Vize.
function serialize(node: TemplateChildNode): string | undefined {
  if (node.type === NodeTypes.TEXT) return escapeHtml(node.content)
  if (
    node.type !== NodeTypes.ELEMENT ||
    node.tagType !== ElementTypes.ELEMENT ||
    !isHTMLTag(node.tag) ||
    excluded.test(node.tag)
  )
    return
  let html = '<' + node.tag
  for (const prop of node.props) {
    if (
      prop.type !== NodeTypes.ATTRIBUTE ||
      !/^[a-z_][\w.:-]*$/i.test(prop.name) ||
      /^(?:ref$|key$|is$|on|v-)/i.test(prop.name)
    )
      return
    html += ' ' + prop.name
    if (prop.value) html += '="' + escapeHtml(prop.value.content) + '"'
  }
  html += '>'
  if (isVoidTag(node.tag)) return html
  if (node.tag === 'pre' || node.tag === 'code') {
    const frozen = frozenContent(node.loc.source)
    if (frozen) return html + frozen.content + frozen.closing
  }
  for (const child of node.children) {
    const value = serialize(child)
    if (value === undefined) return
    html += value
  }
  return html + '</' + node.tag + '>'
}

function extract(source: string, digest: string) {
  // Only optimize the standard Markdown wrapper. Scoped styles and custom
  // SFC blocks need the normal compiler to attach scope IDs and transforms.
  if (
    !source.endsWith(close) ||
    source.includes('__vdStatic') ||
    source.includes('__VD_BLOCK_')
  )
    return
  const offset = source.indexOf('\n' + open) + 1
  if (
    !offset ||
    !/^<script lang="ts">\s*export const __pageData = JSON\.parse\(/.test(source)
  )
    return
  const html = source.slice(offset + open.length, -close.length)
  if (!html) return
  let children: TemplateChildNode[]
  try {
    children = parse(html, { comments: true }).children
  } catch {
    // Vize owns template diagnostics and its syntax extensions.
    return
  }

  const parts: string[] = []
  const blocks: string[] = []
  let pending: string[] = []
  let last = 0
  function flush() {
    if (!pending.length) return
    const index = blocks.push(pending.join('')) - 1
    // The digest keeps content changes visible to the bundler's chunk hash.
    parts.push(
      `<component :is="__vdStatic('__VD_BLOCK_${digest}_${index}__',${pending.length})"/>`,
    )
    pending = []
  }
  for (const node of children) {
    const { start, end } = node.loc
    const value = node.type === NodeTypes.ELEMENT ? serialize(node) : undefined
    if (value !== undefined) {
      if (!pending.length) parts.push(html.slice(last, start.offset))
      pending.push(value)
    } else {
      flush()
      parts.push(html.slice(last, end.offset))
    }
    last = end.offset
  }
  flush()
  if (!blocks.length) return
  parts.push(html.slice(last))
  let scripts = source.slice(0, offset)
  const setup = /^<script\s+setup\s+lang="ts">/m
  if (setup.test(scripts)) {
    scripts = scripts.replace(setup, (tag) => tag + '\n' + helper + '\n')
  } else {
    if (/<script\b[^>]*\bsetup\b/.test(scripts)) return
    scripts += '<script setup lang="ts">' + helper + '</script>\n'
  }
  return { template: scripts + open + parts.join('') + close, blocks }
}

// Reuse only exact input matches. Plugins can emit different code for SSR.
export function preparePage(
  source: string,
  id: string,
  assets: boolean,
  cache: PreparedPages,
  ssr: boolean,
): PreparedPage {
  const digest = hash('sha256', source, 'hex')
  const previous = cache.get(id)
  if (ssr) cache.delete(id)
  if (previous?.digest === digest) return previous
  const prepared = extract(source, digest)
  const page = {
    digest,
    source: bindMedia(prepared?.template ?? source, assets),
    blocks: prepared?.blocks ?? [],
  }
  if (!ssr) cache.set(id, page)
  return page
}

// Keep the HTML out of Vize's template and script parsers. Vue adopts the
// counted DOM nodes on the first load. Navigation needs the full strings.
export function insertBlocks(
  code: string,
  pages: ReadonlyMap<string, PreparedPage>,
  omit?: string,
): string {
  if (!code.includes('__VD_BLOCK_')) return code
  return code.replace(
    /(['"`])__VD_BLOCK_([a-f0-9]{64})_(\d+)__\1/g,
    (match: string, _quote: string, digest: string, value: string) => {
      const page = pages.get(digest)
      if (!page) return match
      const html = page.blocks[Number(value)]
      if (html === undefined) throw Error('Invalid static block ' + value)
      return digest === omit ? '""' : page.expressions?.[Number(value)] ?? JSON.stringify(html)
    },
  )
}
