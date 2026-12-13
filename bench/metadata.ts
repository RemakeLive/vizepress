import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { parseAst } from 'vite'
import assert from 'node:assert/strict'

// Read the serialized page data without evaluating generated modules.
export function metadata(root: string, expected = 481) {
  const pages = new Map<string, unknown>()
  const folder = join(root, 'assets')
  for (const name of readdirSync(folder).filter((n) => /\.md\.[\w-]+\.js$/.test(n))) {
    const code = readFileSync(join(folder, name), 'utf8')
    for (const node of parseAst(code).body) {
      if (node.type !== 'VariableDeclaration') continue
      for (const { init } of node.declarations) {
        if (init?.type !== 'CallExpression') continue
        const arg = init.arguments[0]
        const value =
          arg?.type === 'Literal'
            ? arg.value
            : arg?.type === 'TemplateLiteral' && !arg.expressions.length
              ? arg.quasis[0].value.cooked
              : undefined
        if (typeof value !== 'string' || !value.includes('"frontmatter":')) continue
        const data: unknown = JSON.parse(value)
        assert.ok(
          data &&
            typeof data === 'object' &&
            'relativePath' in data &&
            typeof data.relativePath === 'string',
        )
        assert.ok(!pages.has(data.relativePath))
        pages.set(data.relativePath, data)
      }
    }
  }
  assert.equal(pages.size, expected)
  return pages
}
