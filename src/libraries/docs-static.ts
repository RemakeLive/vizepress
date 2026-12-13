import { accelerators } from './binding.ts'

// Return JS expressions only for profitable replacements. A missing value
// keeps the original literal. No eval or HTML parser is needed at runtime.
export function compactBlocks(blocks: string[]): (string | undefined)[] {
  const native = accelerators()
  if (!native) return []
  const packed: Array<[string, string[]] | null> = JSON.parse(native.packBlocks(blocks))
  return packed.map((item, i) => {
    if (!item) return
    const [body, dict] = item
    const expr =
      '((d)=>' +
      JSON.stringify(body) +
      '.replace(/\\x7f[0-o]/g,m=>d[m.charCodeAt(1)-48]))(' +
      JSON.stringify(dict) +
      ')'
    return Buffer.byteLength(expr) < Buffer.byteLength(JSON.stringify(blocks[i]))
      ? expr
      : undefined
  })
}
