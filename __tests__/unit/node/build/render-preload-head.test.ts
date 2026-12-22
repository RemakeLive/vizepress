import { partitionPreloadLinks, renderHead } from 'node/build/render'

describe('partitionPreloadLinks', () => {
  test('calls shouldPreload exactly once per link and partitions by that answer', () => {
    let calls = 0
    // a stateful predicate: answers differently on a second call for the
    // same link, which the old two-filter partition would misplace
    const shouldPreload = (link: string) => {
      calls++
      return !link.endsWith('.js') || calls % 2 === 1
    }
    const links = ['a.js', 'b.js', 'c.css', 'd.js']
    const { preloadLinks, prefetchLinks } = partitionPreloadLinks(
      links,
      shouldPreload,
      'index.md'
    )
    expect(calls).toBe(links.length)
    expect([...preloadLinks, ...prefetchLinks].sort()).toEqual([...links].sort())
    expect(new Set(preloadLinks).size).toBe(preloadLinks.length)
    expect(prefetchLinks).toEqual(links.filter((l) => !preloadLinks.includes(l)))
  })

  test('keeps source order in both partitions', () => {
    const { preloadLinks, prefetchLinks } = partitionPreloadLinks(
      ['a.js', 'b.css', 'c.js', 'd.css'],
      (link) => link.endsWith('.js'),
      'index.md'
    )
    expect(preloadLinks).toEqual(['a.js', 'c.js'])
    expect(prefetchLinks).toEqual(['b.css', 'd.css'])
  })
})

describe('renderHead void elements', () => {
  test('emits no closing tag or innerHTML for base, link and meta', async () => {
    const html = await renderHead([
      ['base', { href: '/docs/' }, 'ignored'],
      ['link', { rel: 'stylesheet', href: '/a.css' }, 'ignored'],
      ['meta', { name: 'robots', content: 'noindex' }, 'ignored'],
      ['title', {}, 'Hello']
    ])
    expect(html).toContain('<base href="/docs/">')
    expect(html).toContain('<link rel="stylesheet" href="/a.css">')
    expect(html).toContain('<meta name="robots" content="noindex">')
    expect(html).not.toContain('</base>')
    expect(html).not.toContain('</link>')
    expect(html).not.toContain('</meta>')
    expect(html).not.toContain('ignored')
    expect(html).toContain('<title>Hello</title>')
  })
})
