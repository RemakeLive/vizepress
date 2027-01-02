import { escapeAttribute, escapeText } from 'entities'

interface NavigationItem {
  text?: string
  link?: string
  items?: NavigationItem[]
}

export function staticNavigation(options: {
  base: string
  page: string
  sidebar: unknown
}): string {
  if (!Array.isArray(options.sidebar)) {
    throw Error('The showcase static navigation expects an array sidebar')
  }
  const links: { text: string; href: string }[] = [
    { text: 'Home', href: '/' },
  ]
  function collect(items: NavigationItem[]) {
    for (const item of items) {
      if (item.text && item.link) links.push({ text: item.text, href: item.link })
      if (item.items) collect(item.items)
    }
  }
  collect(options.sidebar as NavigationItem[])
  links.push({ text: 'Markdown index', href: '/llms.md' })

  function hrefFor(link: string): string {
    if (!link.startsWith('/')) return link
    if (/^https?:\/\//.test(options.base)) {
      return new URL(link.slice(1), options.base.replace(/\/?$/, '/')).href
    }
    if (options.base.startsWith('/')) {
      return options.base.replace(/\/?$/, '/') + link.slice(1)
    }
    const depth = options.page.split('/').length - 1
    const prefix = '../'.repeat(depth) || './'
    return prefix + (link === '/' ? '' : link.slice(1))
  }

  const anchors = links.map(
    link =>
      `<a href="${escapeAttribute(hrefFor(link.href))}">${escapeText(link.text)}</a>`,
  )
  return `<noscript><nav class="StaticDocsNavigation" aria-label="Documentation without JavaScript">${anchors.join('')}</nav></noscript>`
}

export function insertStaticNavigation(
  html: string,
  options: Parameters<typeof staticNavigation>[0],
): string {
  const navigation = staticNavigation(options)
  return html.replace(/(<body\b[^>]*>)/, match => match + navigation)
}
