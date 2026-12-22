import type { MarkdownItAsync } from 'markdown-it-async'

import type { MarkdownEnv, MarkdownLocaleOptions } from '../../shared.js'

export interface Options {
  codeCopyButton: { tooltipText: string; copiedText: string }
  languageLabel?: Record<string, string>
  /**
   * Per-locale overrides for the copy button strings, keyed by locale index.
   */
  locales?: Record<string, MarkdownLocaleOptions | undefined>
}

export function preWrapperPlugin(md: MarkdownItAsync, options: Options) {
  const langLabel = Object.fromEntries(
    Object.entries(options.languageLabel || {}) //
      .map(([k, v]) => [k.toLowerCase(), v])
  )

  const fence = md.renderer.rules.fence!
  md.renderer.rules.fence = (...args) => {
    const [tokens, idx, , env] = args
    const token = tokens[idx]

    // remove title from info (only a bracket marker outside quoted metadata)
    token.info = removeTitleMarker(token.info)

    const active = hasStandaloneActive(token.info) ? ' active' : ''
    if (active) token.info = removeStandaloneActive(token.info)

    const lang = extractLang(token.info)
    const label = langLabel[lang.toLowerCase()] || lang.replace(/_/g, ' ')

    const { localeIndex } = (env ?? {}) as MarkdownEnv
    const localeButton = localeIndex
      ? options.locales?.[localeIndex]?.codeCopyButton
      : undefined
    const tooltipText =
      localeButton?.tooltipText || options.codeCopyButton.tooltipText
    // rendered by the theme via `content: attr(data-copied)`
    const copiedText =
      localeButton?.copiedText || options.codeCopyButton.copiedText

    return (
      `<div class="language-${lang}${active}" dir="ltr">` +
      `<button title="${md.utils.escapeHtml(tooltipText)}" data-copied="${md.utils.escapeHtml(copiedText)}" class="copy"></button>` +
      `<span class="lang">${md.utils.escapeHtml(label)}</span>` +
      fence(...args) +
      '</div>'
    )
  }
}

export function extractTitle(info: string, html = false) {
  if (html) {
    return (
      info.replace(/<!--[^]*?-->/g, '').match(/data-title="(.*?)"/)?.[1] || ''
    )
  }
  return findTitleMarker(info)?.content || extractLang(info) || 'txt'
}

// Shared language token: identical to the token the highlighter splits off
// fence info, so `c++`, `c#` and suffixed forms (`cpp-vue`) stay intact
// instead of truncating at `+`/`#`.
export const langRE = /^[a-zA-Z0-9-_+#]+/

export function extractLang(info: string): string {
  return (
    langRE
      .exec(info)?.[0]
      .replace(/-vue$/, '') // remove -vue suffix
      .replace(/^vue-html$/, 'template')
      .replace(/^ansi$/, '') || ''
  )
}

function isSingleQuoteOpener(info: string, index: number): boolean {
  // A `'` only opens quoted metadata in an attribute-like position, so
  // apostrophes in titles/prose (`don't`, `dogs' toys`) stay literal.
  const prev = info[index - 1]
  return prev === undefined || /[\s={,:]/.test(prev)
}

/**
 * Same-length copy of `info` with every character inside quoted metadata
 * (delimiters included) replaced by a space. Markers such as `[title]`,
 * `active`, `:line-numbers` and `=NN` are only recognised in the unquoted
 * remainder, while indices still line up with the original string.
 * Backslash escapes are honoured only inside quotes; nothing is unescaped
 * or re-escaped here.
 */
export function maskQuotedMetadata(info: string): string {
  let quote: string | null = null
  let masked = ''
  for (let i = 0; i < info.length; i++) {
    const ch = info[i]
    if (quote) {
      masked += ' '
      if (ch === '\\' && i + 1 < info.length) {
        masked += ' '
        i++
      } else if (ch === quote) {
        quote = null
      }
      continue
    }
    if (ch === '"' || (ch === "'" && isSingleQuoteOpener(info, i))) {
      quote = ch
      masked += ' '
      continue
    }
    masked += ch
  }
  return masked
}

function findTitleMarker(info: string) {
  const masked = maskQuotedMetadata(info)
  const start = masked.indexOf('[')
  const end = masked.lastIndexOf(']')
  if (start === -1 || end <= start) return undefined
  return { start, end, content: info.slice(start + 1, end) }
}

export function removeTitleMarker(info: string): string {
  const marker = findTitleMarker(info)
  if (!marker) return info
  return info.slice(0, marker.start) + info.slice(marker.end + 1)
}

const standaloneActiveRE = /(^|\s)active(?=\s|$)/

export function hasStandaloneActive(info: string): boolean {
  return standaloneActiveRE.test(maskQuotedMetadata(info))
}

export function removeStandaloneActive(info: string): string {
  const match = standaloneActiveRE.exec(maskQuotedMetadata(info))
  if (!match) return info
  const start = match.index + match[1].length
  const end = start + 'active'.length
  // Keep one separator when more metadata follows, mirroring the previous
  // ` active ` -> ` ` replacement; a trailing marker takes its space with it.
  const rest = info.slice(end)
  return info.slice(0, start).replace(/\s$/, '') + rest
}

/**
 * Collapse whitespace runs outside quoted metadata only, so quoted
 * attribute values keep their exact spacing. Leading/trailing unquoted
 * whitespace is dropped, matching the previous trim behaviour.
 */
export function collapseUnquotedWhitespace(value: string): string {
  let result = ''
  let quote: string | null = null
  for (let i = 0; i < value.length; i++) {
    const ch = value[i]
    if (quote) {
      result += ch
      if (ch === '\\' && i + 1 < value.length) {
        result += value[++i]
      } else if (ch === quote) {
        quote = null
      }
      continue
    }
    if (ch === '"' || (ch === "'" && isSingleQuoteOpener(value, i))) {
      quote = ch
      result += ch
      continue
    }
    if (/\s/.test(ch)) {
      // one space per unquoted run, and none at the start
      if (result && !result.endsWith(' ')) result += ' '
      continue
    }
    result += ch
  }
  return result.replace(/ $/, '')
}
