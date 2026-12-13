import type { PluginWithOptions } from 'markdown-it'
import type { RenderRule } from 'markdown-it/lib/renderer.mjs'
import type StateBlock from 'markdown-it/lib/rules_block/state_block.mjs'

interface Container {
  name: string
  openRender: RenderRule
  closeRender: RenderRule
}

const marker = /^(:{3,})(.*)$/
const codeFence = /^(`{3,}|~{3,})(.*)$/

function lineText(state: StateBlock, line: number) {
  return state.src.slice(state.bMarks[line] + state.tShift[line], state.eMarks[line])
}

// A closing marker may be indented by up to three spaces. Count nested
// containers, but skip literal markers in fenced Markdown examples.
function boundary(state: StateBlock, start: number, end: number, width: number) {
  const stack = [{ width, indent: state.sCount[start] }]
  let fence: string | undefined
  for (let line = start + 1; line < end; line++) {
    if (state.isEmpty(line)) continue
    const indent = state.sCount[line]
    if (indent < state.sCount[start]) return { line, closed: false }
    const text = lineText(state, line)
    const code = codeFence.exec(text)
    if (fence) {
      if (code && code[1].startsWith(fence) && !code[2].trim()) fence = undefined
      continue
    }
    const current = stack[stack.length - 1]
    if (indent >= current.indent + 4) continue
    if (code && (code[1][0] !== '`' || !code[2].includes('`'))) {
      fence = code[1]
      continue
    }

    const match = marker.exec(text)
    if (!match) continue
    const name = match[2].trim().split(/\s+/, 1)[0]
    if (name) {
      if (state.md.renderer.rules['container_' + name + '_open'])
        stack.push({ width: match[1].length, indent })
    } else if (match[1].length >= current.width) {
      stack.pop()
      if (!stack.length) return { line, closed: true }
    }
  }
  return { line: end, closed: false }
}

export const container: PluginWithOptions<Container> = (md, options) => {
  if (!options) throw Error('A Markdown container needs a name and renderers')
  const type = 'container_' + options.name
  md.renderer.rules[type + '_open'] = options.openRender
  md.renderer.rules[type + '_close'] = options.closeRender
  md.block.ruler.before(
    'fence',
    type,
    (state, start, end, silent) => {
      if (state.src[state.bMarks[start] + state.tShift[start]] !== ':') return false
      const match = marker.exec(lineText(state, start))
      if (!match || match[2].trim().split(/\s+/, 1)[0] !== options.name) return false
      if (silent) return true

      const { line, closed } = boundary(state, start, end, match[1].length)
      const open = state.push(type + '_open', 'div', 1)
      open.info = match[2]
      open.markup = match[1]
      open.map = [start, line]
      open.block = true
      const { blkIndent, lineMax, parentType } = state
      try {
        state.blkIndent = state.sCount[start]
        state.lineMax = line
        state.md.block.tokenize(state, start + 1, line)
      } finally {
        state.blkIndent = blkIndent
        state.lineMax = lineMax
        state.parentType = parentType
      }
      const close = state.push(type + '_close', 'div', -1)
      close.block = true
      close.markup = match[1]
      state.line = closed ? line + 1 : line
      return true
    },
    { alt: ['paragraph', 'reference', 'blockquote', 'list'] }
  )
}
