import { accelerators } from './binding.ts'
import { gzipSync } from 'node:zlib'
export function encodeLocale(json: string) {
  const data = accelerators()?.compressLocale(json) ?? gzipSync(json)
  const encoded = 'vd1:' + data.toString('base64')
  return encoded.length < Buffer.byteLength(json) ? encoded : json
}

// JSON needs a double quote around every key. Use a single-quoted module
// literal so those structural quotes cost one byte each. Keep the JSON
// escapes for control characters and backslashes unchanged.
export function localeModule(encodedString: string) {
  const text = encodedString.slice(1, -1).replaceAll('\\"', '"').replaceAll("'", "\\'")
  return "const data='" + text + "';export default data"
}
