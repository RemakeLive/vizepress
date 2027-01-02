import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { defineConfig } from '@remakelive/vizepress'
import { REPO_URL } from './site-info.ts'
import { markdownIndex, markdownPages } from './markdown-index.ts'
import { insertStaticNavigation } from './static-navigation.ts'

const base = process.env.VIZEPRESS_BASE ?? '/'

export default defineConfig({
  title: 'VizePress',
  base,
  description:
    'Turn Markdown guides into searchable docs with live Vue examples.',
  cleanUrls: true,
  markdown: { math: true },
  markdownExports: true,
  vite: {
    plugins: [
      {
        name: 'showcase-markdown-index-dev',
        configureServer(server) {
          const base = server.config.base
          const downloads = new Map(
            markdownPages.map(({ file }) => [
              base + 'markdown/' + file,
              resolve(server.config.root, file),
            ]),
          )
          server.middlewares.use((request, response, next) => {
            if (request.method !== 'GET' && request.method !== 'HEAD') return next()
            const url = new URL(request.url ?? '/', 'http://localhost')
            const send = (body: string) => {
              response.setHeader('Content-Type', 'text/markdown; charset=utf-8')
              response.end(body)
            }
            if (url.pathname === base + 'llms.md') return send(markdownIndex)
            const file = downloads.get(url.pathname)
            if (!file) return next()
            readFile(file, 'utf8').then(send, next)
          })
        },
      },
    ],
  },
  transformHtml(html, _id, context) {
    // Keep plain links outside the Vue app so no-script reading works without
    // introducing a hydration mismatch, including on narrow mobile screens.
    html = insertStaticNavigation(html, {
      base: context.siteData.base,
      page: context.page,
      sidebar: context.siteData.themeConfig.sidebar,
    })
    // The generated HTML has no duplicate ID before the browser resolves the
    // documented anchor. The custom Layout maintains this during navigation.
    if (/<h2\b[^>]*\bid="local-search"/.test(html)) {
      html = html.replace(
        /(<div\b(?=[^>]*\bclass="[^"]*\bVPNavBarSearch\b[^"]*")[^>]*)\s+id="local-search"/,
        '$1',
      )
    }
    // Keep the native Markdown index link exact and acknowledge the scoped
    // attribute correction made by the custom Layout after hydration.
    return html.replace(
      /<a\b(?=[^>]*\btarget="_blank")(?=[^>]*\bclass="[^"]*\bVPLink\b[^"]*")(?=[^>]*\bhref="\.{0,2}\/[^"]*\/?llms")[^>]*>/g,
      (anchor) =>
        anchor
          .replace(/href="([^"]*\/?)llms"/, 'href="$1llms.md"')
          .replace(/>$/, ' data-allow-mismatch="attribute">'),
    )
  },
  head: [['link', { rel: 'icon', type: 'image/svg+xml', href: base + 'mark.svg' }]],
  themeConfig: {
    logo: '/mark.svg',
    nav: [
      { text: 'Guide', link: '/guide/start', activeMatch: '^/guide/' },
      { text: 'Reference', link: '/reference' },
      { text: 'Vue examples', link: '/guide/vue#props-and-slots' },
      {
        text: 'Resources',
        items: [
          { text: 'Migration guide', link: '/guide/migration' },
          { text: 'Writing Markdown', link: '/guide/markdown' },
          { text: 'Markdown index', link: '/llms.md', target: '_blank' },
        ],
      },
    ],
    sidebar: [
      {
        text: 'Build a site',
        items: [
          { text: 'Getting started', link: '/guide/start' },
          { text: 'Site configuration', link: '/guide/configuration' },
          { text: 'Writing Markdown', link: '/guide/markdown' },
          {
            text: 'Vue components and live demos',
            link: '/guide/vue',
          },
        ],
      },
      {
        text: 'Reference',
        items: [
          { text: 'CLI and API', link: '/reference' },
          { text: 'Migrating from VitePress', link: '/guide/migration' },
        ],
      },
    ],
    outline: { level: [2, 3], label: 'On this page' },
    socialLinks: [
      {
        icon: 'github',
        link: REPO_URL,
        ariaLabel: 'VizePress repository on GitHub',
      },
    ],
    search: { provider: 'local' },
    footer: {
      message: 'Built with VizePress.',
      copyright: 'Released under the MIT license.',
    },
  },
})
