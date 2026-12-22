import { count, startSpan } from '../../profile.js'
import {
  transformerMetaHighlight,
  transformerNotationDiff,
  transformerNotationErrorLevel,
  transformerNotationFocus,
  transformerNotationHighlight
} from '@shikijs/transformers'
import { customAlphabet } from 'nanoid'
import c from 'picocolors'
import type { BundledLanguage, BundledTheme, ShikiTransformer } from 'shiki'
import {
  createBundledHighlighter,
  guessEmbeddedLanguages,
  isSpecialLang
} from 'shiki/core'
import { LRUCache } from 'lru-cache'
import type { Logger } from 'vite'

import { isShell } from '../../shared.js'
import type { MarkdownOptions, ThemeOptions } from '../markdown.js'
import {
  collapseUnquotedWhitespace,
  langRE,
  maskQuotedMetadata
} from './preWrapper.js'

const nanoid = customAlphabet('abcdefghijklmnopqrstuvwxyz', 10)

/**
 * Prevents the leading '$' symbol etc from being selectable/copyable. Also
 * normalizes its syntax so there's no leading spaces, and only a single
 * trailing space.
 *
 * NOTE: Any changes to this function may also need to update
 * `src/client/app/composables/copyCode.ts`
 */
function transformerDisableShellSymbolSelect(): ShikiTransformer {
  return {
    name: 'vitepress:disable-shell-symbol-select',
    tokens(tokensByLine) {
      if (!isShell(this.options.lang)) return

      for (const tokens of tokensByLine) {
        if (tokens.length < 2) continue

        // The first token should only be a symbol token
        const firstTokenText = tokens[0].content.trim()
        if (firstTokenText !== '$' && firstTokenText !== '>') continue

        // The second token must have a leading space (separates the symbol)
        if (tokens[1].content[0] !== ' ') continue

        tokens[0].content = firstTokenText + ' '
        tokens[0].htmlStyle ??= {}
        tokens[0].htmlStyle['user-select'] = 'none'
        tokens[0].htmlStyle['-webkit-user-select'] = 'none'
        tokens[1].content = tokens[1].content.slice(1)
      }
    }
  }
}

async function webHighlighter() {
  const { bundledLanguages, bundledThemes } = await import('shiki/bundle/web')
  const { createOnigurumaEngine } = await import('shiki/engine/oniguruma')
  return createBundledHighlighter<string, BundledTheme>({
    langs: {
      ...bundledLanguages,
      rust: () => import('shiki/langs/rust.mjs'),
      powershell: () => import('shiki/langs/powershell.mjs')
    },
    themes: bundledThemes,
    engine: () => createOnigurumaEngine(import('shiki/wasm'))
  })
}

export async function highlight(
  theme: ThemeOptions,
  options: MarkdownOptions,
  logger: Pick<Logger, 'warn'> = console
): Promise<
  [(str: string, lang: string, attrs: string) => Promise<string>, () => void]
> {
  const {
    defaultHighlightLang: defaultLang = 'txt',
    codeTransformers: userTransformers = []
  } = options

  const langAlias = Object.fromEntries(
    Object.entries(options.languageAlias || {}) //
      .map(([k, v]) => [k.toLowerCase(), v])
  )

  const createHighlighter =
    options.shikiBundle === 'web'
      ? await webHighlighter()
      : (await import('shiki/bundle/full')).createHighlighter
  const highlighter = await createHighlighter({
    themes:
      typeof theme === 'object' && 'light' in theme && 'dark' in theme
        ? [theme.light, theme.dark]
        : [theme],
    langs: [...(options.languages || []), ...Object.values(langAlias)],
    langAlias
  })

  await options?.shikiSetup?.(highlighter)

  const transformers: ShikiTransformer[] = [
    transformerMetaHighlight(),
    transformerNotationDiff(),
    transformerNotationFocus({
      classActiveLine: 'has-focus',
      classActivePre: 'has-focused-lines'
    }),
    transformerNotationHighlight(),
    transformerNotationErrorLevel(),
    transformerDisableShellSymbolSelect(),
    {
      name: 'vitepress:add-dir',
      pre(node) {
        node.properties.dir = 'ltr'
      }
    }
  ]

  const vueRE = /-vue$/

  // Theme, aliases, color replacements and setup are fixed for this instance.
  // Keep raw fence metadata and the -vue suffix in the key.
  const enabled =
    options.highlightCache ??
    (options.cache !== false && !userTransformers.length)
  const cache = new LRUCache<string, string>({
    max: 2048,
    maxSize: 16 * 1024 * 1024,
    sizeCalculation: (html, key) => (key.length + html.length) * 2
  })
  const pending = new Map<string, Promise<string>>()
  const render = async (str: string, lang: string, attrs: string) => {
    const match = langRE.exec(lang)
    if (match) {
      const orig = lang
      lang = match[0].toLowerCase()
      const rest = orig.slice(match[0].length)
      // Insert the separating space before `{` only outside quoted
      // metadata, so quoted attribute values are never rewritten.
      const maskedRest = maskQuotedMetadata(rest)
      let spacedRest = ''
      for (let i = 0; i < rest.length; i++) {
        if (rest[i] === '{' && maskedRest[i] === '{' && rest[i - 1] !== '=') {
          spacedRest += ' '
        }
        spacedRest += rest[i]
      }
      attrs = collapseUnquotedWhitespace(spacedRest + ' ' + attrs)
    }

    lang ||= defaultLang

    const vPre = !vueRE.test(lang)
    if (!vPre) lang = lang.slice(0, -4)

    try {
      // https://github.com/shikijs/shiki/issues/952
      if (
        !isSpecialLang(lang) &&
        !highlighter.getLoadedLanguages().includes(lang)
      ) {
        await highlighter.loadLanguage(lang as BundledLanguage)
      }
    } catch {
      logger.warn(
        c.yellow(
          `\nThe language '${lang}' is not loaded, falling back to '${defaultLang}' for syntax highlighting.`
        )
      )
      lang = defaultLang
    }

    const mustaches = new Map<string, string>()

    const removeMustache = (s: string) => {
      if (vPre) return s
      return s.replace(/\{\{.*?\}\}/g, (match) => {
        let marker = mustaches.get(match)
        if (!marker) {
          marker = nanoid()
          mustaches.set(match, marker)
        }
        return marker
      })
    }

    const restoreMustache = (s: string) => {
      mustaches.forEach((marker, match) => {
        s = s.replaceAll(marker, match)
      })
      return s
    }

    str = removeMustache(str).trimEnd()

    const embeddedLang = guessEmbeddedLanguages(str, lang, highlighter)
    await highlighter.loadLanguage(...(embeddedLang as BundledLanguage[]))

    const stop = startSpan('shiki')
    const highlighted = highlighter.codeToHtml(str, {
      lang,
      transformers: [
        ...transformers,
        {
          name: 'vitepress:v-pre',
          pre(node) {
            if (vPre) node.properties['v-pre'] = ''
          }
        },
        {
          name: 'vitepress:empty-line',
          code(hast) {
            hast.children.forEach((span) => {
              if (
                span.type === 'element' &&
                span.tagName === 'span' &&
                Array.isArray(span.properties.class) &&
                span.properties.class.includes('line') &&
                span.children.length === 0
              ) {
                span.children.push({
                  type: 'element',
                  tagName: 'wbr',
                  properties: {},
                  children: []
                })
              }
            })
          }
        },
        ...userTransformers
      ],
      meta: { __raw: attrs },
      ...(typeof theme === 'object' && 'light' in theme && 'dark' in theme
        ? { themes: theme, defaultColor: false }
        : { theme }),
      colorReplacements: {
        'github-light': {
          '#959da5': '#6c676f',
          '#28a745': '#0e790b',
          '#b08800': '#846312',
          '#e36209': '#c13617',
          '#3192aa': '#05728b',
          '#d73a49': '#c62739',
          '#22863a': '#11782a',
          '#6a737d': '#62687b',
          '#1b7c83': '#06747a',
          '#0366d6': '#0663d0',
          '#cb2431': '#c82430'
        },
        'github-dark': {
          '#586069': '#5b93a3',
          '#6a737d': '#818e99',
          '#ea4a5a': '#ef5564',
          '#2188ff': '#268bf9'
        },
        ...options.colorReplacements
      }
    })

    stop()
    return restoreMustache(highlighted)
  }
  return [
    async (str, lang, attrs) => {
      if (!enabled) return render(str, lang, attrs)
      const key = JSON.stringify([str, lang, attrs])
      const hit = cache.get(key) ?? pending.get(key)
      if (hit !== undefined) {
        count('highlightCacheHits')
        return hit
      }
      const task = render(str, lang, attrs)
      pending.set(key, task)
      try {
        const html = await task
        cache.set(key, html)
        return html
      } finally {
        pending.delete(key)
      }
    },
    () => {
      cache.clear()
      pending.clear()
      highlighter.dispose()
    }
  ]
}
