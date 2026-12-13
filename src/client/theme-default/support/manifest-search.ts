import { decodeLocale } from '../../../libraries/docs-search.js'

type Loaders = typeof import('@localSearchIndex').default
export type SearchManifest = Record<string, { index: string; preview?: string }>

declare global {
  interface Window {
    __VD_SEARCH__?: SearchManifest
  }
}

// Only build-time generated URLs enter the manifest. Keep both the index
// and the optional preview map off the page's initial request path.
const loaders: Loaders = Object.create(null)
for (const [locale, files] of Object.entries(window.__VD_SEARCH__ ?? {})) {
  const load: Loaders[string] = async () => {
    const mod: { default: string } = await import(/* @vite-ignore */ files.index)
    return { default: await decodeLocale(mod.default) }
  }
  const preview = files.preview
  if (preview) load.preview = () => import(/* @vite-ignore */ preview)
  loaders[locale] = load
}
export default loaders
