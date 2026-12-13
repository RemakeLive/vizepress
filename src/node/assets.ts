import { parse } from 'vue/compiler-sfc'
import { NodeTypes, type TemplateChildNode } from '@vue/compiler-dom'

const media: Record<string, string[]> = {
  img: ['src'],
  video: ['src', 'poster'],
  audio: ['src'],
  source: ['src'],
  image: ['href', 'xlink:href'],
  use: ['href', 'xlink:href'],
}

// Vize leaves root-relative URLs literal. Give Vite explicit URL imports so
// client, SSR, relative hosts and custom renderBuiltUrl hooks use one graph.
export function bindMedia(source: string, assets = true) {
  if (!/<(?:img|video|audio|source|image|use)\s|\sv-pre\b/i.test(source)) return source
  const { descriptor } = parse(source)
  const root = descriptor.template?.ast
  if (!root) return source
  const edits: { start: number; end: number; value: string }[] = []
  const imports = new Map<string, string>()
  const literals: string[] = []
  function visit(children: TemplateChildNode[]) {
    for (const el of children) {
      if (el.type !== NodeTypes.ELEMENT) continue
      // Shiki and MathJax mark immutable content v-pre. Lower it to one
      // literal binding before Vize's SSR pass. Otherwise template-looking
      // text such as {{ example }} can invalidate its frozen element map.
      const opening = /^<(?:pre|code|mjx-container)\b(?:[^"'<>]|"[^"]*"|'[^']*')*>/i.exec(
        el.loc.source,
      )?.[0]
      if (opening && /\sv-pre(?:=""|='')?(?=[\s>])/.test(opening)) {
        const close = el.loc.source.lastIndexOf('</')
        if (close >= opening.length) {
          const index = literals.push(el.loc.source.slice(opening.length, close)) - 1
          edits.push({
            start: el.loc.start.offset,
            end: el.loc.end.offset,
            value:
              opening.replace(
                /\sv-pre(?:=""|='')?(?=[\s>])/,
                ' v-html="__vd_frozen[' + index + ']"',
              ) + el.loc.source.slice(close),
          })
          continue
        }
      }
      if (!assets) {
        visit(el.children)
        continue
      }
      for (const attr of el.props) {
        if (attr.type !== NodeTypes.ATTRIBUTE || !media[el.tag]?.includes(attr.name))
          continue
        const value = attr.value?.content
        if (!value || !/^\/(?!\/)|^\.\.?\//.test(value)) continue
        const id = imports.get(value) ?? '__vd_asset_' + imports.size
        imports.set(value, id)
        edits.push({
          start: attr.loc.start.offset,
          end: attr.loc.end.offset,
          value: ':' + attr.name + '="' + id + '"',
        })
      }
      visit(el.children)
    }
  }
  visit(root.children)
  if (!edits.length) return source
  let declarations = Array.from(imports, ([url, id]) => {
    const [file = url, fragment] = url.split(/#(.*)/s)
    const specifier = file + (file.includes('?') ? '&' : '?') + 'url'
    const imported = fragment ? id + '_url' : id
    return (
      'import ' +
      imported +
      ' from ' +
      JSON.stringify(specifier) +
      ';\n' +
      (fragment
        ? 'const ' + id + '=' + imported + '+' + JSON.stringify('#' + fragment) + ';\n'
        : '')
    )
  }).join('')
  if (literals.length)
    declarations +=
      'const __vd_frozen=' + JSON.stringify(literals).replaceAll('<', '\\u003c') + ';\n'
  const offset = descriptor.scriptSetup?.loc.start.offset
  const lang = descriptor.script ? descriptor.script.lang : 'ts'
  if (offset !== undefined)
    edits.push({ start: offset, end: offset, value: '\n' + declarations })
  else
    edits.push({
      start: 0,
      end: 0,
      value:
        '<script setup' +
        (lang ? ' lang="' + lang + '"' : '') +
        '>\n' +
        declarations +
        '</script>\n',
    })
  for (const { start, end, value } of edits.sort((a, b) => b.start - a.start))
    source = source.slice(0, start) + value + source.slice(end)
  return source
}
