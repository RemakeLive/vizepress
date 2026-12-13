import { reusableModule, compiledModule } from '../libraries/docs-compiler.ts'
import type { BuildCache } from '../libraries/docs-cache.ts'
import { hash } from 'node:crypto'
import { count, startSpan } from './profile.js'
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
  disk?: BuildCache
): Plugin[] {
  const plugins: Plugin[] = vize({
    exclude: [],
    scanPatterns: ['**/*.vue'],
    ...options,
    customElements: ['mjx-container', ...(options?.customElements ?? [])],
    ssr
  })
  const transform = plugins.find(
    (p) => p.name === 'vite-plugin-vize:sfc'
  )?.transform
  if (!transform) throw new Error('Vize SFC transform is unavailable')
  const compile =
    typeof transform === 'function' ? transform : transform.handler
  // Respect sites with custom template semantics.
  const optimize =
    !options?.template?.compilerOptions && !options?.customElements?.length
  const assets = options?.template?.transformAssetUrls !== false
  const components: Plugin = {
    name: 'vizepress:component-media',
    transform: {
      filter: { id: /\.vue$/ },
      handler(source) {
        const result = bindMedia(source, assets)
        if (source !== result) return { code: result, map: null }
      }
    }
  }
  const markdown: Plugin = {
    name: 'vizepress:markdown-sfc',
    transform: {
      filter: { id: /\.md$/ },
      async handler(source, id, context) {
        const stop = startSpan('vizeMarkdown')
        const key =
          disk && optimize && cache && !ssr
            ? hash('sha256', String(assets) + source)
            : ''
        const stored =
          key &&
          disk?.get<ReturnType<typeof preparePage>>('prepared:' + id, key)
        const page =
          stored ||
          (optimize && cache
            ? preparePage(source, id, assets, cache, ssr)
            : undefined)
        if (stored) {
          count('preparedHits')
          cache?.set(id, stored)
        } else if (page && key) disk?.set('prepared:' + id, key, page)
        if (ssr && page) delete page.expressions
        const compiled =
          disk &&
          cache &&
          !options &&
          process.env.VIZEDOCS_COMPILER &&
          reusableModule(source)
            ? compiledModule(disk, id, ssr, page?.source ?? source, { assets })
            : undefined
        if (compiled?.hit) count(ssr ? 'serverModuleHits' : 'clientModuleHits')
        const result =
          compiled?.hit ??
          (await compile.call(
            this,
            page?.source ?? bindMedia(source, assets),
            id + '.vue',
            context
          ))
        stop()
        if (!result) this.error('Vize skipped Markdown component ' + id)
        if (compiled && !compiled.hit) {
          if (typeof result === 'string') compiled.store(result)
          else if (
            typeof result.code === 'string' &&
            Object.keys(result).every((k) => ['code', 'map'].includes(k))
          )
            compiled.store(result.code)
        }
        if (!ssr || !page?.blocks.length) return result
        const pages = new Map([[page.digest, page]])
        if (typeof result === 'string') return insertBlocks(result, pages)
        if (!result.code) this.error('Missing Vize output for ' + id)
        return {
          ...result,
          code: insertBlocks(result.code.toString(), pages),
          map: null
        }
      }
    }
  }
  return [components, ...plugins, markdown]
}
