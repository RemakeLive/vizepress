export interface Fragment {
  value: string
  marked: boolean
}
export interface LocalHit {
  id: string
  title: string
  titles: string[]
  fragments?: Fragment[]
}
export interface QueryEngine {
  query(input: string): Promise<LocalHit[]> | LocalHit[]
}
interface Payload extends LocalHit {
  excerpt: string
  offsets: [number, number][]
}
interface Runtime extends WebAssembly.Exports {
  memory: WebAssembly.Memory
  reserve(length: number): number
  load(): number
  search(): number
  result(): number
}

export function fragments(text: string, offsets: [number, number][]): Fragment[] {
  let position = 0
  const parts: Fragment[] = []
  for (const [start, end] of offsets) {
    if (start < position || end <= start || end > text.length)
      throw Error('Invalid excerpt range')
    if (start > position)
      parts.push({ value: text.slice(position, start), marked: false })
    parts.push({ value: text.slice(start, end), marked: true })
    position = end
  }
  if (position < text.length) parts.push({ value: text.slice(position), marked: false })
  return parts
}

async function asset(file: string, base: string) {
  const response = await fetch(new URL(file, base))
  if (!response.ok) throw Error('Search asset unavailable')
  return new Uint8Array(await response.arrayBuffer())
}

export async function connect(
  files: { wasm: string; index: string } | null,
  base: string,
): Promise<QueryEngine> {
  if (!files) return { query: () => [] }
  const [runtime, index] = await Promise.all([
    asset(files.wasm, base).then((bytes) => WebAssembly.instantiate(bytes)),
    asset(files.index, base),
  ])
  const api = runtime.instance.exports as Runtime
  function send(bytes: Uint8Array) {
    // reserve can grow the WASM memory. Create the view afterwards.
    const offset = api.reserve(bytes.byteLength)
    new Uint8Array(api.memory.buffer, offset, bytes.byteLength).set(bytes)
  }
  send(index)
  if (!api.load()) throw Error('Invalid or incompatible search index')
  const encoder = new TextEncoder()
  const decoder = new TextDecoder()
  return {
    query(input) {
      send(encoder.encode(input.slice(0, 512)))
      const length = api.search()
      if (!length) return []
      const hits = JSON.parse(
        decoder.decode(new Uint8Array(api.memory.buffer, api.result(), length)),
      ) as Payload[]
      return hits.map(({ id, title, titles, excerpt, offsets }) => ({
        id,
        title,
        titles,
        fragments: fragments(excerpt, offsets),
      }))
    },
  }
}
