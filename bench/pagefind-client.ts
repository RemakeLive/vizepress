import type { QueryEngine } from '../src/client/theme-default/support/native-search.ts'
interface Match {
  data(): Promise<{
    meta: { target: string; title: string; parents: string }
    excerpt: string
  }>
}
interface Pagefind {
  init(): Promise<void>
  search(query: string): Promise<{ results: Match[] }>
}
export default async function pagefind(): Promise<QueryEngine> {
  const url = new URL('../../pagefind/pagefind.js', import.meta.url)
  const api: Pagefind = await import(url.href)
  await api.init()
  return {
    async query(text) {
      if (!text.trim()) return []
      const response = await api.search(text)
      return Promise.all(
        response.results.slice(0, 16).map(async (result) => {
          const { meta, excerpt } = await result.data()
          return {
            id: meta.target,
            title: meta.title,
            titles: JSON.parse(meta.parents) as string[],
            fragments: excerpt
              .split(/<\/?mark>/)
              .map((value, i) => ({ value, marked: i % 2 === 1 })),
          }
        }),
      )
    },
  }
}
