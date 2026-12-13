import { accelerators } from './binding.ts'
import { gzipSync } from 'node:zlib'
export function encodeLocale(json: string) {
  const data = accelerators()?.compressLocale(json) ?? gzipSync(json)
  const encoded = 'vd1:' + data.toString('base64')
  return encoded.length < Buffer.byteLength(json) ? encoded : json
}
