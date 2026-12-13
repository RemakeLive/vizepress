import { hash } from 'node:crypto'
import { preparePage } from '../node/staticPage.ts'

export interface StaticArticle {
  html: string
  nodes: number
}

// Accept only the exact wrapper generated for Markdown without user scripts.
// Vue's template parser must have reduced the complete article to one group.
export function staticArticle(source: string): StaticArticle | undefined {
  if (
    !/^<script lang="ts">\nexport const __pageData = JSON\.parse\("[^\n]*"\)\nexport default \{name:"[^\n]*"\}<\/script>\n<template><div>/.test(
      source,
    )
  )
    return
  const page = preparePage(source, 'page.md', false, new Map(), true)
  const [html] = page.blocks
  if (page.blocks.length !== 1 || html === undefined) return
  const group =
    /<template><div>\s*<component :is="__vdStatic\('__VD_BLOCK_[a-f0-9]{64}_0__',(\d+)\)"\/>\s*<\/div><\/template>$/.exec(
      page.source,
    )
  return group ? { html, nodes: Number(group[1]) } : undefined
}

export function articleModules(article: StaticArticle, metadata: unknown) {
  const data = JSON.stringify(JSON.stringify(metadata))
  const prefix =
    'const __pageData=JSON.parse(' +
    data +
    ');export {__pageData};export default {__vdNodes:' +
    article.nodes +
    ',__vdHtml:'
  const full = prefix + JSON.stringify(article.html) + '}'
  return { full, lean: prefix + '""}', digest: hash('sha256', full).slice(0, 16) }
}
