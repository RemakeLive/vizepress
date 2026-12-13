// The v1 envelope carries opaque UTF-8 JSON. Keep the decoder inside the
// lazy locale chunk, preserving MiniSearch's public loader and callbacks.
export async function decodeLocale(value: string): Promise<string> {
  if (!value.startsWith('vd1:')) return value
  const bytes = Uint8Array.from(atob(value.slice(4)), (ch) => ch.charCodeAt(0))
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
  return new Response(stream).text()
}
