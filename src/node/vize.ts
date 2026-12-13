import { startSpan } from './profile.js'
import { insertBlocks, preparePage, type PreparedPages } from './staticPage.js'
import { bindMedia } from './assets.js'
import { vize, type VizeOptions } from '@vizejs/vite-plugin'
import type { Plugin } from 'vite'

// Preserve the .md entry ID used by routing, HMR and page chunk hashing.
// Only the SFC transform needs a Vue filename. Its path stays beside the
// Markdown source so imports, scoped styles and asset URLs resolve locally.
export function documentationCompiler(
  ssr: boolean,
  options?: VizeOptions,
  cache?: PreparedPages,
): Plugin[] {
  const plugins: Plugin[] = vize({
    exclude: [],
    scanPatterns: ['**/*.vue'],
    ...options,
    customElements: ['mjx-container', ...(options?.customElements ?? [])],
    ssr,
  })
  const transform = plugins.find((p) => p.name === 'vite-plugin-vize:sfc')?.transform
  if (!transform) throw new Error('Vize SFC transform is unavailable')
  const compile = typeof transform === 'function' ? transform : transform.handler
  // Respect sites with custom template semantics.
  const optimize = !options?.template?.compilerOptions && !options?.customElements?.length
  const assets = options?.template?.transformAssetUrls !== false
  const components: Plugin = {
    name: 'vizedocs:component-media',
    transform: {
      filter: { id: /\.vue$/ },
      handler(source) {
        const result = bindMedia(source, assets)
        if (source !== result) return { code: result, map: null }
      },
    },
  }
  const markdown: Plugin = {
    name: 'vizedocs:markdown-sfc',
    transform: {
      filter: { id: /\.md$/ },
      async handler(source, id, context) {
        const stop = startSpan('vizeMarkdown')
        const page =
          optimize && cache ? preparePage(source, id, assets, cache, ssr) : undefined
        const result = await compile.call(
          this,
          page?.source ?? bindMedia(source, assets),
          id + '.vue',
          context,
        )
        stop()
        if (!result) this.error('Vize skipped Markdown component ' + id)
        if (!ssr || !page?.blocks.length) return result
        const pages = new Map([[page.digest, page]])
        if (typeof result === 'string') return insertBlocks(result, pages)
        if (!result.code) this.error('Missing Vize output for ' + id)
        return { ...result, code: insertBlocks(result.code.toString(), pages), map: null }
      },
    },
  }
  return [components, ...plugins, markdown]
}
