import { defineConfig } from '@remakelive/vizepress'
import { REPO_URL } from './site-info.ts'

const base = process.env.VIZEPRESS_BASE ?? '/'

export default defineConfig({
  title: 'VizePress',
  base,
  description: 'Publish static Markdown guides with interactive Vue examples.',
  cleanUrls: true,
  markdown: { math: true },
  markdownExports: true,
  head: [['link', { rel: 'icon', type: 'image/svg+xml', href: base + 'mark.svg' }]],
  themeConfig: {
    logo: '/mark.svg',
    nav: [
      { text: 'Guide', link: '/guide/start', activeMatch: '^/guide/' },
      { text: 'Reference', link: '/reference' },
      { text: 'Live demo', link: '/guide/vue#props-and-slots' },
      {
        text: 'Resources',
        items: [
          { text: 'Migration guide', link: '/guide/migration' },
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
          { text: 'Vue components', link: '/guide/vue' },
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
