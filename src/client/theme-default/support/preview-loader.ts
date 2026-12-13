import { LRUCache } from './lru.js'

interface PreviewSource {
  default: Record<string, string>
  base?: string
}

const cache = new LRUCache<string, Record<string, string>>(32)
const pending = new Map<string, Promise<Record<string, string>>>()

async function readPage(url: string) {
  const existing = cache.get(url) ?? pending.get(url)
  if (existing) return existing
  const task = fetch(url).then(async (response) => {
    if (!response.ok) throw Error('Missing search text')
    const data: unknown = await response.json()
    if (!data || typeof data !== 'object' || Array.isArray(data))
      throw Error('Invalid search text')
    const texts: Record<string, string> = Object.create(null)
    for (const [key, value] of Object.entries(data)) {
      if (typeof value === 'string') texts[key] = value
    }
    cache.set(url, texts)
    return texts
  })
  pending.set(url, task)
  try {
    return await task
  } finally {
    pending.delete(url)
  }
}

export async function loadPreviews(source: PreviewSource, ids: string[]) {
  // Dev serves the current text directly. Production uses the locale's
  // manifest and fetches only the documents visible in the result list.
  const { base, default: manifest } = source
  if (!base) return manifest
  const texts: Record<string, string> = Object.create(null)
  const routes = new Set(ids.map((id) => id.split('#')[0]!))
  await Promise.all(
    [...routes].map(async (route) => {
      const file = manifest[route]
      if (!file) return
      try {
        const page = await readPage(new URL(file, base).href)
        for (const [fragment, text] of Object.entries(page))
          texts[route + fragment] = text
      } catch (error) {
        console.warn('Search preview unavailable for ' + route, error)
      }
    }),
  )
  return texts
}
